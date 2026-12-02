import type {
  CurriculumProcessId,
  CurriculumProcessInfo,
  Challenge,
  CycleInfo,
  GradeInfo,
  GradeLevel,
  InterestThemeInfo,
  MathTopicInfo,
  PedagogicalSource,
  PrimaryCycle,
  StrategyConfusion,
  StrategyId,
  StrategyInfo,
  StrategyPriority,
} from '../types/gimcamatica';

export const PRIMARY_CYCLES: CycleInfo[] = [
  {
    id: 'CI',
    name: 'Cicle Inicial (1r i 2n)',
    shortName: 'Cicle Inicial',
    ageRange: '6–8 anys',
    grades: ['1r Primària', '2n Primària'],
    pedagogicalFocus:
      'Manipulació concreta (CPA), dibuix esquemàtic, recompte ordenat, tempteig guiat i patrons visuals.',
    priorityStrategies: [2, 1, 10, 11, 3],
    recommendedStrategies: [5, 6, 9],
  },
  {
    id: 'CM',
    name: 'Cicle Mitjà (3r i 4t)',
    shortName: 'Cicle Mitjà',
    ageRange: '8–10 anys',
    grades: ['3r Primària', '4t Primària'],
    pedagogicalFocus:
      'Organització en taules, descomposició de problemes, estimació, anar enrere, connexió per analogia i patrons creixents.',
    priorityStrategies: [1, 3, 5, 6, 9, 11],
    recommendedStrategies: [2, 10, 4, 8],
  },
  {
    id: 'CS',
    name: 'Cicle Superior (5è i 6è)',
    shortName: 'Cicle Superior',
    ageRange: '10–12 anys',
    grades: ['5è Primària', '6è Primària'],
    pedagogicalFocus:
      'Consolidació de les estratègies base i èmfasi en codificació simbòlica, analogia, casos extrems, suposició de problema resolt, regularitats i inducció.',
    priorityStrategies: [4, 6, 7, 8, 11, 12],
    recommendedStrategies: [1, 2, 3, 5, 9, 10],
  },
];

export const PRIMARY_GRADES: GradeInfo[] = [
  {
    level: '1r Primària',
    shortLabel: '1r',
    cycle: 'CI',
    ageRange: '6–7 anys',
    numberRange: 'Naturals fins a 20–100 (sumes i restes senzilles, dobles i meitats)',
    readingNote: 'Frases molt curtes i directes (2–3 línies), vocabulari transparent.',
    priorityStrategies: [2, 1, 10, 11],
    defaultManipulatives: ['Policubs', 'Reglets de Cuisenaire', 'Fitxes bicolors', 'Recta numèrica fins a 20'],
  },
  {
    level: '2n Primària',
    shortLabel: '2n',
    cycle: 'CI',
    ageRange: '7–8 anys',
    numberRange: 'Naturals fins a 100–1.000 (sumes, restes, agrupaments i primers dobles/triples)',
    readingNote: 'Enunciats clars de 2–4 frases amb relacions additiu-comparatives senzilles.',
    priorityStrategies: [2, 1, 10, 11, 3],
    defaultManipulatives: ['Blocs multibase', 'Monedes i bitllets', 'Policubs', 'Recta numèrica buida'],
  },
  {
    level: '3r Primària',
    shortLabel: '3r',
    cycle: 'CM',
    ageRange: '8–9 anys',
    numberRange: 'Naturals fins a 10.000, multiplicacions, repartiments exactes i fraccions unitàries (1/2, 1/4)',
    readingNote: 'Situacions de 2 passos amb taules senzilles o esquemes de barres.',
    priorityStrategies: [1, 2, 3, 9, 10],
    defaultManipulatives: ['Blocs multibase', 'Reglets de Cuisenaire', 'Geoplà', 'Monedes i bitllets'],
  },
  {
    level: '4t Primària',
    shortLabel: '4t',
    cycle: 'CM',
    ageRange: '9–10 anys',
    numberRange: 'Naturals fins a 100.000, divisions amb residu, decimals senzills (.5, .25) i fraccions bàsiques',
    readingNote: 'Problemes de 2–3 passos que conviden a organitzar dades, anar enrere o trobar analogies.',
    priorityStrategies: [1, 3, 5, 6, 9, 11],
    defaultManipulatives: ['Murs de fraccions', 'Recta numèrica buida', 'Geoplà', 'Targetes numèriques'],
  },
  {
    level: '5è Primària',
    shortLabel: '5è',
    cycle: 'CS',
    ageRange: '10–11 anys',
    numberRange: 'Naturals grans, decimals fins a centèsimes, fraccions, percentatges habituals (10%, 25%, 50%) i àrees',
    readingNote: 'Problemes rics de 2–4 passos amb diverses condicions, codificació i anàlisi de casos.',
    priorityStrategies: [4, 5, 6, 7, 8, 11],
    defaultManipulatives: ['Murs de fraccions', 'Graella de coordenades', 'Balança', 'Policubs'],
  },
  {
    level: '6è Primària',
    shortLabel: '6è',
    cycle: 'CS',
    ageRange: '11–12 anys',
    numberRange: 'Decimals, fraccions, percentatges, múltiples/divisors, potències senzilles, enters i proporcionalitat',
    readingNote: 'Reptes oberts i d’investigació que promouen conjecturar, generalitzar i argumentar.',
    priorityStrategies: [4, 6, 7, 8, 11, 12],
    defaultManipulatives: ['Balança algebraica', 'Graella de coordenades', 'Murs de fraccions', 'Daus i cartes'],
  },
];

export const COMMON_MANIPULATIVES: string[] = [
  'Policubs',
  'Reglets de Cuisenaire',
  'Blocs multibase',
  'Fitxes bicolors',
  'Monedes i bitllets',
  'Recta numèrica buida',
  'Murs de fraccions',
  'Geoplà i gomes',
  'Balança de plats',
  'Daus i cartes',
  'Cinta mètrica i regle',
  'Graella quadriculada',
];

export const INTEREST_THEMES_2026: InterestThemeInfo[] = [
  {
    id: 'construccions-blocs',
    label: 'Construccions, LEGO i peces magnètiques',
    cycles: ['CI', 'CM'],
    category: 'interes-2026',
    promptDescription:
      'Construcció de torres, ponts, naus i circuits de bales amb blocs encaixables, LEGO o peces magnètiques',
  },
  {
    id: 'dinosaures-animals',
    label: 'Dinosaures, mascotes i cura d’animals',
    cycles: ['CI', 'CM'],
    category: 'interes-2026',
    promptDescription:
      'Expedicions de dinosaures, refugis de mascotes, observació de fauna i protecció d’animals',
  },
  {
    id: 'espai-robots',
    label: 'Espai, coets, Mart i robots amics',
    cycles: ['CI', 'CM', 'CS'],
    category: 'interes-2026',
    promptDescription:
      'Missions espacials a la Lluna o a Mart, coets, petits robots programables (Bee-Bot, Lego Spike) i estacions orbitals',
  },
  {
    id: 'cromos-jocs-taula',
    label: 'Cromos, cartes col·leccionables i jocs de taula',
    cycles: ['CI', 'CM'],
    category: 'interes-2026',
    promptDescription:
      'Intercanvi de cromos o cartes col·leccionables, àlbums, partides de jocs de taula, daus i fitxes cooperatives',
  },
  {
    id: 'videojocs-creatius',
    label: 'Mons de blocs, videojocs creatius i eSports',
    cycles: ['CM', 'CS'],
    category: 'interes-2026',
    promptDescription:
      'Disseny de mons de blocs, gestió de recursos en videojocs creatius, reptes cooperatius i tornejos eSports escolars',
  },
  {
    id: 'comic-manga',
    label: 'Còmics, manga infantil i animació',
    cycles: ['CM', 'CS'],
    category: 'interes-2026',
    promptDescription:
      'Clubs de còmic i manga infantil, col·leccions de volums, vinyetes, storyboard i curtmetratges d’animació stop-motion',
  },
  {
    id: 'robotica-3d',
    label: 'Robòtica, Scratch, drons i impressió 3D',
    cycles: ['CM', 'CS'],
    category: 'interes-2026',
    promptDescription:
      'Tallers de programació amb Scratch, robòtica educativa, impressió 3D de peces i circuits de drons o sensors',
  },
  {
    id: 'esports-moviment',
    label: 'Esports, futbol, bàsquet, skate i bici',
    cycles: ['CI', 'CM', 'CS'],
    category: 'interes-2026',
    promptDescription:
      'Futbol femení i masculí, bàsquet, patinatge, skate, natació, rutes en bicicleta i gimcanes esportives',
  },
  {
    id: 'misteri-escape',
    label: 'Misteris, codis secrets i escape rooms',
    cycles: ['CM', 'CS'],
    category: 'interes-2026',
    promptDescription:
      'Enigmes d’escape room a l’aula, cadenats numèrics, pistes lògiques, criptografia senzilla i mapes del tresor',
  },
  {
    id: 'podcast-creadors',
    label: 'Pòdcast escolar, ràdio i cinema digital',
    cycles: ['CS'],
    category: 'interes-2026',
    promptDescription:
      'Gravació d’un pòdcast escolar, ràdio d’escola, curtmetratges, playlists col·laboratives i consum digital responsable',
  },
  {
    id: 'sostenibilitat-planeta',
    label: 'Clima, energies renovables i hort escolar',
    cycles: ['CI', 'CM', 'CS'],
    category: 'interes-2026',
    promptDescription:
      'Estalvi d’aigua, plaques solars, reciclatge creatiu, mobilitat neta, hort escolar i biodiversitat',
  },
  {
    id: 'cuina-mercat',
    label: 'Cuina creativa, receptes i compres',
    cycles: ['CI', 'CM', 'CS'],
    category: 'quotidia',
    promptDescription:
      'Taller de cuina saludable, receptes en equip, botiga del barri, pressupostos quotidians i repartiments justos',
  },
  {
    id: 'escola-excursio',
    label: 'Biblioteca, pati, colònies i excursions',
    cycles: ['CI', 'CM', 'CS'],
    category: 'quotidia',
    promptDescription:
      'Vida a l’escola, préstec de llibres a la biblioteca, organització de colònies, festes d’aula i sortides a la natura',
  },
];

