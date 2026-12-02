import {getGradeInfo, STRATEGIES} from '../data/gimcamaticaData';
import type {DiagramConfig} from '../types/gimcamatica';
import {
  buildAiRequestHeaders,
  fetchServerAiStatus,
  getUserGeminiApiKey,
  shouldTryRemoteGemini,
} from './aiClient';

export type GeminiEndpoint =
  | 'suggest-problem'
  | 'generate-statement'
  | 'regenerate-diagram'
  | 'generate-batch'
  | 'suggest-variants'
  | 'adjust-difficulty'
  | 'dua-versions'
  | 'tiered-hints'
  | 'simplify-concept';

export interface GeminiCallResult<T> {
  ok: boolean;
  data?: T;
  source?: 'server' | 'direct';
  error?: string;
}

const DIRECT_MODELS = ['gemini-3.5-flash-lite', 'gemini-4-hydrogen'];

function hasHttpOrigin(): boolean {
  return (
    typeof window !== 'undefined' &&
    (window.location.protocol === 'http:' || window.location.protocol === 'https:')
  );
}

function safeParseModelJson<T>(raw: string): T {
  const clean = raw
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  try {
    return JSON.parse(clean) as T;
  } catch {
    const start = clean.indexOf('{');
    const end = clean.lastIndexOf('}');
    if (start >= 0 && end > start) {
      return JSON.parse(clean.slice(start, end + 1)) as T;
    }
    throw new Error('Resposta JSON no vàlida del model Gemini.');
  }
}

