import express, {type NextFunction, type Request, type Response} from 'express';
import {GoogleGenAI, ThinkingLevel, Type} from '@google/genai';

const MISSING_API_KEY_MESSAGE =
  'El servei de generació amb IA no està activat actualment al servidor. Pots continuar utilitzant el Banc de Reptes, l’editor manual, les fitxes A4 i el Mode Pissarra sense cap límit.';

function parsePositiveIntEnv(name: string, fallback: number, min: number, max: number): number {
  const raw = Number(process.env[name]);
  if (!Number.isFinite(raw)) return fallback;
  return Math.max(min, Math.min(max, Math.round(raw)));
}

const AI_RATE_LIMIT_MAX_PER_WINDOW = parsePositiveIntEnv('AI_RATE_LIMIT_MAX_PER_WINDOW', 20, 3, 500);
const AI_RATE_LIMIT_WINDOW_MINUTES = parsePositiveIntEnv('AI_RATE_LIMIT_WINDOW_MINUTES', 10, 1, 120);
const AI_RATE_LIMIT_WINDOW_MS = AI_RATE_LIMIT_WINDOW_MINUTES * 60 * 1000;
const AI_RATE_LIMIT_DAILY_MAX = parsePositiveIntEnv('AI_RATE_LIMIT_DAILY_MAX', 120, 10, 2000);
const AI_RATE_LIMIT_DAILY_MS = 24 * 60 * 60 * 1000;
const GLOBAL_BURST_MAX_PER_MINUTE = parsePositiveIntEnv('AI_GLOBAL_BURST_MAX_PER_MINUTE', 60, 10, 1000);
const GLOBAL_BURST_WINDOW_MS = 60 * 1000;
const MAX_TRACKED_CLIENTS = 2000;

const HEAVY_AI_ROUTES = new Set(['/generate-batch', '/dua-versions']);

interface RateBucket {
  windowHits: {at: number; cost: number}[];
  dailyHits: {at: number; cost: number}[];
  lastSeen: number;
}

const ipRateBuckets = new Map<string, RateBucket>();
let globalBurstHits: {at: number; cost: number}[] = [];

function getClientIp(req: Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim()) {
    return forwarded.split(',')[0].trim().slice(0, 80);
  }
  if (Array.isArray(forwarded) && forwarded.length > 0 && forwarded[0]) {
    return forwarded[0].split(',')[0].trim().slice(0, 80);
  }
  return (req.ip || req.socket?.remoteAddress || 'unknown').slice(0, 80);
}

function pruneOldEntries(now: number): void {
  if (ipRateBuckets.size <= MAX_TRACKED_CLIENTS) return;
  for (const [key, bucket] of ipRateBuckets.entries()) {
    if (now - bucket.lastSeen > AI_RATE_LIMIT_DAILY_MS) {
      ipRateBuckets.delete(key);
    }
  }
  if (ipRateBuckets.size > MAX_TRACKED_CLIENTS) {
    const oldest = [...ipRateBuckets.entries()]
      .sort((a, b) => a[1].lastSeen - b[1].lastSeen)
      .slice(0, Math.ceil(MAX_TRACKED_CLIENTS * 0.25));
    for (const [key] of oldest) {
      ipRateBuckets.delete(key);
    }
  }
}

function validatePayloadBounds(value: unknown, depth = 0): string | null {
  if (depth > 6) {
    return 'La petició conté massa nivells d’anidament.';
  }
  if (typeof value === 'string') {
    if (value.length > 4500) {
      return 'Algun camp de text supera la longitud màxima permesa (4.500 caràcters).';
    }
    return null;
  }
  if (Array.isArray(value)) {
    if (value.length > 60) {
      return 'Alguna llista enviada supera el màxim d’elements permesos.';
    }
    for (const item of value) {
      const err = validatePayloadBounds(item, depth + 1);
      if (err) return err;
    }
    return null;
  }
  if (value && typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>);
    if (entries.length > 50) {
      return 'La petició conté massa camps.';
    }
    for (const [, v] of entries) {
      const err = validatePayloadBounds(v, depth + 1);
      if (err) return err;
    }
  }
  return null;
}

function formatRetryTimeLabel(seconds: number): string {
  if (seconds < 60) {
    return `${seconds} ${seconds === 1 ? 'segon' : 'segons'}`;
  }
  const mins = Math.ceil(seconds / 60);
  return `${mins} ${mins === 1 ? 'minut' : 'minuts'}`;
}

const DEFAULT_PRIMARY_MODEL = 'gemini-3.5-flash-lite';
const DEFAULT_FALLBACK_MODEL = 'gemini-4-hydrogen';

function resolveGeminiApiKey(req: Request): string {
  const envKey = process.env.GEMINI_API_KEY?.trim();
  if (envKey) return envKey;
  const headerKey = req.headers['x-gemini-api-key'];
  if (typeof headerKey === 'string') {
    const trimmed = headerKey.trim();
    if (trimmed.length >= 16 && trimmed.length <= 256) {
      return trimmed;
    }
  }
  return '';
}

function createGenAIClient(apiKey: string): GoogleGenAI {
  return new GoogleGenAI({apiKey});
}

function aiGuardMiddleware(req: Request, res: Response, next: NextFunction): void {
  if (req.method !== 'POST') {
    next();
    return;
  }

  if (!resolveGeminiApiKey(req)) {
    res.status(503).json({
      error: MISSING_API_KEY_MESSAGE,
      code: 'AI_UNAVAILABLE',
    });
    return;
  }

  if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
    res.status(400).json({error: 'El cos de la petició ha de ser un objecte JSON vàlid.'});
    return;
  }

  const payloadError = validatePayloadBounds(req.body);
  if (payloadError) {
    res.status(400).json({error: payloadError});
    return;
  }

  const now = Date.now();
  const cost = HEAVY_AI_ROUTES.has(req.path) ? 3 : 1;

  // Global burst safety ceiling
  globalBurstHits = globalBurstHits.filter((h) => now - h.at < GLOBAL_BURST_WINDOW_MS);
  const globalUsed = globalBurstHits.reduce((sum, h) => sum + h.cost, 0);
  if (globalUsed + cost > GLOBAL_BURST_MAX_PER_MINUTE) {
    const oldestGlobal = globalBurstHits[0]?.at ?? now;
    const retryAfterSeconds = Math.max(
      5,
      Math.ceil((oldestGlobal + GLOBAL_BURST_WINDOW_MS - now) / 1000),
    );
    res.setHeader('Retry-After', String(retryAfterSeconds));
    res.status(429).json({
      error: `Hi ha molts docents generant reptes alhora. Espera ${formatRetryTimeLabel(retryAfterSeconds)} i torna-ho a provar (mentrestant pots usar el Banc, les fitxes A4 i la Pissarra).`,
      retryAfterSeconds,
      code: 'RATE_LIMITED',
    });
    return;
  }

  // Per-IP sliding window + daily ceiling
  const ip = getClientIp(req);
  pruneOldEntries(now);
  let bucket = ipRateBuckets.get(ip);
  if (!bucket) {
    bucket = {windowHits: [], dailyHits: [], lastSeen: now};
    ipRateBuckets.set(ip, bucket);
  }
  bucket.lastSeen = now;
  bucket.windowHits = bucket.windowHits.filter((h) => now - h.at < AI_RATE_LIMIT_WINDOW_MS);
  bucket.dailyHits = bucket.dailyHits.filter((h) => now - h.at < AI_RATE_LIMIT_DAILY_MS);

  const windowUsed = bucket.windowHits.reduce((sum, h) => sum + h.cost, 0);
  const dailyUsed = bucket.dailyHits.reduce((sum, h) => sum + h.cost, 0);

  if (windowUsed + cost > AI_RATE_LIMIT_MAX_PER_WINDOW) {
    const oldestHit = bucket.windowHits[0]?.at ?? now;
    const retryAfterSeconds = Math.max(
      10,
      Math.ceil((oldestHit + AI_RATE_LIMIT_WINDOW_MS - now) / 1000),
    );
    res.setHeader('Retry-After', String(retryAfterSeconds));
    res.setHeader('X-RateLimit-Limit', String(AI_RATE_LIMIT_MAX_PER_WINDOW));
    res.setHeader('X-RateLimit-Remaining', '0');
    res.status(429).json({
      error: `Has assolit el límit temporal de generacions d’IA per protegir la quota compartida. Espera ${formatRetryTimeLabel(retryAfterSeconds)} o continua treballant amb el Banc de Reptes, l’editor manual i les fitxes A4.`,
      retryAfterSeconds,
      code: 'RATE_LIMITED',
    });
    return;
  }

  if (dailyUsed + cost > AI_RATE_LIMIT_DAILY_MAX) {
    const oldestDaily = bucket.dailyHits[0]?.at ?? now;
    const retryAfterSeconds = Math.max(
      60,
      Math.ceil((oldestDaily + AI_RATE_LIMIT_DAILY_MS - now) / 1000),
    );
    res.setHeader('Retry-After', String(retryAfterSeconds));
    res.setHeader('X-RateLimit-Limit', String(AI_RATE_LIMIT_DAILY_MAX));
    res.setHeader('X-RateLimit-Remaining', '0');
    res.status(429).json({
      error:
        'Has assolit el límit diari de generacions d’IA d’aquest dispositiu per protegir la quota del centre. Pots continuar utilitzant el Banc de Reptes, les fitxes A4 i el Mode Pissarra sense límit.',
      retryAfterSeconds,
      code: 'DAILY_RATE_LIMITED',
    });
    return;
  }

  bucket.windowHits.push({at: now, cost});
  bucket.dailyHits.push({at: now, cost});
  globalBurstHits.push({at: now, cost});

  res.setHeader('X-RateLimit-Limit', String(AI_RATE_LIMIT_MAX_PER_WINDOW));
  res.setHeader(
    'X-RateLimit-Remaining',
    String(Math.max(0, AI_RATE_LIMIT_MAX_PER_WINDOW - (windowUsed + cost))),
  );
  next();
}

export const app = express();
app.set('trust proxy', 1);
app.disable('x-powered-by');

app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  next();
});

app.use(express.json({limit: '1mb'}));

app.use((err: unknown, _req: Request, res: Response, next: NextFunction) => {
  if (err && typeof err === 'object' && 'type' in err && (err as {type?: string}).type === 'entity.too.large') {
    res.status(413).json({error: 'La petició enviada és massa gran.'});
    return;
  }
  if (err instanceof SyntaxError && 'status' in err) {
    res.status(400).json({error: 'Format JSON invàlid a la petició.'});
    return;
  }
  next(err);
});

app.get('/api/health', (_req, res) => {
  res.setHeader('Cache-Control', 'no-store, max-age=0');
  const primaryModel = (process.env.GEMINI_MODEL_PRIMARY || '').trim() || DEFAULT_PRIMARY_MODEL;
  const fallbackModel = (process.env.GEMINI_MODEL_FALLBACK || '').trim() || DEFAULT_FALLBACK_MODEL;
  res.json({
    status: 'ok',
    aiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
    models: {
      primary: primaryModel,
      fallback: fallbackModel,
    },
    rateLimit: {
      maxCreditsPerWindow: AI_RATE_LIMIT_MAX_PER_WINDOW,
      windowMinutes: AI_RATE_LIMIT_WINDOW_MINUTES,
      dailyMaxCredits: AI_RATE_LIMIT_DAILY_MAX,
    },
    timestamp: new Date().toISOString(),
  });
});

app.use('/api/gemini', aiGuardMiddleware);

const STRATEGIES_CONTEXT = [
  '1. Organitzar (ORDRE): Disposar la informació en taules, llistes o categories per veure relacions.',
  '2. Dibuixar (REPRESENTAR): Fer un esquema, diagrama, eixos o representació espacial.',
  '3. Trossejar (SIMPLIFICAR): Descompondre un problema complex en parts més petites i senzilles.',
  '4. Codificar (TRADUIR): Traduir les regles o l’enunciat a expressions matemàtiques, operacions o codis.',
  '5. Inversió (ANAR ENRERE): Començar pel resultat final i desfer els passos en ordre invers.',
  '6. Analogia (CONNECTAR): Relacionar el problema actual amb una estructura coneguda en un nou context.',
  '7. Casos extrems (PORTAR AL LÍMIT): Examinar el pitjor cas, el mínim o el màxim per garantir un resultat.',
  '8. Suposició de problema resolt (IMAGINAR EL FINAL): Imaginar que la solució ja existeix i estudiar-ne les propietats.',
  '9. Estimar (APROXIMAR): Fer una previsió raonable de l’ordre de magnitud abans o en lloc del càlcul exacte.',
  '10. Tempteig (PROVAR I AJUSTAR): Provar possibilitats de manera ordenada, comprovar i ajustar el següent intent.',
  '11. Cerca de regularitats (VEURE EL PATRÓ): Comparar casos o fases per detectar què es repeteix i què canvia.',
  '12. Inducció (CONJECTURAR): Experimentar amb casos, formular una regla general i buscar contraexemples.',
];

const TOPICS_CONTEXT: Record<string, string> = {
  'sumes-restes': 'Sumes i restes aplicades a situacions quotidianes, pressupostos, diferències i combinacions',
  'mult-div': 'Multiplicacions i divisions exactes o enteres, repartiments, agrupaments i residus',
  'operacions-enters': 'Operacions combinades, jerarquia d’operacions i nombres enters positius/negatius',
  'fraccions-percentatges': 'Fraccions equivalents, fracció d’una quantitat, percentatges, descomptes i proporcions',
  'multiples-divisors': 'Múltiples, divisors, criteris de divisibilitat, m.c.m., M.C.D. i nombres primers o compostos',
  'potencies-arrels': 'Potències de base natural, quadrats i cubs perfectes, potències de 10 i arrels quadrades senzilles',
  'geometria-arees': 'Polígons, figures compostes, perímetres, àrees de rectangles/triangles i construccions espacials',
  'mesura-proporcionalitat': 'Mesures de longitud, massa, temps, superfície, canvis d’unitats i proporcionalitat directa',
  'coordenades-grafics': 'Coordenades cartesianes, desplaçaments al pla, interpretació de taules i gràfics',
  'patrons-algebra': 'Regularitats numèriques o geomètriques, expressió del terme general i introducció a l’àlgebra i equacions senzilles',
  'logica-combinatoria': 'Raonament lògic, principi del colomar (pitjor cas), combinatòria i deducció',
};

interface GradeProfile {
  label: string;
  cycle: 'CI' | 'CM' | 'CS';
  cycleLabel: string;
  ageRange: string;
  numericRange: string;
  readingLevel: string;
  priorityStrategies: string;
  defaultManipulatives: string[];
}