export const PEDAGOGICAL_SOURCES: PedagogicalSource[] = [
  {
    id: 'cesire-creamat',
    organization: 'CESIRE · Àmbit Matemàtic (CREAMAT) · XTEC',
    title: 'Investiguem, Matemàtiques per a tothom, PuntMat i Fem Matemàtiques',
    url: 'https://serveiseducatius.xtec.cat/cesire/recursos/ambit-matematic/investiguem/',
    category: 'Didàctica de referència a Catalunya',
    summary:
      'Promou la resolució de problemes rics com a eix vertebrador de l’aula de Primària, combinant experimentació manipulativa, treball ordenat, simplificació, cerca de patrons i gestió positiva de l’error.',
    appContribution:
      'Fonamenta el repertori d’estratègies, els materials manipulatius suggerits (CPA), les preguntes per arrencar «fent coses» i l’anàlisi d’errors habituals a la guia docent.',
  },
  {
    id: 'nrich-maths',
    organization: 'NRICH Maths · University of Cambridge',
    title: 'Low Threshold, High Ceiling (LTHC) & Working Mathematically',
    url: 'https://nrich.maths.org/',
    category: 'Problemes oberts i inclusió',
    summary:
      'Projecte de la Universitat de Cambridge dedicat a tasques de «porta baixa i sostre alt» perquè tota la classe pugui entrar al mateix problema i arribar tan lluny com pugui especialitzant, generalitzant i convencent.',
    appContribution:
      'Inspira l’estructura de Porta baixa + Extensió «Què passaria si...?» a cada problema, les versions multinivell i la pauta «convèncer-te a tu → un company → un escèptic».',
  },
  {
    id: 'youcubed',
    organization: 'YouCubed · Stanford University (Jo Boaler)',
    title: 'Mathematical Mindsets & Visual Mathematics',
    url: 'https://www.youcubed.org/',
    category: 'Mentalitat de creixement i visualització',
    summary:
      'Recerca educativa sobre neurociència i aprenentatge matemàtic: tothom pot fer matemàtiques profundes, els errors fan créixer el cervell, i visualitzar i trobar múltiples camins val més que calcular de pressa.',
    appContribution:
      'Inspira els 15 diagrames visuals editables, la valoració de múltiples estratègies a la posada en comú i el bloc metacognitiu «Una altra manera» a les fitxes A4.',
  },
  {
    id: 'thinking-classrooms',
    organization: 'Peter Liljedahl · Simon Fraser University',
    title: 'Building Thinking Classrooms in Mathematics',
    url: 'https://www.buildingthinkingclassrooms.com/',
    category: 'Gestió d’aula pensant',
    summary:
      'Metodologia basada en tasques no rutinàries, grups cooperatius i preguntes que mantenen el pensament viu («keep thinking questions») sense reduir el repte a una recepta.',
    appContribution:
      'Dona forma a les preguntes de desbloqueig sense revelar la resposta dins la Guia docent i al format Cartell d’estació pensat per treballar dret en equip.',
  },
  {
    id: 'nctm-notice-wonder',
    organization: 'NCTM · National Council of Teachers of Mathematics',
    title: 'Notice & Wonder i Numberless Word Problems',
    url: 'https://www.nctm.org/noticeandwonder/',
    category: 'Comprensió lectora i sentit matemàtic',
    summary:
      'Rutina d’aula on primer s’observa la situació sense nombres ni pregunta («Què observes? Què et preguntes?») per construir comprensió real abans d’operar.',
    appContribution:
      'Articula el mode progressiu de 3 fases a la vista Pissarra (1. Observo i pregunto → 2. Dades revelades → 3. Repte complet).',
  },
  {
    id: 'polya-schoenfeld',
    organization: 'George Pólya & Alan Schoenfeld',
    title: 'How to Solve It & Mathematical Problem Solving',
    url: 'https://serveiseducatius.xtec.cat/cesire/',
    category: 'Heurística i metacognició',
    summary:
      'Marc clàssic de les 4 fases de resolució (Comprendre, Planificar, Executar i Comprovar) combinat amb l’autoregulació metacognitiva durant el procés.',
    appContribution:
      'Estructura la pauta de 4 passos de la fitxa A4 guiada, les 12 estratègies heurístiques i l’autoavaluació metacognitiva de l’alumnat.',
  },
  {
    id: 'decret-175-2022',
    organization: 'Departament d’Educació · Generalitat de Catalunya',
    title: 'Currículum d’Educació Primària (Decret 175/2022) · Sentits Matemàtics',
    url: 'https://curriculum.xtec.cat/',
    category: 'Marc curricular de Primària (1r–6è)',
    summary:
      'Organitza l’aprenentatge matemàtic de Cicle Inicial, Mitjà i Superior entorn dels sentits numèric, de la mesura, espacial, algebraic i estocàstic amb enfocament competencial.',
    appContribution:
      'Calibra els rangs numèrics, els blocs de contingut, els 4 processos matemàtics i la priorització evolutiva d’estratègies per a cada curs de 1r a 6è.',
  },
  {
    id: 'smith-stein-5-practices',
    organization: 'Margaret S. Smith & Mary Kay Stein · NCTM',
    title: '5 Practices for Orchestrating Productive Mathematics Discussions',
    url: 'https://www.nctm.org/Store/Products/5-Practices-for-Orchestrating-Productive-Mathematics-Discussions,-2nd-Edition/',
    category: 'Gestió de la conversa matemàtica',
    summary:
      'Model pràctic en 5 passos (Anticipar, Monitorar, Seleccionar, Seqüenciar i Connectar) perquè la posada en comú d’un problema es converteixi en un aprenentatge compartit i no en una simple correcció al pissarró.',
    appContribution:
      'Estructura la guia de conversa docent de cada repte i la secció de Didàctica a l’Aula dins de Recursos.',
  },
];

export function getGradeInfo(level: GradeLevel | string): GradeInfo {
  const normalized = normalizeLegacyLevel(level);
  return PRIMARY_GRADES.find((g) => g.level === normalized) ?? PRIMARY_GRADES[3];
}

export function getCycleForLevel(level: GradeLevel | string): PrimaryCycle {
  return getGradeInfo(level).cycle;
}

export function getCycleInfo(cycle: PrimaryCycle): CycleInfo {
  return PRIMARY_CYCLES.find((c) => c.id === cycle) ?? PRIMARY_CYCLES[1];
}

export const CUSTOM_STRATEGY_PRIORITIES_KEY = 'gimcamatica_custom_strategy_priorities_v1';

export type CustomStrategyPrioritiesMap = Partial<Record<GradeLevel, StrategyId[]>>;

export function loadCustomStrategyPriorities(): CustomStrategyPrioritiesMap {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(CUSTOM_STRATEGY_PRIORITIES_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return {};
    const result: CustomStrategyPrioritiesMap = {};
    for (const grade of PRIMARY_GRADES) {
      const list = parsed[grade.level];
      if (Array.isArray(list)) {
        const clean = Array.from(
          new Set(
            list
              .map((n: unknown) => Number(n))
              .filter((n: number) => Number.isInteger(n) && n >= 1 && n <= 12),
          ),
        ) as StrategyId[];
        if (clean.length > 0) {
          result[grade.level] = clean;
        }
      }
    }
    return result;
  } catch {
    return {};
  }
}

export function saveCustomStrategyPriorities(overrides: CustomStrategyPrioritiesMap): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(CUSTOM_STRATEGY_PRIORITIES_KEY, JSON.stringify(overrides));
  } catch {
    // Ignore storage quota errors
  }
}

export function getPriorityStrategyIdsForLevel(
  level: GradeLevel | string,
  customOverrides?: CustomStrategyPrioritiesMap,
): StrategyId[] {
  const grade = getGradeInfo(level);
  const overrides = customOverrides ?? loadCustomStrategyPriorities();
  const customList = overrides[grade.level];
  if (customList && customList.length > 0) {
    return customList;
  }
  return grade.priorityStrategies;
}

export function getStrategyPriorityForLevel(
  strategyId: StrategyId,
  level: GradeLevel | string,
  customOverrides?: CustomStrategyPrioritiesMap,
): StrategyPriority {
  const grade = getGradeInfo(level);
  const priorityIds = getPriorityStrategyIdsForLevel(grade.level, customOverrides);
  if (priorityIds.includes(strategyId)) {
    return 'prioritaria';
  }
  const strategy = STRATEGIES.find((s) => s.id === strategyId);
  if (!strategy) return 'recomanada';
  const basePriority = strategy.cyclePriority[grade.cycle];
  return basePriority === 'prioritaria' ? 'recomanada' : basePriority;
}

export function getPriorityStrategiesForLevel(
  level: GradeLevel | string,
  customOverrides?: CustomStrategyPrioritiesMap,
): StrategyInfo[] {
  const priorityIds = getPriorityStrategyIdsForLevel(level, customOverrides);
  const prioritySet = new Set(priorityIds);
  return STRATEGIES.filter((s) => prioritySet.has(s.id));
}

export function getTopicsForLevel(level: GradeLevel | string): MathTopicInfo[] {
  const cycle = getCycleForLevel(level);
  const matching = MATH_TOPICS.filter((t) => t.cycles.includes(cycle));
  return matching.length > 0 ? matching : MATH_TOPICS;
}

export function getThemesForLevel(level: GradeLevel | string): InterestThemeInfo[] {
  const cycle = getCycleForLevel(level);
  return INTEREST_THEMES_2026.filter((t) => t.cycles.includes(cycle));
}

export function normalizeLegacyLevel(raw?: string): GradeLevel {
  const clean = (raw || '').trim();
  const valid: GradeLevel[] = [
    '1r Primària',
    '2n Primària',
    '3r Primària',
    '4t Primària',
    '5è Primària',
    '6è Primària',
  ];
  if (valid.includes(clean as GradeLevel)) {
    return clean as GradeLevel;
  }
  const lower = clean.toLowerCase();
  if (lower.includes('1r') && !lower.includes('eso')) return '1r Primària';
  if (lower.includes('2n')) return '2n Primària';
  if (lower.includes('3r')) return '3r Primària';
  if (lower.includes('4t')) return '4t Primària';
  if (lower.includes('5è') || lower.includes('5e')) return '5è Primària';
  if (lower.includes('6è') || lower.includes('6e') || lower.includes('eso')) return '6è Primària';
  return '4t Primària';
}

export const CURRICULUM_PROCESSES: CurriculumProcessInfo[] = [
  {
    id: 'resolucio',
    code: 'P1',
    name: 'Resolució i exploració',
    shortName: 'Resolució',
    curriculumRef: 'Decret 175/2022 · CE1 i CE2',
    subtitle: 'Interpretar situacions, simplificar-les, estimar i explorar camins d’acció',
    strategyIds: [3, 9, 10],
  },
  {
    id: 'representacio',
    code: 'P2',
    name: 'Representació i comunicació',
    shortName: 'Representació',
    curriculumRef: 'Decret 175/2022 · CE6 i CE7',
    subtitle: 'Ordenar dades, dibuixar esquemes i traduir idees a llenguatge matemàtic',
    strategyIds: [1, 2, 4],
  },
  {
    id: 'connexions',
    code: 'P3',
    name: 'Connexions i modelització',
    shortName: 'Connexions',
    curriculumRef: 'Decret 175/2022 · CE5 i CE6',
    subtitle: 'Relacionar estructures, desfer transformacions i imaginar la solució acabada',
    strategyIds: [5, 6, 8],
  },
  {
    id: 'raonament',
    code: 'P4',
    name: 'Raonament i prova',
    shortName: 'Raonament',
    curriculumRef: 'Decret 175/2022 · CE3 i CE4',
    subtitle: 'Analitzar casos límit, descobrir regularitats, conjecturar i justificar',
    strategyIds: [7, 11, 12],
  },
];

export function getProcessById(processId: CurriculumProcessId): CurriculumProcessInfo {
  return CURRICULUM_PROCESSES.find((p) => p.id === processId) ?? CURRICULUM_PROCESSES[0];
}

export function getProcessForStrategy(strategyId: StrategyId): CurriculumProcessInfo {
  const strategy = STRATEGIES.find((s) => s.id === strategyId) ?? STRATEGIES[0];
  return getProcessById(strategy.processId);
}