function normalizeDiagram(raw: unknown): DiagramConfig {
  if (!raw || typeof raw !== 'object') return {type: 'none'};
  const d = raw as Record<string, unknown>;
  const t = String(d.type || 'none');
  if (t === 'bars' && Array.isArray(d.items) && d.items.length > 0) {
    return {
      type: 'bars',
      title: String(d.title || 'Comparació de dades'),
      items: d.items.slice(0, 6).map((it: unknown) => {
        const o = (it || {}) as Record<string, unknown>;
        return {
          label: String(o.label || 'Element'),
          value: Number(o.value) || 1,
          unit: String(o.unit || ''),
        };
      }),
    };
  }
  if (t === 'number-boxes' && Array.isArray(d.boxes) && d.boxes.length > 0) {
    return {
      type: 'number-boxes',
      title: String(d.title || 'Dades clau'),
      boxes: d.boxes.slice(0, 6).map((b: unknown) => {
        const o = (b || {}) as Record<string, unknown>;
        return {label: String(o.label || 'Dada'), value: String(o.value ?? '?')};
      }),
      caption: String(d.caption || ''),
    };
  }
  if (t === 'double-entry-table' && Array.isArray(d.colHeaders) && Array.isArray(d.rowHeaders)) {
    const colHeaders = d.colHeaders.map(String);
    const rowHeaders = d.rowHeaders.map(String);
    return {
      type: 'double-entry-table',
      title: String(d.title || 'Taula de dades'),
      cornerLabel: String(d.cornerLabel || ''),
      colHeaders,
      rowHeaders,
      cells: Array.isArray(d.cells)
        ? d.cells.map((r: unknown) => (Array.isArray(r) ? r.map(String) : []))
        : rowHeaders.map(() => colHeaders.map(() => '?')),
      caption: String(d.caption || ''),
    };
  }
  if (t === 'flow-inverse' && d.startLabel && d.endLabel) {
    return {
      type: 'flow-inverse',
      startLabel: String(d.startLabel),
      operationLabel: String(d.operationLabel || 'Transformació'),
      endLabel: String(d.endLabel),
      caption: String(d.caption || 'Desfés les operacions cap enrere'),
    };
  }
  if (t === 'balance-scale' && d.leftPan && d.rightPan) {
    return {
      type: 'balance-scale',
      title: String(d.title || 'Balança en equilibri'),
      leftPan: String(d.leftPan),
      rightPan: String(d.rightPan),
      status:
        d.status === 'left-heavier' || d.status === 'right-heavier' ? d.status : 'balanced',
      caption: String(d.caption || ''),
    };
  }
  if (t === 'score-rules' && Array.isArray(d.rules) && d.rules.length > 0) {
    return {
      type: 'score-rules',
      title: String(d.title || 'Regles'),
      rules: d.rules.slice(0, 5).map((r: unknown) => {
        const o = (r || {}) as Record<string, unknown>;
        return {
          label: String(o.label || 'Regla'),
          points: String(o.points || '+1'),
          summary: String(o.summary || ''),
        };
      }),
      footer: String(d.footer || ''),
    };
  }
  if (t === 'color-items' && Array.isArray(d.colors) && d.colors.length > 0) {
    return {
      type: 'color-items',
      title: String(d.title || 'Colors'),
      colors: d.colors.slice(0, 6).map((c: unknown) => {
        const o = (c || {}) as Record<string, unknown>;
        return {name: String(o.name || 'Color'), hex: String(o.hex || '#0f766e')};
      }),
      caption: String(d.caption || ''),
    };
  }
  if (t === 'l-shape' && Number(d.outerW) > 0 && Number(d.outerH) > 0) {
    return {
      type: 'l-shape',
      outerW: Number(d.outerW),
      outerH: Number(d.outerH),
      cutW: Math.max(1, Number(d.cutW) || 2),
      cutH: Math.max(1, Number(d.cutH) || 2),
      unit: String(d.unit || 'm'),
      label: String(d.label || 'Figura'),
    };
  }
  if (t === 'led-frames' && Array.isArray(d.frames) && d.frames.length > 0) {
    return {
      type: 'led-frames',
      frames: d.frames.slice(0, 6).map((n: unknown) => Number(n) || 1),
      caption: String(d.caption || ''),
    };
  }
  if (t === 'number-line' && Number.isFinite(Number(d.min)) && Number.isFinite(Number(d.max))) {
    return {
      type: 'number-line',
      title: String(d.title || 'Recta numèrica'),
      min: Number(d.min),
      max: Number(d.max),
      step: Math.max(1, Number(d.step) || 1),
      markers: Array.isArray(d.markers)
        ? d.markers.map((m: unknown) => {
            const o = (m || {}) as Record<string, unknown>;
            return {value: Number(o.value) || 0, label: String(o.label || '')};
          })
        : [],
      caption: String(d.caption || ''),
    };
  }
  if (t === 'grid-coords' && Number.isFinite(Number(d.startX))) {
    return {
      type: 'grid-coords',
      startX: Number(d.startX) || 1,
      startY: Number(d.startY) || 1,
      dx: Number(d.dx) || 2,
      dy: Number(d.dy) || 2,
      caption: String(d.caption || ''),
    };
  }
  if (t === 'step-target' && d.bigValue && Array.isArray(d.options)) {
    return {
      type: 'step-target',
      bigValue: String(d.bigValue),
      subLabel: String(d.subLabel || ''),
      options: d.options.map(String),
      caption: String(d.caption || ''),
    };
  }
  if (t === 'tree-diagram' && Array.isArray(d.branches)) {
    return {
      type: 'tree-diagram',
      title: String(d.title || 'Diagrama d’arbre'),
      rootLabel: String(d.rootLabel || 'Inici'),
      branches: d.branches.slice(0, 4).map((b: unknown) => {
        const o = (b || {}) as Record<string, unknown>;
        return {
          label: String(o.label || 'Opció'),
          children: Array.isArray(o.children) ? o.children.slice(0, 4).map(String) : [],
        };
      }),
      caption: String(d.caption || ''),
    };
  }
  return {type: 'none'};
}