const GRADE_PROFILES: Record<string, GradeProfile> = {
  '1r Primària': {
    label: '1r de Primària',
    cycle: 'CI',
    cycleLabel: 'Cicle Inicial',
    ageRange: '6–7 anys',
    numericRange:
      'Nombres naturals fins al 20 (i fins al 50 en salts de 5 o 10), sumes i restes senzilles sense portar o molt manipulables, dobles fins a 10+10, patrons AB/AAB/ABC i orientació espacial bàsica. PROHIBIT usar decimals, percentatges, multiplicacions grans o nombres negatius.',
    readingLevel:
      'Frases molt curtes i directes (2–3 frases en total, paraules familiars, present o passat simple, zero oracions subordinades complexes).',
    priorityStrategies: 'Dibuixar (2), Organitzar (1), Tempteig (10) i Cerca de regularitats (11).',
    defaultManipulatives: ['Policubs o blocs encaixables', 'Reglets de Cuisenaire', 'Fitxes de comptar'],
  },
  '2n Primària': {
    label: '2n de Primària',
    cycle: 'CI',
    cycleLabel: 'Cicle Inicial',
    ageRange: '7–8 anys',
    numericRange:
      'Nombres naturals fins al 100 (o fins al 200 en centenes rodones), sumes i restes amb reagrupament, grups iguals (taules del 2, 5 i 10), meitats i dobles de nombres parells, monedes senzilles d’euros i mesures en cm/m. PROHIBIT usar decimals complexos, fraccions heterogènies o nombres negatius.',
    readingLevel:
      'Frases curtes i transparents (3–4 frases ben separades), vocabulari quotidià i pregunta final molt explícita.',
    priorityStrategies: 'Dibuixar (2), Organitzar (1), Tempteig (10), Cerca de regularitats (11) i Trossejar (3).',
    defaultManipulatives: ['Blocs multibase (centenes, desenes, unitats)', 'Monedes i bitllets', 'Policubs o blocs encaixables'],
  },
  '3r Primària': {
    label: '3r de Primària',
    cycle: 'CM',
    cycleLabel: 'Cicle Mitjà',
    ageRange: '8–9 anys',
    numericRange:
      'Nombres naturals fins a 1.000, multiplicacions per una xifra, repartiments/divisions exactes o amb residu senzill, fraccions visuals bàsiques (1/2, 1/4, 1/3), perímetres de polígons, hores/minuts i euros/cèntims senzills.',
    readingLevel:
      'Text clar i ben seqüenciat (3–5 frases), amb 2 passos encadenats i relacions explícites (p. ex. "el doble", "repartits a parts iguals").',
    priorityStrategies: 'Organitzar (1), Dibuixar (2), Trossejar (3), Estimar (9), Tempteig (10) i Regularitats (11).',
    defaultManipulatives: ['Blocs multibase (centenes, desenes, unitats)', 'Geoplà i gomes elàstiques', 'Recta numèrica buida'],
  },
  '4t Primària': {
    label: '4t de Primària',
    cycle: 'CM',
    cycleLabel: 'Cicle Mitjà',
    ageRange: '9–10 anys',
    numericRange:
      'Nombres naturals fins a 10.000, multiplicacions i divisions amb interpretació de residu, fraccions equivalents visuals (1/2, 1/4, 3/4, 1/5), decimals fins a dècimes/centèsimes en contextos d’euros o metres, àrees per quadrícula i taules de doble entrada.',
    readingLevel:
      'Enunciat equilibrat de 2–3 passos amb alguna relació comparativa o pas invers senzill, redactat en català clar i atractiu.',
    priorityStrategies: 'Organitzar (1), Dibuixar (2), Trossejar (3), Inversió (5), Analogia (6), Estimar (9), Tempteig (10) i Regularitats (11).',
    defaultManipulatives: ['Murs i cercles de fraccions', 'Paper quadriculat / trama de punts', 'Monedes i bitllets'],
  },
  '5è Primària': {
    label: '5è de Primària',
    cycle: 'CS',
    cycleLabel: 'Cicle Superior',
    ageRange: '10–11 anys',
    numericRange:
      'Nombres naturals grans, decimals operatius, fraccions d’una quantitat, percentatges habituals (10%, 20%, 25%, 50%, 75%), múltiples i divisors (m.c.m./M.C.D. contextualitzats), àrees i perímetres de figures compostes i coordenades al primer quadrant.',
    readingLevel:
      'Enunciat de 2–3 passos de raonament amb condicions simultànies, vocabulari precís i to actual per a preadolescents de 10–11 anys.',
    priorityStrategies: 'Totes les estratègies, posant focus en Codificar (4), Inversió (5), Casos extrems (7), Suposició (8) i Regularitats (11).',
    defaultManipulatives: ['Murs i cercles de fraccions', 'Paper quadriculat / trama de punts', 'Balança d’equilibri / gots i fitxes'],
  },
  '6è Primària': {
    label: '6è de Primària',
    cycle: 'CS',
    cycleLabel: 'Cicle Superior',
    ageRange: '11–12 anys',
    numericRange:
      'Fraccions i percentatges encadenats, proporcionalitat directa i escales, nombres enters positius/negatius en contextos reals (temperatures, ascensors, saldos), potències i quadrats/cubs, divisibilitat, geometria composta, combinatòria i iniciació a la generalització (regla del terme n).',
    readingLevel:
      'Enunciat ric i desafiant de 3–4 passos, amb relacions no trivials que conviden a planificar, conjecturar i justificar matemàticament.',
    priorityStrategies: 'Domini complet de les 12 estratègies, especialment Codificar (4), Casos extrems (7), Suposició de problema resolt (8) i Inducció (12).',
    defaultManipulatives: ['Balança d’equilibri / gots i fitxes', 'Paper quadriculat / trama de punts', 'Daus, cartes i fitxes de colors'],
  },
};

function getGradeProfile(rawLevel?: string): GradeProfile {
  if (rawLevel && GRADE_PROFILES[rawLevel]) {
    return GRADE_PROFILES[rawLevel];
  }
  const lower = (rawLevel || '').toLowerCase();
  if (lower.includes('1r') && !lower.includes('eso')) return GRADE_PROFILES['1r Primària'];
  if (lower.includes('2n')) return GRADE_PROFILES['2n Primària'];
  if (lower.includes('3r')) return GRADE_PROFILES['3r Primària'];
  if (lower.includes('4t')) return GRADE_PROFILES['4t Primària'];
  if (lower.includes('5')) return GRADE_PROFILES['5è Primària'];
  return GRADE_PROFILES['6è Primària'];
}

const THEMES_2026_MAP: Record<string, string> = {
  'construccions-blocs':
    'Construcció de torres, ponts, naus i circuits de bales amb blocs encaixables, LEGO o peces magnètiques',
  'dinosaures-animals':
    'Expedicions de dinosaures, refugis de mascotes, observació de fauna i protecció d’animals',
  'espai-robots':
    'Missions espacials a la Lluna o a Mart, coets, petits robots programables (Bee-Bot, Lego Spike) i estacions orbitals',
  'cromos-jocs-taula':
    'Intercanvi de cromos o cartes col·leccionables, àlbums, partides de jocs de taula, daus i fitxes cooperatives',
  'videojocs-creatius':
    'Disseny de mons de blocs, gestió de recursos en videojocs creatius, reptes cooperatius i tornejos eSports escolars',
  'comic-manga':
    'Clubs de còmic i manga infantil, col·leccions de volums, vinyetes, storyboard i curtmetratges d’animació stop-motion',
  'robotica-3d':
    'Tallers de programació amb Scratch, robòtica educativa, impressió 3D de peces i circuits de drons o sensors',
  'esports-moviment':
    'Futbol femení i masculí, bàsquet, patinatge, skate, natació, rutes en bicicleta i gimcanes esportives',
  'misteri-escape':
    'Enigmes d’escape room a l’aula, cadenats numèrics, pistes lògiques, criptografia senzilla i mapes del tresor',
  'podcast-creadors':
    'Gravació d’un pòdcast escolar, ràdio d’escola, curtmetratges, playlists col·laboratives i consum digital responsable',
  'sostenibilitat-planeta':
    'Estalvi d’aigua, plaques solars, reciclatge creatiu, mobilitat neta, hort escolar i biodiversitat',
  'cuina-mercat':
    'Taller de cuina saludable, receptes en equip, botiga del barri, pressupostos quotidians i repartiments justos',
  'escola-excursio':
    'Vida a l’escola, préstec de llibres a la biblioteca, organització de colònies, festes d’aula i sortides a la natura',
};

const CYCLE_FALLBACK_THEMES: Record<'CI' | 'CM' | 'CS', string[]> = {
  CI: [
    'construccions-blocs',
    'dinosaures-animals',
    'espai-robots',
    'cromos-jocs-taula',
    'esports-moviment',
    'sostenibilitat-planeta',
    'cuina-mercat',
  ],
  CM: [
    'videojocs-creatius',
    'comic-manga',
    'robotica-3d',
    'esports-moviment',
    'misteri-escape',
    'sostenibilitat-planeta',
    'espai-robots',
  ],
  CS: [
    'podcast-creadors',
    'videojocs-creatius',
    'robotica-3d',
    'sostenibilitat-planeta',
    'misteri-escape',
    'esports-moviment',
    'comic-manga',
  ],
};

function pickTheme2026(
  cycle: 'CI' | 'CM' | 'CS',
  requestedTheme?: string,
  exclude: string[] = [],
): string {
  const clean = requestedTheme?.trim();
  if (clean && clean !== '__AUTO__') {
    return THEMES_2026_MAP[clean] ?? clean;
  }
  const poolIds = CYCLE_FALLBACK_THEMES[cycle] || CYCLE_FALLBACK_THEMES.CM;
  const available = poolIds.filter((id) => !exclude.includes(id));
  const chosenId = (available.length > 0 ? available : poolIds)[
    Math.floor(Math.random() * (available.length > 0 ? available : poolIds).length)
  ];
  return THEMES_2026_MAP[chosenId] ?? THEMES_2026_MAP['videojocs-creatius'];
}

function formatOptionalSettingRule(customSetting?: string): string {
  const clean = customSetting?.trim();
  if (!clean || clean === '__RANDOM__') {
    return '- Escenari universal i proper: Situa l’acció en un espai quotidià i universal (escola, biblioteca, parc, pavelló, laboratori, hort escolar, pati o excursió) sense inventar noms de pobles concrets llevat que siguin genèrics.';
  }
  return `- Contextualització opcional demanada pel docent: Integra de manera natural l’entorn o centre "${clean}" dins de l’enunciat.`;
}

interface DifficultyProfile {
  label: string;
  dataComplexity: string;
  wordingComplexity: string;
  guidance: string;
}

const DIFFICULTY_PROFILES: Record<number, DifficultyProfile> = {
  1: {
    label: 'Nivell 1/5 (Porta molt accessible)',
    dataComplexity:
      'Valors molt còmodes dins del rang del curs (càlcul mental directe, múltiples de 2, 5 o 10, sense dades distractores).',
    wordingComplexity:
      'Redacció molt breu, clara i lineal (frases curtes, una sola idea per frase, 1 o 2 passos ben visibles).',
    guidance: 'Dades còmodes per al càlcul mental dins del curs i redacció curta i lineal.',
  },
  2: {
    label: 'Nivell 2/5 (Accessible)',
    dataComplexity:
      'Dades senzilles del curs amb unitats homogènies i nombres amigables que permetin centrar-se en el raonament.',
    wordingComplexity:
      'Enunciat clar i ordenat de 2 passos encadenats on cal relacionar dues dades explícites.',
    guidance: 'Dades amigables del curs i enunciat ordenat de 2 passos.',
  },
  3: {
    label: 'Nivell 3/5 (Estàndard del curs)',
    dataComplexity:
      'Valors representatius del curs seleccionat que exigeixen planificar amb l’estratègia heurística i evitar el càlcul mecànic.',
    wordingComplexity:
      'Enunciat ric i natural de 2–3 passos amb alguna relació comparativa o condició que cal representar visualment.',
    guidance: 'Nivell estàndard del curs: 2–3 passos que activen l’estratègia heurística.',
  },
  4: {
    label: 'Nivell 4/5 (Exigent)',
    dataComplexity:
      'Combinació més rica de dades dins del límit del curs (restes, condicions simultànies o relacions indirectes).',
    wordingComplexity:
      'Redacció amb diverses condicions a coordinar i 3 passos de raonament que exigeixen organització o comprovació.',
    guidance: 'Condicions simultànies i 3 passos de raonament dins del currículum del curs.',
  },
  5: {
    label: 'Nivell 5/5 (Sostre alt / Repte d’enginy)',
    dataComplexity:
      'Màxima riquesa de raonament dins del rang numèric del curs: deducció inversa, pitjor cas, recerca sistemàtica o generalització.',
    wordingComplexity:
      'Enunciat obert o desafiant que convida a conjecturar, justificar i buscar totes les solucions o una regla general, sense donar pistes implícites.',
    guidance: 'Sostre alt dins del curs: deducció profunda, justificació o generalització.',
  },
};

function getDifficultySpec(rawDifficulty?: unknown): DifficultyProfile & {level: number} {
  const num = Number(rawDifficulty);
  const clamped = Number.isFinite(num) ? Math.max(1, Math.min(5, Math.round(num))) : 3;
  return {level: clamped, ...DIFFICULTY_PROFILES[clamped]};
}

const CESIRE_PEDAGOGY_SCHEMA_PROPERTIES = {
  hintLevel2: {
    type: Type.STRING,
    description:
      '2a pista esglaonada quasi resolutiva (indica el primer pas concret sense donar el resultat final).',
  },
  lowThresholdEntry: {
    type: Type.STRING,
    description:
      'Porta baixa (1 frase): primera pregunta o pas molt senzill amb nombres petits o material per garantir que tothom pugui començar.',
  },
  highCeilingExtension: {
    type: Type.STRING,
    description:
      'Sostre alt (1–2 frases): pregunta d’extensió tipus «I si...?» o generalització (NRICH/YouCubed) per a qui acaba abans.',
  },
  manipulatives: {
    type: Type.ARRAY,
    items: {type: Type.STRING},
    description: '2 o 3 materials manipulatius concrets recomanats per a aquest repte i edat.',
  },
  numberlessStatement: {
    type: Type.STRING,
    description:
      'Versió Notice & Wonder (Fase 1) del mateix enunciat SENSE cap nombre ni pregunta final, perquè la classe observi la situació i formuli preguntes.',
  },
  teacherGuide: {
    type: Type.OBJECT,
    properties: {
      expectedApproaches: {
        type: Type.ARRAY,
        items: {type: Type.STRING},
        description: '2 o 3 resolucions o camins diferents que pot fer servir l’alumnat.',
      },
      commonErrors: {
        type: Type.ARRAY,
        items: {type: Type.STRING},
        description: '2 errors habituals o confusions típiques que poden aparèixer a l’aula.',
      },
      unblockingQuestions: {
        type: Type.ARRAY,
        items: {type: Type.STRING},
        description: '2 o 3 preguntes de desbloqueig (sense donar la resposta) per a alumnes encallats.',
      },
      convincingPrompt: {
        type: Type.STRING,
        description:
          'Consigna de justificació (NRICH/YouCubed): com convèncer un company o un escèptic que la solució és correcta.',
      },
    },
    required: ['expectedApproaches', 'commonErrors', 'unblockingQuestions', 'convincingPrompt'],
  },
};

interface RawPedagogyFields {
  hintLevel2?: string;
  lowThresholdEntry?: string;
  highCeilingExtension?: string;
  manipulatives?: string[];
  numberlessStatement?: string;
  teacherGuide?: {
    expectedApproaches?: string[];
    commonErrors?: string[];
    unblockingQuestions?: string[];
    convincingPrompt?: string;
  };
}

function normalizePedagogyFields(
  raw: RawPedagogyFields | undefined,
  gradeProfile: GradeProfile,
) {
  const cleanStrList = (arr: unknown, max = 4): string[] =>
    Array.isArray(arr)
      ? arr
          .filter((x): x is string => typeof x === 'string' && x.trim().length > 0)
          .map((x) => x.trim())
          .slice(0, max)
      : [];

  const manipulatives = cleanStrList(raw?.manipulatives, 4);
  const tg = raw?.teacherGuide;
  const teacherGuide =
    tg &&
    (cleanStrList(tg.expectedApproaches).length > 0 ||
      cleanStrList(tg.commonErrors).length > 0 ||
      cleanStrList(tg.unblockingQuestions).length > 0)
      ? {
          expectedApproaches: cleanStrList(tg.expectedApproaches, 3),
          commonErrors: cleanStrList(tg.commonErrors, 3),
          unblockingQuestions: cleanStrList(tg.unblockingQuestions, 3),
          convincingPrompt: (
            tg.convincingPrompt ||
            'Explica el teu camí a un company amb un dibuix o material i comprova si arriba a la mateixa conclusió.'
          ).trim(),
        }
      : undefined;

  return {
    hintLevel2: raw?.hintLevel2?.trim() || undefined,
    lowThresholdEntry: raw?.lowThresholdEntry?.trim() || undefined,
    highCeilingExtension: raw?.highCeilingExtension?.trim() || undefined,
    manipulatives: manipulatives.length > 0 ? manipulatives : gradeProfile.defaultManipulatives,
    numberlessStatement: raw?.numberlessStatement?.trim() || undefined,
    teacherGuide,
  };
}

const CESIRE_PROMPT_BLOCK = `
Camps pedagògics obligatoris inspirats en CESIRE-CREAMAT, NRICH Maths, YouCubed i NCTM Notice & Wonder:
- "lowThresholdEntry": 1 frase de «Porta baixa» (com començar amb un cas petit o material concret perquè cap alumne quedi bloquejat).
- "highCeilingExtension": 1–2 frases de «Sostre alt» («I si...?» / generalització / buscar totes les solucions possibles) per estirar el repte sense canviar d’activitat.
- "manipulatives": 2–3 materials manipulatius reals adequats a l’edat (p. ex. policubs, reglets de Cuisenaire, blocs multibase, monedes, geoplà, murs de fraccions, recta numèrica buida, balança, fitxes).
- "numberlessStatement": reescriptura del mateix enunciat SENSE cap nombre ni pregunta final (estil NCTM Notice & Wonder), substituint les quantitats per expressions qualitatives ("uns quants", "més que", "una part") perquè la classe pugui observar i formular preguntes abans de calcular.
- "hintLevel2": segona pista més concreta (indica el primer pas o operació clau sense donar la resposta final).
- "teacherGuide": guia breu de conversa matemàtica per al mestre amb:
  * "expectedApproaches": 2–3 maneres diferents de resoldre’l (manipulativa, gràfica i numèrica/simbòlica).
  * "commonErrors": 2 errors freqüents d’alumnat d’aquesta edat.
  * "unblockingQuestions": 2–3 preguntes obertes per desbloquejar sense dir què han de fer.
  * "convincingPrompt": pregunta per promoure la justificació («Com convenceries un company escèptic que la teva resposta és segura?»).
`;