export const STRATEGIES: StrategyInfo[] = [
  {
    id: 1,
    name: 'Organitzar',
    verb: 'ORDRE',
    processId: 'representacio',
    tagline: 'Poso les dades en ordre (llistes, grups o taules) per no deixar-me res.',
    whatIDo:
      'Disposar la informació de manera estructurada —en una llista ordenada, en categories o en una taula de doble entrada— per fer visibles relacions amagades.',
    whenHelpful:
      'Quan hi ha dades de diversos grups, combinacions possibles o comparacions; evita deixar-se casos o confondre totals amb parts.',
    keyQuestion: 'Com puc ordenar les dades perquè es vegi què passa?',
    helpingQuestions: [
      'Quines dades tinc i quines em falten?',
      'Puc ordenar-les per mida, dia, personatge o categoria?',
      'Una llista ordenada o una taula m’ajudarà a no repetir cap cas?',
    ],
    shortExample:
      'Fer una taula amb els equips en files i les rondes en columnes permet veure de cop qui ha fet més punts i quants en suma tota la classe.',
    cyclePriority: {CI: 'prioritaria', CM: 'prioritaria', CS: 'recomanada'},
    cycleExamples: {
      CI: 'Ordenar combinacions de 2 samarretes i 3 pantalons en una llista per no repetir-ne cap.',
      CM: 'Crear una taula de doble entrada per comparar els llibres llegits per cada grup durant 3 setmanes.',
      CS: 'Classificar dades d’una enquesta d’hàbits sostenibles en taules creuades i diagrames de Venn.',
    },
  },
  {
    id: 2,
    name: 'Dibuixar',
    verb: 'REPRESENTAR',
    processId: 'representacio',
    tagline: 'Faig un esquema o dibuix senzill per veure el que costa imaginar només llegint.',
    whatIDo:
      'Representar la situació amb un esquema, model de barres, recta numèrica, mapa o croquis que tradueixi el text en una imatge pensable.',
    whenHelpful:
      'Quan costa imaginar posicions, comparacions («més que», «el doble»), cantonades compartides o recorreguts.',
    keyQuestion: 'Què descobriré si represento la situació amb un dibuix o esquema?',
    helpingQuestions: [
      'Com ho puc representar amb quadrats, ratlles o barres sense fer un dibuix artístic?',
      'Quines parts s’han de veure relacionades?',
      'On col·loco les dades i el signe «?» al meu esquema?',
    ],
    shortExample:
      'Dibuixar dues barres de longitud diferent mostra de seguida que «tenir 6 cromos més» vol dir afegir un tros de 6 a la barra petita.',
    cyclePriority: {CI: 'prioritaria', CM: 'recomanada', CS: 'recomanada'},
    cycleExamples: {
      CI: 'Dibuixar els seients d’un minibus o les torres de blocs per comptar quantes places falten.',
      CM: 'Utilitzar un model de barres o una recta numèrica buida per comparar distàncies d’una excursió.',
      CS: 'Representar un recorregut de dron en un eix de coordenades o un plànol a escala.',
    },
  },
  {
    id: 3,
    name: 'Trossejar',
    verb: 'SIMPLIFICAR',
    processId: 'resolucio',
    tagline: 'Separo un repte gran en parts petites que sí que sé resoldre.',
    whatIDo:
      'Descompondre un problema complex en subproblemes o figures simples, resoldre cada part per separat i ajuntar els resultats amb cura.',
    whenHelpful:
      'Quan una figura té forma composta, un nombre és molt gran o el repte té diverses etapes seguides.',
    keyQuestion: 'Quina part petita puc resoldre primer i com les ajuntaré després?',
    helpingQuestions: [
      'Quina és la part més senzilla per on puc començar?',
      'Puc provar-ho primer amb nombres més petits o tallant la figura?',
      'Quan ajunti les parts, vigilo de no comptar res dues vegades?',
    ],
    shortExample:
      'Per trobar l’àrea d’un hort escolar en forma de L, el dividim en dos rectangles senzills i en sumem les superfícies.',
    cyclePriority: {CI: 'prioritaria', CM: 'prioritaria', CS: 'recomanada'},
    cycleExamples: {
      CI: 'Separar una col·lecció de 24 peces de construcció en grups de 10 i unitats soltes.',
      CM: 'Calcular el preu d’un berenar saludable separant el cost de la fruita, el pa i les begudes.',
      CS: 'Descompondre una pista poliesportiva composta en rectangles i triangles per calcular-ne l’àrea.',
    },
  },
  {
    id: 4,
    name: 'Codificar',
    verb: 'TRADUIR',
    processId: 'representacio',
    tagline: 'Converteixo les regles del problema en signes, operacions o símbols.',
    whatIDo:
      'Traduir la informació verbal a llenguatge matemàtic compacte: signes, operacions combinades, fletxes, coordenades o lletres/símbols.',
    whenHelpful:
      'Quan un joc o situació té regles de puntuació, premis, penalitzacions, receptes o instruccions pas a pas.',
    keyQuestion: 'Com puc escriure aquestes regles amb signes i operacions?',
    helpingQuestions: [
      'Quin símbol o operació representa cada regla?',
      'Puc resumir tota una frase en una expressió curta?',
      'Aquesta expressió em serveix per comprovar altres casos ràpidament?',
    ],
    shortExample:
      'En un torneig de robòtica, 4 proves superades (+5) i 2 penalitzacions (−2) es tradueixen en 4 × 5 − 2 × 2.',
    cyclePriority: {CI: 'exploratoria', CM: 'recomanada', CS: 'prioritaria'},
    cycleExamples: {
      CI: 'Utilitzar fletxes (↑ → ↓) per codificar el camí d’un robot Bee-Bot sobre una quadrícula.',
      CM: 'Escriure una expressió curta per calcular els punts d’una partida de bàsquet amb cistelles de 2 i 3 punts.',
      CS: 'Traduir tarifes, descomptes o regles d’un videojoc a expressions combinades o equacions senzilles.',
    },
  },
  {
    id: 5,
    name: 'Inversió',
    verb: 'ANAR ENRERE',
    processId: 'connexions',
    tagline: 'Començo pel resultat final i desfaig els passos fins a descobrir l’inici.',
    whatIDo:
      'Partir de l’estat final conegut i aplicar en ordre invers les operacions contràries fins a recuperar la quantitat inicial.',
    whenHelpful:
      'Quan sabem quant queda al final després de regalar, gastar, guanyar o transformar, però no sabem amb quant es va començar.',
    keyQuestion: 'Quin pas he de desfer primer per tornar a l’inici?',
    helpingQuestions: [
      'Quina quantitat conec del final de la història?',
      'Quin va ser l’últim canvi que va passar?',
      'Quina operació contrària desfà aquest canvi?',
    ],
    shortExample:
      'Si al final del joc tinc 18 monedes després d’haver-ne gastat 7 i haver-ne guanyat 5, desfem enrere: 18 − 5 + 7 = 20 monedes inicials.',
    cyclePriority: {CI: 'recomanada', CM: 'prioritaria', CS: 'recomanada'},
    cycleExamples: {
      CI: 'Si ara queden 9 galetes a la safata i n’hem menjat 5, quantes n’hi havia al principi?',
      CM: 'Desfer dues parades d’un autobús escolar on pugen i baixen infants fins a saber quants en van sortir.',
      CS: 'Recuperar el preu original d’una bicicleta abans d’un descompte del 20% o de dues etapes encadenades.',
    },
  },
  {
    id: 6,
    name: 'Analogia',
    verb: 'CONNECTAR',
    processId: 'connexions',
    tagline: 'Recordo un repte que funcionava igual i aplico la mateixa idea al nou context.',
    whatIDo:
      'Reconèixer que el problema actual comparteix estructura matemàtica amb un altre problema conegut, encara que canviïn els objectes o personatges.',
    whenHelpful:
      'Quan el conte sembla nou, però les relacions (repartir, emparellar, comparar, encadenar) funcionen exactament igual que un repte anterior.',
    keyQuestion: 'A quin altre problema que ja sé resoldre s’assembla aquest?',
    helpingQuestions: [
      'Què és equivalent entre aquesta situació i una altra que ja hem fet?',
      'Quin esquema o taula ens va funcionar aquell dia?',
      'Hi ha alguna regla nova que haguem de tenir en compte?',
    ],
    shortExample:
      'Comptar totes les partides d’un torneig tots contra tots de 5 equips funciona igual que comptar les encaixades de mans entre 5 amigues.',
    cyclePriority: {CI: 'recomanada', CM: 'prioritaria', CS: 'prioritaria'},
    cycleExamples: {
      CI: 'Veure que repartir 12 bales entre 3 caixes funciona igual que repartir 12 maduixes en 3 plats.',
      CM: 'Connectar un problema de perímetre d’un jardí amb un de posar marc a un pòster.',
      CS: 'Relacionar el recompte de connexions d’una xarxa de satèl·lits amb les diagonals d’un polígon.',
    },
  },
  {
    id: 7,
    name: 'Casos extrems',
    verb: 'PORTAR AL LÍMIT',
    processId: 'raonament',
    tagline: 'Imagino el cas més extrem o la pitjor sort possible per assegurar un resultat.',
    whatIDo:
      'Examinar el mínim, el màxim o el pitjor escenari imaginable per fer visibles els límits i distingir entre «pot passar» i «passarà segur».',
    whenHelpful:
      'Quan cal garantir una certesa sense mirar, decidir un mínim necessari o comprovar si un pla aguanta en el cas límit.',
    keyQuestion: 'Què és el pitjor que podria passar abans d’aconseguir-ho segur?',
    helpingQuestions: [
      'Què passa si tinc la màxima mala sort possible?',
      'Quin és el valor més petit i el més gran que podria sortir?',
      'Un cop passa el pitjor cas, què assegura el següent element?',
    ],
    shortExample:
      'Si una caixa té fitxes de 3 colors i les treus sense mirar, amb 3 fitxes podrien ser totes diferents; la 4a garanteix tenir-ne dues iguals.',
    cyclePriority: {CI: 'exploratoria', CM: 'exploratoria', CS: 'prioritaria'},
    cycleExamples: {
      CI: 'Treure mitjons de 2 colors d’un calaix a les fosques per tenir una parella igual.',
      CM: 'Assegurar quants sobres de cromos o peces de 3 colors cal agafar sense mirar per repetir color.',
      CS: 'Aplicar el principi del colomar i acotar mínims/màxims en problemes de lògica i pressupostos.',
    },
  },
  {
    id: 8,
    name: 'Suposició de problema resolt',
    verb: 'IMAGINAR EL FINAL',
    processId: 'connexions',
    tagline: 'Imagino que ja tinc la solució feta i miro quines condicions ha de complir.',
    whatIDo:
      'Visualitzar o dibuixar la resposta ja trobada (amb barres, balances o esquemes) per veure quines igualtats i propietats permeten deduir les incògnites.',
    whenHelpful:
      'Quan coneixem el total i una diferència o proporció entre dues quantitats desconegudes, o una balança en equilibri.',
    keyQuestion: 'Si ja estigués resolt, què hauria de ser veritat a la força?',
    helpingQuestions: [
      'Quines condicions compleixen alhora les peces de la solució?',
      'Com queda el dibuix de barres o la balança quan ja està equilibrat?',
      'Si trec la diferència que sobra, què em queda d’igual?',
    ],
    shortExample:
      'Si un còmic i un estoig costen junts 22 € i l’estoig val 4 € més, imaginem dues parts iguals més 4 €: (22 − 4) ÷ 2 = 9 € i 13 €.',
    cyclePriority: {CI: 'exploratoria', CM: 'recomanada', CS: 'prioritaria'},
    cycleExamples: {
      CI: 'Equilibrar una balança amb blocs iguals i peses conegudes.',
      CM: 'Trobar dues quantitats sabent la seva suma i que una és el doble de l’altra dibuixant 3 blocs iguals.',
      CS: 'Resoldre sistemes visuals amb balances o relacions de suma i diferència abans de l’àlgebra formal.',
    },
  },
  {
    id: 9,
    name: 'Estimar',
    verb: 'APROXIMAR',
    processId: 'resolucio',
    tagline: 'Anticipo una resposta aproximada i comprovo si el meu resultat té sentit.',
    whatIDo:
      'Arrodonir dades i utilitzar referents coneguts per preveure l’ordre de magnitud abans de fer el càlcul exacte o per descartar respostes absurdes.',
    whenHelpful:
      'Quan treballem amb mesures, pressupostos, nombres grans o opcions molt separades; protegeix d’errors de càlcul.',
    keyQuestion: 'Sense calcular-ho exactament, al voltant de quin nombre ha d’estar?',
    helpingQuestions: [
      'Quins nombres rodons són a prop de les dades?',
      'El resultat serà més a prop de 10, de 100 o de 1.000?',
      'El meu resultat final coincideix amb l’estimació inicial?',
    ],
    shortExample:
      'Si comprem 4 jocs de 19 €, aproximem 4 × 20 = 80 € i sabem de seguida que 76 € té sentit i 760 € seria impossible.',
    cyclePriority: {CI: 'recomanada', CM: 'prioritaria', CS: 'recomanada'},
    cycleExamples: {
      CI: 'Estimar si en un pot transparent hi caben aproximadament 10, 30 o 100 bales comparant amb un grapat de 10.',
      CM: 'Anticipar si amb un bitllet de 50 € tindrem prou per comprar 3 articles de 14 €, 18 € i 12 €.',
      CS: 'Estimar consums d’aigua anuals, distàncies de caminades o pressupostos de colònies abans de calcular.',
    },
  },
  {
    id: 10,
    name: 'Tempteig',
    verb: 'PROVAR I AJUSTAR',
    processId: 'resolucio',
    tagline: 'Provo una possibilitat amb criteri, miro què passa i ajusto el següent intent.',
    whatIDo:
      'Assajar una solució plausible de forma ordenada, comprovar si s’hi acosta per excés o per defecte i fer servir aquesta pista per millorar la prova següent.',
    whenHelpful:
      'Quan busquem una combinació que compleixi dues condicions alhora; no és endevinar a l’atzar, sinó aprendre de cada prova.',
    keyQuestion: 'Què m’ha ensenyat aquest intent per millorar el següent?',
    helpingQuestions: [
      'Quina primera prova fàcil em donarà bona informació?',
      'M’he quedat curt o m’he passat? De quant?',
      'Si anoto cada intent en una taula, cap a on he d’ajustar?',
    ],
    shortExample:
      'Provar 4 bicicletes i 4 tricicles dona 20 rodes; si en necessitem 22, canviem 2 bicicletes per 2 tricicles i arribem a 22 rodes.',
    cyclePriority: {CI: 'prioritaria', CM: 'recomanada', CS: 'recomanada'},
    cycleExamples: {
      CI: 'Trobar quines monedes d’1 € i 2 € sumen exactament 7 € provant combinacions amb monedes reals.',
      CM: 'Descobrir quants equips de 3 i de 4 jugadors formen un grup de 22 infants anotant els intents.',
      CS: 'Ajustar combinacions de packs d’entrades o càrregues de vehicles amb dues restriccions simultànies.',
    },
  },
  {
    id: 11,
    name: 'Cerca de regularitats',
    verb: 'VEURE EL PATRÓ',
    processId: 'raonament',
    tagline: 'Observo què es repeteix i què canvia per predir el pas següent.',
    whatIDo:
      'Comparar casos ordenats (pas 1, pas 2, pas 3...) en sèries visuals o numèriques per descobrir la llei de creixement o repetició.',
    whenHelpful:
      'Quan un disseny creix per fases, un cicle es repeteix (dies, colors, rajoles) o volem arribar al pas 10 o 50 sense dibuixar-los tots.',
    keyQuestion: 'Què canvia sempre d’un pas al següent i què es manté fix?',
    helpingQuestions: [
      'Quants elements nous s’afegeixen a cada figura o pas?',
      'Si poso els primers 4 casos en una taula, quina pauta apareix?',
      'Puc predir el pas 10 sense haver de dibuixar-los tots?',
    ],
    shortExample:
      'Si cada taula nova afegeix 2 cadires més (4, 6, 8, 10...), podem predir quantes cadires cabran en 10 taules seguides.',
    cyclePriority: {CI: 'prioritaria', CM: 'prioritaria', CS: 'prioritaria'},
    cycleExamples: {
      CI: 'Continuar una sanefa de peces de colors (vermell-blau-groc) i saber quin color toca al lloc 10.',
      CM: 'Descobrir quants policubs calen per fer escales o torres de 1, 2, 3, 4 i 10 graons.',
      CS: 'Analitzar marcs de píxels LED o seqüències geomètriques per trobar la regla del pas 20 o del pas n.',
    },
  },
  {
    id: 12,
    name: 'Inducció',
    verb: 'CONJECTURAR',
    processId: 'raonament',
    tagline: 'Provo casos particulars, formulo una regla general i intento posar-la a prova.',
    whatIDo:
      'Experimentar amb exemples petits, emetre una conjectura («sempre passa que...»), buscar possibles contraexemples i justificar per què es compleix.',
    whenHelpful:
      'En investigacions matemàtiques obertes (NRICH / CESIRE) on cal descobrir propietats dels nombres, parells/senars, paritat o fórmules generals.',
    keyQuestion: 'Funciona sempre aquesta regla o puc trobar un cas que la trenqui?',
    helpingQuestions: [
      'Què passa en els casos 1, 2, 3 i 4?',
      'Quina regla general t’atreveixes a formular amb les teves paraules?',
      'Com convenceries un company escèptic que sempre funciona?',
    ],
    shortExample:
      'Provar la suma de tres nombres consecutius (1+2+3=6, 4+5+6=15, 7+8+9=24) porta a conjecturar i demostrar que sempre és el triple del del mig.',
    cyclePriority: {CI: 'exploratoria', CM: 'exploratoria', CS: 'prioritaria'},
    cycleExamples: {
      CI: 'Explorar què passa quan sumem dos nombres parells amb policubs (sempre fan parelles exactes).',
      CM: 'Investigar si la suma de dos nombres senars sempre dona un nombre parell provant diversos casos.',
      CS: 'Formular una regla general per al nombre de rajoles d’una vora o per a propietats de múltiples i potències.',
    },
  },
];