const DIAGRAM_SCHEMA_NOTE = `El camp "diagram" ha de ser un objecte JSON amb UN d'aquests formats exactes coherents amb les dades:
- {"type":"bars","title":"...","items":[{"label":"...","value":12,"unit":"€"}]}
- {"type":"double-entry-table","title":"...","cornerLabel":"...","colHeaders":["..."],"rowHeaders":["..."],"cells":[["..."]],"caption":"..."}
- {"type":"flow-inverse","startLabel":"Inici: ?","operationLabel":"−5 → +3","endLabel":"Final: 14","caption":"..."}
- {"type":"balance-scale","title":"...","leftPan":"2 caixes + 4 kg","rightPan":"18 kg","status":"balanced","caption":"..."}
- {"type":"number-boxes","title":"...","boxes":[{"label":"...","value":"..."}],"caption":"..."}
- {"type":"number-line","title":"...","min":0,"max":20,"step":2,"markers":[{"value":6,"label":"Inici"}],"caption":"..."}
- {"type":"color-items","title":"...","colors":[{"name":"Vermell","hex":"#ef4444"}],"caption":"..."}
- {"type":"score-rules","title":"...","rules":[{"label":"Encert","points":"+5","summary":"4 vegades"}],"footer":"..."}
- {"type":"l-shape","outerW":10,"outerH":8,"cutW":4,"cutH":3,"unit":"m","label":"Hort"}
- {"type":"led-frames","frames":[4,6,8,10],"caption":"..."}
- {"type":"grid-coords","startX":1,"startY":1,"dx":3,"dy":2,"caption":"..."}
- {"type":"tree-diagram","title":"...","rootLabel":"Inici","branches":[{"label":"A","children":["1","2"]}],"caption":"..."}`;