function safeParseJson<T>(rawText: string): T {
  const cleaned = rawText
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  return JSON.parse(cleaned) as T;
}

interface ParsedGeminiError {
  httpStatus: number;
  message: string;
  isTransient: boolean;
  isOverloaded: boolean;
}

function extractGeminiErrorInfo(err: unknown): ParsedGeminiError {
  const rawMessage = err instanceof Error ? err.message : String(err ?? '');
  let code: number | undefined =
    typeof (err as {status?: unknown})?.status === 'number'
      ? (err as {status: number}).status
      : undefined;
  let apiStatus = '';
  let innerMessage = rawMessage;

  const jsonStart = rawMessage.indexOf('{');
  if (jsonStart >= 0) {
    try {
      const parsed = JSON.parse(rawMessage.slice(jsonStart)) as {
        error?: {code?: number; message?: string; status?: string};
        code?: number;
        message?: string;
        status?: string;
      };
      const target = parsed.error ?? parsed;
      if (typeof target.code === 'number') code = target.code;
      if (typeof target.status === 'string') apiStatus = target.status;
      if (typeof target.message === 'string') innerMessage = target.message;
    } catch {
      // Keep rawMessage fallback
    }
  }

  const lower = `${apiStatus} ${innerMessage} ${rawMessage}`.toLowerCase();
  const isOverloaded =
    code === 503 ||
    lower.includes('unavailable') ||
    lower.includes('high demand') ||
    lower.includes('overloaded');
  const isRateLimit = code === 429 || lower.includes('resource_exhausted');
  const isKeyError =
    code === 400 ||
    code === 403 ||
    lower.includes('api_key_invalid') ||
    lower.includes('permission_denied') ||
    lower.includes('api key');
  const isNotFound = code === 404 || lower.includes('not_found');
  const isTransient =
    isOverloaded ||
    isRateLimit ||
    code === 500 ||
    code === 502 ||
    code === 504 ||
    lower.includes('etimedout') ||
    lower.includes('econnreset') ||
    lower.includes('fetch failed');

  if (isOverloaded) {
    return {
      httpStatus: 503,
      isTransient: true,
      isOverloaded: true,
      message:
        'El servei d’IA té molta demanda puntual (error 503). Hem provat diversos reintents automàtics sense èxit; espera uns segons i torna-ho a provar.',
    };
  }
  if (isRateLimit) {
    return {
      httpStatus: 429,
      isTransient: true,
      isOverloaded: false,
      message:
        'S’ha superat temporalment el límit de peticions del servei d’IA (429). Espera uns segons i torna-ho a provar o continua treballant amb el Banc de Reptes.',
    };
  }
  if (isKeyError) {
    return {
      httpStatus: code === 403 ? 403 : 400,
      isTransient: false,
      isOverloaded: false,
      message:
        'La configuració del servei d’IA al servidor no és vàlida o no té permisos. Contacta amb la coordinació del centre; la resta de l’aplicació continua operativa.',
    };
  }
  if (isNotFound) {
    return {
      httpStatus: 404,
      isTransient: false,
      isOverloaded: false,
      message:
        'No s’ha pogut accedir al model d’IA configurat en aquest moment. Torna-ho a provar més tard.',
    };
  }

  return {
    httpStatus: 500,
    isTransient,
    isOverloaded: false,
    message:
      'No s’ha pogut completar la generació amb IA en aquest moment. Torna-ho a provar o edita el repte manualment.',
  };
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

type GenerateContentParams = Parameters<GoogleGenAI['models']['generateContent']>[0];

let lastPrimaryOverloadAt = 0;
let lastPrimaryNotFoundAt = 0;
const PRIMARY_OVERLOAD_COOLDOWN_MS = 30_000;
const PRIMARY_NOT_FOUND_COOLDOWN_MS = 10 * 60_000;

function supportsLowThinking(modelName: string): boolean {
  const normalized = modelName.toLowerCase();
  if (normalized.includes('flash-lite')) return false;
  return normalized.startsWith('gemini-3') || normalized.startsWith('gemini-4');
}

async function generateContentWithRetry(
  ai: GoogleGenAI,
  request: Omit<GenerateContentParams, 'model'>,
) {
  const primaryModel = (process.env.GEMINI_MODEL_PRIMARY || '').trim() || DEFAULT_PRIMARY_MODEL;
  const fallbackModel = (process.env.GEMINI_MODEL_FALLBACK || '').trim() || DEFAULT_FALLBACK_MODEL;
  const primarySupportsLowThinking = supportsLowThinking(primaryModel);
  const fallbackSupportsLowThinking = supportsLowThinking(fallbackModel);

  const now = Date.now();
  const isPrimaryNotFound = now - lastPrimaryNotFoundAt < PRIMARY_NOT_FOUND_COOLDOWN_MS;
  const isPrimaryCoolingDown = now - lastPrimaryOverloadAt < PRIMARY_OVERLOAD_COOLDOWN_MS;

  const attempts: {model: string; delayBeforeMs: number; lowThinking: boolean}[] =
    isPrimaryNotFound && fallbackModel !== primaryModel
      ? [
          {model: fallbackModel, delayBeforeMs: 0, lowThinking: fallbackSupportsLowThinking},
          {model: fallbackModel, delayBeforeMs: 700, lowThinking: fallbackSupportsLowThinking},
        ]
      : isPrimaryCoolingDown
        ? [
            {model: fallbackModel, delayBeforeMs: 0, lowThinking: fallbackSupportsLowThinking},
            {model: primaryModel, delayBeforeMs: 500, lowThinking: primarySupportsLowThinking},
            {model: fallbackModel, delayBeforeMs: 1200, lowThinking: fallbackSupportsLowThinking},
          ]
        : [
            {model: primaryModel, delayBeforeMs: 0, lowThinking: primarySupportsLowThinking},
            {model: fallbackModel, delayBeforeMs: 500, lowThinking: fallbackSupportsLowThinking},
            {model: primaryModel, delayBeforeMs: 1200, lowThinking: primarySupportsLowThinking},
          ];

  const rateLimitedModels = new Set<string>();
  let lastError: unknown;
  let lastRateLimitError: unknown;
  for (let i = 0; i < attempts.length; i++) {
    const {model, delayBeforeMs, lowThinking} = attempts[i];
    if (rateLimitedModels.has(model)) {
      continue;
    }
    if (delayBeforeMs > 0) {
      await wait(delayBeforeMs);
    }
    try {
      const nextConfig = lowThinking
        ? {
            ...(request.config ?? {}),
            thinkingConfig: {thinkingLevel: ThinkingLevel.LOW},
          }
        : request.config;

      return await ai.models.generateContent({
        ...request,
        config: nextConfig,
        model,
      });
    } catch (err) {
      lastError = err;
      const info = extractGeminiErrorInfo(err);
      if (model === primaryModel && info.httpStatus === 404) {
        lastPrimaryNotFoundAt = Date.now();
      }
      if (info.httpStatus === 429) {
        rateLimitedModels.add(model);
        lastRateLimitError = err;
        if (model === primaryModel) {
          lastPrimaryOverloadAt = Date.now();
        }
        // If every configured model has already returned 429, stop immediately to protect quota
        if (rateLimitedModels.has(primaryModel) && rateLimitedModels.has(fallbackModel)) {
          throw err;
        }
      } else if (model === primaryModel && info.isOverloaded) {
        lastPrimaryOverloadAt = Date.now();
      }
      const canFallbackOnNotFound =
        info.httpStatus === 404 && model === primaryModel && fallbackModel !== primaryModel;
      if (!info.isTransient && !canFallbackOnNotFound) {
        throw err;
      }
    }
  }
  throw lastRateLimitError ?? lastError;
}

interface RawAIDiagramPayload {
  diagramType?: string;
  barsData?: {title: string; items: {label: string; value: number; unit: string}[]};
  numberLineData?: {
    title: string;
    min: number;
    max: number;
    step: number;
    markers: {value: number; label: string}[];
    caption: string;
  };
  gridCoordsData?: {
    startX: number;
    startY: number;
    dx: number;
    dy: number;
    caption: string;
  };
  lShapeData?: {
    outerW: number;
    outerH: number;
    cutW: number;
    cutH: number;
    unit: string;
    label: string;
  };
  scoreRulesData?: {
    title: string;
    rules: {label: string; points: string; summary: string}[];
    footer: string;
  };
  flowInverseData?: {
    startLabel: string;
    operationLabel: string;
    endLabel: string;
    caption: string;
  };
  colorItemsData?: {
    title: string;
    colors: {name: string; hex: string}[];
    caption: string;
  };
  stepTargetData?: {
    bigValue: string;
    subLabel: string;
    options: string[];
    caption: string;
  };
  ledFramesData?: {
    frames: number[];
    caption: string;
  };
  numberBoxesData?: {
    title: string;
    boxes: {label: string; value: string}[];
    caption: string;
  };
  doubleEntryTableData?: {
    title: string;
    cornerLabel: string;
    colHeaders: string[];
    rowHeaders: string[];
    cells: string[][];
    caption: string;
  };
  polyaSchemeData?: {
    title: string;
    understand: string;
    plan: string;
    execute: string;
    verify: string;
    caption: string;
  };
  vennData?: {
    title: string;
    leftLabel: string;
    rightLabel: string;
    leftOnly: string;
    both: string;
    rightOnly: string;
    outside?: string;
    caption: string;
  };
  treeDiagramData?: {
    title: string;
    rootLabel: string;
    branches: {label: string; children: string[]}[];
    caption: string;
  };
  balanceScaleData?: {
    title: string;
    leftPan: string;
    rightPan: string;
    status: 'balanced' | 'left-heavier' | 'right-heavier';
    caption: string;
  };
}

const DIAGRAM_SCHEMA_PROPERTIES = {
  diagramType: {
    type: Type.STRING,
    enum: [
      'bars',
      'number-line',
      'double-entry-table',
      'polya-scheme',
      'venn',
      'tree-diagram',
      'balance-scale',
      'grid-coords',
      'l-shape',
      'score-rules',
      'flow-inverse',
      'color-items',
      'step-target',
      'led-frames',
      'number-boxes',
    ],
  },
  barsData: {
    type: Type.OBJECT,
    properties: {
      title: {type: Type.STRING},
      items: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            label: {type: Type.STRING},
            value: {type: Type.NUMBER},
            unit: {type: Type.STRING},
          },
          required: ['label', 'value', 'unit'],
        },
      },
    },
    required: ['title', 'items'],
  },
  numberLineData: {
    type: Type.OBJECT,
    properties: {
      title: {type: Type.STRING},
      min: {type: Type.NUMBER},
      max: {type: Type.NUMBER},
      step: {type: Type.NUMBER},
      markers: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            value: {type: Type.NUMBER},
            label: {type: Type.STRING},
          },
          required: ['value', 'label'],
        },
      },
      caption: {type: Type.STRING},
    },
    required: ['title', 'min', 'max', 'step', 'markers', 'caption'],
  },
  gridCoordsData: {
    type: Type.OBJECT,
    properties: {
      startX: {type: Type.INTEGER},
      startY: {type: Type.INTEGER},
      dx: {type: Type.INTEGER},
      dy: {type: Type.INTEGER},
      caption: {type: Type.STRING},
    },
    required: ['startX', 'startY', 'dx', 'dy', 'caption'],
  },
  lShapeData: {
    type: Type.OBJECT,
    properties: {
      outerW: {type: Type.NUMBER},
      outerH: {type: Type.NUMBER},
      cutW: {type: Type.NUMBER},
      cutH: {type: Type.NUMBER},
      unit: {type: Type.STRING},
      label: {type: Type.STRING},
    },
    required: ['outerW', 'outerH', 'cutW', 'cutH', 'unit', 'label'],
  },
  scoreRulesData: {
    type: Type.OBJECT,
    properties: {
      title: {type: Type.STRING},
      rules: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            label: {type: Type.STRING},
            points: {type: Type.STRING},
            summary: {type: Type.STRING},
          },
          required: ['label', 'points', 'summary'],
        },
      },
      footer: {type: Type.STRING},
    },
    required: ['title', 'rules', 'footer'],
  },
  flowInverseData: {
    type: Type.OBJECT,
    properties: {
      startLabel: {type: Type.STRING},
      operationLabel: {type: Type.STRING},
      endLabel: {type: Type.STRING},
      caption: {type: Type.STRING},
    },
    required: ['startLabel', 'operationLabel', 'endLabel', 'caption'],
  },
  colorItemsData: {
    type: Type.OBJECT,
    properties: {
      title: {type: Type.STRING},
      colors: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            name: {type: Type.STRING},
            hex: {type: Type.STRING},
          },
          required: ['name', 'hex'],
        },
      },
      caption: {type: Type.STRING},
    },
    required: ['title', 'colors', 'caption'],
  },
  stepTargetData: {
    type: Type.OBJECT,
    properties: {
      bigValue: {type: Type.STRING},
      subLabel: {type: Type.STRING},
      options: {
        type: Type.ARRAY,
        items: {type: Type.STRING},
      },
      caption: {type: Type.STRING},
    },
    required: ['bigValue', 'subLabel', 'options', 'caption'],
  },
  ledFramesData: {
    type: Type.OBJECT,
    properties: {
      frames: {
        type: Type.ARRAY,
        items: {type: Type.INTEGER},
      },
      caption: {type: Type.STRING},
    },
    required: ['frames', 'caption'],
  },
  numberBoxesData: {
    type: Type.OBJECT,
    properties: {
      title: {type: Type.STRING},
      boxes: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            label: {type: Type.STRING},
            value: {type: Type.STRING},
          },
          required: ['label', 'value'],
        },
      },
      caption: {type: Type.STRING},
    },
    required: ['title', 'boxes', 'caption'],
  },
  doubleEntryTableData: {
    type: Type.OBJECT,
    properties: {
      title: {type: Type.STRING},
      cornerLabel: {type: Type.STRING},
      colHeaders: {
        type: Type.ARRAY,
        items: {type: Type.STRING},
      },
      rowHeaders: {
        type: Type.ARRAY,
        items: {type: Type.STRING},
      },
      cells: {
        type: Type.ARRAY,
        items: {
          type: Type.ARRAY,
          items: {type: Type.STRING},
        },
      },
      caption: {type: Type.STRING},
    },
    required: ['title', 'cornerLabel', 'colHeaders', 'rowHeaders', 'cells', 'caption'],
  },
  polyaSchemeData: {
    type: Type.OBJECT,
    properties: {
      title: {type: Type.STRING},
      understand: {type: Type.STRING},
      plan: {type: Type.STRING},
      execute: {type: Type.STRING},
      verify: {type: Type.STRING},
      caption: {type: Type.STRING},
    },
    required: ['title', 'understand', 'plan', 'execute', 'verify', 'caption'],
  },
  vennData: {
    type: Type.OBJECT,
    properties: {
      title: {type: Type.STRING},
      leftLabel: {type: Type.STRING},
      rightLabel: {type: Type.STRING},
      leftOnly: {type: Type.STRING},
      both: {type: Type.STRING},
      rightOnly: {type: Type.STRING},
      outside: {type: Type.STRING},
      caption: {type: Type.STRING},
    },
    required: ['title', 'leftLabel', 'rightLabel', 'leftOnly', 'both', 'rightOnly', 'caption'],
  },
  treeDiagramData: {
    type: Type.OBJECT,
    properties: {
      title: {type: Type.STRING},
      rootLabel: {type: Type.STRING},
      branches: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            label: {type: Type.STRING},
            children: {
              type: Type.ARRAY,
              items: {type: Type.STRING},
            },
          },
          required: ['label', 'children'],
        },
      },
      caption: {type: Type.STRING},
    },
    required: ['title', 'rootLabel', 'branches', 'caption'],
  },
  balanceScaleData: {
    type: Type.OBJECT,
    properties: {
      title: {type: Type.STRING},
      leftPan: {type: Type.STRING},
      rightPan: {type: Type.STRING},
      status: {type: Type.STRING, enum: ['balanced', 'left-heavier', 'right-heavier']},
      caption: {type: Type.STRING},
    },
    required: ['title', 'leftPan', 'rightPan', 'status', 'caption'],
  },
};