export const STRATEGY_CONFUSIONS: StrategyConfusion[] = [
  {
    pairTitle: 'Organitzar vs. Dibuixar',
    explanation:
      'Organitzar ordena la informació (llistes, taules, categories) per no perdre casos; Dibuixar representa relacions visuals o espacials (barres, mapes, formes) per fer visible l’estructura.',
  },
  {
    pairTitle: 'Tempteig vs. Endevinar a l’atzar',
    explanation:
      'Endevinar és provar nombres sense criteri. El tempteig sistemàtic aprofita cada intent per ajustar el següent cap a la solució correcta.',
  },
  {
    pairTitle: 'Cerca de regularitats vs. Inducció',
    explanation:
      'La cerca de regularitats detecta què es repeteix o com creix una seqüència; la inducció fa un pas més enllà: formula una conjectura general, busca contraexemples i intenta convèncer per què sempre es compleix.',
  },
  {
    pairTitle: 'Inversió vs. Suposició de problema resolt',
    explanation:
      'A la inversió coneixem una seqüència de transformacions fins a un valor final i la desfem cap enrere. A la suposició de problema resolt imaginem la configuració final (p. ex. barres o balança) per deduir relacions simultànies.',
  },
];

export const MATH_TOPICS: MathTopicInfo[] = [
  {
    id: 'sumes-restes',
    name: 'Sentit numèric, sumes i restes',
    shortName: 'Sumes i restes',
    cycleFocus: 'CI · CM (1r–4t)',
    cycles: ['CI', 'CM'],
    defaultLevel: '2n Primària',
    description:
      'Composició i descomposició numèrica, sumes i restes amb sentit (ajuntar, separar, comparar, igualar) i càlcul mental estratègic.',
    curriculumKeywords: ['descomposició', 'diferència', 'comparació', 'dobles', 'càlcul mental'],
    suggestedStrategies: [2, 1, 5, 10],
  },
  {
    id: 'mult-div',
    name: 'Multiplicacions, divisions i repartiments',
    shortName: 'Mult. i divisions',
    cycleFocus: 'CI (2n) · CM · CS',
    cycles: ['CI', 'CM', 'CS'],
    defaultLevel: '3r Primària',
    description:
      'Agrupaments iguals, disposicions rectangulars, repartiments equitatius, significat del residu i relació multiplicació–divisió.',
    curriculumKeywords: ['grups iguals', 'matrius', 'repartiment', 'residu', 'doble i triple'],
    suggestedStrategies: [2, 3, 1, 9],
  },
  {
    id: 'operacions-enters',
    name: 'Operacions combinades i nombres enters',
    shortName: 'Combinades i enters',
    cycleFocus: 'CM (4t) · CS (5è–6è)',
    cycles: ['CM', 'CS'],
    defaultLevel: '5è Primària',
    description:
      'Càlcul amb diverses operacions, parèntesis, puntuacions positives/negatives, temperatures i variacions d’altitud.',
    curriculumKeywords: ['operacions combinades', 'parèntesis', 'negatius', 'temperatures', 'puntuacions'],
    suggestedStrategies: [4, 5, 2, 9],
  },
  {
    id: 'fraccions-percentatges',
    name: 'Fraccions, decimals i percentatges',
    shortName: 'Fraccions i decimals',
    cycleFocus: 'CM · CS (3r–6è)',
    cycles: ['CM', 'CS'],
    defaultLevel: '5è Primària',
    description:
      'Parts d’un tot (1/2, 1/4, 3/4), fraccions equivalents, decimals en diners i mesures, i percentatges quotidians (10%, 25%, 50%).',
    curriculumKeywords: ['fraccions', 'decimals', 'percentatges', 'parts del tot', 'equivalència'],
    suggestedStrategies: [2, 3, 5, 8],
  },
  {
    id: 'multiples-divisors',
    name: 'Múltiples, divisors i divisibilitat',
    shortName: 'Múltiples i divisors',
    cycleFocus: 'CS (5è–6è)',
    cycles: ['CS'],
    defaultLevel: '6è Primària',
    description:
      'Cicles de coincidència (m.c.m.), repartiments exactes màxims (M.C.D.), nombres primers i compostos i propietats numèriques.',
    curriculumKeywords: ['múltiples', 'divisors', 'coincidència', 'nombres primers', 'divisibilitat'],
    suggestedStrategies: [1, 11, 12, 10],
  },
  {
    id: 'potencies-arrels',
    name: 'Potències, quadrats i creixement ràpid',
    shortName: 'Potències i quadrats',
    cycleFocus: 'CS (5è–6è)',
    cycles: ['CS'],
    defaultLevel: '6è Primària',
    description:
      'Quadrats i cubs perfectes en contextos geomètrics, potències de base 2 i 10 i creixement multiplicatiu.',
    curriculumKeywords: ['quadrats', 'cubs', 'potències', 'creixement', 'ramificació'],
    suggestedStrategies: [11, 12, 2, 4],
  },
  {
    id: 'geometria-arees',
    name: 'Geometria, espai, perímetres i àrees',
    shortName: 'Geometria i àrees',
    cycleFocus: 'Tota Primària (1r–6è)',
    cycles: ['CI', 'CM', 'CS'],
    defaultLevel: '4t Primària',
    description:
      'Formes planes i cossos 3D, simetries, construccions amb blocs, perímetres, àrees de polígons i figures compostes.',
    curriculumKeywords: ['polígons', 'simetria', 'perímetre', 'àrea', 'figures compostes'],
    suggestedStrategies: [2, 3, 6, 11],
  },
  {
    id: 'mesura-proporcionalitat',
    name: 'Mesura, temps, diners i proporcionalitat',
    shortName: 'Mesura i diners',
    cycleFocus: 'Tota Primària (1r–6è)',
    cycles: ['CI', 'CM', 'CS'],
    defaultLevel: '4t Primària',
    description:
      'Longitud, massa, capacitat, hores i minuts, euros i cèntims, estimació de mesures i proporcionalitat directa.',
    curriculumKeywords: ['temps', 'euros', 'unitats', 'estimació', 'proporcionalitat'],
    suggestedStrategies: [9, 1, 3, 5],
  },
  {
    id: 'coordenades-grafics',
    name: 'Coordenades, dades, gràfics i atzar',
    shortName: 'Dades i coordenades',
    cycleFocus: 'Tota Primària (1r–6è)',
    cycles: ['CI', 'CM', 'CS'],
    defaultLevel: '4t Primària',
    description:
      'Lectura i creació de pictogrames i gràfics de barres, recorreguts en quadrícula, coordenades i nocions d’atzar.',
    curriculumKeywords: ['gràfics', 'taules', 'coordenades', 'quadrícula', 'probabilitat'],
    suggestedStrategies: [1, 2, 4, 9],
  },
  {
    id: 'patrons-algebra',
    name: 'Patrons, regularitats i pensament algebraic',
    shortName: 'Patrons i precàlcul',
    cycleFocus: 'Tota Primària (1r–6è)',
    cycles: ['CI', 'CM', 'CS'],
    defaultLevel: '3r Primària',
    description:
      'Sèries visuals i numèriques, balances d’equivalència, relacions funcionals i expressió de regles generals.',
    curriculumKeywords: ['patrons', 'sèries', 'equivalència', 'balança', 'regla general'],
    suggestedStrategies: [11, 12, 8, 4],
  },
  {
    id: 'logica-combinatoria',
    name: 'Lògica, combinatòria i deducció',
    shortName: 'Lògica i combinatòria',
    cycleFocus: 'Tota Primària (1r–6è)',
    cycles: ['CI', 'CM', 'CS'],
    defaultLevel: '5è Primària',
    description:
      'Recompte ordenat de combinacions, deducció amb pistes, arbres de possibilitats i raonament de pitjor cas.',
    curriculumKeywords: ['combinacions', 'deducció', 'arbre', 'pistes', 'pitjor cas'],
    suggestedStrategies: [1, 7, 10, 6],
  },
];