function buildDirectPrompt(endpoint: GeminiEndpoint, payload: Record<string, unknown>): {
  system: string;
  prompt: string;
} {
  const levelStr = String(
    payload.level || (payload.challenge as Record<string, unknown>)?.level || payload.targetLevel || '4t Primària',
  );
  const gradeInfo = getGradeInfo(levelStr);
  const strategyId = Number(
    payload.strategyId || (payload.challenge as Record<string, unknown>)?.strategyId || 1,
  );
  const strategy = STRATEGIES.find((s) => s.id === strategyId) ?? STRATEGIES[0];

  const strictGradeRule =
    gradeInfo.level === '1r Primària'
      ? 'REGLA CRÍTICA 1r PRIMÀRIA (6-7 anys): NOMÉS sumes i restes fins a 20. PROHIBIT multiplicacions (×), divisions (÷), decimals, percentatges o enunciats llargs (màxim 2-3 frases molt curtes).'
      : gradeInfo.level === '2n Primària'
        ? 'REGLA CRÍTICA 2n PRIMÀRIA (7-8 anys): Naturals fins a 100, sumes/restes, dobles/meitats i primers grups iguals senzills. PROHIBIT divisions complexes, percentatges o decimals.'
        : `Rang numèric estricte de ${gradeInfo.level} (${gradeInfo.ageRange}): ${gradeInfo.numberRange}. ${gradeInfo.readingNote}`;

  const system = `Ets un mestre especialista en didàctica de les matemàtiques d'Educació Primària a Catalunya (Decret 175/2022, CESIRE-CREAMAT, NRICH, YouCubed).
Respon EXCLUSIVAMENT amb un únic objecte JSON vàlid en català natural i correcte.
${strictGradeRule}
Verifica matemàticament tots els càlculs pas a pas perquè la solució i la resposta final siguin 100% exactes.`;

  if (endpoint === 'suggest-problem') {
    return {
      system,
      prompt: `Crea un problema matemàtic ORIGINAL i motivador per a ${gradeInfo.level} (${gradeInfo.ageRange}), dificultat ${payload.difficulty || 3}/5.
- Estratègia principal: ${strategy.id}. ${strategy.name} (${strategy.verb}) — ${strategy.tagline}
- Tema matemàtic: ${payload.topicName || payload.topicId}
${payload.customSetting ? `- Entorn/Context del centre: ${payload.customSetting}` : ''}
${payload.theme2026 && payload.theme2026 !== '__AUTO__' ? `- Temàtica d'interès: ${payload.theme2026}` : ''}
${payload.customConditions ? `- Condicions extra obligatòries: ${payload.customConditions}` : ''}
${payload.statementTone ? `- To: ${payload.statementTone}` : ''}
${payload.preferredDiagramType && payload.preferredDiagramType !== '__AUTO__' ? `- Tipus d'esquema preferit: ${payload.preferredDiagramType}` : ''}
${payload.previousStatement ? `- NO repeteixis el context ni els nombres d'aquest enunciat anterior: "${String(payload.previousStatement).slice(0, 200)}"` : ''}

Retorna EXACTAMENT aquest JSON:
{
  "title": "Títol breu i atractiu",
  "statement": "Enunciat clar amb totes les dades i pregunta explícita amb ?",
  "numberlessStatement": "Mateixa història SENSE cap nombre ni pregunta (per a Notice & Wonder)",
  "hint": "Pista 1 (orientació estratègica sense regalar operacions)",
  "hintLevel2": "Pista 2 (primer pas concret sense revelar la resposta final)",
  "startingQuestions": ["Pregunta 1 per arrencar", "Pregunta 2"],
  "solutionSteps": ["1. Pas 1 verificat", "2. Pas 2", "3. Comprovació"],
  "finalAnswer": "Resposta final exacta amb unitats",
  "lowThresholdEntry": "Proposta de porta baixa per començar",
  "highCeilingExtension": "Extensió de sostre alt (I si...?)",
  "manipulatives": ["Material 1", "Material 2"],
  "teacherGuide": {
    "expectedApproaches": ["Estratègia esperada 1", "Estratègia esperada 2"],
    "commonErrors": ["Error habitual 1"],
    "unblockingQuestions": ["Pregunta per desbloquejar"],
    "convincingPrompt": "Pregunta per justificar"
  },
  "diagram": { ... }
}
${DIAGRAM_SCHEMA_NOTE}`,
    };
  }

  if (endpoint === 'generate-statement') {
    return {
      system,
      prompt: `Redacta un enunciat NOU i diferent per a ${gradeInfo.level}, dificultat ${payload.difficulty || 3}/5, estratègia ${strategy.name}, tema ${payload.topicName}.
${payload.previousStatement ? `NO repeteixis: "${String(payload.previousStatement).slice(0, 200)}"` : ''}
Retorna JSON: {"statement":"...","numberlessStatement":"...","diagram":{...}}.
${DIAGRAM_SCHEMA_NOTE}`,
    };
  }

  if (endpoint === 'regenerate-diagram') {
    return {
      system,
      prompt: `Dissenya l'esquema visual ("diagram") més fidel a aquest problema de ${gradeInfo.level}:
Títol: ${payload.title}
Enunciat: ${payload.statement}
${payload.preferredDiagramType && payload.preferredDiagramType !== '__AUTO__' ? `Tipus sol·licitat: ${payload.preferredDiagramType}` : ''}
Retorna JSON: {"diagram":{...}}.
${DIAGRAM_SCHEMA_NOTE}`,
    };
  }

  if (endpoint === 'suggest-variants') {
    return {
      system,
      prompt: `Crea 3 variants temàtiques (1: Esports i moviment, 2: Sostenibilitat i natura, 3: Robòtica i tecnologia) per a aquest problema de ${gradeInfo.level} mantenint l'estratègia «${strategy.name}» i una estructura matemàtica equivalent:
Enunciat original: ${payload.statement}
Retorna JSON: {"variants":[{"themeLabel":"Esports i moviment","title":"...","statement":"...","hint":"..."}, ...]}`,
    };
  }

  if (endpoint === 'adjust-difficulty') {
    const ch = (payload.challenge || {}) as Record<string, unknown>;
    return {
      system,
      prompt: `Adapta aquest problema de ${gradeInfo.level} al nivell de dificultat ${payload.targetDifficulty}/5 (mode: ${payload.mode}), mantenint la història i l'estratègia «${strategy.name}» i recalculant la solució exacta:
Títol: ${ch.title}
Enunciat: ${ch.statement}
Retorna JSON: {"difficulty":${payload.targetDifficulty},"title":"...","statement":"...","hint":"...","hintLevel2":"...","startingQuestions":["..."],"solutionSteps":["..."],"finalAnswer":"...","lowThresholdEntry":"...","highCeilingExtension":"...","numberlessStatement":"..."}`,
    };
  }

  if (endpoint === 'dua-versions') {
    const ch = (payload.challenge || {}) as Record<string, unknown>;
    return {
      system,
      prompt: `Crea 3 versions DUA multinivell coordinades (mateixa història i estratègia «${strategy.name}») per a ${gradeInfo.level}:
Enunciat base: ${ch.statement}
Retorna JSON: {"versions":[
  {"tier":"suport","tierLabel":"1. Suport · Porta baixa","difficulty":1,"title":"...","statement":"...","hint":"...","hintLevel2":"...","startingQuestions":["..."],"solutionSteps":["..."],"finalAnswer":"...","duaScaffolding":"...","lowThresholdEntry":"...","highCeilingExtension":"...","numberlessStatement":"..."},
  {"tier":"base","tierLabel":"2. Base · Estàndard de curs","difficulty":3,...},
  {"tier":"ampliacio","tierLabel":"3. Ampliació · Sostre alt","difficulty":5,...}
]}`,
    };
  }

  if (endpoint === 'tiered-hints') {
    const ch = (payload.challenge || {}) as Record<string, unknown>;
    return {
      system,
      prompt: `Genera 2 pistes esglaonades per a aquest problema de ${gradeInfo.level} (${strategy.name}):
Enunciat: ${ch.statement}
Solució: ${ch.finalAnswer}
Retorna JSON: {"hintLevel1":"Orientació estratègica sense regalar operacions","hintLevel2":"Primer pas concret sense donar el resultat final"}`,
    };
  }

  if (endpoint === 'simplify-concept') {
    return {
      system,
      prompt: `Explica el concepte «${payload.concept}» en català molt clar i proper per a alumnes de ${gradeInfo.level} (${gradeInfo.ageRange}).
Retorna JSON: {"title":"Abans de començar: ...","explanation":"...","everydayExample":"...","keyTakeaway":"...","suggestedStrategyId":${strategy.id}}`,
    };
  }

  // generate-batch
  const slots = Array.isArray(payload.slots) ? (payload.slots as Record<string, unknown>[]) : [];
  return {
    system,
    prompt: `Genera un lot de ${slots.length} problemes originals i variats per a ${gradeInfo.level} seguint EXACTAMENT aquests slots:
${slots.map((s, i) => `${i + 1}. strategyId=${s.strategyId} (${s.strategyName}), topicId=${s.topicId} (${s.topicName}), difficulty=${s.difficulty}/5`).join('\n')}
Retorna JSON: {"challenges":[{"strategyId":1,"topicId":"...","difficulty":3,"title":"...","statement":"...","numberlessStatement":"...","hint":"...","hintLevel2":"...","startingQuestions":["..."],"solutionSteps":["..."],"finalAnswer":"...","lowThresholdEntry":"...","highCeilingExtension":"...","manipulatives":["..."],"teacherGuide":{"expectedApproaches":["..."],"commonErrors":["..."],"unblockingQuestions":["..."],"convincingPrompt":"..."},"diagram":{...}}]}
${DIAGRAM_SCHEMA_NOTE}`,
  };
}

async function callDirectGeminiRest<T>(
  apiKey: string,
  endpoint: GeminiEndpoint,
  payload: Record<string, unknown>,
  signal?: AbortSignal,
): Promise<T> {
  const {system, prompt} = buildDirectPrompt(endpoint, payload);
  let lastError: unknown;

  for (const model of DIRECT_MODELS) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        signal,
        body: JSON.stringify({
          system_instruction: {parts: [{text: system}]},
          contents: [{role: 'user', parts: [{text: prompt}]}],
          generationConfig: {
            responseMimeType: 'application/json',
            temperature: 0.85,
          },
        }),
      });

      if (!res.ok) {
        if (res.status === 404 || res.status === 429 || res.status === 503) {
          lastError = new Error(`Gemini ${model} HTTP ${res.status}`);
          continue;
        }
        const errText = await res.text().catch(() => '');
        throw new Error(`Gemini HTTP ${res.status}: ${errText.slice(0, 180)}`);
      }

      const json = (await res.json()) as {
        candidates?: {content?: {parts?: {text?: string}[]}}[];
      };
      const text = json.candidates?.[0]?.content?.parts?.[0]?.text || '';
      if (!text.trim()) {
        throw new Error('Gemini ha retornat una resposta buida.');
      }
      const parsed = safeParseModelJson<Record<string, unknown>>(text);

      // Normalize diagrams cleanly so UI never breaks on partial schemas
      if (parsed.diagram) {
        parsed.diagram = normalizeDiagram(parsed.diagram);
      }
      if (Array.isArray(parsed.challenges)) {
        parsed.challenges = parsed.challenges.map((ch: unknown) => {
          if (ch && typeof ch === 'object') {
            const c = ch as Record<string, unknown>;
            return {...c, diagram: normalizeDiagram(c.diagram)};
          }
          return ch;
        });
      }
      return parsed as T;
    } catch (err) {
      lastError = err;
      if (signal?.aborted) throw err;
    }
  }

  throw lastError instanceof Error ? lastError : new Error('No s’ha pogut connectar amb Gemini.');
}

export async function callGeminiEndpoint<T>(
  endpoint: GeminiEndpoint,
  payload: Record<string, unknown>,
  signal?: AbortSignal,
): Promise<GeminiCallResult<T>> {
  const shouldUseAi = await shouldTryRemoteGemini();
  if (!shouldUseAi) {
    return {ok: false, error: 'LOCAL_MODE'};
  }

  const userKey = getUserGeminiApiKey();

  // 1. Try server /api/gemini/* first when hosted over http(s)
  if (hasHttpOrigin()) {
    const serverStatus = await fetchServerAiStatus();
    if (serverStatus.aiConfigured || userKey.length >= 16) {
      try {
        const res = await fetch(`/api/gemini/${endpoint}`, {
          method: 'POST',
          headers: buildAiRequestHeaders(),
          signal,
          body: JSON.stringify(payload),
        });
        if (res.ok) {
          const data = (await res.json()) as T;
          return {ok: true, data, source: 'server'};
        }
        // If server doesn't exist (static host returning 404/405), fall through to direct Gemini REST if userKey exists
        if (res.status !== 404 && res.status !== 405 && res.status !== 503) {
          const errBody = await res.json().catch(() => ({}));
          if (!userKey) {
            return {
              ok: false,
              error: (errBody as {error?: string})?.error || `HTTP ${res.status}`,
            };
          }
        }
      } catch {
        // Network error reaching /api — fall through to direct Gemini REST if userKey exists
      }
    }
  }

  // 2. Direct browser -> Google Gemini REST API (works in standalone HTML file or static hosting with user API key!)
  if (userKey.length >= 16) {
    try {
      const data = await callDirectGeminiRest<T>(userKey, endpoint, payload, signal);
      return {ok: true, data, source: 'direct'};
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : 'Error connectant directament amb Gemini.',
      };
    }
  }

  return {ok: false, error: 'AI_UNAVAILABLE'};
}

export async function testGeminiConnection(candidateKey?: string): Promise<{
  ok: boolean;
  mode: 'server' | 'direct' | 'none';
  message: string;
}> {
  const key = (candidateKey ?? getUserGeminiApiKey()).trim();

  // Check server first
  if (hasHttpOrigin()) {
    const status = await fetchServerAiStatus(true);
    if (status.aiConfigured) {
      return {
        ok: true,
        mode: 'server',
        message: `Connectat amb el servidor d’IA (${status.primaryModel || 'gemini-3.5-flash-lite'}).`,
      };
    }
  }

  if (key.length < 16) {
    return {
      ok: false,
      mode: 'none',
      message:
        'No hi ha cap clau de Gemini configurada. Enganxa la teva clau d’AI Studio (AIza...) o continua amb el Motor Instantani.',
    };
  }

  try {
    const model = DIRECT_MODELS[0];
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(key)}`;
    const res = await fetch(url, {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({
        contents: [{role: 'user', parts: [{text: 'Respon només: OK'}]}],
        generationConfig: {maxOutputTokens: 8},
      }),
    });
    if (res.ok) {
      return {
        ok: true,
        mode: 'direct',
        message: `Connexió directa activa amb Google Gemini (${model})!`,
      };
    }
    if (res.status === 400 || res.status === 403) {
      return {
        ok: false,
        mode: 'none',
        message: 'La clau API no és vàlida o no té permisos a Google AI Studio.',
      };
    }
    return {
      ok: false,
      mode: 'none',
      message: `Google Gemini ha respost amb error HTTP ${res.status}.`,
    };
  } catch {
    return {
      ok: false,
      mode: 'none',
      message:
        'Aquest entorn de vista prèvia bloqueja connexions externes a internet. Descarrega el fitxer HTML o desplega a Vercel i la teva clau Gemini funcionarà directament!',
    };
  }
}