const DIAGRAM_DATA_KEY_BY_TYPE: Record<string, keyof typeof DIAGRAM_SCHEMA_PROPERTIES> = {
  bars: 'barsData',
  'number-line': 'numberLineData',
  'double-entry-table': 'doubleEntryTableData',
  'polya-scheme': 'polyaSchemeData',
  venn: 'vennData',
  'tree-diagram': 'treeDiagramData',
  'balance-scale': 'balanceScaleData',
  'grid-coords': 'gridCoordsData',
  'l-shape': 'lShapeData',
  'score-rules': 'scoreRulesData',
  'flow-inverse': 'flowInverseData',
  'color-items': 'colorItemsData',
  'step-target': 'stepTargetData',
  'led-frames': 'ledFramesData',
  'number-boxes': 'numberBoxesData',
};

function buildDiagramSchema(preferredDiagramType?: string) {
  if (preferredDiagramType === 'none') {
    return null;
  }
  const dataKey =
    preferredDiagramType && preferredDiagramType !== '__AUTO__'
      ? DIAGRAM_DATA_KEY_BY_TYPE[preferredDiagramType]
      : undefined;
  if (preferredDiagramType && dataKey) {
    return {
      type: Type.OBJECT,
      properties: {
        diagramType: {
          type: Type.STRING,
          enum: [preferredDiagramType],
        },
        [dataKey]: DIAGRAM_SCHEMA_PROPERTIES[dataKey],
      },
      required: ['diagramType', dataKey],
    };
  }
  return {
    type: Type.OBJECT,
    properties: DIAGRAM_SCHEMA_PROPERTIES,
    required: ['diagramType'],
  };
}