export const OFFICIAL_CHALLENGES: Challenge[] = [
  // ======================== 1r PRIMÀRIA (CI) ========================
  {
    id: 'prim-1r-01',
    code: 'REPTE 01',
    title: 'Les torres de blocs de la Mia i en Biel',
    strategyId: 2,
    secondaryStrategyIds: [10],
    topicId: 'sumes-restes',
    level: '1r Primària',
    difficulty: 2,
    statement:
      'La Mia ha construït una torre amb 8 blocs blaus. En Biel ha fet una torre que té 5 blocs més que la de la Mia. Quants blocs han fet servir entre tots dos per construir les dues torres?',
    numberlessStatement:
      'La Mia ha construït una torre amb blocs blaus. En Biel ha fet una torre més alta que la de la Mia amb uns quants blocs més.',
    hint: 'Dibuixa primer la torre de la Mia amb 8 quadrats i, al costat, la d’en Biel igual de llarga més 5 blocs afegits.',
    hintLevel2: 'La torre d’en Biel té 8 + 5 = 13 blocs. Ara suma els blocs de la Mia (8) i els d’en Biel (13).',
    startingQuestions: [
      'Quina de les dues torres és més alta?',
      'Pots construir les dues torres amb policubs abans de comptar el total?',
    ],
    lowThresholdEntry:
      'Construeix amb policubs la torre de la Mia (8 blocs) i fes-ne una altra igual al costat; després afegeix-hi 5 blocs més.',
    highCeilingExtension:
      'I si entre tots dos tinguessin exactament 25 blocs i la torre d’en Biel continués tenint 5 blocs més, quants blocs tindria cada torre?',
    manipulatives: ['Policubs', 'Reglets de Cuisenaire', 'Recta numèrica fins a 30'],
    solutionSteps: [
      'Representem la torre de la Mia: 8 blocs.',
      'La torre d’en Biel té 5 blocs més: 8 + 5 = 13 blocs.',
      'Ajuntem les dues torres per saber el total: 8 + 13 = 21 blocs.',
    ],
    finalAnswer: '21 blocs en total (8 de la Mia i 13 d’en Biel).',
    diagram: {
      type: 'bars',
      title: 'Blocs de cada torre',
      items: [
        {label: 'Torre de la Mia', value: 8, unit: 'blocs'},
        {label: 'Torre d’en Biel (+5)', value: 13, unit: 'blocs'},
      ],
    },
    teacherGuide: {
      expectedApproaches: [
        'Construir dues torres físiques amb policubs i comptar-les d’un en un o agrupant en una desena.',
        'Dibuixar quadrats o barres i fer 8 + 5 = 13, i després 13 + 8 = 21 fent salts a la recta (+7 fins a 20 i +1).',
      ],
      commonErrors: [
        'Sumar directament 8 + 5 = 13 i creure que 13 ja és el total dels dos infants (error clàssic de problema en 2 passos).',
      ],
      unblockingQuestions: [
        'Aquest 13 que has trobat, de qui són aquests blocs?',
        'Si ajuntem les dues torres damunt la taula, hi ha més o menys de 13 blocs?',
      ],
      convincingPrompt:
        'Explica a la teva parella amb els policubs per què la resposta no pot ser 13.',
    },
    qualityChecks: {clearQuestion: true, allDataPresent: true, invitesThinking: true, verifiable: true},
    isOfficial: true,
    updatedAt: '2026-09-01',
  },
  {
    id: 'prim-1r-02',
    code: 'REPTE 02',
    title: 'El collar de dinosaures repetits',
    strategyId: 11,
    secondaryStrategyIds: [2],
    topicId: 'patrons-algebra',
    level: '1r Primària',
    difficulty: 2,
    statement:
      'En Leo fa una fila d’enganxines de dinosaures seguint sempre el mateix ordre: verd, groc, blau, verd, groc, blau... Si vol posar 14 enganxines en total, de quin color serà la número 14?',
    numberlessStatement:
      'En Leo fa una fila llarga d’enganxines de dinosaures repetint sempre el mateix ordre de colors.',
    hint: 'Agrupa les enganxines de 3 en 3 (verd, groc, blau) i numera els grups.',
    hintLevel2: 'Les enganxines 3, 6, 9 i 12 són blaves. Compta dues posicions més des del 12: 13 és verd i 14 és...',
    startingQuestions: [
      'Quants colors formen el grup que es repeteix?',
      'De quin color és l’enganxina número 6? I la número 9?',
    ],
    lowThresholdEntry:
      'Col·loca fitxes de tres colors en fila fins arribar a 14 i toca-les amb el dit comptant en veu alta.',
    highCeilingExtension:
      'Què passaria si en Leo fes una fila de 30 enganxines? I quantes enganxines verdes hi hauria en les 14 primeres?',
    manipulatives: ['Fitxes bicolors o de colors', 'Policubs de 3 colors', 'Tira numèrica fins a 20'],
    solutionSteps: [
      'El patró té 3 colors que es repeteixen: 1-verd, 2-groc, 3-blau.',
      'Cada bloc de 3 acaba en blau: posicions 3, 6, 9 i 12 són blaves.',
      'Continuem des de la 12: la 13 és verda i la 14 és groga.',
    ],
    finalAnswer: 'L’enganxina número 14 serà de color groc.',
    diagram: {
      type: 'color-items',
      title: 'Seqüència que es repeteix (cada 3)',
      colors: [
        {name: '1r · Verd', hex: '#16A34A'},
        {name: '2n · Groc', hex: '#EAB308'},
        {name: '3r · Blau', hex: '#0284C7'},
      ],
      caption: 'El grup de 3 colors es repeteix fins arribar a la posició 14',
    },
    teacherGuide: {
      expectedApproaches: [
        'Fer la sèrie sencera amb policubs o cercles pintats fins a 14.',
        'Adonar-se que el blau cau al 3, 6, 9, 12 i fer salts de 3 en 3.',
      ],
      commonErrors: [
        'Començar a comptar el patró des del 0 o saltar-se un color al canviar de línia al paper.',
      ],
      unblockingQuestions: [
        'On acaba el primer grup complet de colors? I el segon?',
        'Pots encerclar els grups de 3 sobre el teu dibuix?',
      ],
      convincingPrompt:
        'Com pots saber de quin color serà la número 15 sense haver de dibuixar fins a 15?',
    },
    qualityChecks: {clearQuestion: true, allDataPresent: true, invitesThinking: true, verifiable: true},
    isOfficial: true,
    updatedAt: '2026-09-01',
  },

  // ======================== 2n PRIMÀRIA (CI) ========================
  {
    id: 'prim-2n-01',
    code: 'REPTE 03',
    title: 'Monedes per comprar un paquet de cromos',
    strategyId: 1,
    secondaryStrategyIds: [10],
    topicId: 'mesura-proporcionalitat',
    level: '2n Primària',
    difficulty: 3,
    statement:
      'Un àlbum especial de cromos de mascotes costa 9 €. La Jana només té monedes d’1 € i de 2 €. De quantes maneres diferents pot pagar exactament els 9 € sense que li hagin de tornar canvi?',
    numberlessStatement:
      'La Jana vol comprar un àlbum de cromos de mascotes pagant l’import exacte només amb dos tipus de monedes.',
    hint: 'Comença provant quantes monedes de 2 € pots posar com a màxim (4 monedes = 8 €) i ves baixant ordenadament.',
    hintLevel2: 'Prova amb 4, 3, 2, 1 i 0 monedes de 2 €, i completa cada fila fins a 9 € amb monedes d’1 €.',
    startingQuestions: [
      'Pots pagar 9 € fent servir només monedes de 2 €? Per què?',
      'Com podem anotar les solucions perquè no en repetim cap?',
    ],
    lowThresholdEntry:
      'Troba amb monedes reals una sola manera de fer 9 €; després canvia una moneda de 2 € per dues d’1 €.',
    highCeilingExtension:
      'Què passaria si l’àlbum costés 12 €? I si la Jana també pogués fer servir un bitllet de 5 €?',
    manipulatives: ['Monedes i bitllets', 'Taula de registre', 'Reglets (1 i 2)'],
    solutionSteps: [
      'Organitzem les possibilitats segons el nombre de monedes de 2 € (de més a menys):',
      '4 de 2 € + 1 d’1 € = 9 €;  3 de 2 € + 3 d’1 € = 9 €;  2 de 2 € + 5 d’1 € = 9 €.',
      '1 de 2 € + 7 d’1 € = 9 €;  0 de 2 € + 9 d’1 € = 9 €.',
      'En comptem totes les combinacions sense deixar-ne cap: 5 maneres diferents.',
    ],
    finalAnswer: '5 maneres diferents de pagar exactament 9 €.',
    diagram: {
      type: 'double-entry-table',
      title: 'Taula ordenada de combinacions fins a 9 €',
      cornerLabel: 'Opció',
      colHeaders: ['Monedes 2 €', 'Monedes 1 €', 'Total'],
      rowHeaders: ['A', 'B', 'C', 'D', 'E'],
      cells: [
        ['4', '1', '9 €'],
        ['3', '?', '9 €'],
        ['2', '?', '9 €'],
        ['?', '?', '9 €'],
        ['0', '?', '9 €'],
      ],
      caption: 'Anar baixant d’una en una les monedes de 2 € assegura no deixar-se cap cas',
    },
    teacherGuide: {
      expectedApproaches: [
        'Manipular monedes i fer bescanvis (canviar una moneda de 2 € per dues d’1 €) anotant cada resultat.',
        'Omplir una taula ordenada començant per 0 monedes de 2 € o per 4 monedes de 2 €.',
      ],
      commonErrors: [
        'Oblidar el cas extrem de «0 monedes de 2 € i 9 monedes d’1 €».',
        'Repetir una mateixa combinació en diferent ordre (p. ex. 2+2+1+1+1+1+1 i 1+2+1+2+1+1+1).',
      ],
      unblockingQuestions: [
        'Si ja tens una manera de fer 9 €, com en pots fabricar una altra canviant només una moneda?',
        'Com sabem segur que no n’hi ha una sisena?',
      ],
      convincingPrompt:
        'Convènç el teu equip que no falta cap combinació ordenant les vostres respostes.',
    },
    qualityChecks: {clearQuestion: true, allDataPresent: true, invitesThinking: true, verifiable: true},
    isOfficial: true,
    updatedAt: '2026-09-01',
  },
  {
    id: 'prim-2n-02',
    code: 'REPTE 04',
    title: 'Rodes al circuit de robots de l’aula',
    strategyId: 10,
    secondaryStrategyIds: [2],
    topicId: 'mult-div',
    level: '2n Primària',
    difficulty: 3,
    statement:
      'Al taller de robòtica hi ha 6 robots petits sobre la taula. Alguns robots tenen 2 rodes i d’altres en tenen 4. Si en total comptem 18 rodes, quants robots hi ha de cada tipus?',
    numberlessStatement:
      'Al taller de robòtica hi ha diversos robots petits sobre la taula; alguns van amb menys rodes i d’altres amb més.',
    hint: 'Comença provant 3 robots de cada tipus (3 de 2 rodes i 3 de 4 rodes), compta quantes rodes surten i ajusta.',
    hintLevel2: '3 × 2 + 3 × 4 = 6 + 12 = 18 rodes! Comprova que sumen exactament 6 robots i 18 rodes.',
    startingQuestions: [
      'Si tots 6 robots tinguessin només 2 rodes, quantes rodes hi hauria?',
      'Quantes rodes guanyes cada vegada que canvies un robot de 2 rodes per un de 4?',
    ],
    lowThresholdEntry:
      'Dibuixa 6 cossos de robot i posa 2 rodes a cadascun; després ves afegint parelles de rodes fins arribar a 18.',
    highCeilingExtension:
      'Què passaria si hi hagués 6 robots i 20 rodes? I podria haver-hi 19 rodes en total? Explica per què.',
    manipulatives: ['Fitxes (rodes)', 'Policubs', 'Dibuix esquemàtic'],
    solutionSteps: [
      'Dibuixem 6 robots i posem 2 rodes a cada robot: 6 × 2 = 12 rodes.',
      'Ens falten 18 − 12 = 6 rodes per col·locar.',
      'Afegim 2 rodes extra a cada robot fins a gastar les 6 rodes: 3 robots passen a tenir 4 rodes.',
      'Comprovació: 3 × 4 + 3 × 2 = 12 + 6 = 18 rodes i 3 + 3 = 6 robots.',
    ],
    finalAnswer: '3 robots de 4 rodes i 3 robots de 2 rodes.',
    diagram: {
      type: 'number-boxes',
      title: 'Dades del taller de robòtica',
      boxes: [
        {label: 'Total robots', value: '6 robots'},
        {label: 'Tipus', value: '2 o 4 rodes'},
        {label: 'Total rodes', value: '18 rodes'},
      ],
      caption: 'Prova una combinació de 6 robots i ajusta fins a sumar exactament 18 rodes',
    },
    teacherGuide: {
      expectedApproaches: [
        'Tempteig ordenat: provar (4 i 2), (3 i 3), anotant els totals.',
        'Mètode visual: posar 2 fitxes a cadascun dels 6 robots (12) i repartir les 6 fitxes restants de 2 en 2.',
      ],
      commonErrors: [
        'Trobar rodes que sumin 18 (p. ex. 9 robots de 2 rodes) oblidant la condició que en total són 6 robots.',
      ],
      unblockingQuestions: [
        'A la teva prova, es compleixen les dues pistes alhora (6 robots i 18 rodes)?',
        'Si t’has passat de rodes, necessites més robots de 2 o de 4 rodes?',
      ],
      convincingPrompt:
        'Explica per què amb aquests dos tipus de robots mai no podríem comptar un nombre senar de rodes com 19.',
    },
    qualityChecks: {clearQuestion: true, allDataPresent: true, invitesThinking: true, verifiable: true},
    isOfficial: true,
    updatedAt: '2026-09-01',
  },

  // ======================== 3r PRIMÀRIA (CM) ========================
  {
    id: 'prim-3r-01',
    code: 'REPTE 05',
    title: 'La base secreta al món de blocs',
    strategyId: 3,
    secondaryStrategyIds: [2],
    topicId: 'geometria-arees',
    level: '3r Primària',
    difficulty: 3,
    statement:
      'En un videojoc de construcció de mons, l’Ona dissenya el terra d’una base en forma de L. El rectangle gran fa 8 blocs d’amplada per 6 blocs d’alçada, però li ha retallat un racó de 3 blocs per 2 blocs per fer-hi un petit jardí. Quants blocs de terra necessita per cobrir tota la base?',
    numberlessStatement:
      'L’Ona dissenya en un videojoc de construcció el terra d’una base en forma de L retallant una cantonada per posar-hi un jardí.',
    hint: 'Trosseja la L en dos rectangles senzills o calcula el rectangle sencer i resta-li el jardí retallat.',
    hintLevel2: 'Rectangle sencer: 8 × 6 = 48 blocs. Racó del jardí: 3 × 2 = 6 blocs. Ara resta les dues quantitats.',
    startingQuestions: [
      'De quantes maneres diferents pots dividir aquesta L en dos rectangles?',
      'Et surt el mateix resultat si calcules el rectangle gran i hi restes el racó?',
    ],
    lowThresholdEntry:
      'Dibuixa la figura sobre paper quadriculat (1 quadret = 1 bloc) i pinta els dos rectangles en colors diferents.',
    highCeilingExtension:
      'Quants blocs de tanca necessitarà l’Ona per envoltar tot el perímetre exterior de la base? Canvia el perímetre respecte al rectangle sencer de 8 × 6?',
    manipulatives: ['Graella quadriculada', 'Policubs', 'Geoplà i gomes'],
    solutionSteps: [
      'Camí 1 (restar el retall): rectangle complet = 8 × 6 = 48 blocs; jardí = 3 × 2 = 6 blocs; total = 48 − 6 = 42 blocs.',
      'Camí 2 (trossejar en dos rectangles): part esquerra de 5 × 6 = 30 blocs + part inferior dreta de 3 × 4 = 12 blocs; 30 + 12 = 42 blocs.',
    ],
    finalAnswer: '42 blocs de terra.',
    diagram: {
      type: 'l-shape',
      outerW: 8,
      outerH: 6,
      cutW: 3,
      cutH: 2,
      unit: 'blocs',
      label: 'Planta de la base en forma de L',
    },
    teacherGuide: {
      expectedApproaches: [
        'Descomposició vertical en dos rectangles (5×6 + 3×4).',
        'Descomposició horitzontal en dos rectangles (8×4 + 5×2).',
        'Càlcul del rectangle complet menys el forat (8×6 − 3×2).',
      ],
      commonErrors: [
        'Confondre l’àrea amb el perímetre o calcular malament la mida dels costats que no porten etiqueta explícita.',
      ],
      unblockingQuestions: [
        'Si tot el costat de baix fa 8 blocs i el retall fa 3, quant mesura el tros de dalt?',
        'Pots comprovar el teu resultat tallant la figura d’una segona manera?',
      ],
      convincingPrompt:
        'Ensenya a un company dues maneres diferents de tallar la L que donin exactament 42 blocs.',
    },
    qualityChecks: {clearQuestion: true, allDataPresent: true, invitesThinking: true, verifiable: true},
    isOfficial: true,
    updatedAt: '2026-09-01',
  },
  {
    id: 'prim-3r-02',
    code: 'REPTE 06',
    title: 'Quin pressupost ens cal per al club de còmic?',
    strategyId: 9,
    secondaryStrategyIds: [3],
    topicId: 'mesura-proporcionalitat',
    level: '3r Primària',
    difficulty: 2,
    statement:
      'El club de còmic i manga de 3r té un pressupost de 100 € per comprar nous volums per a la biblioteca d’aula. Cada còmic costa 8,90 € i volen comprar-ne 9 per fer una col·lecció sencera i una caixa arxivadora de 12 €. Sense fer encara el càlcul exacte, en tindran prou amb 100 €? Quants diners els sobraran o els faltaran aproximadament?',
    numberlessStatement:
      'El club de còmic i manga té un pressupost fix per comprar una col·lecció de còmics iguals i una caixa arxivadora per a la biblioteca d’aula.',
    hint: 'Arrodoneix 8,90 € a un nombre molt fàcil de multiplicar mentalment (9 €).',
    hintLevel2: '9 còmics × 9 € = 81 €. Si hi sumem els 12 € de la caixa, arribem a 93 € (menys de 100 €!).',
    startingQuestions: [
      'A quin nombre rodó és molt a prop 8,90 €?',
      'Si arrodonim cap amunt a 9 € i encara ens sobren diners, podem estar segurs que en tindrem prou?',
    ],
    lowThresholdEntry:
      'Imagina que cada còmic costa 9 € exactes i calcula mentalment quant valen 9 còmics.',
    highCeilingExtension:
      'Si els diners que sobren exactament els volen guardar per al trimestre vinent, quants cèntims d’estalvi suposa que cada còmic costi 8,90 € i no 9 €? Podrien comprar un 10è còmic?',
    manipulatives: ['Monedes i bitllets', 'Recta numèrica buida'],
    solutionSteps: [
      'Estimació arrodonint cap amunt: 8,90 € ≈ 9 €. Aleshores 9 × 9 € = 81 €.',
      'Afegim la caixa arxivadora: 81 € + 12 € = 93 €.',
      'Com que hem arrodonit cap amunt (10 cèntims de més per còmic = 0,90 €), el cost real és 92,10 €, així que sí que en tenen prou i sobren quasi 8 € (7,90 € exactes).',
    ],
    finalAnswer: 'Sí, en tenen prou: costarà aproximadament 92–93 € i sobraran uns 8 € (exactament 7,90 €).',
    diagram: {
      type: 'step-target',
      bigValue: '100 €',
      subLabel: 'Pressupost disponible · 9 còmics (8,90 €) + caixa (12 €)',
      options: ['Uns 75 €', 'Uns 92 €', 'Uns 115 €', 'Uns 140 €'],
      caption: 'Utilitza l’arrodoniment (8,90 € → 9 €) per descartar opcions impossibles',
    },
    teacherGuide: {
      expectedApproaches: [
        'Arrodonir 8,90 € a 9 € (9×9=81, 81+12=93) i veure que és menor que 100 €.',
        'Ajustar els 90 cèntims restats per obtenir el cost exacte (92,10 €) sense algorisme vertical.',
      ],
      commonErrors: [
        'Multiplicar 8 × 9 = 72 oblidant els 90 cèntims (estimació massa baixa de més de 8 €).',
      ],
      unblockingQuestions: [
        '8,90 € és més a prop de 8 € o de 9 €?',
        'Si arrodonim cap amunt i ja no passem de 100 €, què ens garanteix això?',
      ],
      convincingPrompt:
        'Explica sense fer cap multiplicació en columna per què 92,10 € és el preu exacte.',
    },
    qualityChecks: {clearQuestion: true, allDataPresent: true, invitesThinking: true, verifiable: true},
    isOfficial: true,
    updatedAt: '2026-09-01',
  },

  // ======================== 4t PRIMÀRIA (CM) ========================
  {
    id: 'prim-4t-01',
    code: 'REPTE 07',
    title: 'Les bateries del robot explorador',
    strategyId: 5,
    secondaryStrategyIds: [2],
    topicId: 'operacions-enters',
    level: '4t Primària',
    difficulty: 3,
    statement:
      'Un petit robot explorador surt de la base amb la bateria carregada. A la primera prova gasta 18 punts de bateria, després passa per una placa solar i recupera 12 punts, i a la prova final en gasta la meitat del que li quedava. Quan arriba a la meta marca 25 punts de bateria. Amb quants punts va sortir de la base?',
    numberlessStatement:
      'Un robot explorador surt de la base amb energia, en gasta en una prova, en recupera passant per una placa solar i en gasta una part a la prova final fins arribar a la meta.',
    hint: 'Comença des dels 25 punts de la meta i desfés cada fletxa fent l’operació contrària.',
    hintLevel2: 'Abans de gastar la meitat tenia 25 × 2 = 50 punts. Abans de guanyar 12 punts en tenia 50 − 12 = 38. Ara desfés els −18.',
    startingQuestions: [
      'Quina ha estat l’última cosa que li ha passat a la bateria abans de marcar 25?',
      'Si perdre la meitat ens deixa en 25, què hem de fer per tornar enrere?',
    ],
    lowThresholdEntry:
      'Dibuixa quatre caixes unides amb fletxes (Inici → Prova 1 → Solar → Final = 25) i omple-les de dreta a esquerra.',
    highCeilingExtension:
      'Comprova el teu resultat anant cap endavant. I si el robot hagués arribat a la meta amb 40 punts, amb quants punts hauria sortit?',
    manipulatives: ['Recta numèrica buida', 'Targetes de fletxes d’operacions'],
    solutionSteps: [
      'Anem enrere des del final (25 punts): abans de dividir per 2 tenia 25 × 2 = 50 punts.',
      'Abans de recuperar +12 punts a la placa solar tenia 50 − 12 = 38 punts.',
      'Abans de gastar −18 punts a la primera prova tenia 38 + 18 = 56 punts.',
      'Comprovació cap endavant: 56 − 18 = 38; 38 + 12 = 50; 50 ÷ 2 = 25.',
    ],
    finalAnswer: 'Va sortir de la base amb 56 punts de bateria.',
    diagram: {
      type: 'flow-inverse',
      startLabel: 'INICI: ? punts',
      operationLabel: '−18 → +12 → ÷2',
      endLabel: 'META: 25 punts',
      caption: 'Reconstrueix el camí de dreta a esquerra aplicant les operacions inverses',
    },
    teacherGuide: {
      expectedApproaches: [
        'Fer un diagrama de fletxes i invertir cada operació en ordre invers (×2, −12, +18).',
        'Provar un nombre inicial (p. ex. 60) i ajustar per tempteig fins arribar a 25.',
      ],
      commonErrors: [
        'Desfer les operacions en el mateix ordre d’esquerra a dreta en lloc de començar per l’última.',
        'Dividir 25 entre 2 en lloc de multiplicar per 2.',
      ],
      unblockingQuestions: [
        'Abans de perdre la meitat de la bateria, en tenia més o menys de 25?',
        'Prova el teu nombre començant des del principi: arribes exactament a 25?',
      ],
      convincingPrompt:
        'Explica per què hem de començar pel final i no podem desfer primer els 18 punts.',
    },
    qualityChecks: {clearQuestion: true, allDataPresent: true, invitesThinking: true, verifiable: true},
    isOfficial: true,
    updatedAt: '2026-09-01',
  },
  {
    id: 'prim-4t-02',
    code: 'REPTE 08',
    title: 'Torneig cooperatiu de bàsquet 3×3',
    strategyId: 6,
    secondaryStrategyIds: [1, 2],
    topicId: 'logica-combinatoria',
    level: '4t Primària',
    difficulty: 3,
    statement:
      'A la festa esportiva de l’escola s’han apuntat 6 equips de bàsquet 3×3 (Llampecs, Cometes, Óssos, Llops, Dofins i Falcons). Cada equip ha de jugar exactament un partit contra cadascun dels altres equips. Quants partits es jugaran en total al torneig?',
    numberlessStatement:
      'Diversos equips de bàsquet 3×3 s’han apuntat a un torneig escolar on cada equip ha de jugar un partit contra tots els altres.',
    hint: 'Connecta aquest problema amb un cas més petit (3 o 4 equips) dibuixant punts i línies entre ells, o fes una llista ordenada sense repetir partits.',
    hintLevel2: 'El 1r equip juga 5 partits, el 2n en juga 4 de nous, el 3r en juga 3, el 4t en juga 2 i el 5è en juga 1: suma 5 + 4 + 3 + 2 + 1.',
    startingQuestions: [
      'Si el partit Llampecs vs. Cometes ja l’hem comptat, hem de comptar Cometes vs. Llampecs?',
      'Quants partits hi hauria si només fossin 3 equips? I 4 equips?',
    ],
    lowThresholdEntry:
      'Representa 4 equips amb 4 punts en cercle i uneix cada parella amb una línia per comptar els partits; després fes el mateix amb 6 equips.',
    highCeilingExtension:
      'Si s’hi apunten 2 equips nous (8 equips en total), quants partits nous s’afegeixen? A quin altre problema del dia a dia funciona exactament aquesta mateixa estructura?',
    manipulatives: ['Fitxes o gomets', 'Diagrama de punts i línies', 'Taula de doble entrada'],
    solutionSteps: [
      'Cada un dels 6 equips juga contra els altres 5, però si fem 6 × 5 = 30 comptem cada partit dues vegades.',
      'Comptant sense repetir: 5 + 4 + 3 + 2 + 1 = 15 partits (o 30 ÷ 2 = 15).',
    ],
    finalAnswer: '15 partits en total.',
    diagram: {
      type: 'number-boxes',
      title: 'Connectem casos més petits (Analogia)',
      boxes: [
        {label: '3 equips', value: '3 partits'},
        {label: '4 equips', value: '6 partits'},
        {label: '5 equips', value: '10 partits'},
        {label: '6 equips', value: '? partits'},
      ],
      caption: 'Observa quants partits nous s’afegeixen cada vegada que entra un equip més',
    },
    teacherGuide: {
      expectedApproaches: [
        'Llista ordenada: (1-2, 1-3, 1-4, 1-5, 1-6), (2-3...) sumant 5+4+3+2+1.',
        'Dibuix d’un hexàgon amb totes les seves diagonals i costats.',
        'Raonament multiplicatiu dividit per dos: (6 × 5) ÷ 2 = 15.',
      ],
      commonErrors: [
        'Respondre 6 × 5 = 30 (comptar A contra B i B contra A com a dos partits) o 6 × 6 = 36 (fer jugar un equip contra ell mateix).',
      ],
      unblockingQuestions: [
        'Quants equips hi ha a la pista en un sol partit?',
        'Si els Llampecs juguen contra els Cometes, aquest partit ja compta per als dos equips?',
      ],
      convincingPrompt:
        'Explica per què aquest problema funciona exactament igual que si 6 amics es fessin una encaixada de mans tots amb tots.',
    },
    qualityChecks: {clearQuestion: true, allDataPresent: true, invitesThinking: true, verifiable: true},
    isOfficial: true,
    updatedAt: '2026-09-01',
  },

  // ======================== 5è PRIMÀRIA (CS) ========================
  {
    id: 'prim-5e-01',
    code: 'REPTE 09',
    title: 'Puntuacions al campionat de robòtica i drons',
    strategyId: 4,
    secondaryStrategyIds: [10],
    topicId: 'operacions-enters',
    level: '5è Primària',
    difficulty: 3,
    statement:
      'En un campionat escolar de drons i robòtica, cada repte superat dona +6 punts, cada prova amb bonus d’eficiència energètica suma +4 punts extra i cada sortida de pista resta −3 punts. L’equip Estel ha superat 5 reptes, ha aconseguit 3 bonus i ha tingut 4 sortides de pista. Quina expressió matemàtica resumeix la seva puntuació i quants punts finals ha obtingut?',
    numberlessStatement:
      'En un campionat escolar de drons i robòtica, els equips sumen punts pels reptes superats i pels bonus d’eficiència, i en perden quan surten de pista.',
    hint: 'Escriu primer una sola expressió combinada que tradueixi totes tres regles amb multiplicacions, sumes i restes.',
    hintLevel2: 'Codifica: 5 × 6 + 3 × 4 − 4 × 3. Calcula primer cada multiplicació i després suma i resta.',
    startingQuestions: [
      'Quina operació representa cadascuna de les tres regles del campionat?',
      'En quin ordre hem de resoldre l’expressió per no equivocar-nos?',
    ],
    lowThresholdEntry:
      'Calcula per separat els punts dels reptes, els punts dels bonus i els punts perduts, i després combina’ls.',
    highCeilingExtension:
      'Un altre equip ha aconseguit exactament 30 punts havent superat 6 reptes i 1 bonus. Quantes sortides de pista ha tingut?',
    manipulatives: ['Fitxes positives i negatives', 'Targetes de signes i operacions'],
    solutionSteps: [
      'Codifiquem les regles en una expressió: 5 × 6 + 3 × 4 − 4 × 3.',
      'Calculem els productes: 30 + 12 − 12.',
      'Observem que els bonus (+12) i les penalitzacions (−12) es compensen: puntuació final = 30 punts.',
    ],
    finalAnswer: 'Expressió: 5 × 6 + 3 × 4 − 4 × 3 = 30 punts.',
    diagram: {
      type: 'score-rules',
      title: 'Regles del campionat de drons',
      rules: [
        {label: 'Repte superat', points: '+6 pts', summary: 'Equip Estel: 5 reptes'},
        {label: 'Bonus eficiència', points: '+4 pts', summary: 'Equip Estel: 3 bonus'},
        {label: 'Sortida de pista', points: '−3 pts', summary: 'Equip Estel: 4 sortides'},
      ],
      footer: 'Tradueix les dades a una expressió combinada',
    },
    teacherGuide: {
      expectedApproaches: [
        'Escriure l’expressió completa 5×6 + 3×4 − 4×3 i resoldre per jerarquia d’operacions.',
        'Adonar-se de la compensació: 3 × 4 = 12 i 4 × 3 = 12 (propietat commutativa!), per tant es cancel·len sense ni sumar!',
      ],
      commonErrors: [
        'Operar d’esquerra a dreta sense respectar la prioritat de la multiplicació (p. ex. fer 30 + 3 = 33 × 4...).',
      ],
      unblockingQuestions: [
        'Pots agrupar amb parèntesis què correspon als reptes, als bonus i a les penalitzacions?',
        'T’has fixat en la relació entre 3 × 4 i 4 × 3?',
      ],
      convincingPrompt:
        'Explica a la classe com podries saber que el resultat és 30 sense sumar 30 + 12.',
    },
    qualityChecks: {clearQuestion: true, allDataPresent: true, invitesThinking: true, verifiable: true},
    isOfficial: true,
    updatedAt: '2026-09-01',
  },
  {
    id: 'prim-5e-02',
    code: 'REPTE 10',
    title: 'Equilibri d’equipament per al pòdcast escolar',
    strategyId: 8,
    secondaryStrategyIds: [2],
    topicId: 'patrons-algebra',
    level: '5è Primària',
    difficulty: 3,
    statement:
      'Per muntar l’estudi de pòdcast de l’escola, hem comprat un micròfon i uns auriculars per 54 € en total. Sabem que el micròfon ha costat 12 € més que els auriculars. Imagina el preu resolt amb un esquema de barres o una balança: quant costa cada aparell?',
    numberlessStatement:
      'L’escola ha comprat un micròfon i uns auriculars per al pòdcast escolar. Coneixem el preu total i la diferència de preu entre els dos aparells.',
    hint: 'Imagina dues barres iguals (el preu dels auriculars) i un bloc afegit de +12 € per al micròfon. Tot junt suma 54 €.',
    hintLevel2: 'Si traiem els 12 € de diferència (54 − 12 = 42 €), ens queden dues parts exactament iguals: 42 ÷ 2 = 21 €.',
    startingQuestions: [
      'Si el micròfon i els auriculars costessin el mateix, com repartiries els diners?',
      'Què passa amb el total de 54 € si apartem primer els 12 € que el micròfon té de més?',
    ],
    lowThresholdEntry:
      'Dibuixa una barra curta pels auriculars i una d’igual més un quadrat de 12 € pel micròfon; escriu 54 € al costat de tot el conjunt.',
    highCeilingExtension:
      'I si en lloc de costar 12 € més, el micròfon costés exactament el doble que els auriculars i tots dos continuessin sumant 54 €? Quant costaria cada peça?',
    manipulatives: ['Balança de plats', 'Reglets de Cuisenaire', 'Esquema de barres'],
    solutionSteps: [
      'Imaginem la solució: Auriculars = 1 bloc; Micròfon = 1 bloc + 12 €.',
      'Restem la diferència al total: 54 € − 12 € = 42 € corresponen als 2 blocs iguals.',
      'Dividim per 2: cada bloc val 42 ÷ 2 = 21 € (auriculars).',
      'Micròfon = 21 € + 12 € = 33 €. Comprovació: 21 + 33 = 54 € i 33 − 21 = 12 €.',
    ],
    finalAnswer: 'Els auriculars costen 21 € i el micròfon costa 33 €.',
    diagram: {
      type: 'balance-scale',
      title: 'Equivalència de preus del pòdcast',
      leftPan: 'Auriculars + Auriculars + 12 €',
      rightPan: '54 €',
      status: 'balanced',
      caption: 'Si treus 12 € dels dos plats de la balança, l’equilibri es manté',
    },
    teacherGuide: {
      expectedApproaches: [
        'Model de barres o balança: treure 12 € dels dos costats (42 €) i dividir per 2.',
        'Partir de la meitat (27 € i 27 €) i compensar sumant 6 € a un i restant 6 € a l’altre (33 € i 21 €)!',
      ],
      commonErrors: [
        'Fer 54 ÷ 2 = 27 i després sumar 12 a 27 (39 € i 27 €), cosa que suma 66 € i no 54 €.',
      ],
      unblockingQuestions: [
        'Comprova la suma i la diferència dels dos nombres que has trobat: donen 54 i 12?',
        'Si treus 6 € d’un costat i els poses a l’altre, de quant augmenta la diferència?',
      ],
      convincingPrompt:
        'Compara el mètode de la balança amb el mètode de partir de la meitat (27 + 6 i 27 − 6): funcionen sempre tots dos?',
    },
    qualityChecks: {clearQuestion: true, allDataPresent: true, invitesThinking: true, verifiable: true},
    isOfficial: true,
    updatedAt: '2026-09-01',
  },

  // ======================== 6è PRIMÀRIA (CS) ========================
  {
    id: 'prim-6e-01',
    code: 'REPTE 11',
    title: 'La càpsula de peces 3D a les fosques',
    strategyId: 7,
    secondaryStrategyIds: [1],
    topicId: 'logica-combinatoria',
    level: '6è Primària',
    difficulty: 4,
    statement:
      'A la caixa de la impressora 3D hi ha barrejades 10 peces vermelles, 8 peces blaves, 6 peces verdes i 5 peces grogues del mateix format. Si s’apaga la llum i agafem peces d’una en una sense mirar, quantes peces hem de treure com a mínim per estar 100% segurs que en tenim almenys 3 del mateix color?',
    numberlessStatement:
      'En una caixa d’impressió 3D hi ha peces idèntiques de quatre colors diferents. Les traiem sense mirar i volem assegurar un nombre concret de peces del mateix color.',
    hint: 'Imagina que tens la màxima mala sort possible: quantes peces pots treure abans d’aconseguir 3 del mateix color?',
    hintLevel2: 'En el pitjor cas, treus 2 vermelles, 2 blaves, 2 verdes i 2 grogues (8 peces sense tenir-ne 3 iguals). La peça número 9 ho assegura!',
    startingQuestions: [
      'Quina diferència hi ha entre «podria tenir 3 del mateix color» i «tindré 3 del mateix color segur»?',
      'Importa gaire que hi hagi 10 peces vermelles i només 5 grogues?',
    ],
    lowThresholdEntry:
      'Resol primer el cas més senzill: quantes peces cal treure per assegurar-ne només 2 del mateix color amb 4 colors?',
    highCeilingExtension:
      'Què passaria si volguéssim assegurar 3 peces específicament de color verd (i no de qualsevol color)? Per què canvia tant la resposta?',
    manipulatives: ['Fitxes de 4 colors dins una bossa opaca'],
    solutionSteps: [
      'Busquem el pitjor cas abans d’arribar a 3 peces iguals: podem treure com a màxim 2 peces de cada un dels 4 colors.',
      'Això fa 4 × 2 = 8 peces i encara no tenim cap trio del mateix color.',
      'La següent peça (la 9a), sigui del color que sigui, completarà obligatòriament un grup de 3.',
    ],
    finalAnswer: '9 peces com a mínim.',
    diagram: {
      type: 'color-items',
      title: 'Colors dins la caixa 3D (4 colors)',
      colors: [
        {name: '10 Vermelles', hex: '#DC2626'},
        {name: '8 Blaves', hex: '#2563EB'},
        {name: '6 Verdes', hex: '#16A34A'},
        {name: '5 Grogues', hex: '#EAB308'},
      ],
      caption: 'Analitza el cas més desfavorable abans de completar 3 peces iguals',
    },
    teacherGuide: {
      expectedApproaches: [
        'Simular el pitjor cas repartint 2 fitxes a cada color (2+2+2+2 = 8) i afegint-ne 1.',
        'Generalitzar la regla: (colors × (objectiu − 1)) + 1.',
      ],
      commonErrors: [
        'Respondre 3 (confonent el millor cas possible amb la certesa).',
        'Sumar totes les peces de tres colors (10 + 8 + 6 + 3 = 27), confonent «d’un color qualsevol» amb «d’un color concret».',
      ],
      unblockingQuestions: [
        'Si jo et dic que amb 5 peces ja n’hi ha prou, em podries inventar una combinació de 5 peces que demostri que m’equivoco?',
        'Quin paper juguen les quantitats 10, 8, 6 i 5 en aquesta pregunta?',
      ],
      convincingPrompt:
        'Convènç un escèptic explicant un contraexemple per a 8 peces i per què amb 9 és impossible fallar.',
    },
    qualityChecks: {clearQuestion: true, allDataPresent: true, invitesThinking: true, verifiable: true},
    isOfficial: true,
    updatedAt: '2026-09-01',
  },
  {
    id: 'prim-6e-02',
    code: 'REPTE 12',
    title: 'Plaques solars per a l’estació espacial',
    strategyId: 12,
    secondaryStrategyIds: [11, 4],
    topicId: 'patrons-algebra',
    level: '6è Primària',
    difficulty: 4,
    statement:
      'En un projecte de ciència espacial, cada mòdul quadrat d’una estació orbital es protegeix amb un marc exterior de panells solars quadrats (d’1 × 1). Un mòdul de costat 3 necessita 8 panells a la vora; un de costat 4 en necessita 12; i un de costat 5 en necessita 16. Quants panells solars caldran per a un mòdul de costat 20? Pots formular una regla general per a qualsevol costat n?',
    numberlessStatement:
      'En una estació espacial, es col·loquen panells solars formant un marc quadrat al voltant de mòduls de mides creixents.',
    hint: 'Observa els marcs de costat 3, 4 i 5: com pots comptar els panells de la vora sense comptar dues vegades les 4 cantonades?',
    hintLevel2: 'Si comptes 4 costats de mida n, repeteixes les 4 cantonades: 4 × n − 4. Comprova-ho amb n = 3 (12 − 4 = 8) i n = 4 (16 − 4 = 12).',
    startingQuestions: [
      'Quants panells nous s’afegeixen cada vegada que el costat creix en 1?',
      'Hi ha més d’una manera visual d’escriure la fórmula del marc?',
    ],
    lowThresholdEntry:
      'Dibuixa sobre paper quadriculat els marcs de costat 3, 4 i 5 i anota els resultats en una taula.',
    highCeilingExtension:
      'Quin costat tindrà un mòdul que fa servir exactament 100 panells solars a la vora? I pot existir un marc quadrat amb 50 panells exactes?',
    manipulatives: ['Policubs', 'Paper quadriculat', 'Taula de valors'],
    solutionSteps: [
      'Organitzem els primers casos: costat 3 → 8; costat 4 → 12; costat 5 → 16. Cada pas suma +4 panells.',
      'Maneres equivalents de veure la regla general: 4 × n − 4 (quatre costats menys les 4 cantonades repetides), o 4 × (n − 1), o 2n + 2(n − 2).',
      'Per a un costat n = 20: 4 × 20 − 4 = 76 panells solars (o 4 × 19 = 76).',
    ],
    finalAnswer: '76 panells solars per a costat 20. Regla general: 4 × n − 4 (o 4 × (n − 1)).',
    diagram: {
      type: 'led-frames',
      frames: [3, 4, 5],
      caption: 'Marcs de panells solars de costat 3, 4 i 5 unitats (NRICH / CESIRE)',
    },
    teacherGuide: {
      expectedApproaches: [
        'Comptar 4 costats sencers i restar les 4 cantonades repetides: 4n − 4.',
        'Comptar 4 tires iguals de (n − 1) panells encaixades com un molinet: 4(n − 1).',
        'Comptar l’àrea gran menys el forat interior: n² − (n − 2)².',
      ],
      commonErrors: [
        'Escriure 4 × n (comptant les 4 cantonades dues vegades: per a costat 3 dona 12 en lloc de 8).',
      ],
      unblockingQuestions: [
        'Pinta amb colors diferents com has comptat la vora del quadrat de costat 5.',
        'Comprova la teva regla amb els casos 3, 4 i 5: encerta tots tres?',
      ],
      convincingPrompt:
        'Com demostres visualment (amb colors) que 4n − 4, 4(n − 1) i 2n + 2(n − 2) expliquen la mateixa figura?',
    },
    qualityChecks: {clearQuestion: true, allDataPresent: true, invitesThinking: true, verifiable: true},
    isOfficial: true,
    updatedAt: '2026-09-01',
  },
];