function extractStatementDiagramFallback(
  statement: string | undefined,
  topicName: string,
): Record<string, unknown> {
  const clean = (statement || '').replace(/\s+/g, ' ').trim();
  const matches: {label: string; value: number; unit: string; rawValue: string}[] = [];
  const regex =
    /([A-Za-zÀ-ÿ][A-Za-zÀ-ÿ0-9'’\- ]{1,24})?\s*\b(\d+(?:[.,]\d+)?)\s*(%|€|euros?|m²|m2|cm|km|m|kg|g|l|litres?|minuts?|min|hores?|h|punts?|alumnes?|persones?|dies?|entrades?|vots?)?\b/gi;

  let m: RegExpExecArray | null;
  while ((m = regex.exec(clean)) !== null && matches.length < 4) {
    const num = Number(m[2].replace(',', '.'));
    if (!Number.isFinite(num)) continue;
    const rawUnit = (m[3] || '').trim();
    const rawPrefix = (m[1] || '').trim().split(/\s+/).slice(-2).join(' ');
    const label = rawPrefix && rawPrefix.length >= 2 ? rawPrefix : `Dada ${matches.length + 1}`;
    const rawValue = rawUnit ? `${m[2]} ${rawUnit}` : m[2];
    matches.push({label, value: num, unit: rawUnit, rawValue});
  }

  if (matches.length >= 2 && matches.every((x) => x.value > 0 && x.value <= 100000)) {
    const sameOrSimpleUnits = new Set(matches.map((x) => x.unit.toLowerCase())).size <= 2;
    if (sameOrSimpleUnits) {
      return {
        type: 'bars',
        title: `Dades de l’enunciat · ${topicName}`,
        items: matches.slice(0, 4).map((x, idx) => ({
          label: x.label || `Dada ${idx + 1}`,
          value: x.value,
          unit: x.unit,
        })),
      };
    }
  }

  if (matches.length >= 1) {
    return {
      type: 'number-boxes',
      title: `Dades del problema · ${topicName}`,
      boxes: matches.slice(0, 3).map((x, idx) => ({
        label: x.label || `Dada ${idx + 1}`,
        value: x.rawValue,
      })),
      caption: 'Organitza aquestes dades de l’enunciat abans de calcular',
    };
  }

  return {
    type: 'number-boxes',
    title: `Esquema · ${topicName}`,
    boxes: [
      {label: 'Dades conegudes', value: 'Subratlla els nombres'},
      {label: 'Relació', value: 'Connecta les magnituds'},
      {label: 'Incògnita', value: '?'},
    ],
    caption: 'Identifica les dades i la pregunta abans de resoldre',
  };
}

function tryBuildDiagramByType(
  kind: string | undefined,
  parsed: RawAIDiagramPayload,
  topicName: string,
): Record<string, unknown> | null {
  switch (kind) {
    case 'bars':
      if (parsed.barsData && Array.isArray(parsed.barsData.items) && parsed.barsData.items.length > 0) {
        return {
          type: 'bars',
          title: parsed.barsData.title || topicName,
          items: parsed.barsData.items.slice(0, 4).map((it) => ({
            label: String(it.label || 'Dada'),
            value: Number.isFinite(Number(it.value)) ? Number(it.value) : 10,
            unit: String(it.unit || ''),
          })),
        };
      }
      return null;
    case 'number-line':
      if (parsed.numberLineData) {
        const min = Number.isFinite(Number(parsed.numberLineData.min))
          ? Number(parsed.numberLineData.min)
          : 0;
        const rawMax = Number.isFinite(Number(parsed.numberLineData.max))
          ? Number(parsed.numberLineData.max)
          : min + 10;
        const max = rawMax > min ? rawMax : min + 10;
        const step =
          Number.isFinite(Number(parsed.numberLineData.step)) &&
          Number(parsed.numberLineData.step) > 0
            ? Number(parsed.numberLineData.step)
            : Number(((max - min) / 5).toFixed(2));
        return {
          type: 'number-line',
          title: parsed.numberLineData.title || `Recta numèrica · ${topicName}`,
          min,
          max,
          step,
          markers: Array.isArray(parsed.numberLineData.markers)
            ? parsed.numberLineData.markers.slice(0, 4).map((m) => ({
                value: Number.isFinite(Number(m.value)) ? Number(m.value) : min,
                label: String(m.label || '?'),
              }))
            : [],
          caption: parsed.numberLineData.caption || '',
        };
      }
      return null;
    case 'grid-coords':
      if (parsed.gridCoordsData) {
        const clampCoord = (v: number) => Math.max(-5, Math.min(5, Math.round(v) || 0));
        return {
          type: 'grid-coords',
          startX: clampCoord(parsed.gridCoordsData.startX),
          startY: clampCoord(parsed.gridCoordsData.startY),
          dx: Math.round(Number(parsed.gridCoordsData.dx) || 0),
          dy: Math.round(Number(parsed.gridCoordsData.dy) || 0),
          caption: parsed.gridCoordsData.caption || 'Situa el punt i segueix el desplaçament',
        };
      }
      return null;
    case 'l-shape':
      if (parsed.lShapeData) {
        const outerW = Math.max(3, Math.min(20, Number(parsed.lShapeData.outerW) || 6));
        const outerH = Math.max(3, Math.min(20, Number(parsed.lShapeData.outerH) || 4));
        const cutW = Math.max(1, Math.min(outerW - 1, Number(parsed.lShapeData.cutW) || 2));
        const cutH = Math.max(1, Math.min(outerH - 1, Number(parsed.lShapeData.cutH) || 2));
        return {
          type: 'l-shape',
          outerW,
          outerH,
          cutW,
          cutH,
          unit: parsed.lShapeData.unit || 'm',
          label: parsed.lShapeData.label || 'Figura composta',
        };
      }
      return null;
    case 'score-rules':
      if (
        parsed.scoreRulesData &&
        Array.isArray(parsed.scoreRulesData.rules) &&
        parsed.scoreRulesData.rules.length > 0
      ) {
        return {
          type: 'score-rules',
          title: parsed.scoreRulesData.title || 'Regles del repte',
          rules: parsed.scoreRulesData.rules.slice(0, 3),
          footer: parsed.scoreRulesData.footer || '',
        };
      }
      return null;
    case 'flow-inverse':
      if (parsed.flowInverseData) {
        return {
          type: 'flow-inverse',
          startLabel: parsed.flowInverseData.startLabel || 'INICI: ?',
          operationLabel: parsed.flowInverseData.operationLabel || 'Operació',
          endLabel: parsed.flowInverseData.endLabel || 'FINAL',
          caption: parsed.flowInverseData.caption || '',
        };
      }
      return null;
    case 'color-items':
      if (
        parsed.colorItemsData &&
        Array.isArray(parsed.colorItemsData.colors) &&
        parsed.colorItemsData.colors.length > 0
      ) {
        return {
          type: 'color-items',
          title: parsed.colorItemsData.title || 'Elements per color',
          colors: parsed.colorItemsData.colors.slice(0, 4).map((c) => ({
            name: c.name || 'Color',
            hex: /^#[0-9a-fA-F]{6}$/.test(c.hex || '') ? c.hex : '#0284C7',
          })),
          caption: parsed.colorItemsData.caption || '',
        };
      }
      return null;
    case 'step-target':
      if (parsed.stepTargetData) {
        return {
          type: 'step-target',
          bigValue: parsed.stepTargetData.bigValue || '?',
          subLabel: parsed.stepTargetData.subLabel || '',
          options: Array.isArray(parsed.stepTargetData.options)
            ? parsed.stepTargetData.options.slice(0, 4)
            : [],
          caption: parsed.stepTargetData.caption || '',
        };
      }
      return null;
    case 'led-frames':
      if (
        parsed.ledFramesData &&
        Array.isArray(parsed.ledFramesData.frames) &&
        parsed.ledFramesData.frames.length > 0
      ) {
        return {
          type: 'led-frames',
          frames: parsed.ledFramesData.frames
            .slice(0, 4)
            .map((n) => Math.max(2, Math.min(8, Math.round(Number(n) || 3)))),
          caption: parsed.ledFramesData.caption || '',
        };
      }
      return null;
    case 'number-boxes':
      if (
        parsed.numberBoxesData &&
        Array.isArray(parsed.numberBoxesData.boxes) &&
        parsed.numberBoxesData.boxes.length > 0
      ) {
        return {
          type: 'number-boxes',
          title: parsed.numberBoxesData.title || `Dades clau · ${topicName}`,
          boxes: parsed.numberBoxesData.boxes.slice(0, 4),
          caption: parsed.numberBoxesData.caption || '',
        };
      }
      return null;
    case 'double-entry-table':
      if (
        parsed.doubleEntryTableData &&
        Array.isArray(parsed.doubleEntryTableData.colHeaders) &&
        parsed.doubleEntryTableData.colHeaders.length > 0 &&
        Array.isArray(parsed.doubleEntryTableData.rowHeaders) &&
        parsed.doubleEntryTableData.rowHeaders.length > 0
      ) {
        const colHeaders = parsed.doubleEntryTableData.colHeaders.slice(0, 4).map(String);
        const rowHeaders = parsed.doubleEntryTableData.rowHeaders.slice(0, 4).map(String);
        const rawCells = Array.isArray(parsed.doubleEntryTableData.cells)
          ? parsed.doubleEntryTableData.cells
          : [];
        const cells = rowHeaders.map((_, rIdx) => {
          const row = Array.isArray(rawCells[rIdx]) ? rawCells[rIdx] : [];
          return colHeaders.map((__, cIdx) => String(row[cIdx] ?? '?'));
        });
        return {
          type: 'double-entry-table',
          title: parsed.doubleEntryTableData.title || `Taula de doble entrada · ${topicName}`,
          cornerLabel: parsed.doubleEntryTableData.cornerLabel || 'Concepte',
          colHeaders,
          rowHeaders,
          cells,
          caption: parsed.doubleEntryTableData.caption || '',
        };
      }
      return null;
    case 'polya-scheme':
      if (parsed.polyaSchemeData) {
        return {
          type: 'polya-scheme',
          title: parsed.polyaSchemeData.title || `Esquema de Pólya · ${topicName}`,
          understand:
            parsed.polyaSchemeData.understand || 'Identifica les dades i què et demana el repte.',
          plan: parsed.polyaSchemeData.plan || 'Selecciona l’estratègia per relacionar les dades.',
          execute: parsed.polyaSchemeData.execute || 'Resol pas a pas anotant els càlculs.',
          verify: parsed.polyaSchemeData.verify || 'Comprova la coherència i les unitats del resultat.',
          caption: parsed.polyaSchemeData.caption || '',
        };
      }
      return null;
    case 'venn':
      if (parsed.vennData) {
        return {
          type: 'venn',
          title: parsed.vennData.title || `Diagrama de Venn · ${topicName}`,
          leftLabel: parsed.vennData.leftLabel || 'Conjunt A',
          rightLabel: parsed.vennData.rightLabel || 'Conjunt B',
          leftOnly: parsed.vennData.leftOnly || '?',
          both: parsed.vennData.both || '?',
          rightOnly: parsed.vennData.rightOnly || '?',
          outside: parsed.vennData.outside || '',
          caption: parsed.vennData.caption || '',
        };
      }
      return null;
    case 'tree-diagram':
      if (
        parsed.treeDiagramData &&
        Array.isArray(parsed.treeDiagramData.branches) &&
        parsed.treeDiagramData.branches.length > 0
      ) {
        return {
          type: 'tree-diagram',
          title: parsed.treeDiagramData.title || `Diagrama d’arbre · ${topicName}`,
          rootLabel: parsed.treeDiagramData.rootLabel || 'Inici',
          branches: parsed.treeDiagramData.branches.slice(0, 3).map((b) => ({
            label: String(b.label || 'Branca'),
            children: Array.isArray(b.children) ? b.children.slice(0, 4).map(String) : [],
          })),
          caption: parsed.treeDiagramData.caption || '',
        };
      }
      return null;
    case 'balance-scale':
      if (parsed.balanceScaleData) {
        const status =
          parsed.balanceScaleData.status === 'left-heavier' ||
          parsed.balanceScaleData.status === 'right-heavier'
            ? parsed.balanceScaleData.status
            : 'balanced';
        return {
          type: 'balance-scale',
          title: parsed.balanceScaleData.title || `Balança · ${topicName}`,
          leftPan: parsed.balanceScaleData.leftPan || '?',
          rightPan: parsed.balanceScaleData.rightPan || '?',
          status,
          caption: parsed.balanceScaleData.caption || '',
        };
      }
      return null;
    default:
      return null;
  }
}

function normalizeDiagramFromAI(
  parsed: RawAIDiagramPayload | undefined,
  topicName: string,
  _strategyName: string,
  statement?: string,
  preferredDiagramType?: string,
): Record<string, unknown> {
  if (preferredDiagramType === 'none') {
    return {type: 'none'};
  }

  if (parsed) {
    if (preferredDiagramType && preferredDiagramType !== '__AUTO__') {
      const preferred = tryBuildDiagramByType(preferredDiagramType, parsed, topicName);
      if (preferred) return preferred;
    }

    const primary = tryBuildDiagramByType(parsed.diagramType, parsed, topicName);
    if (primary) return primary;

    // Rescue any populated diagram subobject even if diagramType mismatched
    const candidateOrder = [
      'bars',
      'number-line',
      'double-entry-table',
      'polya-scheme',
      'venn',
      'tree-diagram',
      'balance-scale',
      'l-shape',
      'grid-coords',
      'flow-inverse',
      'score-rules',
      'led-frames',
      'color-items',
      'step-target',
      'number-boxes',
    ];
    for (const candidate of candidateOrder) {
      const rescued = tryBuildDiagramByType(candidate, parsed, topicName);
      if (rescued) return rescued;
    }
  }

  return extractStatementDiagramFallback(statement, topicName);
}

const PREFERRED_DIAGRAM_INSTRUCTIONS: Record<string, string> = {
  'number-line':
    'Dissenya l’enunciat perquè situar, ordenar o fer salts sobre una RECTA NUMÈRICA sigui fonamental (p. ex. temperatures, altituds, enters positius/negatius, decimals, fraccions o marques de temps). Fixa "diagramType": "number-line" i omple OBLIGATÒRIAMENT "numberLineData" amb min, max, step i markers coherents.',
  bars:
    'Dissenya l’enunciat al voltant de comparar 3 o 4 quantitats, vots, puntuacions, litres, euros o percentatges entre categories perquè el GRÀFIC DE BARRES ajudi a interpretar el repte. Fixa "diagramType": "bars" i omple OBLIGATÒRIAMENT "barsData".',
  'double-entry-table':
    'Dissenya l’enunciat perquè calgui organitzar o creuar dues dimensions (p. ex. grups vs activitats, dies vs consums, categories vs tarifes/totals) amb algunes caselles conegudes i una o dues amb "?" per deduir. Fixa "diagramType": "double-entry-table" i omple OBLIGATÒRIAMENT "doubleEntryTableData" (colHeaders, rowHeaders i matriu cells exactament coherent).',
  'polya-scheme':
    'Dissenya un enunciat ric de diversos passos que convidi a seguir explícitament les 4 fases de Pólya (Comprendre, Planificar, Executar i Comprovar). Fixa "diagramType": "polya-scheme" i omple OBLIGATÒRIAMENT "polyaSchemeData" amb pistes orientatives per a cada fase sense revelar mai la resposta final.',
  venn:
    'Dissenya l’enunciat sobre dos grups o propietats que se solapen (p. ex. alumnat amb dues aficions, múltiples comuns o enquestes) amb dades per a la intersecció o cada zona. Fixa "diagramType": "venn" i omple OBLIGATÒRIAMENT "vennData" amb una incògnita "?" clara.',
  'tree-diagram':
    'Dissenya l’enunciat sobre combinacions seqüencials, menús, rutes o partides ramificades perquè un DIAGRAMA D’ARBRE en faciliti el recompte. Fixa "diagramType": "tree-diagram" i omple OBLIGATÒRIAMENT "treeDiagramData".',
  'balance-scale':
    'Dissenya l’enunciat al voltant d’una equivalència, massa o equació senzilla d’equilibri (p. ex. objectes idèntics i pesos coneguts en dos plats). Fixa "diagramType": "balance-scale" i omple OBLIGATÒRIAMENT "balanceScaleData".',
  'grid-coords':
    'Dissenya l’enunciat com un recorregut, mapa o ubicació en un eix de coordenades cartesianes amb valors enters entre -5 i 5. Fixa "diagramType": "grid-coords" i omple OBLIGATÒRIAMENT "gridCoordsData".',
  'l-shape':
    'Dissenya un enunciat geomètric sobre un espai, pista, parcel·la o cartell en forma de L (per descompondre o restar rectangles en càlculs d’àrea o perímetre). Fixa "diagramType": "l-shape" i omple OBLIGATÒRIAMENT "lShapeData".',
  'flow-inverse':
    'Dissenya l’enunciat amb un valor inicial desconegut ("?") al qual s’apliquen operacions o percentatges fins a un resultat final conegut, convidant a anar enrere. Fixa "diagramType": "flow-inverse" i omple OBLIGATÒRIAMENT "flowInverseData".',
  'score-rules':
    'Dissenya l’enunciat al voltant de regles de puntuació, bonificacions/penalitzacions o tarifes per traduir a una expressió matemàtica. Fixa "diagramType": "score-rules" i omple OBLIGATÒRIAMENT "scoreRulesData".',
  'led-frames':
    'Dissenya un enunciat de creixement per fases o regularitats geomètriques (marcs de píxels LED o rajoles quadrades). Fixa "diagramType": "led-frames" i omple OBLIGATÒRIAMENT "ledFramesData".',
  'color-items':
    'Dissenya un enunciat de lògica, combinatòria o pitjor cas amb elements diferenciats per colors. Fixa "diagramType": "color-items" i omple OBLIGATÒRIAMENT "colorItemsData".',
  'step-target':
    'Dissenya un enunciat d’estimació, ordre de magnitud o conversió de mesures amb opcions plausibles per descartar. Fixa "diagramType": "step-target" i omple OBLIGATÒRIAMENT "stepTargetData".',
  'number-boxes':
    'Dissenya un enunciat amb 2–4 dades numèriques clau i una incògnita clara resumides en targetes de dades. Fixa "diagramType": "number-boxes" i omple OBLIGATÒRIAMENT "numberBoxesData".',
};

function formatPreferredDiagramRule(preferredDiagramType?: string): string {
  if (!preferredDiagramType || preferredDiagramType === '__AUTO__') {
    return '';
  }
  if (preferredDiagramType === 'none') {
    return '- ESQUEMA VISUAL: El docent ha triat "sense esquema visual (només text)". Redacta un enunciat completament autosuficient que no depengui de cap suport gràfic.';
  }
  const detail =
    PREFERRED_DIAGRAM_INSTRUCTIONS[preferredDiagramType] ||
    `Adapta la història i les dades de l’enunciat perquè encaixin naturalment amb "${preferredDiagramType}", fixa "diagramType": "${preferredDiagramType}" i omple OBLIGATÒRIAMENT el seu subobjecte.`;
  return `- ESQUEMA VISUAL TRIAT PEL DOCENT (OBLIGATORI ADAPTAR-HI L'ENUNCIAT): ${detail}`;
}

const STATEMENT_TONE_INSTRUCTIONS: Record<string, {label: string; instruction: string}> = {
  equilibrat: {
    label: 'Equilibrat (didàctic i proper)',
    instruction:
      'Redacta amb un to natural, clar i motivador adaptat a l’edat del curs de Primària seleccionat, equilibrant un context proper amb dades ben visibles.',
  },
  narratiu: {
    label: 'Narratiu (història immersiva)',
    instruction:
      'Escriu l’enunciat com una petita escena quotidiana amb protagonistes amb nom propi i fil narratiu viu, assegurant que totes les dades numèriques quedin clares i sense ambigüitats.',
  },
  directe: {
    label: 'Directe (concís i al gra)',
    instruction:
      'Redacta de manera breu, precisa i sense ornaments superflus: situa el context en mitja frase, presenta les dades de forma nítida i formula la pregunta final de seguida.',
  },
  misteri: {
    label: 'Misteri (enigma i investigació)',
    instruction:
      'Planteja la situació com un petit enigma o cas per desxifrar (pistes, codi perdut, registre incomplet o pregunta d’investigació), generant intriga tot mantenint intactes la base matemàtica i totes les dades necessàries.',
  },
  desafiament: {
    label: 'Desafiament (repte i superació)',
    instruction:
      'Dona a l’enunciat un to engrescador de repte d’enginy o missió superable (convidant a pensar amb rigor, comprovar i explicar el perquè) sense canviar les xifres ni l’estratègia matemàtica.',
  },
};

function formatStatementToneRule(statementTone?: string): string {
  const key = (statementTone || 'equilibrat').trim();
  const entry = STATEMENT_TONE_INSTRUCTIONS[key];
  if (!entry) {
    return `- TO DE L'ENUNCIAT: Redacta amb estil "${key}", mantenint intactes la base matemàtica, la dificultat i l'estratègia.`;
  }
  return `- TO DE L'ENUNCIAT TRIAT PEL DOCENT (${entry.label}): ${entry.instruction} Adapta únicament la veu i l'estil redaccional conservant íntegrament les condicions matemàtiques, les xifres completes, el nivell de dificultat i l'estratègia heurística.`;
}

const DIAGRAM_GUIDE_TEXT = `
Guia d'elecció del "diagramType" i COHERÈNCIA ESTRICTA amb l'enunciat:
- L'esquema visual HA de representar directament les dades, xifres, noms, mesures o relacions reals de l'enunciat (PROHIBIT inventar números diferents o caixes genèriques com "Contingut" o "Analitza les dades").
- Tria UN sol "diagramType" adient i omple OBLIGATÒRIAMENT el seu subobjecte:
  - "bars": comparar quantitats, vots, fraccions, percentatges o dades agrupades de l'enunciat (omple "barsData" amb títol i ítems reals).
  - "number-line": nombres enters (positius/negatius), temperatures, altures, salts, decimals, fraccions o múltiples de l'enunciat (omple "numberLineData").
  - "double-entry-table": taula de doble entrada que creua dues variables (files × columnes) amb dades reals i alguna incògnita "?" per organitzar o deduir (omple "doubleEntryTableData").
  - "polya-scheme": esquema estructurat de les 4 fases de Pólya (Comprendre, Planificar, Executar, Comprovar) adaptat al repte sense revelar la solució (omple "polyaSchemeData").
  - "venn": diagrama de Venn de 2 conjunts que se solapen per classificar, comptar interseccions o multiples comuns (omple "vennData").
  - "tree-diagram": diagrama d'arbre ramificat per visualitzar combinacions i opcions pas a pas (omple "treeDiagramData").
  - "balance-scale": balança d'equilibri per representar igualtats, equacions inicials o comparacions de pesos (omple "balanceScaleData").
  - "grid-coords": coordenades cartesianes i desplaçaments al pla (omple "gridCoordsData", valors entre -5 i 5).
  - "l-shape": geometria, perímetres i àrees de figures rectangulars compostes (omple "lShapeData" amb les mides de l'enunciat).
  - "led-frames": patrons de creixement, regularitats o quadrats/potències (omple "ledFramesData").
  - "flow-inverse": descomptes, passos cap enrere o operacions inverses amb el valor inicial "?" i el resultat final (omple "flowInverseData").
  - "score-rules": puntuacions amb operacions combinades o tarifes/regles de punts de l'enunciat (omple "scoreRulesData").
  - "color-items": lògica, combinatòria o principi del colomar (omple "colorItemsData").
  - "step-target": estimacions d'ordre de magnitud i canvis de mesura (omple "stepTargetData").
  - "number-boxes": resumir les dades numèriques clau i la incògnita de l'enunciat (omple "numberBoxesData" amb les xifres reals del problema, sense revelar la solució).
`;

app.post('/api/gemini/generate-statement', async (req, res) => {
  const apiKey = resolveGeminiApiKey(req);
  if (!apiKey) {
    res.status(503).json({
      error: MISSING_API_KEY_MESSAGE,
      code: 'AI_UNAVAILABLE',
    });
    return;
  }

  try {
    const {
      strategyId,
      strategyName,
      topicId,
      topicName,
      level,
      difficulty,
      customSetting,
      theme2026,
      polinyaContext,
      teenTheme,
      customConditions,
      preferredDiagramType,
      statementTone,
      avoidTitles = [],
      previousStatement,
    } = req.body as {
      strategyId: number;
      strategyName: string;
      topicId: string;
      topicName: string;
      level: string;
      difficulty?: number;
      customSetting?: string;
      theme2026?: string;
      polinyaContext?: string;
      teenTheme?: string;
      customConditions?: string;
      preferredDiagramType?: string;
      statementTone?: string;
      avoidTitles?: string[];
      previousStatement?: string;
    };

    const ai = createGenAIClient(apiKey);

    const gradeProfile = getGradeProfile(level);
    const topicDesc = TOPICS_CONTEXT[topicId] ?? topicName;
    const strategyDesc = STRATEGIES_CONTEXT[strategyId - 1] ?? strategyName;
    const chosenSetting = (customSetting ?? polinyaContext ?? '').trim();
    const settingRule = formatOptionalSettingRule(chosenSetting);
    const chosenTheme = pickTheme2026(gradeProfile.cycle, theme2026 ?? teenTheme);
    const diffSpec = getDifficultySpec(difficulty);
    const exclusionList = avoidTitles.slice(0, 30).join(' | ');
    const cleanConditions = customConditions?.trim();
    const diagramRule = formatPreferredDiagramRule(preferredDiagramType);
    const toneRule = formatStatementToneRule(statementTone);

    const prompt = `
Redacta un enunciat de problema matemàtic ORIGINAL i MOTIVADOR per al «Laboratori de Problemes · Primària» (${gradeProfile.label}, ${gradeProfile.cycleLabel}, ${gradeProfile.ageRange}), generant també la seva versió «Notice & Wonder» sense nombres i l'esquema visual ("diagram") coherent amb les dades exactes.

Paràmetres obligatoris:
- Curs i edat: ${gradeProfile.label} (${gradeProfile.cycleLabel}, ${gradeProfile.ageRange}).
  * Rang numèric rigorós del curs: ${gradeProfile.numericRange}
  * Complexitat lectora adequada a l'edat: ${gradeProfile.readingLevel}
- Tema / Contingut matemàtic: ${topicName} (${topicDesc}).
- Estratègia heurística principal: ${strategyDesc}.
- Dificultat objectiu (${diffSpec.label}):
  * Dades: ${diffSpec.dataComplexity}
  * Redacció: ${diffSpec.wordingComplexity}
- Temàtica d'interès actual (2026) per a aquesta edat: ${chosenTheme}
${settingRule}
${toneRule}
${cleanConditions ? `- Condicions addicionals del docent (OBLIGATORI respectar-les): ${cleanConditions}` : ''}
${diagramRule}
${exclusionList ? `- PROHIBIT repetir contextos o títols ja existents al banc: ${exclusionList}` : ''}
${previousStatement?.trim() ? `- PROHIBIT repetir la història o els números de l'enunciat anterior: "${previousStatement.trim().slice(0, 260)}"` : ''}
- Requisit didàctic (CESIRE / NRICH): Ha de ser un problema amb sentit que convidi a pensar amb l'estratègia indicada (mai un càlcul mecànic), amb totes les dades clares, una pregunta explícita amb "?" en català natural per a ${gradeProfile.ageRange} i sense revelar la solució.
- "numberlessStatement": reescriptura del mateix context SENSE cap nombre ni pregunta final (per iniciar la classe amb la rutina NCTM Notice & Wonder).
- Esquema visual ("diagram"):
${DIAGRAM_GUIDE_TEXT}
`;

    const response = await generateContentWithRetry(ai, {
      contents: prompt,
      config: {
        systemInstruction: `Ets un mestre especialista en didàctica de les matemàtiques a Educació Primària a Catalunya (CESIRE-CREAMAT, NRICH, YouCubed). Respon exclusivament en JSON vàlid en català per a ${gradeProfile.label} (${gradeProfile.ageRange}), respectant rigorosament els límits numèrics i lectors de l'edat.`,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            statement: {
              type: Type.STRING,
              description:
                'Enunciat complet del problema matemàtic adequat a l’edat, amb totes les dades i una pregunta final clara.',
            },
            numberlessStatement: {
              type: Type.STRING,
              description:
                'Versió Notice & Wonder del mateix enunciat sense cap nombre ni pregunta final.',
            },
            diagram: {
              type: Type.OBJECT,
              properties: DIAGRAM_SCHEMA_PROPERTIES,
              required: ['diagramType'],
            },
          },
          required: ['statement', 'numberlessStatement', 'diagram'],
        },
      },
    });

    const rawText = (response.text ?? '').trim();
    const parsed = safeParseJson<{
      statement: string;
      numberlessStatement?: string;
      diagram?: RawAIDiagramPayload;
    }>(rawText);
    const finalStatement = (parsed.statement || '').trim();
    res.json({
      statement: finalStatement,
      numberlessStatement: parsed.numberlessStatement?.trim() || undefined,
      diagram: normalizeDiagramFromAI(
        parsed.diagram,
        topicName,
        strategyName,
        finalStatement,
        preferredDiagramType,
      ),
    });
  } catch (err: unknown) {
    console.error('Error generant enunciat amb Gemini:', err);
    const info = extractGeminiErrorInfo(err);
    res.status(info.httpStatus).json({error: info.message});
  }
});

app.post('/api/gemini/suggest-problem', async (req, res) => {
  const apiKey = resolveGeminiApiKey(req);
  if (!apiKey) {
    res.status(503).json({
      error: MISSING_API_KEY_MESSAGE,
      code: 'AI_UNAVAILABLE',
    });
    return;
  }

  try {
    const {
      strategyId,
      strategyName,
      topicId,
      topicName,
      level,
      difficulty,
      customSetting,
      theme2026,
      polinyaContext,
      teenTheme,
      customConditions,
      preferredDiagramType,
      statementTone,
      avoidTitles = [],
      previousStatement,
    } = req.body as {
      strategyId: number;
      strategyName: string;
      topicId: string;
      topicName: string;
      level: string;
      difficulty?: number;
      customSetting?: string;
      theme2026?: string;
      polinyaContext?: string;
      teenTheme?: string;
      customConditions?: string;
      preferredDiagramType?: string;
      statementTone?: string;
      avoidTitles?: string[];
      previousStatement?: string;
    };

    const ai = createGenAIClient(apiKey);

    const gradeProfile = getGradeProfile(level);
    const topicDesc = TOPICS_CONTEXT[topicId] ?? topicName;
    const strategyDesc = STRATEGIES_CONTEXT[strategyId - 1] ?? strategyName;
    const chosenSetting = (customSetting ?? polinyaContext ?? '').trim();
    const settingRule = formatOptionalSettingRule(chosenSetting);
    const chosenTheme = pickTheme2026(gradeProfile.cycle, theme2026 ?? teenTheme);
    const diffSpec = getDifficultySpec(difficulty);
    const exclusionList = avoidTitles.slice(0, 30).join(' | ');
    const cleanConditions = customConditions?.trim();
    const diagramRule = formatPreferredDiagramRule(preferredDiagramType);
    const toneRule = formatStatementToneRule(statementTone);

    const prompt = `
Ets un especialista en didàctica de les matemàtiques d'Educació Primària a Catalunya (CESIRE-CREAMAT, NRICH Maths, YouCubed, Building Thinking Classrooms, Pólya, Decret 175/2022) preparant un repte TOTALMENT NOU I ORIGINAL per al «Laboratori de Problemes · Primària».

Dades sol·licitades:
- Curs i edat: ${gradeProfile.label} (${gradeProfile.cycleLabel}, ${gradeProfile.ageRange}).
  * Rang numèric OBLIGATORI del curs: ${gradeProfile.numericRange}
  * Redacció adequada a l'edat: ${gradeProfile.readingLevel}
  * Estratègies prioritàries del curs: ${gradeProfile.priorityStrategies}
- Nivell de dificultat seleccionat (${diffSpec.label}):
  * Complexitat de les dades: ${diffSpec.dataComplexity}
  * Complexitat de la redacció: ${diffSpec.wordingComplexity}
- Estratègia heurística principal: ${strategyDesc}
- Bloc de contingut matemàtic: ${topicName} (${topicDesc}).
- Temàtica d'interès actual (2026) per a ${gradeProfile.ageRange}: ${chosenTheme}
${settingRule}
${toneRule}
${cleanConditions ? `- Condicions addicionals del docent (OBLIGATORI complir-les): ${cleanConditions}` : ''}
${diagramRule}
${exclusionList ? `- PROHIBIT repetir temàtiques, trames o títols d'aquests reptes ja existents: ${exclusionList}` : ''}
${previousStatement?.trim() ? `- PROHIBIT assemblar-se a aquest enunciat anterior: "${previousStatement.trim().slice(0, 260)}"` : ''}

Requisits pedagògics estrictes:
1. Escriu TOT el contingut en català natural, clar i rigorosament ajustat a ${gradeProfile.label} (${gradeProfile.ageRange}). Comprova que els càlculs de "solutionSteps" i "finalAnswer" coincideixen exactament al 100% amb les dades de "statement".
2. El problema ha de tenir sentit real, totes les dades necessàries, una pregunta acabada en "?" i requerir pensar amb l'estratègia triada (no un càlcul mecànic).
3. No revelis la resposta a l'enunciat ni a les pistes.
4. Proposa 2 preguntes per començar a pensar ("startingQuestions"), 3 o 4 passos ordenats de resolució per al solucionari docent ("solutionSteps") i la resposta final comprovable ("finalAnswer").
${CESIRE_PROMPT_BLOCK}
5. Dissenya un esquema visual ("diagram") coherent amb les dades exactes de l'enunciat:
${DIAGRAM_GUIDE_TEXT}
`;

    const scopedDiagramSchema = buildDiagramSchema(preferredDiagramType);
    const problemSchemaProperties = {
      title: {
        type: Type.STRING,
        description: 'Títol atractiu, nou i curt del repte (màx. 7 paraules).',
      },
      statement: {
        type: Type.STRING,
        description:
          'Enunciat complet del problema adequat al curs amb totes les dades i la pregunta final clara.',
      },
      hint: {
        type: Type.STRING,
        description: '1a pista d’estratègia que orienta sense donar la resposta.',
      },
      startingQuestions: {
        type: Type.ARRAY,
        items: {type: Type.STRING},
        description: '2 preguntes breus per ajudar l’alumne a començar a pensar.',
      },
      solutionSteps: {
        type: Type.ARRAY,
        items: {type: Type.STRING},
        description: '3 o 4 passos ordenats de resolució i comprovació per al docent.',
      },
      finalAnswer: {
        type: Type.STRING,
        description: 'Resposta final clara amb unitats.',
      },
      ...CESIRE_PEDAGOGY_SCHEMA_PROPERTIES,
      ...(scopedDiagramSchema ? {diagram: scopedDiagramSchema} : {}),
    };
    const problemRequiredFields = [
      'title',
      'statement',
      'hint',
      'hintLevel2',
      'startingQuestions',
      'solutionSteps',
      'finalAnswer',
      'lowThresholdEntry',
      'highCeilingExtension',
      'manipulatives',
      'numberlessStatement',
      'teacherGuide',
      ...(scopedDiagramSchema ? ['diagram'] : []),
    ];

    const response = await generateContentWithRetry(ai, {
      contents: prompt,
      config: {
        systemInstruction: `Respon sempre exclusivament en JSON vàlid seguint l’esquema demanat, en català correcte, rigor matemàtic i adequació evolutiva exacta per a ${gradeProfile.label} (${gradeProfile.ageRange}).`,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: problemSchemaProperties,
          required: problemRequiredFields,
        },
      },
    });

    const rawText = (response.text ?? '').trim();
    const parsed = safeParseJson<
      {
        title: string;
        statement: string;
        hint: string;
        startingQuestions: string[];
        solutionSteps: string[];
        finalAnswer: string;
        diagram?: RawAIDiagramPayload;
      } & RawPedagogyFields
    >(rawText);

    const finalStatement = (parsed.statement || '').trim();
    const pedagogy = normalizePedagogyFields(parsed, gradeProfile);

    res.json({
      title: parsed.title,
      statement: finalStatement,
      hint: parsed.hint,
      startingQuestions: parsed.startingQuestions,
      solutionSteps: parsed.solutionSteps,
      finalAnswer: parsed.finalAnswer,
      ...pedagogy,
      diagram: normalizeDiagramFromAI(
        parsed.diagram,
        topicName,
        strategyName,
        finalStatement,
        preferredDiagramType,
      ),
    });
  } catch (err: unknown) {
    console.error('Error generant repte amb Gemini:', err);
    const info = extractGeminiErrorInfo(err);
    res.status(info.httpStatus).json({error: info.message});
  }
});

app.post('/api/gemini/regenerate-diagram', async (req, res) => {
  const apiKey = resolveGeminiApiKey(req);
  if (!apiKey) {
    res.status(503).json({
      error: MISSING_API_KEY_MESSAGE,
      code: 'AI_UNAVAILABLE',
    });
    return;
  }

  try {
    const {
      topicId,
      topicName,
      strategyId,
      strategyName,
      level,
      difficulty,
      title,
      statement,
      preferredDiagramType,
    } = req.body as {
      topicId: string;
      topicName: string;
      strategyId: number;
      strategyName: string;
      level: string;
      difficulty?: number;
      title?: string;
      statement?: string;
      preferredDiagramType?: string;
    };

    if (preferredDiagramType === 'none') {
      res.json({diagram: {type: 'none'}});
      return;
    }

    const ai = createGenAIClient(apiKey);

    const gradeProfile = getGradeProfile(level);
    const topicDesc = TOPICS_CONTEXT[topicId] ?? topicName;
    const strategyDesc = STRATEGIES_CONTEXT[strategyId - 1] ?? strategyName;
    const diffSpec = getDifficultySpec(difficulty);
    const diagramRule = formatPreferredDiagramRule(preferredDiagramType);

    const prompt = `
Dissenya l'esquema visual ("diagram") més adequat i didàctic per a una fitxa de matemàtiques d'Educació Primària (${gradeProfile.label}, ${gradeProfile.ageRange}).

Context del repte:
- Contingut matemàtic seleccionat: ${topicName} (${topicDesc}).
- Estratègia heurística: ${strategyDesc}.
- Rang numèric del curs: ${gradeProfile.numericRange}
- Nivell de dificultat (${diffSpec.label}): ${diffSpec.dataComplexity}
- Títol actual: ${title?.trim() || '(sense títol)'}
- Enunciat actual: ${statement?.trim() || '(encara sense enunciat; proposa un esquema representatiu del contingut matemàtic seleccionat i coherent amb el curs)'}
${diagramRule}

${DIAGRAM_GUIDE_TEXT}

Regles estrictes:
1. Tots els textos han d'estar en català natural i comprensible per a ${gradeProfile.ageRange}, sense revelar mai la resposta final del problema.
2. Si hi ha un enunciat escrit, adapta els números i etiquetes de l'esquema perquè encaixin exactament amb les dades de l'enunciat.
3. Si l'enunciat és buit, crea un esquema clar i realista adient per al bloc "${topicName}" i per a ${gradeProfile.label}.
4. Tria un sol "diagramType" i omple OBLIGATÒRIAMENT el subobjecte corresponent a aquest tipus.
`;

    const response = await generateContentWithRetry(ai, {
      contents: prompt,
      config: {
        systemInstruction: `Ets un especialista en visualització matemàtica per a Educació Primària (${gradeProfile.label}, ${gradeProfile.ageRange}). Respon exclusivament en JSON vàlid seguint l’esquema, adaptant el tipus de diagrama al contingut seleccionat i sense donar la solució final.`,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: DIAGRAM_SCHEMA_PROPERTIES,
          required: ['diagramType'],
        },
      },
    });

    const rawText = (response.text ?? '').trim();
    const parsed = safeParseJson<RawAIDiagramPayload>(rawText);
    const diagram = normalizeDiagramFromAI(
      parsed,
      topicName,
      strategyName,
      statement,
      preferredDiagramType,
    );

    res.json({diagram});
  } catch (err: unknown) {
    console.error('Error regenerant esquema amb Gemini:', err);
    const info = extractGeminiErrorInfo(err);
    res.status(info.httpStatus).json({error: info.message});
  }
});

app.post('/api/gemini/generate-batch', async (req, res) => {
  const apiKey = resolveGeminiApiKey(req);
  if (!apiKey) {
    res.status(503).json({
      error: MISSING_API_KEY_MESSAGE,
      code: 'AI_UNAVAILABLE',
    });
    return;
  }

  try {
    const {
      slots,
      level,
      difficulty,
      customSetting,
      theme2026,
      polinyaContext,
      teenTheme,
      customConditions,
      preferredDiagramType,
      statementTone,
      avoidTitles = [],
    } = req.body as {
      slots: {
        strategyId: number;
        strategyName: string;
        topicId: string;
        topicName: string;
        difficulty?: number;
      }[];
      level: string;
      difficulty?: number;
      customSetting?: string;
      theme2026?: string;
      polinyaContext?: string;
      teenTheme?: string;
      customConditions?: string;
      preferredDiagramType?: string;
      statementTone?: string;
      avoidTitles?: string[];
    };

    const safeSlots = (slots || []).slice(0, 4);
    if (safeSlots.length === 0) {
      res.status(400).json({error: 'Cal indicar almenys 1 repte a generar.'});
      return;
    }

    const gradeProfile = getGradeProfile(level);
    const globalDiffSpec = getDifficultySpec(difficulty);
    const requestedTheme = (theme2026 ?? teenTheme ?? '').trim();
    const hasSpecificTheme = Boolean(requestedTheme && requestedTheme !== '__AUTO__');
    const chosenSetting = (customSetting ?? polinyaContext ?? '').trim();
    const settingRule = formatOptionalSettingRule(chosenSetting);
    const cleanConditions = customConditions?.trim();
    const usedThemeKeys: string[] = [];

    const enrichedSlots = safeSlots.map((slot, index) => {
      const baseTheme = pickTheme2026(
        gradeProfile.cycle,
        hasSpecificTheme ? requestedTheme : undefined,
        usedThemeKeys,
      );
      if (!hasSpecificTheme) {
        const matchedKey = Object.entries(THEMES_2026_MAP).find(([, val]) => val === baseTheme)?.[0];
        if (matchedKey) usedThemeKeys.push(matchedKey);
      }
      const themeDesc = hasSpecificTheme
        ? `${baseTheme} (escena i situació diferent #${index + 1}, amb dades pròpies)`
        : baseTheme;
      const slotDiff = getDifficultySpec(slot.difficulty ?? difficulty);
      return {
        index: index + 1,
        ...slot,
        difficulty: slotDiff.level,
        diffLabel: slotDiff.label,
        diffDataComplexity: slotDiff.dataComplexity,
        diffWordingComplexity: slotDiff.wordingComplexity,
        topicDesc: TOPICS_CONTEXT[slot.topicId] ?? slot.topicName,
        strategyDesc: STRATEGIES_CONTEXT[slot.strategyId - 1] ?? slot.strategyName,
        themeDesc,
      };
    });

    const ai = createGenAIClient(apiKey);

    const exclusionList = avoidTitles.slice(0, 30).join(' | ');

    const slotSpecs = enrichedSlots
      .map(
        (s) =>
          `Repte #${s.index}:
  - Estratègia principal (strategyId=${s.strategyId}): ${s.strategyDesc}
  - Contingut matemàtic (topicId="${s.topicId}"): ${s.topicName} (${s.topicDesc})
  - Dificultat del repte (${s.diffLabel}):
    * Dades: ${s.diffDataComplexity}
    * Redacció: ${s.diffWordingComplexity}
  - Temàtica d'interès 2026 única: ${s.themeDesc}`,
      )
      .join('\n\n');

    const diagramRule = formatPreferredDiagramRule(preferredDiagramType);
    const toneRule = formatStatementToneRule(statementTone);
    const prompt = `
Genera una bateria de ${enrichedSlots.length} reptes matemàtics COMPLETAMENT DIFERENTS entre si per al «Laboratori de Problemes · Primària» (${gradeProfile.label}, ${gradeProfile.cycleLabel}, ${gradeProfile.ageRange}).

Marc evolutiu del curs:
- Rang numèric obligatori: ${gradeProfile.numericRange}
- Complexitat lectora: ${gradeProfile.readingLevel}
- Nivell de dificultat de referència (${globalDiffSpec.label}).
${settingRule}
${toneRule}
${cleanConditions ? `Condicions addicionals del docent per a tota la bateria (OBLIGATORI respectar-les): ${cleanConditions}` : ''}
${diagramRule}

Especificacions per a cada repte:
${slotSpecs}

${exclusionList ? `PROHIBIT repetir cap d'aquests títols o històries ja existents al banc: ${exclusionList}` : ''}

Regles estrictes:
1. Cada repte ha de tenir una història, protagonistes i xifres DIFERENTS dels altres reptes del lot, en català natural per a ${gradeProfile.ageRange}.
2. Comprova els càlculs de cada repte perquè "solutionSteps" i "finalAnswer" coincideixin al 100% amb l'enunciat.
3. Inclou en CADA repte els camps pedagògics CESIRE/NRICH/YouCubed (porta baixa, sostre alt, manipulatius, versió Notice & Wonder sense nombres, 2a pista i guia docent de conversa).
4. Cada repte ha d'incloure un "diagram" coherent amb les dades de l'enunciat${!preferredDiagramType || preferredDiagramType === '__AUTO__' ? ' (variant també el tipus d’esquema visual quan convingui)' : ` (utilitzant el tipus "${preferredDiagramType}")`}:
${DIAGRAM_GUIDE_TEXT}
`;

    const scopedBatchDiagramSchema = buildDiagramSchema(preferredDiagramType);
    const batchItemProperties = {
      title: {type: Type.STRING},
      statement: {type: Type.STRING},
      hint: {type: Type.STRING},
      startingQuestions: {
        type: Type.ARRAY,
        items: {type: Type.STRING},
      },
      solutionSteps: {
        type: Type.ARRAY,
        items: {type: Type.STRING},
      },
      finalAnswer: {type: Type.STRING},
      ...CESIRE_PEDAGOGY_SCHEMA_PROPERTIES,
      ...(scopedBatchDiagramSchema ? {diagram: scopedBatchDiagramSchema} : {}),
    };
    const batchItemRequired = [
      'title',
      'statement',
      'hint',
      'hintLevel2',
      'startingQuestions',
      'solutionSteps',
      'finalAnswer',
      'lowThresholdEntry',
      'highCeilingExtension',
      'manipulatives',
      'numberlessStatement',
      'teacherGuide',
      ...(scopedBatchDiagramSchema ? ['diagram'] : []),
    ];

    const response = await generateContentWithRetry(ai, {
      contents: prompt,
      config: {
        systemInstruction: `Ets un equip de mestres d’Educació Primària a Catalunya (CESIRE-CREAMAT, NRICH, YouCubed) dissenyant un dossier ric i variat per a ${gradeProfile.label} (${gradeProfile.ageRange}). Respon exclusivament en JSON amb una llista "challenges" rigorosa i adaptada a l’edat.`,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            challenges: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: batchItemProperties,
                required: batchItemRequired,
              },
            },
          },
          required: ['challenges'],
        },
      },
    });

    const rawText = (response.text ?? '').trim();
    const parsed = safeParseJson<{
      challenges: ({
        title: string;
        statement: string;
        hint: string;
        startingQuestions: string[];
        solutionSteps: string[];
        finalAnswer: string;
        diagram?: RawAIDiagramPayload;
      } & RawPedagogyFields)[];
    }>(rawText);

    const result = (parsed.challenges || []).slice(0, enrichedSlots.length).map((ch, idx) => {
      const slot = enrichedSlots[idx];
      const finalStatement = (ch.statement || '').trim();
      const pedagogy = normalizePedagogyFields(ch, gradeProfile);
      return {
        strategyId: slot.strategyId,
        topicId: slot.topicId,
        difficulty: slot.difficulty,
        title: ch.title,
        statement: finalStatement,
        hint: ch.hint,
        startingQuestions: ch.startingQuestions,
        solutionSteps: ch.solutionSteps,
        finalAnswer: ch.finalAnswer,
        ...pedagogy,
        diagram: normalizeDiagramFromAI(
          ch.diagram,
          slot.topicName,
          slot.strategyName,
          finalStatement,
          preferredDiagramType,
        ),
      };
    });

    res.json({challenges: result});
  } catch (err: unknown) {
    console.error('Error generant bateria de reptes amb Gemini:', err);
    const info = extractGeminiErrorInfo(err);
    res.status(info.httpStatus).json({error: info.message});
  }
});

app.post('/api/gemini/suggest-variants', async (req, res) => {
  const apiKey = resolveGeminiApiKey(req);
  if (!apiKey) {
    res.status(503).json({
      error: MISSING_API_KEY_MESSAGE,
      code: 'AI_UNAVAILABLE',
    });
    return;
  }

  try {
    const {
      title,
      statement,
      strategyId,
      strategyName,
      topicId,
      topicName,
      level,
      difficulty,
      hint,
      finalAnswer,
      customSetting,
    } = req.body as {
      title?: string;
      statement: string;
      strategyId: number;
      strategyName: string;
      topicId: string;
      topicName: string;
      level: string;
      difficulty?: number;
      hint?: string;
      finalAnswer?: string;
      customSetting?: string;
    };

    if (!statement?.trim()) {
      res.status(400).json({
        error: 'Cal escriure o generar un enunciat abans de demanar variants temàtiques.',
      });
      return;
    }

    const ai = createGenAIClient(apiKey);

    const gradeProfile = getGradeProfile(level);
    const topicDesc = TOPICS_CONTEXT[topicId] ?? topicName;
    const strategyDesc = STRATEGIES_CONTEXT[strategyId - 1] ?? strategyName;
    const diffSpec = getDifficultySpec(difficulty);
    const settingRule = formatOptionalSettingRule(customSetting);

    const cycleThemesHint =
      gradeProfile.cycle === 'CI'
        ? '1: Construccions/Jocs de taula, 2: Animals i natura, 3: Espai i robots'
        : gradeProfile.cycle === 'CM'
          ? '1: Videojocs de blocs o còmics, 2: Esports i aire lliure, 3: Clima, hort i robòtica'
          : '1: Pòdcast escolar o disseny de videojocs, 2: Sostenibilitat i energies renovables, 3: Missions a Mart, drons o criptografia';

    const prompt = `
Reescriu aquest problema matemàtic de ${gradeProfile.label} (${gradeProfile.ageRange}) en 3 VARIANTS TEMÀTIQUES ACTUALS (2026) molt diferents entre si (${cycleThemesHint}; si el problema original ja tracta d'algun d'aquests àmbits, adapta'l a un altre interès actual de l'edat perquè totes 3 variants siguin fresques).

Problema original:
- Títol actual: ${title?.trim() || '(sense títol)'}
- Enunciat original: "${statement.trim()}"
- Estratègia heurística obligatòria (mantenir intacta): ${strategyDesc}
- Bloc de contingut matemàtic: ${topicName} (${topicDesc})
- Nivell de dificultat (mantenir intacte): ${diffSpec.label}
- Pista actual: ${hint?.trim() || '(cap)'}
- Resposta final de referència (el càlcul ha de continuar donant exactament aquest valor numèric): ${finalAnswer?.trim() || '(coherent amb les dades originals)'}
${settingRule}

REGLES ESTRICTES (IMPRESCINDIBLES):
1. MANTINGUES EXACTAMENT LES MATEIXES DADES NUMÈRIQUES, fraccions, relacions matemàtiques, operacions i estructura lògica del problema original perquè el camí de resolució i la resposta numèrica siguin idèntics.
2. MANTINGUES LA MATEIXA ESTRATÈGIA HEURÍSTICA (${strategyName}), la mateixa dificultat (${diffSpec.level}/5) i el nivell lector de ${gradeProfile.label} (${gradeProfile.ageRange}).
3. Canvia ÚNICAMENT l'ambientació narrativa, els protagonistes, els objectes o l'escenari.
4. Cada variant ha de tenir:
   - "themeLabel": etiqueta curta de la temàtica (p. ex. "Esports", "Espai i robots", "Clima i hort").
   - "title": nou títol atractiu (màx. 7 paraules).
   - "statement": enunciat complet reescrit en català natural per a ${gradeProfile.ageRange}, amb totes les xifres originals i una pregunta final clara acabada en "?".
   - "hint": breu adaptació de la pista d'estratègia al nou context, sense revelar la resposta.
`;

    const response = await generateContentWithRetry(ai, {
      contents: prompt,
      config: {
        systemInstruction: `Ets un especialista en problemes matemàtics d’Educació Primària (${gradeProfile.label}). Reescriu el mateix problema en 3 temàtiques actuals sense alterar MAI ni un sol nombre, ni la dificultat, ni l’estratègia de resolució. Respon exclusivament en JSON vàlid.`,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            variants: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  themeLabel: {type: Type.STRING},
                  title: {type: Type.STRING},
                  statement: {type: Type.STRING},
                  hint: {type: Type.STRING},
                },
                required: ['themeLabel', 'title', 'statement', 'hint'],
              },
            },
          },
          required: ['variants'],
        },
      },
    });

    const rawText = (response.text ?? '').trim();
    const parsed = safeParseJson<{
      variants?: {
        themeLabel?: string;
        title?: string;
        statement?: string;
        hint?: string;
      }[];
    }>(rawText);

    const normalized = (parsed.variants || [])
      .filter((v) => v.statement && v.statement.trim().length > 0)
      .slice(0, 3)
      .map((v, index) => {
        const defaultLabels = ['Esports', 'Natura i clima', 'Ciència i jocs'];
        return {
          themeLabel: (v.themeLabel || defaultLabels[index] || 'Variant').trim(),
          title: (v.title || title || `Variant ${index + 1}`).trim(),
          statement: (v.statement || '').trim(),
          hint: (v.hint || hint || '').trim(),
        };
      });

    if (normalized.length === 0) {
      res.status(502).json({
        error: 'Gemini no ha retornat cap variant vàlida. Torna-ho a provar.',
      });
      return;
    }

    res.json({variants: normalized});
  } catch (err: unknown) {
    console.error('Error suggerint variants temàtiques amb Gemini:', err);
    const info = extractGeminiErrorInfo(err);
    res.status(info.httpStatus).json({error: info.message});
  }
});

app.post('/api/gemini/simplify-concept', async (req, res) => {
  const apiKey = resolveGeminiApiKey(req);
  if (!apiKey) {
    res.status(503).json({
      error: MISSING_API_KEY_MESSAGE,
      code: 'AI_UNAVAILABLE',
    });
    return;
  }

  try {
    const {
      concept,
      targetLevel = '4t Primària',
      strategyId,
      strategyName,
    } = req.body as {
      concept: string;
      targetLevel?: string;
      strategyId?: number;
      strategyName?: string;
    };

    const cleanConcept = concept?.trim();
    if (!cleanConcept) {
      res.status(400).json({
        error: 'Escriu un concepte matemàtic abans de demanar l’explicació simplificada.',
      });
      return;
    }

    const ai = createGenAIClient(apiKey);

    const gradeProfile = getGradeProfile(targetLevel);
    const chosenStrategyContext =
      strategyId && strategyId >= 1 && strategyId <= 12
        ? STRATEGIES_CONTEXT[strategyId - 1] ?? strategyName
        : '';

    const prompt = `
Explica de manera simplificada, manipulativa, visual i motivadora aquest concepte matemàtic per a alumnat de ${gradeProfile.label} (${gradeProfile.cycleLabel}, ${gradeProfile.ageRange}), pensat per anar com a quadre introductori a una fitxa del «Laboratori de Problemes · Primària».

Concepte matemàtic introduït pel docent: "${cleanConcept}"
${chosenStrategyContext ? `Estratègia heurística vinculada que vol destacar el docent: ${chosenStrategyContext}` : `Les 12 estratègies heurístiques disponibles són:\n${STRATEGIES_CONTEXT.join('\n')}`}

Requisits pedagògics estrictes (CESIRE / NRICH):
1. Català natural, proper i comprensible per a infants de ${gradeProfile.ageRange}, evitant tecnicismes innecessaris i connectant amb objectes manipulables o imatges mentals.
2. "title": títol curt i atractiu per a la capçalera del quadre introductori (p. ex. "Abans de començar: Què vol dir...?").
3. "explanation": explicació directa en 2 o 3 frases breus i visuals que facin intuir la idea central del concepte sense perdre rigor.
4. "everydayExample": 1 exemple quotidià molt concret (en 1–2 frases, amb jocs, escola, esport o materials de classe) que il·lustri el concepte.
5. "keyTakeaway": 1 frase curta tipus «Recorda» o idea clau (màx. 20 paraules).
6. "suggestedStrategyId": un enter de l’1 al 12 corresponent a l’estratègia heurística que connecta millor amb aquest concepte${strategyId ? ` (respecta ${strategyId} si escau)` : ''}.
`;

    const response = await generateContentWithRetry(ai, {
      contents: prompt,
      config: {
        systemInstruction: `Ets un especialista en didàctica de les matemàtiques per a ${gradeProfile.label} (${gradeProfile.ageRange}) a Catalunya. Tradueixes conceptes a explicacions intuïtives, manipulatives i breus perquè càpiguen a la introducció d’una fitxa A4. Respon exclusivament en JSON vàlid.`,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: {type: Type.STRING},
            explanation: {type: Type.STRING},
            everydayExample: {type: Type.STRING},
            keyTakeaway: {type: Type.STRING},
            suggestedStrategyId: {type: Type.INTEGER},
          },
          required: [
            'title',
            'explanation',
            'everydayExample',
            'keyTakeaway',
            'suggestedStrategyId',
          ],
        },
      },
    });

    const rawText = (response.text ?? '').trim();
    const parsed = safeParseJson<{
      title?: string;
      explanation?: string;
      everydayExample?: string;
      keyTakeaway?: string;
      suggestedStrategyId?: number;
    }>(rawText);

    const safeStrategyId =
      Number.isFinite(Number(parsed.suggestedStrategyId)) &&
      Number(parsed.suggestedStrategyId) >= 1 &&
      Number(parsed.suggestedStrategyId) <= 12
        ? Math.round(Number(parsed.suggestedStrategyId))
        : strategyId && strategyId >= 1 && strategyId <= 12
          ? strategyId
          : 1;

    res.json({
      title: (parsed.title || `Abans de començar: ${cleanConcept}`).trim(),
      explanation: (parsed.explanation || '').trim(),
      everydayExample: (parsed.everydayExample || '').trim(),
      keyTakeaway: (parsed.keyTakeaway || '').trim(),
      suggestedStrategyId: safeStrategyId,
    });
  } catch (err: unknown) {
    console.error('Error simplificant concepte matemàtic amb Gemini:', err);
    const info = extractGeminiErrorInfo(err);
    res.status(info.httpStatus).json({error: info.message});
  }
});

app.post('/api/gemini/adjust-difficulty', async (req, res) => {
  const apiKey = resolveGeminiApiKey(req);
  if (!apiKey) {
    res.status(503).json({
      error: MISSING_API_KEY_MESSAGE,
      code: 'AI_UNAVAILABLE',
    });
    return;
  }

  try {
    const {
      challenge,
      targetDifficulty,
      mode, // 'simplify' | 'complexify'
    } = req.body as {
      challenge: {
        title?: string;
        statement: string;
        strategyId: number;
        strategyName?: string;
        topicId: string;
        topicName?: string;
        level: string;
        difficulty?: number;
        hint?: string;
        startingQuestions?: string[];
        solutionSteps?: string[];
        finalAnswer?: string;
        diagram?: unknown;
      };
      targetDifficulty: number;
      mode: 'simplify' | 'complexify';
    };

    if (!challenge?.statement?.trim()) {
      res.status(400).json({
        error: 'Cal tenir un enunciat actiu al taller abans de simplificar o complexificar.',
      });
      return;
    }

    const ai = createGenAIClient(apiKey);

    const gradeProfile = getGradeProfile(challenge.level);
    const targetDiffSpec = getDifficultySpec(targetDifficulty);
    const topicDesc = TOPICS_CONTEXT[challenge.topicId] ?? challenge.topicName ?? 'Matemàtiques';
    const strategyDesc =
      STRATEGIES_CONTEXT[challenge.strategyId - 1] ?? challenge.strategyName ?? 'Estratègia heurística';

    const prompt = `
Reescriu i adapta aquest problema matemàtic de ${gradeProfile.label} (${gradeProfile.ageRange}) per ajustar-lo exactament al NIVELL DE DIFICULTAT ${targetDiffSpec.label} (${mode === 'simplify' ? 'simplificant-ne la complexitat' : 'fent-lo més ric i desafiant dins del mateix curs'}).

Problema original:
- Títol: ${challenge.title || 'Repte'}
- Enunciat: "${challenge.statement.trim()}"
- Curs i marc numèric: ${gradeProfile.label} (${gradeProfile.numericRange})
- Estratègia heurística obligatòria (mantenir la mateixa): ${strategyDesc}
- Contingut matemàtic: ${challenge.topicName || challenge.topicId} (${topicDesc})
- Dificultat original: Nivell ${challenge.difficulty ?? 3}/5
- Pista actual: ${challenge.hint || '(cap)'}
- Preguntes per començar: ${JSON.stringify(challenge.startingQuestions || [])}
- Solució actual i resposta de referència: ${challenge.finalAnswer || '(cap)'}

REQUISITS ESTRICTES SEGONS EL MODIFICADOR (${mode === 'simplify' ? 'SIMPLIFICAR' : 'COMPLEXIFICAR'}):
1. Nivell destí: ${targetDiffSpec.label}.
   - Complexitat de les dades: ${targetDiffSpec.dataComplexity}
   - Complexitat de la redacció: ${targetDiffSpec.wordingComplexity}
2. Valors numèrics i càlculs (SEMPRE dins del rang de ${gradeProfile.label}):
   ${
     mode === 'simplify'
       ? '- Ajusta els valors numèrics per fer-los més amigables i accessibles per al càlcul mental o manipulatiu, mantenint intacta la lògica matemàtica.'
       : '- Introdueix relacions més riques, condicions addicionals o una pregunta de generalització que elevin el repte de raonament dins del curs.'
   }
3. Vocabulari i redacció per a ${gradeProfile.ageRange}:
   ${
     mode === 'simplify'
       ? '- Utilitza frases curtes, transparents i directes, eliminant ambigüitats i reduint passos operatius.'
       : '- Utilitza condicions simultànies que exigeixin planificar, comprovar i justificar.'
   }
4. Mantén la mateixa història/context i l'estratègia heurística intactes.
5. Actualitza també "lowThresholdEntry", "highCeilingExtension" i "numberlessStatement".
`;

    const response = await generateContentWithRetry(ai, {
      contents: prompt,
      config: {
        systemInstruction: `Ets un especialista en adaptació curricular de matemàtiques per a ${gradeProfile.label} (${gradeProfile.ageRange}) a Catalunya. Reescriu i ajusta el problema al nou nivell de dificultat demanat verificant tots els càlculs. Respon exclusivament en JSON vàlid.`,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: {type: Type.STRING},
            statement: {type: Type.STRING},
            hint: {type: Type.STRING},
            hintLevel2: {type: Type.STRING},
            startingQuestions: {
              type: Type.ARRAY,
              items: {type: Type.STRING},
            },
            solutionSteps: {
              type: Type.ARRAY,
              items: {type: Type.STRING},
            },
            finalAnswer: {type: Type.STRING},
            lowThresholdEntry: {type: Type.STRING},
            highCeilingExtension: {type: Type.STRING},
            numberlessStatement: {type: Type.STRING},
          },
          required: [
            'title',
            'statement',
            'hint',
            'startingQuestions',
            'solutionSteps',
            'finalAnswer',
            'lowThresholdEntry',
            'highCeilingExtension',
            'numberlessStatement',
          ],
        },
      },
    });

    const rawText = (response.text ?? '').trim();
    const parsed = safeParseJson<{
      title?: string;
      statement?: string;
      hint?: string;
      hintLevel2?: string;
      startingQuestions?: string[];
      solutionSteps?: string[];
      finalAnswer?: string;
      lowThresholdEntry?: string;
      highCeilingExtension?: string;
      numberlessStatement?: string;
    }>(rawText);

    res.json({
      difficulty: targetDiffSpec.level,
      title: (parsed.title || challenge.title || 'Repte adaptat').trim(),
      statement: (parsed.statement || challenge.statement).trim(),
      hint: (parsed.hint || challenge.hint || '').trim(),
      hintLevel2: parsed.hintLevel2?.trim() || undefined,
      startingQuestions: Array.isArray(parsed.startingQuestions)
        ? parsed.startingQuestions.filter((q) => typeof q === 'string' && q.trim())
        : challenge.startingQuestions || [],
      solutionSteps: Array.isArray(parsed.solutionSteps)
        ? parsed.solutionSteps.filter((s) => typeof s === 'string' && s.trim())
        : challenge.solutionSteps || [],
      finalAnswer: (parsed.finalAnswer || challenge.finalAnswer || '').trim(),
      lowThresholdEntry: parsed.lowThresholdEntry?.trim() || undefined,
      highCeilingExtension: parsed.highCeilingExtension?.trim() || undefined,
      numberlessStatement: parsed.numberlessStatement?.trim() || undefined,
    });
  } catch (err: unknown) {
    console.error('Error ajustant dificultat del repte amb Gemini:', err);
    const info = extractGeminiErrorInfo(err);
    res.status(info.httpStatus).json({error: info.message});
  }
});

app.post('/api/gemini/dua-versions', async (req, res) => {
  const apiKey = resolveGeminiApiKey(req);
  if (!apiKey) {
    res.status(503).json({
      error: MISSING_API_KEY_MESSAGE,
      code: 'AI_UNAVAILABLE',
    });
    return;
  }

  try {
    const {challenge} = req.body as {
      challenge?: {
        title?: string;
        statement?: string;
        strategyId?: number;
        strategyName?: string;
        topicId?: string;
        topicName?: string;
        level?: string;
        difficulty?: number;
        hint?: string;
        startingQuestions?: string[];
        solutionSteps?: string[];
        finalAnswer?: string;
      };
    };

    const baseStatement = challenge?.statement?.trim();
    if (!baseStatement) {
      res.status(400).json({
        error: 'Cal tenir un enunciat actiu al taller abans de generar les versions multinivell.',
      });
      return;
    }

    const ai = createGenAIClient(apiKey);

    const gradeProfile = getGradeProfile(challenge?.level);
    const strategyId = Number(challenge?.strategyId) || 1;
    const topicId = challenge?.topicId || 'mult-div';
    const topicDesc = TOPICS_CONTEXT[topicId] ?? challenge?.topicName ?? 'Matemàtiques';
    const strategyDesc =
      STRATEGIES_CONTEXT[strategyId - 1] ?? challenge?.strategyName ?? 'Estratègia heurística';

    const prompt = `
A partir d’aquest repte de ${gradeProfile.label} (${gradeProfile.cycleLabel}, ${gradeProfile.ageRange}), genera EXACTAMENT 3 versions multinivell coordinades (Disseny Universal per a l’Aprenentatge + enfocament Porta baixa / Sostre alt de NRICH i YouCubed) perquè tota la classe treballi la MATEIXA història i la MATEIXA estratègia heurística i pugui fer una posada en comú compartida:

Repte de partida:
- Títol: ${challenge?.title || 'Repte de Primària'}
- Enunciat: "${baseStatement}"
- Curs i marc evolutiu: ${gradeProfile.label} (${gradeProfile.numericRange})
- Estratègia heurística obligatòria per als 3 nivells: ${strategyDesc}
- Contingut matemàtic: ${challenge?.topicName || topicId} (${topicDesc})
- Pista actual: ${challenge?.hint || '(cap)'}
- Resposta actual de referència: ${challenge?.finalAnswer || '(cap)'}

Els 3 nivells obligatoris (en aquest ordre exacte dins "versions"):
1. tier: "suport" (Porta baixa · Bastida, dificultat 1 o 2 sobre 5)
   - Redacció molt clara, frases curtes amb un punt per idea, estructura visualment ordenada i lectura fàcil per a ${gradeProfile.ageRange}.
   - Valors numèrics molt amigables i manipulables (dins la franja baixa de ${gradeProfile.label}), sense dades distractores.
   - Pista ("hint") i 2 preguntes ("startingQuestions") amb bastida molt concreta i suport manipulatiu.
2. tier: "base" (Estàndard de curs, dificultat 3 sobre 5)
   - Nivell equilibrat propi de ${gradeProfile.label} (2–3 passos de raonament amb l’estratègia heurística).
   - Conserva fidelment l’esperit i l’equilibri del problema original, amb enunciat nítid i motivador.
3. tier: "ampliacio" (Sostre alt · Aprofundiment, dificultat 4 o 5 sobre 5)
   - Mateixa escena, personatges i temàtica, i mateixa estratègia heurística, però afegeix una condició extra, una restricció combinada, tots els casos possibles o una pregunta d’extensió / generalització ("I si...?" o regla general) sense sortir del currículum de ${gradeProfile.label}.
   - Pista orientadora que fomenta l’autonomia i la justificació.

REQUISITS DE RIGOR CRÍTICS:
- Les 3 versions han de compartir exactament el mateix escenari i temàtica narrativa perquè tota l’aula pugui debatre juntament a la conversa final.
- Comprova matemàticament CADA versió per separat: "solutionSteps" i "finalAnswer" han d’encaixar al 100% amb les xifres i condicions de l’enunciat d’aquella versió concreta.
- "duaScaffolding": 1 frase breu per al docent explicant què s’ha adaptat en aquell nivell (màx. 18 paraules).
- "tierLabel": exactament "Porta baixa · Bastida", "Estàndard de curs" o "Sostre alt · Aprofundiment".
- Inclou en cada versió "lowThresholdEntry", "highCeilingExtension", "manipulatives" i "numberlessStatement".
`;

    const response = await generateContentWithRetry(ai, {
      contents: prompt,
      config: {
        systemInstruction: `Ets un especialista en educació inclusiva, DUA i didàctica de les matemàtiques d’Educació Primària (${gradeProfile.label}, ${gradeProfile.ageRange}) a Catalunya (CESIRE, NRICH, YouCubed). Generes tres versions multinivell rigoroses, inclusives i matemàticament verificades d’un mateix problema. Respon exclusivament en JSON vàlid.`,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            versions: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  tier: {type: Type.STRING},
                  tierLabel: {type: Type.STRING},
                  difficulty: {type: Type.INTEGER},
                  title: {type: Type.STRING},
                  statement: {type: Type.STRING},
                  hint: {type: Type.STRING},
                  hintLevel2: {type: Type.STRING},
                  startingQuestions: {
                    type: Type.ARRAY,
                    items: {type: Type.STRING},
                  },
                  solutionSteps: {
                    type: Type.ARRAY,
                    items: {type: Type.STRING},
                  },
                  finalAnswer: {type: Type.STRING},
                  duaScaffolding: {type: Type.STRING},
                  lowThresholdEntry: {type: Type.STRING},
                  highCeilingExtension: {type: Type.STRING},
                  manipulatives: {
                    type: Type.ARRAY,
                    items: {type: Type.STRING},
                  },
                  numberlessStatement: {type: Type.STRING},
                },
                required: [
                  'tier',
                  'tierLabel',
                  'difficulty',
                  'title',
                  'statement',
                  'hint',
                  'startingQuestions',
                  'solutionSteps',
                  'finalAnswer',
                  'duaScaffolding',
                  'lowThresholdEntry',
                  'highCeilingExtension',
                  'manipulatives',
                  'numberlessStatement',
                ],
              },
            },
          },
          required: ['versions'],
        },
      },
    });

    const rawText = (response.text ?? '').trim();
    const parsed = safeParseJson<{
      versions?: Array<{
        tier?: string;
        tierLabel?: string;
        difficulty?: number;
        title?: string;
        statement?: string;
        hint?: string;
        hintLevel2?: string;
        startingQuestions?: string[];
        solutionSteps?: string[];
        finalAnswer?: string;
        duaScaffolding?: string;
        lowThresholdEntry?: string;
        highCeilingExtension?: string;
        manipulatives?: string[];
        numberlessStatement?: string;
      }>;
    }>(rawText);

    const rawList = Array.isArray(parsed.versions) ? parsed.versions : [];
    const tierOrder: Array<{
      tier: 'suport' | 'base' | 'ampliacio';
      defaultLabel: string;
      minDiff: number;
      maxDiff: number;
      fallbackDiff: number;
      defaultNote: string;
    }> = [
      {
        tier: 'suport',
        defaultLabel: 'Porta baixa · Bastida',
        minDiff: 1,
        maxDiff: 2,
        fallbackDiff: 1,
        defaultNote: 'Lectura clara, frases curtes, xifres manipulables i bastida guiada pas a pas.',
      },
      {
        tier: 'base',
        defaultLabel: 'Estàndard de curs',
        minDiff: 3,
        maxDiff: 3,
        fallbackDiff: 3,
        defaultNote: 'Nivell equilibrat de referència per a la sessió ordinària d’aula.',
      },
      {
        tier: 'ampliacio',
        defaultLabel: 'Sostre alt · Aprofundiment',
        minDiff: 4,
        maxDiff: 5,
        fallbackDiff: 5,
        defaultNote: 'Afegeix condicions combinades, justificació o pregunta d’extensió generalitzadora.',
      },
    ];

    const normalized = tierOrder
      .map((spec, idx) => {
        const match =
          rawList.find((v) => v.tier?.toLowerCase().includes(spec.tier)) ?? rawList[idx];
        if (!match || !match.statement?.trim()) return null;
        const rawDiff = Number(match.difficulty);
        const clampedDiff = Number.isFinite(rawDiff)
          ? Math.max(spec.minDiff, Math.min(spec.maxDiff, Math.round(rawDiff)))
          : spec.fallbackDiff;

        const manipulatives = Array.isArray(match.manipulatives)
          ? match.manipulatives.filter((m) => typeof m === 'string' && m.trim()).slice(0, 4)
          : gradeProfile.defaultManipulatives;

        return {
          tier: spec.tier,
          tierLabel: spec.defaultLabel,
          difficulty: clampedDiff,
          title: (match.title || challenge?.title || 'Repte multinivell').trim(),
          statement: match.statement.trim(),
          hint: (match.hint || challenge?.hint || '').trim(),
          hintLevel2: match.hintLevel2?.trim() || undefined,
          startingQuestions: Array.isArray(match.startingQuestions)
            ? match.startingQuestions.filter((q) => typeof q === 'string' && q.trim()).slice(0, 3)
            : challenge?.startingQuestions || [],
          solutionSteps: Array.isArray(match.solutionSteps)
            ? match.solutionSteps.filter((s) => typeof s === 'string' && s.trim())
            : challenge?.solutionSteps || [],
          finalAnswer: (match.finalAnswer || challenge?.finalAnswer || '').trim(),
          duaScaffolding: (match.duaScaffolding || spec.defaultNote).trim(),
          lowThresholdEntry: match.lowThresholdEntry?.trim() || undefined,
          highCeilingExtension: match.highCeilingExtension?.trim() || undefined,
          manipulatives: manipulatives.length > 0 ? manipulatives : gradeProfile.defaultManipulatives,
          numberlessStatement: match.numberlessStatement?.trim() || undefined,
        };
      })
      .filter((item): item is NonNullable<typeof item> => item !== null);

    if (normalized.length < 3) {
      res.status(502).json({
        error:
          'Gemini no ha retornat les tres versions multinivell completes. Torna-ho a provar en un moment.',
      });
      return;
    }

    res.json({versions: normalized});
  } catch (err: unknown) {
    console.error('Error generant adaptació multinivell amb Gemini:', err);
    const info = extractGeminiErrorInfo(err);
    res.status(info.httpStatus).json({error: info.message});
  }
});

app.post('/api/gemini/tiered-hints', async (req, res) => {
  const apiKey = resolveGeminiApiKey(req);
  if (!apiKey) {
    res.status(503).json({
      error: MISSING_API_KEY_MESSAGE,
      code: 'AI_UNAVAILABLE',
    });
    return;
  }

  try {
    const {challenge} = req.body as {
      challenge?: {
        title?: string;
        statement?: string;
        strategyId?: number;
        strategyName?: string;
        topicId?: string;
        topicName?: string;
        level?: string;
        difficulty?: number;
        hint?: string;
        solutionSteps?: string[];
        finalAnswer?: string;
      };
    };

    const cleanStatement = challenge?.statement?.trim();
    if (!cleanStatement) {
      res.status(400).json({
        error: 'Cal tenir un enunciat escrit per generar les pistes esglaonades.',
      });
      return;
    }

    const ai = createGenAIClient(apiKey);

    const gradeProfile = getGradeProfile(challenge?.level);
    const strategyId = Number(challenge?.strategyId) || 1;
    const topicId = challenge?.topicId || 'mult-div';
    const topicDesc = TOPICS_CONTEXT[topicId] ?? challenge?.topicName ?? 'Matemàtiques';
    const strategyDesc =
      STRATEGIES_CONTEXT[strategyId - 1] ?? challenge?.strategyName ?? 'Estratègia heurística';

    const prompt = `
Genera 2 pistes esglaonades (Nivell 1 i Nivell 2) per ajudar l’alumnat de ${gradeProfile.label} (${gradeProfile.ageRange}) a resoldre aquest repte matemàtic sense perdre el sentit pedagògic:

Repte:
- Títol: ${challenge?.title || 'Repte'}
- Enunciat: "${cleanStatement}"
- Estratègia heurística: ${strategyDesc}
- Contingut matemàtic: ${challenge?.topicName || topicId} (${topicDesc})
- Pista actual (referència): ${challenge?.hint || '(cap)'}
- Passos de resolució docent: ${JSON.stringify(challenge?.solutionSteps || [])}
- Resposta final: ${challenge?.finalAnswer || '(desconeguda)'}

Requisits per als 2 nivells de pista:
1. "hintLevel1" (1a pista · Orientació estratègica):
   - 1 frase breu i motivadora que orienti l’alumne cap a l’estratègia heurística adient (o un material manipulatiu), sense donar operacions concretes ni revelar el resultat.
2. "hintLevel2" (2a pista · Quasi resolutiva):
   - 1 o 2 frases concretes per a alumnes que segueixen encallats: indica el primer pas numèric o la relació clau que connecta les dades de l’enunciat i deixa l’últim càlcul final perquè el completi l’alumne (NO escriguis directament la resposta final).
3. Català natural, clar i adequat exactament a ${gradeProfile.ageRange}.
`;

    const response = await generateContentWithRetry(ai, {
      contents: prompt,
      config: {
        systemInstruction: `Ets un docent expert en bastida pedagògica de matemàtiques per a ${gradeProfile.label} (${gradeProfile.ageRange}). Redactes pistes esglaonades precises en català que guien sense regalar directament el resultat final. Respon exclusivament en JSON vàlid.`,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            hintLevel1: {type: Type.STRING},
            hintLevel2: {type: Type.STRING},
          },
          required: ['hintLevel1', 'hintLevel2'],
        },
      },
    });

    const rawText = (response.text ?? '').trim();
    const parsed = safeParseJson<{hintLevel1?: string; hintLevel2?: string}>(rawText);

    const hintLevel1 = (parsed.hintLevel1 || challenge?.hint || '').trim();
    const hintLevel2 = (parsed.hintLevel2 || '').trim();

    if (!hintLevel1 || !hintLevel2) {
      res.status(502).json({
        error: 'Gemini no ha retornat els dos nivells de pista. Torna-ho a provar.',
      });
      return;
    }

    res.json({hintLevel1, hintLevel2});
  } catch (err: unknown) {
    console.error('Error generant pistes esglaonades amb Gemini:', err);
    const info = extractGeminiErrorInfo(err);
    res.status(info.httpStatus).json({error: info.message});
  }
});

app.use('/api', (_req, res) => {
  res.status(404).json({error: 'Ruta d’API no trobada.'});
});

export default app;
