import {getCycleForLevel, getGradeInfo, MATH_TOPICS, STRATEGIES} from '../data/gimcamaticaData';
import type {
  Challenge,
  DiagramConfig,
  DifficultyLevel,
  GradeLevel,
  MathTopicId,
  PrimaryCycle,
  StrategyId,
  TeacherConversationGuide,
} from '../types/gimcamatica';
import {createDefaultDiagram} from '../components/DiagramEditor';

export interface LocalProblemParams {
  strategyId: StrategyId;
  topicId: MathTopicId;
  level: GradeLevel;
  difficulty: DifficultyLevel;
  customSetting?: string;
  themeLabel?: string;
  preferredDiagramType?: string;
  avoidTitles?: string[];
  previousStatement?: string;
  codeNumber?: number;
  variantSeed?: number;
}

export interface LocalDuaVersion {
  tier: 'suport' | 'base' | 'ampliacio';
  tierLabel: string;
  difficulty: DifficultyLevel;
  title: string;
  statement: string;
  hint: string;
  hintLevel2?: string;
  startingQuestions: string[];
  solutionSteps: string[];
  finalAnswer: string;
  duaScaffolding: string;
  lowThresholdEntry?: string;
  highCeilingExtension?: string;
  manipulatives?: string[];
  numberlessStatement?: string;
}

export interface LocalStatementVariant {
  themeLabel: string;
  title: string;
  statement: string;
  hint: string;
}

export interface LocalSimplifiedConcept {
  title: string;
  explanation: string;
  everydayExample: string;
  keyTakeaway: string;
  suggestedStrategyId: StrategyId;
}

interface GeneratedBlueprint {
  templateKey: string;
  title: string;
  statement: string;
  numberlessStatement: string;
  hint: string;
  hintLevel2: string;
  startingQuestions: string[];
  solutionSteps: string[];
  finalAnswer: string;
  lowThresholdEntry: string;
  highCeilingExtension: string;
  manipulatives?: string[];
  teacherGuide: TeacherConversationGuide;
  diagram: DiagramConfig;
}

interface GeneratorContext {
  rank: 1 | 2 | 3 | 4 | 5 | 6;
  cycle: PrimaryCycle;
  level: GradeLevel;
  diff: DifficultyLevel;
  topicId: MathTopicId;
  settingPrefix: string;
}

type TemplateFactory = (ctx: GeneratorContext) => GeneratedBlueprint;

interface StrategyTemplateEntry {
  key: string;
  cycles: PrimaryCycle[];
  /** Topics where this template fits particularly well */
  topics?: MathTopicId[];
  build: TemplateFactory;
}

const NAMES_F = ['la Laia', 'la Jana', 'la Nora', 'la Clàudia', 'la Sara', 'la Júlia', 'la Berta', 'la Carla', 'la Noa'];
const NAMES_M = ['en Biel', 'en Pol', 'en Nil', 'en Martí', 'en Roc', 'en Pau', 'en Marc', 'en Lluc', 'en Guillem', 'en Jan'];
const ALL_NAMES = [...NAMES_F, ...NAMES_M];

// Module-level recent template history so repeated clicks ALWAYS produce fresh templates
const recentTemplateKeys: string[] = [];
const MAX_RECENT_KEYS = 16;

function recordTemplateKey(key: string): void {
  const idx = recentTemplateKeys.indexOf(key);
  if (idx >= 0) recentTemplateKeys.splice(idx, 1);
  recentTemplateKeys.unshift(key);
  if (recentTemplateKeys.length > MAX_RECENT_KEYS) {
    recentTemplateKeys.pop();
  }
}

function randInt(min: number, max: number): number {
  const lo = Math.ceil(Math.min(min, max));
  const hi = Math.floor(Math.max(min, max));
  return lo + Math.floor(Math.random() * (hi - lo + 1));
}

function pick<T>(arr: readonly T[], exclude?: T): T {
  const pool = exclude !== undefined && arr.length > 1 ? arr.filter((x) => x !== exclude) : arr;
  return pool[Math.floor(Math.random() * pool.length)];
}

function gradeRank(level: GradeLevel): 1 | 2 | 3 | 4 | 5 | 6 {
  if (level.startsWith('1r')) return 1;
  if (level.startsWith('2n')) return 2;
  if (level.startsWith('3r')) return 3;
  if (level.startsWith('4t')) return 4;
  if (level.startsWith('5è')) return 5;
  return 6;
}

function formatNum(n: number): string {
  return Number.isInteger(n)
    ? n.toLocaleString('ca-ES')
    : n.toLocaleString('ca-ES', {minimumFractionDigits: 1, maximumFractionDigits: 2});
}

function formatEuro(n: number): string {
  return Number.isInteger(n)
    ? `${n.toLocaleString('ca-ES')} €`
    : `${n.toLocaleString('ca-ES', {minimumFractionDigits: 2, maximumFractionDigits: 2})} €`;
}

function capFirst(text: string): string {
  if (!text) return text;
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function bareName(artName: string): string {
  return artName.replace(/^(la |en )/, '');
}

function gcd(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x;
}

function lcm(a: number, b: number): number {
  return Math.abs(a * b) / gcd(a, b);
}

// ============================================================================
// STRATEGY 1 · ORGANITZAR (ORDRE)
// ============================================================================
const S1_TEMPLATES: StrategyTemplateEntry[] = [
  {
    key: 's1-ci-llista-combinacions',
    cycles: ['CI'],
    topics: ['sumes-restes', 'logica-combinatoria'],
    build: ({rank, diff, settingPrefix}) => {
      const scenarios = [
        {
          title: 'Gelats de colors al pati',
          aLabel: 'cucurutxos',
          bLabel: 'gustos de gelat',
          aItems: ['petit', 'gran', 'de galeta'],
          bItems: ['maduixa', 'xocolata', 'llimona', 'vainilla'],
          noun: 'gelats diferents',
        },
        {
          title: 'Disfresses de Carnaval',
          aLabel: 'barrets',
          bLabel: 'capes',
          aItems: ['vermell', 'blau', 'groc'],
          bItems: ['d’estrelles', 'de ratlles', 'de pics', 'verda'],
          noun: 'disfresses diferents',
        },
        {
          title: 'Samarretes i pantalons d’esport',
          aLabel: 'samarretes',
          bLabel: 'pantalons',
          aItems: ['verda', 'groga', 'blava'],
          bItems: ['negres', 'blancs', 'grisos', 'vermells'],
          noun: 'conjunts diferents',
        },
      ];
      const sc = pick(scenarios);
      const a = rank === 1 ? 2 : randInt(2, 3);
      const b = rank === 1 ? (diff <= 3 ? 2 : 3) : randInt(3, 4);
      const total = a * b;
      const selA = sc.aItems.slice(0, a);
      const selB = sc.bItems.slice(0, b);
      const listPairs = selA
        .map((x) => `${x}: ${selB.map((y) => `${x} + ${y}`).join(', ')}`)
        .join(' · ');

      return {
        templateKey: 's1-ci-llista-combinacions',
        title: sc.title,
        statement: capFirst(
          `${settingPrefix}tenim ${a} ${sc.aLabel} (${selA.join(' i ')}) i ${b} ${sc.bLabel} (${selB.join(', ')}). Quants ${sc.noun} podem fer sense repetir-ne cap?`,
        ),
        numberlessStatement: capFirst(
          `${settingPrefix}tenim diferents ${sc.aLabel} i ${sc.bLabel} per combinar i volem fer totes les parelles sense repetir-ne cap.`,
        ),
        hint: `Comença pel primer element (${selA[0]}) i emparella’l amb tots els del segon grup. Després fes el mateix amb el següent.`,
        hintLevel2: `Amb «${selA[0]}» surten ${b} parelles. Quantes en surten si fem el mateix amb cadascuna de les ${a} opcions?`,
        startingQuestions: [
          'Quantes parelles podem fer només amb la primera opció?',
          'Com sabrem que no n’hem repetit cap?',
        ],
        solutionSteps: [
          `1. Fem una llista ordenada: ${listPairs}.`,
          `2. Comptem totes les parelles: ${Array(a).fill(b).join(' + ')} = ${total}.`,
        ],
        finalAnswer: `Podem fer ${total} ${sc.noun}.`,
        lowThresholdEntry: 'Dibuixa línies que uneixin cada opció del primer grup amb les del segon.',
        highCeilingExtension: `I si afegíssim 1 opció més de ${sc.bLabel}, quants ${sc.noun} tindríem ara?`,
        manipulatives: ['Fitxes bicolors', 'Targetes de colors'],
        teacherGuide: {
          expectedApproaches: [
            'Dibuixar fletxes de colors entre els dos grups.',
            'Fer una llista ordenada o petita taula de doble entrada.',
          ],
          commonErrors: [`Sumar ${a} + ${b} = ${a + b} en lloc de comptar totes les parelles.`],
          unblockingQuestions: [`Si tries «${selA[0]}», amb quines opcions el pots ajuntar?`],
          convincingPrompt: 'Ensenya la teva llista ordenada per demostrar que no te n’has deixat cap.',
        },
        diagram: {
          type: 'double-entry-table',
          title: sc.title,
          cornerLabel: 'Parelles',
          colHeaders: selB,
          rowHeaders: selA,
          cells: selA.map(() => selB.map(() => '?')),
          caption: 'Omple cada casella per comptar totes les parelles sense repetir',
        },
      };
    },
  },
  {
    key: 's1-ci-monedes',
    cycles: ['CI'],
    topics: ['sumes-restes', 'mesura-proporcionalitat'],
    build: ({rank, diff, settingPrefix}) => {
      const name = pick(ALL_NAMES);
      const target = rank === 1 ? (diff <= 2 ? randInt(4, 6) : randInt(6, 9)) : randInt(8, 13);
      const ways: string[] = [];
      for (let twos = 0; twos * 2 <= target; twos++) {
        const ones = target - twos * 2;
        ways.push(`${twos} de 2 € i ${ones} d’1 €`);
      }
      return {
        templateKey: 's1-ci-monedes',
        title: `Monedes per comprar un conte (${target} €)`,
        statement: capFirst(
          `${settingPrefix}${name} vol pagar exactament ${target} € amb monedes d’1 € i de 2 €. De quantes maneres diferents pot pagar-ho?`,
        ),
        numberlessStatement: capFirst(
          `${settingPrefix}${name} vol pagar el preu exacte d’un conte fent servir només monedes d’1 € i de 2 €.`,
        ),
        hint: 'Fes una llista ordenada: primer amb 0 monedes de 2 €, després amb 1 moneda de 2 €, després amb 2...',
        hintLevel2: `Comença per totes d’1 € (${target} monedes). Cada vegada que canvies dues monedes d’1 € per una de 2 € surt una manera nova!`,
        startingQuestions: [
          'Quina és la manera més fàcil començant només amb monedes d’1 €?',
          'Quantes monedes de 2 € hi caben com a màxim?',
        ],
        solutionSteps: [
          '1. Ordenem de menys a més monedes de 2 €:',
          ...ways.map((w, i) => `   • Manera ${i + 1}: ${w} = ${target} €`),
          `2. En total hi ha ${ways.length} maneres diferents.`,
        ],
        finalAnswer: `Ho pot pagar de ${ways.length} maneres diferents.`,
        lowThresholdEntry: `Fes primer una combinació que sumi ${target} € amb monedes de joguina.`,
        highCeilingExtension: `Quina manera fa servir el nombre més petit de monedes?`,
        manipulatives: ['Monedes i bitllets', 'Fitxes bicolors'],
        teacherGuide: {
          expectedApproaches: ['Bescanviar parelles d’1 € per monedes de 2 € en ordre.'],
          commonErrors: ['Oblidar el cas amb 0 monedes de 2 € (totes d’1 €).'],
          unblockingQuestions: ['Si poses totes les monedes d’1 €, també és una manera vàlida?'],
          convincingPrompt: 'Com saps segur que ja no pots posar més monedes de 2 €?',
        },
        diagram: {
          type: 'number-boxes',
          title: `Pagar ${target} €`,
          boxes: [
            {label: 'Preu', value: `${target} €`},
            {label: 'Monedes', value: '1 € i 2 €'},
            {label: 'Maneres', value: '?'},
          ],
          caption: 'Prova ordenadament 0, 1, 2... monedes de 2 €',
        },
      };
    },
  },
  {
    key: 's1-ci-classificar-recompte',
    cycles: ['CI'],
    topics: ['sumes-restes', 'coordenades-grafics'],
    build: ({rank, diff, settingPrefix}) => {
      const maxVal = rank === 1 ? (diff <= 3 ? 6 : 9) : randInt(12, 26);
      const a1 = randInt(2, Math.max(3, Math.floor(maxVal / 2)));
      const a2 = randInt(2, Math.max(3, Math.floor(maxVal / 2)));
      const b1 = randInt(2, Math.max(3, Math.floor(maxVal / 2)));
      const b2 = randInt(2, Math.max(3, Math.floor(maxVal / 2)));
      const totA = a1 + a2;
      const totB = b1 + b2 === totA ? b1 + b2 + 2 : b1 + b2;
      const b2Adj = totB - b1;
      const winner = totA > totB ? 'l’Equip Verd' : 'l’Equip Blau';
      const diffWin = Math.abs(totA - totB);
      const item = pick(['taps de colors', 'pinyes del bosc', 'fulles seques', 'cromos d’animals']);
      return {
        templateKey: 's1-ci-classificar-recompte',
        title: `Recompte ordenat de ${item}`,
        statement: capFirst(
          `${settingPrefix}l’Equip Verd ha recollit ${a1} ${item} al matí i ${a2} a la tarda. L’Equip Blau n’ha recollit ${b1} al matí i ${b2Adj} a la tarda. Quin equip en té més i quants més?`,
        ),
        numberlessStatement: capFirst(
          `${settingPrefix}dos equips han recollit ${item} al matí i a la tarda i volen saber qui n’ha aconseguit més.`,
        ),
        hint: 'Col·loca les dades en una taula amb dues files (Equip Verd i Equip Blau) i suma primer cada equip.',
        hintLevel2: `Equip Verd: ${a1} + ${a2} = ${totA}. Equip Blau: ${b1} + ${b2Adj} = ${totB}. Ara compara els dos totals!`,
        startingQuestions: [
          'Quants en té en total l’Equip Verd? I l’Equip Blau?',
          'Com trobem quants més en té l’equip guanyador?',
        ],
        solutionSteps: [
          `1. Equip Verd: ${a1} + ${a2} = ${totA} ${item}.`,
          `2. Equip Blau: ${b1} + ${b2Adj} = ${totB} ${item}.`,
          `3. Guanya ${winner} per ${Math.max(totA, totB)} − ${Math.min(totA, totB)} = ${diffWin} ${item} més.`,
        ],
        finalAnswer: `En té més ${winner}, amb ${diffWin} ${item} més (${totA} vs. ${totB}).`,
        lowThresholdEntry: 'Representa amb policubs el total de cada equip en dues torres separades.',
        highCeilingExtension: `Quants ${item} han recollit entre tots dos equips junts?`,
        manipulatives: ['Policubs', 'Fitxes bicolors'],
        teacherGuide: {
          expectedApproaches: ['Ordenar en taula per equips, sumar cada fila i restar els totals.'],
          commonErrors: ['Comparar només el matí o sumar tots els nombres junts.'],
          unblockingQuestions: ['Quines dues dades pertanyen només a l’Equip Verd?'],
          convincingPrompt: 'Mostra a la taula com es veu clarament quin equip guanya.',
        },
        diagram: {
          type: 'double-entry-table',
          title: `Taula de ${item}`,
          cornerLabel: 'Equip',
          colHeaders: ['Matí', 'Tarda', 'Total'],
          rowHeaders: ['Equip Verd', 'Equip Blau'],
          cells: [
            [String(a1), String(a2), '?'],
            [String(b1), String(b2Adj), '?'],
          ],
          caption: 'Calcula el total de cada fila per comparar els dos equips',
        },
      };
    },
  },
  {
    key: 's1-cm-taula-equips',
    cycles: ['CM', 'CS'],
    topics: ['sumes-restes', 'mult-div', 'coordenades-grafics'],
    build: ({rank, diff, settingPrefix}) => {
      const scale = rank <= 4 ? randInt(4, 10) : randInt(12, 25);
      const rows = ['Equip Nord', 'Equip Sud', 'Equip Est'];
      const cols = ['Prova 1', 'Prova 2', 'Prova 3'];
      const grid = rows.map(() => cols.map(() => randInt(2, 6) * scale));
      const totals = grid.map((r) => r.reduce((s, v) => s + v, 0));
      const maxVal = Math.max(...totals);
      const maxIdx = totals.indexOf(maxVal);
      if (totals.filter((t) => t === maxVal).length > 1) {
        grid[maxIdx][0] += scale;
        totals[maxIdx] += scale;
      }
      const minVal = Math.min(...totals);
      const diffTopBottom = totals[maxIdx] - minVal;
      const grandTotal = totals.reduce((s, v) => s + v, 0);
      const item = pick(['punts de gimcana', 'llibres llegits', 'quilòmetres en bici', 'envasos reciclats']);
      const askDiff = diff >= 3;
      return {
        templateKey: 's1-cm-taula-equips',
        title: `Classificació de ${item}`,
        statement: capFirst(
          `${settingPrefix}tres equips registren els seus ${item}: ${rows.map((r, i) => `${r} (${grid[i].join(', ')})`).join('; ')}. Ordena les dades en una taula: quin equip guanya${askDiff ? ' i quina diferència té respecte de l’últim' : ' i quants en sumen entre tots tres'}?`,
        ),
        numberlessStatement: capFirst(
          `${settingPrefix}tres equips han anat anotant els resultats de tres proves diferents i volem organitzar les dades per veure la classificació.`,
        ),
        hint: 'Escriu les dades en una taula (equips en files, proves en columnes) i calcula una columna final de Totals.',
        hintLevel2: `${rows[0]} suma ${totals[0]}. Calcula ara els totals de ${rows[1]} i ${rows[2]} per comparar-los.`,
        startingQuestions: [
          'Com podem ordenar les 9 dades perquè no es barregin?',
          'Quina operació necessitem per trobar la diferència o el total?',
        ],
        solutionSteps: [
          `1. ${rows[0]}: ${grid[0].join(' + ')} = ${totals[0]}.`,
          `2. ${rows[1]}: ${grid[1].join(' + ')} = ${totals[1]}.`,
          `3. ${rows[2]}: ${grid[2].join(' + ')} = ${totals[2]}.`,
          askDiff
            ? `4. Guanya ${rows[maxIdx]} (${totals[maxIdx]}). Diferència amb el mínim (${minVal}): ${totals[maxIdx]} − ${minVal} = ${diffTopBottom}.`
            : `4. Guanya ${rows[maxIdx]} (${totals[maxIdx]}). Total conjunt: ${totals.join(' + ')} = ${grandTotal}.`,
        ],
        finalAnswer: askDiff
          ? `Guanya ${rows[maxIdx]} (${totals[maxIdx]}) amb ${diffTopBottom} de diferència respecte de l’últim.`
          : `Guanya ${rows[maxIdx]} (${totals[maxIdx]}) i entre tots tres sumen ${grandTotal}.`,
        lowThresholdEntry: 'Suma primer només la primera fila de la taula.',
        highCeilingExtension: `Quina puntuació mitjana per prova ha fet ${rows[maxIdx]}?`,
        teacherGuide: {
          expectedApproaches: ['Taula de doble entrada amb columna de total i comparació ordenada.'],
          commonErrors: ['Barrejar xifres d’un equip amb un altre en llegir-les seguides.'],
          unblockingQuestions: ['Si ordenes les dades en 3 files, què has de sumar a cada fila?'],
          convincingPrompt: 'Verifica sumant les columnes si el total global coincideix amb la suma de files.',
        },
        diagram: {
          type: 'double-entry-table',
          title: `Taula de ${item}`,
          cornerLabel: 'Equip',
          colHeaders: [...cols, 'Total'],
          rowHeaders: rows,
          cells: grid.map((r) => [...r.map(String), '?']),
          caption: 'Completa la columna Total per comparar els tres equips',
        },
      };
    },
  },
  {
    key: 's1-cm-cs-combinatoria-arbre',
    cycles: ['CM', 'CS'],
    topics: ['mult-div', 'logica-combinatoria'],
    build: ({rank, diff, settingPrefix}) => {
      const contexts = [
        {
          title: 'Menús saludables de colònies',
          aName: 'primers plats',
          bName: 'segons plats',
          cName: 'postres',
          aItems: ['amanida', 'pasta', 'arròs', 'crema', 'llenties'],
          bItems: ['truita', 'peix', 'pollastre', 'croquetes'],
          cItems: ['poma', 'iogurt', 'plàtan'],
          noun: 'menús diferents',
        },
        {
          title: 'Disseny de robots del taller',
          aName: 'xassissos',
          bName: 'rodes',
          cName: 'sensors',
          aItems: ['solar', 'lleuger', 'totterreny', 'reciclat', 'modular'],
          bItems: ['ràpides', 'oruga', 'silencioses', 'grans'],
          cItems: ['llum', 'so', 'distància'],
          noun: 'prototips de robot diferents',
        },
      ];
      const ctx = pick(contexts);
      const a = rank <= 4 ? randInt(3, 4) : randInt(3, 5);
      const b = randInt(3, 4);
      const useThird = rank >= 5 || diff >= 4;
      const c = useThird ? randInt(2, 3) : 1;
      const total = a * b * c;
      const selA = ctx.aItems.slice(0, a);
      const selB = ctx.bItems.slice(0, b);
      const selC = ctx.cItems.slice(0, c);
      return {
        templateKey: 's1-cm-cs-combinatoria-arbre',
        title: ctx.title,
        statement: capFirst(
          `${settingPrefix}es pot triar entre ${a} ${ctx.aName} (${selA.join(', ')}), ${b} ${ctx.bName} (${selB.join(', ')})${useThird ? ` i ${c} ${ctx.cName} (${selC.join(', ')})` : ''}. Si cada opció porta un element de cada grup, quants ${ctx.noun} es poden crear sense repetir-ne cap?`,
        ),
        numberlessStatement: capFirst(
          `${settingPrefix}hem de combinar un element de cada categoria disponible i volem saber quantes opcions diferents hi ha en total.`,
        ),
        hint: useThird
          ? 'Fes un diagrama d’arbre ramificant primer els dos primers grups i després el tercer.'
          : 'Construeix una taula de doble entrada (files × columnes) per comptar totes les combinacions.',
        hintLevel2: useThird
          ? `Els dos primers grups fan ${a} × ${b} = ${a * b} parelles. Multiplica ara per les ${c} opcions del tercer grup!`
          : `Cada fila té ${b} caselles i hi ha ${a} files: ${a} × ${b}.`,
        startingQuestions: [
          'Quantes combinacions surten fixant la primera opció?',
          'Per què multiplicar evita haver d’escriure la llista sencera?',
        ],
        solutionSteps: useThird
          ? [
              `1. Combinacions dels dos primers grups: ${a} × ${b} = ${a * b}.`,
              `2. Per a cadascuna hi ha ${c} opcions del tercer grup: ${a * b} × ${c} = ${total}.`,
            ]
          : [
              `1. Taula de ${a} files per ${b} columnes.`,
              `2. Total: ${a} × ${b} = ${total} ${ctx.noun}.`,
            ],
        finalAnswer: `Es poden crear ${total} ${ctx.noun}.`,
        lowThresholdEntry: 'Construeix l’arbre només per a la primera branca i multiplica’l pel nombre de branques iguals.',
        highCeilingExtension: `Si s’esgota una opció de ${ctx.bName}, quants ${ctx.noun} quedaran disponibles?`,
        teacherGuide: {
          expectedApproaches: ['Diagrama d’arbre o taula de doble entrada seguida del principi multiplicatiu.'],
          commonErrors: [`Sumar ${a} + ${b}${useThird ? ` + ${c}` : ''} en lloc de multiplicar.`],
          unblockingQuestions: ['Quantes branques surten només des de la primera opció?'],
          convincingPrompt: 'Justifica amb el diagrama d’arbre per què el resultat és un producte.',
        },
        diagram: useThird
          ? {
              type: 'tree-diagram',
              title: ctx.title,
              rootLabel: 'Opcions',
              branches: selA.slice(0, 3).map((label) => ({label, children: selB.slice(0, 3)})),
              caption: `Cada branca es desplega encara en ${c} opcions de ${ctx.cName}`,
            }
          : {
              type: 'double-entry-table',
              title: ctx.title,
              cornerLabel: 'Combinacions',
              colHeaders: selB,
              rowHeaders: selA,
              cells: selA.map(() => selB.map(() => '?')),
              caption: 'Omple o compta les caselles de la taula',
            },
      };
    },
  },
  {
    key: 's1-cs-mcm-multiples',
    cycles: ['CS'],
    topics: ['multiples-divisors', 'logica-combinatoria'],
    build: ({rank, settingPrefix}) => {
      const pairs: [number, number][] =
        rank === 5
          ? [
              [4, 6],
              [6, 8],
              [6, 9],
              [5, 8],
            ]
          : [
              [6, 10],
              [8, 12],
              [9, 12],
              [10, 15],
            ];
      const [a, b] = pick(pairs);
      const m = lcm(a, b);
      const multA = Array.from({length: Math.min(6, Math.ceil(m / a) + 1)}, (_, i) => (i + 1) * a);
      const multB = Array.from({length: Math.min(6, Math.ceil(m / b) + 1)}, (_, i) => (i + 1) * b);
      return {
        templateKey: 's1-cs-mcm-multiples',
        title: `Quan tornaran a coincidir? (cada ${a} i ${b} min)`,
        statement: capFirst(
          `${settingPrefix}a l’estació del barri l’autobús de la línia Verda passa cada ${a} minuts i el de la línia Blava cada ${b} minuts. Si tots dos han sortit junts a les 9:00 h, al cap de quants minuts tornaran a coincidir i a quina hora exactament?`,
        ),
        numberlessStatement: capFirst(
          `${settingPrefix}dues línies d’autobús surten alhora a primera hora del matí, però cadascuna té una freqüència diferent. Volem saber quan tornaran a coincidir.`,
        ),
        hint: `Fes dues llistes ordenades amb els múltiples de ${a} i els múltiples de ${b} fins a trobar el primer nombre repetit (MCM).`,
        hintLevel2: `Múltiples de ${a}: ${multA.slice(0, 4).join(', ')}... Múltiples de ${b}: ${multB.slice(0, 4).join(', ')}... Quin és el primer que coincideix?`,
        startingQuestions: [
          'En quins minuts passa la línia Verda? I la Blava?',
          'Quin concepte matemàtic correspon al primer minut comú?',
        ],
        solutionSteps: [
          `1. Ordenem els múltiples de ${a}: ${multA.join(', ')}...`,
          `2. Ordenem els múltiples de ${b}: ${multB.join(', ')}...`,
          `3. El mínim comú múltiple és mcm(${a}, ${b}) = ${m} minuts.`,
          `4. Sumem ${m} minuts a les 9:00 h → coincidiran a les 9:${String(m).padStart(2, '0')} h.`,
        ],
        finalAnswer: `Tornaran a coincidir al cap de ${m} minuts, a les 9:${String(m).padStart(2, '0')} h.`,
        lowThresholdEntry: `Escriu els primers 5 passos de ${a} en ${a} i de ${b} en ${b} en dues files.`,
        highCeilingExtension: `Quantes vegades coincidiran en total entre les 9:00 h i les 12:00 h (180 minuts)?`,
        teacherGuide: {
          expectedApproaches: ['Llistes ordenades de múltiples fins al primer comú (MCM).'],
          commonErrors: [`Multiplicar directament ${a} × ${b} = ${a * b} sense comprovar si hi ha un múltiple comú més petit.`],
          unblockingQuestions: ['Hi ha algun nombre més petit que el producte que aparegui a les dues taules?'],
          convincingPrompt: 'Mostra les dues llistes ordenades per demostrar que no coincidien abans.',
        },
        diagram: {
          type: 'double-entry-table',
          title: 'Llista ordenada de múltiples (minuts)',
          cornerLabel: 'Línia',
          colHeaders: ['1r', '2n', '3r', '4t', '5è'],
          rowHeaders: [`Verda (${a}')`, `Blava (${b}')`],
          cells: [
            [String(a), String(a * 2), String(a * 3), '?', '?'],
            [String(b), String(b * 2), String(b * 3), '?', '?'],
          ],
          caption: 'Continua ordenadament fins trobar el primer minut repetit (MCM)',
        },
      };
    },
  },
];

// ============================================================================
// STRATEGY 2 · DIBUIXAR (REPRESENTAR)
// ============================================================================
const S2_TEMPLATES: StrategyTemplateEntry[] = [
  {
    key: 's2-ci-barres-comparacio',
    cycles: ['CI'],
    topics: ['sumes-restes'],
    build: ({rank, diff, settingPrefix}) => {
      const nameA = pick(ALL_NAMES);
      const nameB = pick(ALL_NAMES, nameA);
      const base = rank === 1 ? (diff <= 3 ? randInt(4, 8) : randInt(6, 11)) : randInt(14, 38);
      const delta = rank === 1 ? randInt(2, 5) : randInt(6, 18);
      const isMore = diff % 2 === 1;
      const valB = isMore ? base + delta : Math.max(2, base - delta);
      const askTotal = rank === 2 || diff >= 4;
      const total = base + valB;
      const item = pick(['blocs de LEGO', 'cromos', 'pilotes', 'llapis de colors', 'pegatines']);
      const rel = isMore ? `${delta} ${item} més` : `${delta} ${item} menys`;
      return {
        templateKey: 's2-ci-barres-comparacio',
        title: `Les torres de ${bareName(nameA)} i ${bareName(nameB)}`,
        statement: capFirst(
          `${settingPrefix}${nameA} té ${base} ${item}. ${capFirst(nameB)} en té ${rel} que ${nameA}. ${askTotal ? `Quants ${item} tenen entre tots dos?` : `Quants ${item} té ${nameB}?`}`,
        ),
        numberlessStatement: capFirst(
          `${settingPrefix}${nameA} i ${nameB} comparen quants ${item} té cadascú.`,
        ),
        hint: `Dibuixa dues barres: una de ${base} per a ${nameA} i una altra ${isMore ? 'més llarga' : 'més curta'} per a ${nameB}.`,
        hintLevel2: `Primer troba els de ${nameB}: ${base} ${isMore ? '+' : '−'} ${delta} = ${valB}.${askTotal ? ` Després suma ${base} + ${valB}!` : ''}`,
        startingQuestions: [
          `Qui té més ${item}, ${nameA} o ${nameB}?`,
          'Com dibuixem la diferència entre les dues barres?',
        ],
        solutionSteps: askTotal
          ? [
              `1. Dibuixem la barra de ${nameA}: ${base} ${item}.`,
              `2. Barra de ${nameB}: ${base} ${isMore ? '+' : '−'} ${delta} = ${valB} ${item}.`,
              `3. Total entre tots dos: ${base} + ${valB} = ${total} ${item}.`,
            ]
          : [
              `1. Dibuixem la barra de ${nameA}: ${base} ${item}.`,
              `2. Com que ${nameB} en té ${rel}: ${base} ${isMore ? '+' : '−'} ${delta} = ${valB} ${item}.`,
            ],
        finalAnswer: askTotal
          ? `Entre tots dos tenen ${total} ${item} (${nameB} en té ${valB}).`
          : `${capFirst(nameB)} té ${valB} ${item}.`,
        lowThresholdEntry: `Construeix la barra de ${nameA} amb ${base} policubs i modifica-la per fer la de ${nameB}.`,
        highCeilingExtension: askTotal
          ? `Si en regalessin 3, quants ${item} els quedarien?`
          : `Quants ${item} tenen entre tots dos junts?`,
        manipulatives: ['Policubs', 'Reglets de Cuisenaire'],
        teacherGuide: {
          expectedApproaches: ['Dibuix de dues barres comparades o torres de policubs.'],
          commonErrors: [askTotal ? `Respondre només ${valB} i oblidar sumar-hi ${base}.` : 'Confondre «més que» i «menys que».'],
          unblockingQuestions: ['Quina de les dues torres ha de ser més alta?'],
          convincingPrompt: 'Assenyala al teu dibuix on es veu la diferència.',
        },
        diagram: {
          type: 'bars',
          title: `Comparació de ${item}`,
          items: [
            {label: bareName(nameA), value: base, unit: ''},
            {label: `${bareName(nameB)} (?)`, value: valB, unit: ''},
          ],
        },
      };
    },
  },
  {
    key: 's2-ci-bus-seients',
    cycles: ['CI'],
    topics: ['sumes-restes'],
    build: ({rank, settingPrefix}) => {
      const totalSeats = rank === 1 ? randInt(10, 18) : randInt(24, 48);
      const taken = rank === 1 ? randInt(4, totalSeats - 3) : randInt(10, totalSeats - 8);
      const empty = totalSeats - taken;
      return {
        templateKey: 's2-ci-bus-seients',
        title: 'Seients lliures a l’autocar d’excursió',
        statement: capFirst(
          `${settingPrefix}l’autocar de l’excursió té ${totalSeats} seients. Ja hi han pujat ${taken} infants i cadascú seu en un seient. Quants seients queden buits?`,
        ),
        numberlessStatement: capFirst(
          `${settingPrefix}una colla d’infants puja a l’autocar de l’excursió i encara queden alguns seients lliures.`,
        ),
        hint: `Dibuixa els ${totalSeats} seients com quadradets i pinta o ratlla els ${taken} que ja estan ocupats.`,
        hintLevel2: `Compta quants falten per arribar de ${taken} fins a ${totalSeats}: ${totalSeats} − ${taken}.`,
        startingQuestions: [
          'Com podem dibuixar els seients ordenats (per exemple de 2 en 2 o de 5 en 5)?',
          'Quina operació ens diu quants seients falten per omplir?',
        ],
        solutionSteps: [
          `1. Dibuixem el total de ${totalSeats} seients i marquem els ${taken} ocupats.`,
          `2. Calculem els que queden buits: ${totalSeats} − ${taken} = ${empty} seients.`,
        ],
        finalAnswer: `Queden ${empty} seients buits.`,
        lowThresholdEntry: 'Marca en una recta numèrica des del nombre d’infants fins al total de seients.',
        highCeilingExtension: `Si encara hi pugen 2 mestres més, quants seients quedaran buits al final?`,
        manipulatives: ['Fitxes bicolors', 'Recta numèrica buida'],
        teacherGuide: {
          expectedApproaches: ['Dibuixar quadradets o comptar endavant sobre la recta numèrica.'],
          commonErrors: [`Sumar ${totalSeats} + ${taken} en lloc de restar.`],
          unblockingQuestions: ['Pot haver-hi més seients buits que seients totals a l’autocar?'],
          convincingPrompt: `Comprova: ocupats (${taken}) + buits (${empty}) sumen ${totalSeats}?`,
        },
        diagram: {
          type: 'number-line',
          title: `Autocar de ${totalSeats} seients`,
          min: 0,
          max: totalSeats,
          step: rank === 1 ? 2 : 5,
          markers: [
            {value: taken, label: `Ocupats (${taken})`},
            {value: totalSeats, label: `Total (${totalSeats})`},
          ],
          caption: 'Quants salts falten des dels ocupats fins al total?',
        },
      };
    },
  },
  {
    key: 's2-cm-barres-multiplicatives',
    cycles: ['CM'],
    topics: ['mult-div', 'sumes-restes'],
    build: ({rank, diff, settingPrefix}) => {
      const base = rank === 3 ? randInt(7, 18) : randInt(16, 45);
      const mult = randInt(2, 4);
      const extra = diff >= 4 ? randInt(4, 15) : 0;
      const valB = base * mult + extra;
      const total = base + valB;
      const multWord = mult === 2 ? 'el doble' : mult === 3 ? 'el triple' : 'el quàdruple';
      const item = pick(['llibres de còmic', 'cromos d’esports', 'peces de robòtica', 'fotografies']);
      return {
        templateKey: 's2-cm-barres-multiplicatives',
        title: `Model de barres: ${item}`,
        statement: capFirst(
          `${settingPrefix}a la classe de 3r hi ha ${base} ${item} i a la classe de 4t n’hi ha ${multWord}${extra > 0 ? ` més ${extra}` : ''}. Quants ${item} hi ha en total entre les dues classes?`,
        ),
        numberlessStatement: capFirst(
          `${settingPrefix}dues classes comparen quants ${item} tenen: una en té diverses vegades més que l’altra.`,
        ),
        hint: `Dibuixa 1 bloc de ${base} per a la primera classe i ${mult} blocs iguals${extra > 0 ? ` + ${extra}` : ''} per a la segona.`,
        hintLevel2: `La segona classe té ${mult} × ${base}${extra > 0 ? ` + ${extra}` : ''} = ${valB}. Suma-hi ara els ${base} de la primera!`,
        startingQuestions: [
          `Quants blocs iguals de ${base} dibuixarem en total?`,
          'Què vol dir «doble / triple / quàdruple» en un dibuix de barres?',
        ],
        solutionSteps: [
          `1. Primera classe: ${base} ${item} (1 bloc).`,
          `2. Segona classe: ${mult} × ${base}${extra > 0 ? ` + ${extra}` : ''} = ${valB} ${item}.`,
          `3. Total conjunt: ${base} + ${valB} = ${total} ${item}.`,
        ],
        finalAnswer: `Hi ha ${total} ${item} en total (${base} i ${valB}).`,
        lowThresholdEntry: `Calcula primer només els de la segona classe fent ${mult} grups de ${base}.`,
        highCeilingExtension: `Quants ${item} hauria de passar la segona classe a la primera perquè en tinguessin exactament els mateixos?`,
        teacherGuide: {
          expectedApproaches: ['Model de barres (Singapur) multiplicant blocs iguals.'],
          commonErrors: [`Sumar ${mult} en lloc de multiplicar per ${mult}.`],
          unblockingQuestions: ['Quants blocs iguals hi ha entre totes dues barres?'],
          convincingPrompt: 'Explica com el dibuix de barres evita confondre el doble amb +2.',
        },
        diagram: {
          type: 'bars',
          title: `Total de ${item}`,
          items: [
            {label: '1a classe (1 bloc)', value: base, unit: ''},
            {label: `2a classe (${mult} blocs${extra > 0 ? `+${extra}` : ''})`, value: valB, unit: ''},
          ],
        },
      };
    },
  },
  {
    key: 's2-cm-cs-fraccions-barra',
    cycles: ['CM', 'CS'],
    topics: ['fraccions-percentatges', 'mult-div'],
    build: ({rank, settingPrefix}) => {
      const den = rank <= 4 ? pick([3, 4, 5]) : pick([4, 5, 6, 8]);
      const num = rank <= 4 ? 1 : randInt(2, den - 1);
      const partVal = rank <= 4 ? randInt(6, 15) : randInt(12, 35);
      const total = partVal * den;
      const used = partVal * num;
      const left = total - used;
      const item = pick(['litres d’aigua del dipòsit de l’hort', 'pàgines d’una novel·la', 'euros del pressupost de colònies', 'quilòmetres d’una ruta en bici']);
      return {
        templateKey: 's2-cm-cs-fraccions-barra',
        title: `Representació de fraccions (${num}/${den})`,
        statement: capFirst(
          `${settingPrefix}tenim un total de ${total} ${item}. Ja n’hem fet servir ${num}/${den}. Dibuixa una barra dividida en ${den} parts iguals: quant representa el que ja hem fet servir i quant en queda encara?`,
        ),
        numberlessStatement: capFirst(
          `${settingPrefix}hem utilitzat una fracció d’un total conegut i volem saber quant hem fet servir i quant en queda disponible.`,
        ),
        hint: `Dibuixa una barra de ${total} dividida en ${den} trossos exactament iguals i troba quant val 1 sol tros (1/${den}).`,
        hintLevel2: `1/${den} de ${total} és ${total} ÷ ${den} = ${partVal}. Ara pinta ${num} trossos per al que s’ha fet servir!`,
        startingQuestions: [
          `Quant val cadascuna de les ${den} parts iguals de la barra?`,
          `Quantes parts queden sense pintar (${den - num}/${den})?`,
        ],
        solutionSteps: [
          `1. Dividim la barra en ${den} parts iguals: ${total} ÷ ${den} = ${partVal} per cada 1/${den}.`,
          `2. Part utilitzada (${num}/${den}): ${num} × ${partVal} = ${used}.`,
          `3. Part restant (${den - num}/${den}): ${total} − ${used} = ${left}.`,
        ],
        finalAnswer: `S’han fet servir ${used} i encara en queden ${left}.`,
        lowThresholdEntry: `Troba primer quant és 1/${den} de ${total} repartint en ${den} parts iguals.`,
        highCeilingExtension: `Quin percentatge aproximat o fracció queda encara disponible?`,
        manipulatives: ['Murs de fraccions', 'Reglets de Cuisenaire'],
        teacherGuide: {
          expectedApproaches: ['Model de barra fraccionària: dividir pel denominador i multiplicar pel numerador.'],
          commonErrors: ['Dividir pel numerador en lloc del denominador.'],
          unblockingQuestions: ['En quantes parts iguals ens diu el denominador que hem de tallar la barra?'],
          convincingPrompt: `Comprova que les parts pintades (${used}) i les no pintades (${left}) tornen a sumar ${total}.`,
        },
        diagram: {
          type: 'bars',
          title: `Barra dividida en ${den} parts (${total} en total)`,
          items: [
            {label: `Fet servir (${num}/${den})`, value: used, unit: ''},
            {label: `Queda (${den - num}/${den})`, value: left, unit: ''},
          ],
        },
      };
    },
  },
  {
    key: 's2-cm-cs-coordenades',
    cycles: ['CM', 'CS'],
    topics: ['coordenades-grafics', 'geometria-arees'],
    build: ({rank, settingPrefix}) => {
      const startX = randInt(1, 3);
      const startY = randInt(1, 3);
      const dx1 = randInt(2, 4);
      const dy1 = randInt(1, 3);
      const dx2 = rank >= 5 ? -randInt(1, 2) : randInt(1, 2);
      const dy2 = randInt(1, 3);
      const endX = startX + dx1 + dx2;
      const endY = startY + dy1 + dy2;
      const dist = Math.abs(dx1) + Math.abs(dy1) + Math.abs(dx2) + Math.abs(dy2);
      return {
        templateKey: 's2-cm-cs-coordenades',
        title: 'Plànol de coordenades del dron',
        statement: capFirst(
          `${settingPrefix}un dron escolar s’enlaira des de (${startX}, ${startY}). Vola ${dx1} caselles a l’est i ${dy1} al nord; tot seguit es desplaça ${dx2 < 0 ? `${Math.abs(dx2)} caselles a l’oest` : `${dx2} més a l’est`} i ${dy2} al nord. A quines coordenades aterra i quantes caselles ha volat en total?`,
        ),
        numberlessStatement: capFirst(
          `${settingPrefix}un dron surt d’un punt d’una graella de coordenades i fa dos trams seguint els punts cardinals.`,
        ),
        hint: `Marca (${startX}, ${startY}) a la graella i dibuixa cada fletxa pas a pas.`,
        hintLevel2: `Primer tram → (${startX + dx1}, ${startY + dy1}). Aplica ara el segon tram des d’aquest punt.`,
        startingQuestions: [
          'Quina coordenada canvia en moure’ns est/oest? I nord/sud?',
          'Les caselles cap a l’oest sumen o resten a la distància total recorreguda?',
        ],
        solutionSteps: [
          `1. Sortida: (${startX}, ${startY}).`,
          `2. Tram 1: (${startX} + ${dx1}, ${startY} + ${dy1}) = (${startX + dx1}, ${startY + dy1}).`,
          `3. Tram 2: (${startX + dx1} ${dx2 >= 0 ? '+' : '−'} ${Math.abs(dx2)}, ${startY + dy1} + ${dy2}) = (${endX}, ${endY}).`,
          `4. Distància total: ${dx1} + ${dy1} + ${Math.abs(dx2)} + ${dy2} = ${dist} caselles.`,
        ],
        finalAnswer: `Aterra a (${endX}, ${endY}) després de recórrer ${dist} caselles.`,
        lowThresholdEntry: `Situa només el punt de sortida (${startX}, ${startY}) i el punt del primer tram.`,
        highCeilingExtension: `Quantes caselles com a mínim li calen per tornar en línia de graella a (${startX}, ${startY})?`,
        manipulatives: ['Graella quadriculada'],
        teacherGuide: {
          expectedApproaches: ['Dibuixar el recorregut sobre els eixos cartesians i sumar desplaçaments.'],
          commonErrors: ['Invertir (x, y) o restar distàncies en girar cap a l’oest.'],
          unblockingQuestions: ['Quin eix és el primer nombre dins del parèntesi?'],
          convincingPrompt: 'Comprova al plànol que les coordenades finals coincideixen amb el càlcul.',
        },
        diagram: {
          type: 'grid-coords',
          startX,
          startY,
          dx: dx1 + dx2,
          dy: dy1 + dy2,
          caption: `Recorregut des de (${startX}, ${startY}) fins a la destinació`,
        },
      };
    },
  },
];

// ============================================================================
// STRATEGY 3 · TROSSEJAR (SIMPLIFICAR)
// ============================================================================
const S3_TEMPLATES: StrategyTemplateEntry[] = [
  {
    key: 's3-ci-caixes-sumes',
    cycles: ['CI'],
    topics: ['sumes-restes'],
    build: ({rank, diff, settingPrefix}) => {
      const a = rank === 1 ? (diff <= 3 ? randInt(3, 6) : randInt(5, 8)) : randInt(12, 28);
      const b = rank === 1 ? (diff <= 3 ? randInt(3, 6) : randInt(4, 7)) : randInt(11, 25);
      const c = rank === 1 ? randInt(2, 5) : randInt(10, 22);
      const ab = a + b;
      const total = ab + c;
      const item = pick(['pomes', 'peces de construcció', 'cromos', 'bales', 'contes']);
      return {
        templateKey: 's3-ci-caixes-sumes',
        title: `Tres caixes de ${item}`,
        statement: capFirst(
          `${settingPrefix}tenim tres caixes de ${item}: a la caixa vermella n’hi ha ${a}, a la blava ${b} i a la verda ${c}. Quants ${item} tenim en total?`,
        ),
        numberlessStatement: capFirst(
          `${settingPrefix}tenim ${item} guardats en tres caixes de colors i volem saber quants n’hi ha en total.`,
        ),
        hint: 'Separa el problema en dos passos petits: ajunta primer dues caixes i després suma-hi la tercera!',
        hintLevel2: `Primer suma ${a} + ${b} = ${ab}. Ara afegeix-hi els ${c} de la tercera caixa!`,
        startingQuestions: [
          'Quines dues caixes són més fàcils de sumar primer (per exemple fent un 10)?',
          'Què ens queda per afegir al final?',
        ],
        solutionSteps: [
          `1. Primera part (caixa vermella + blava): ${a} + ${b} = ${ab}.`,
          `2. Segona part (afegim la caixa verda): ${ab} + ${c} = ${total}.`,
        ],
        finalAnswer: `Tenim ${total} ${item} en total.`,
        lowThresholdEntry: `Ajunta primer només les dues primeres caixes (${a} + ${b}) amb policubs.`,
        highCeilingExtension: `Si traiem ${Math.min(5, c)} ${item} de la caixa verda, quants n’hi quedaran en total?`,
        manipulatives: ['Policubs', 'Blocs multibase'],
        teacherGuide: {
          expectedApproaches: ['Trossejar la suma de 3 nombres en dues sumes o descompondre en desenes i unitats.'],
          commonErrors: ['Oblidar sumar la tercera caixa.'],
          unblockingQuestions: ['Quin parell de nombres t’és més fàcil de sumar mentalment?'],
          convincingPrompt: 'Prova de sumar-les en un altre ordre: surt el mateix total?',
        },
        diagram: {
          type: 'bars',
          title: `Les 3 caixes de ${item}`,
          items: [
            {label: 'Vermella', value: a, unit: ''},
            {label: 'Blava', value: b, unit: ''},
            {label: 'Verda', value: c, unit: ''},
          ],
        },
      };
    },
  },
  {
    key: 's3-cm-pressupost-parts',
    cycles: ['CM', 'CS'],
    topics: ['mult-div', 'mesura-proporcionalitat'],
    build: ({rank, diff, settingPrefix}) => {
      const nA = randInt(2, 5);
      const pA = rank <= 4 ? randInt(3, 12) : randInt(8, 18);
      const nB = randInt(2, 5);
      const pB = rank <= 4 ? randInt(2, 9) : randInt(6, 15);
      const useC = rank >= 4 || diff >= 3;
      const nC = useC ? randInt(2, 4) : 0;
      const pC = useC ? randInt(3, 10) : 0;
      const subA = nA * pA;
      const subB = nB * pB;
      const subC = nC * pC;
      const total = subA + subB + subC;
      const paid = Math.ceil((total + 5) / 20) * 20;
      const change = paid - total;
      const askChange = rank >= 5 || diff >= 4;
      return {
        templateKey: 's3-cm-pressupost-parts',
        title: 'Pressupost del taller creatiu',
        statement: capFirst(
          `${settingPrefix}per al taller comprem ${nA} caixes de retoladors a ${pA} € cadascuna, ${nB} blocs de cartolina a ${pB} € cadascun${useC ? ` i ${nC} kits de tisores a ${pC} € cadascun` : ''}. Quant costa tot${askChange ? ` i quants euros ens tornaran si paguem amb ${paid} €` : ''}?`,
        ),
        numberlessStatement: capFirst(
          `${settingPrefix}comprem diversos lots de material per al taller de l’escola i volem saber el preu total de la factura.`,
        ),
        hint: 'Trosseja la factura per productes: calcula cada subtotal per separat i després suma’ls.',
        hintLevel2: `Retoladors: ${nA} × ${pA} = ${subA} €. Cartolines: ${nB} × ${pB} = ${subB} €${useC ? `. Tisores: ${nC} × ${pC} = ${subC} €` : ''}.`,
        startingQuestions: [
          'En quantes parts petites podem dividir la compra?',
          'Quina operació dona el cost de cada producte?',
        ],
        solutionSteps: [
          `1. Retoladors: ${nA} × ${pA} = ${subA} €.`,
          `2. Cartolines: ${nB} × ${pB} = ${subB} €.`,
          ...(useC ? [`3. Tisores: ${nC} × ${pC} = ${subC} €.`] : []),
          `${useC ? 4 : 3}. Total factura: ${[subA, subB, ...(useC ? [subC] : [])].join(' + ')} = ${total} €.`,
          ...(askChange ? [`${useC ? 5 : 4}. Canvi de ${paid} €: ${paid} − ${total} = ${change} €.`] : []),
        ],
        finalAnswer: askChange
          ? `La compra costa ${total} € i ens tornen ${change} € de canvi.`
          : `Tota la compra costa ${total} €.`,
        lowThresholdEntry: `Calcula primer només el cost dels retoladors (${nA} × ${pA}).`,
        highCeilingExtension: `Si compartim la despesa de ${total} € a parts iguals entre 2 classes, quant paga cada classe?`,
        teacherGuide: {
          expectedApproaches: ['Calcular cada subtotal i sumar-los ordenadament.'],
          commonErrors: ['Sumar unitats amb euros sense multiplicar primer cada partida.'],
          unblockingQuestions: ['Quants diners paguem només per les cartolines?'],
          convincingPrompt: 'Revisa cada línia de la factura com en un tiquet de botiga.',
        },
        diagram: {
          type: 'bars',
          title: 'Subtotals per producte (€)',
          items: [
            {label: `Retoladors (${nA}×${pA})`, value: subA, unit: '€'},
            {label: `Cartolines (${nB}×${pB})`, value: subB, unit: '€'},
            ...(useC ? [{label: `Tisores (${nC}×${pC})`, value: subC, unit: '€'}] : []),
          ],
        },
      };
    },
  },
  {
    key: 's3-cm-cs-area-forma-l',
    cycles: ['CM', 'CS'],
    topics: ['geometria-arees', 'mult-div'],
    build: ({rank, settingPrefix}) => {
      const outerW = rank <= 4 ? randInt(7, 11) : randInt(11, 18);
      const outerH = rank <= 4 ? randInt(6, 9) : randInt(9, 14);
      const cutW = randInt(2, Math.floor(outerW / 2));
      const cutH = randInt(2, Math.floor(outerH / 2));
      const area = outerW * outerH - cutW * cutH;
      const space = pick(['l’hort escolar', 'la pista de bàsquet', 'el racó de lectura', 'el pati verd']);
      return {
        templateKey: 's3-cm-cs-area-forma-l',
        title: `Superfície en forma de L de ${space}`,
        statement: capFirst(
          `${settingPrefix}${space} té forma de L: el rectangle exterior fa ${outerW} m × ${outerH} m, però li falta un racó rectangular de ${cutW} m × ${cutH} m. Trosseja la figura: quina és la seva àrea total en m²?`,
        ),
        numberlessStatement: capFirst(
          `${settingPrefix}${space} té forma de L i volem esbrinar quina superfície ocupa trossejant la figura en rectangles.`,
        ),
        hint: 'Talla la figura en dos rectangles o calcula el rectangle sencer i resta-li el racó buit.',
        hintLevel2: `Rectangle gran: ${outerW} × ${outerH} = ${outerW * outerH} m². Racó buit: ${cutW} × ${cutH} = ${cutW * cutH} m². Ara resta’ls!`,
        startingQuestions: [
          'Com pots dividir aquesta L en dos rectangles coneguts?',
          'Quina diferència hi ha entre perímetre i àrea?',
        ],
        solutionSteps: [
          `1. Rectangle complet: ${outerW} × ${outerH} = ${outerW * outerH} m².`,
          `2. Racó retallat: ${cutW} × ${cutH} = ${cutW * cutH} m².`,
          `3. Àrea de la L: ${outerW * outerH} − ${cutW * cutH} = ${area} m².`,
        ],
        finalAnswer: `La superfície total de ${space} és de ${area} m².`,
        lowThresholdEntry: `Calcula primer l’àrea del rectangle gran (${outerW} × ${outerH}).`,
        highCeilingExtension: `Quin és el perímetre exterior complet de ${space}?`,
        manipulatives: ['Graella quadriculada', 'Geoplà i gomes'],
        teacherGuide: {
          expectedApproaches: ['Descomposició additiva (2 rectangles) o subtractiva (rectangle − racó).'],
          commonErrors: ['Sumar les mides dels costats (perímetre) en lloc de multiplicar per obtenir l’àrea.'],
          unblockingQuestions: ['Si completes el racó que falta, quina figura senzilla apareix?'],
          convincingPrompt: 'Comprova que tallant en vertical i en horitzontal dona exactament la mateixa àrea.',
        },
        diagram: {
          type: 'l-shape',
          outerW,
          outerH,
          cutW,
          cutH,
          unit: 'm',
          label: capFirst(space),
        },
      };
    },
  },
];

// ============================================================================
// STRATEGY 4 · CODIFICAR (TRADUIR)
// ============================================================================
const S4_TEMPLATES: StrategyTemplateEntry[] = [
  {
    key: 's4-ci-fletxes-beebot',
    cycles: ['CI'],
    topics: ['sumes-restes', 'coordenades-grafics'],
    build: ({rank, settingPrefix}) => {
      const right1 = rank === 1 ? randInt(2, 4) : randInt(3, 6);
      const up1 = rank === 1 ? randInt(1, 3) : randInt(2, 5);
      const right2 = rank === 1 ? randInt(1, 3) : randInt(2, 4);
      const total = right1 + up1 + right2;
      const codeStr = `${'→ '.repeat(right1)}${'↑ '.repeat(up1)}${'→ '.repeat(right2)}`.trim();
      return {
        templateKey: 's4-ci-fletxes-beebot',
        title: 'El codi de fletxes del robot Bee-Bot',
        statement: capFirst(
          `${settingPrefix}programem el robot Bee-Bot amb aquest codi de passos: ${codeStr}. Quants passos fa cap a la dreta (→), quants cap amunt (↑) i quants passos fa en total?`,
        ),
        numberlessStatement: capFirst(
          `${settingPrefix}hem programat un petit robot amb fletxes de direcció i volem desxifrar quants passos fa en cada direcció i en total.`,
        ),
        hint: 'Agrupa les fletxes iguals: compta primer totes les fletxes → i després totes les fletxes ↑.',
        hintLevel2: `Hi ha ${right1} + ${right2} = ${right1 + right2} fletxes cap a la dreta (→) i ${up1} fletxes cap amunt (↑). Suma-les totes!`,
        startingQuestions: [
          'Què vol dir cada símbol (→ i ↑)?',
          'Com podem escriure aquest codi de manera més curta amb números?',
        ],
        solutionSteps: [
          `1. Passos a la dreta (→): ${right1} + ${right2} = ${right1 + right2}.`,
          `2. Passos amunt (↑): ${up1}.`,
          `3. Total de passos: ${right1 + right2} + ${up1} = ${total} passos.`,
        ],
        finalAnswer: `Fa ${right1 + right2} passos a la dreta, ${up1} amunt i ${total} passos en total.`,
        lowThresholdEntry: 'Encercla d’un color les fletxes → i d’un altre color les fletxes ↑.',
        highCeilingExtension: 'Inventa un codi nou de fletxes que arribi al mateix lloc però pujant primer i girant després!',
        manipulatives: ['Graella quadriculada', 'Policubs'],
        teacherGuide: {
          expectedApproaches: ['Comptar i codificar simbòlicament el nombre de cada direcció.'],
          commonErrors: ['Oblidar el segon tram de fletxes cap a la dreta.'],
          unblockingQuestions: ['Quantes fletxes → hi ha en tot el codi sencer?'],
          convincingPrompt: 'Reprodueix el camí sobre una quadrícula per comprovar el total de passos.',
        },
        diagram: {
          type: 'grid-coords',
          startX: 1,
          startY: 1,
          dx: right1 + right2,
          dy: up1,
          caption: `Codi del robot: ${codeStr}`,
        },
      };
    },
  },
  {
    key: 's4-ci-punts-joc-senzill',
    cycles: ['CI'],
    topics: ['sumes-restes'],
    build: ({rank, settingPrefix}) => {
      const name = pick(ALL_NAMES);
      const starPts = rank === 1 ? 2 : 5;
      const circlePts = rank === 1 ? 1 : 2;
      const nStars = rank === 1 ? randInt(2, 4) : randInt(3, 5);
      const nCircles = rank === 1 ? randInt(2, 5) : randInt(2, 5);
      const total = nStars * starPts + nCircles * circlePts;
      return {
        templateKey: 's4-ci-punts-joc-senzill',
        title: `Les fitxes de punts de ${bareName(name)}`,
        statement: capFirst(
          `${settingPrefix}en un joc de taula cada estrella ★ val ${starPts} punts i cada cercle ● val ${circlePts} ${circlePts === 1 ? 'punt' : 'punts'}. ${capFirst(name)} ha aconseguit ${'★'.repeat(nStars)} i ${'●'.repeat(nCircles)}. Quants punts ha fet en total?`,
        ),
        numberlessStatement: capFirst(
          `${settingPrefix}en un joc de taula les estrelles i els cercles valen punts diferents i volem sumar la puntuació d’una partida.`,
        ),
        hint: `Substitueix cada ★ per ${starPts} i cada ● per ${circlePts} i suma-ho tot!`,
        hintLevel2: `Estrelles: ${Array(nStars).fill(starPts).join(' + ')} = ${nStars * starPts}. Cercles: ${Array(nCircles).fill(circlePts).join(' + ')} = ${nCircles * circlePts}.`,
        startingQuestions: [
          'Quants punts valen totes les estrelles juntes?',
          'Quants punts valen tots els cercles junts?',
        ],
        solutionSteps: [
          `1. Traduïm les estrelles: ${Array(nStars).fill(starPts).join(' + ')} = ${nStars * starPts} punts.`,
          `2. Traduïm els cercles: ${Array(nCircles).fill(circlePts).join(' + ')} = ${nCircles * circlePts} punts.`,
          `3. Sumem tot: ${nStars * starPts} + ${nCircles * circlePts} = ${total} punts.`,
        ],
        finalAnswer: `${capFirst(name)} ha fet ${total} punts en total.`,
        lowThresholdEntry: `Escriu el número ${starPts} sota cada ★ i el ${circlePts} sota cada ●.`,
        highCeilingExtension: `Quantes estrelles i cercles podries ajuntar per fer exactament ${total + 4} punts?`,
        manipulatives: ['Fitxes bicolors', 'Reglets de Cuisenaire'],
        teacherGuide: {
          expectedApproaches: ['Traduir símbols a valors i sumar fent salts de 2 o de 5.'],
          commonErrors: [`Comptar el nombre de figures (${nStars + nCircles}) en lloc dels seus punts.`],
          unblockingQuestions: ['Una estrella val 1 punt o en val més?'],
          convincingPrompt: 'Escriu la suma completa amb números per comprovar el resultat.',
        },
        diagram: {
          type: 'score-rules',
          title: 'Valor dels símbols',
          rules: [
            {label: 'Estrella ★', points: `+${starPts}`, summary: `${nStars} estrelles`},
            {label: 'Cercle ●', points: `+${circlePts}`, summary: `${nCircles} cercles`},
          ],
          footer: 'Tradueix cada símbol al seu valor i suma el total',
        },
      };
    },
  },
  {
    key: 's4-cm-cs-regles-combinades',
    cycles: ['CM', 'CS'],
    topics: ['operacions-enters', 'mult-div'],
    build: ({rank, diff, settingPrefix}) => {
      const name = pick(ALL_NAMES);
      const winPts = rank <= 4 ? randInt(3, 6) : randInt(5, 10);
      const penPts = rank <= 4 ? randInt(1, 2) : randInt(2, 4);
      const bonus = diff >= 3 || rank >= 5 ? randInt(4, 12) : 0;
      const wins = randInt(4, 9);
      const pens = randInt(1, Math.max(2, Math.floor((wins * winPts) / (penPts * 2))));
      const total = wins * winPts - pens * penPts + bonus;
      const expr = `${wins} × ${winPts} − ${pens} × ${penPts}${bonus > 0 ? ` + ${bonus}` : ''}`;
      return {
        templateKey: 's4-cm-cs-regles-combinades',
        title: 'El marcador codificat del torneig',
        statement: capFirst(
          `${settingPrefix}en un torneig escolar cada encert suma +${winPts} punts i cada error resta −${penPts} punts${bonus > 0 ? `. A més, completar el repte en equip dona un bonus fix de +${bonus} punts` : ''}. L’equip de ${bareName(name)} aconsegueix ${wins} encerts i ${pens} errors${bonus > 0 ? ' (i el bonus d’equip)' : ''}. Quina operació combinada tradueix aquestes regles i quina puntuació final obté?`,
        ),
        numberlessStatement: capFirst(
          `${settingPrefix}un joc té regles de punts positius per encert i penalitzacions per error. Volem escriure una expressió matemàtica curta per calcular la puntuació.`,
        ),
        hint: `Tradueix cada regla en signes: encerts (+${winPts}), errors (−${penPts})${bonus > 0 ? ` i bonus (+${bonus})` : ''}.`,
        hintLevel2: `Expressió: ${expr}. Calcula primer les multiplicacions i després fes la resta i la suma!`,
        startingQuestions: [
          'Quina operació s’ha de fer primer en una expressió combinada?',
          'Quin signe posem davant dels punts de penalització?',
        ],
        solutionSteps: [
          `1. Codifiquem les regles: ${expr}.`,
          `2. Punts positius: ${wins} × ${winPts} = ${wins * winPts}.`,
          `3. Penalitzacions: ${pens} × ${penPts} = ${pens * penPts}.`,
          `4. Puntuació final: ${wins * winPts} − ${pens * penPts}${bonus > 0 ? ` + ${bonus}` : ''} = ${total} punts.`,
        ],
        finalAnswer: `Expressió: ${expr}. Puntuació final: ${total} punts.`,
        lowThresholdEntry: `Calcula primer quants punts sumen els ${wins} encerts abans de restar els errors.`,
        highCeilingExtension: `Quin resultat obtindria un equip amb ${wins - 1} encerts i ${pens + 2} errors?`,
        teacherGuide: {
          expectedApproaches: ['Escriure l’expressió combinada respectant la jerarquia d’operacions.'],
          commonErrors: ['Operar d’esquerra a dreta ignorant la prioritat de la multiplicació.'],
          unblockingQuestions: ['Quants punts guanya i quants en perd per separat?'],
          convincingPrompt: 'Comprova si la teva expressió funciona també per a un altre equip.',
        },
        diagram: {
          type: 'score-rules',
          title: 'Regles de puntuació',
          rules: [
            {label: 'Encert', points: `+${winPts}`, summary: `${wins} vegades`},
            {label: 'Error', points: `−${penPts}`, summary: `${pens} vegades`},
            ...(bonus > 0 ? [{label: 'Bonus equip', points: `+${bonus}`, summary: 'Fix'}] : []),
          ],
          footer: 'Tradueix les regles a una expressió numèrica',
        },
      };
    },
  },
  {
    key: 's4-cs-enters-ascensor-temperatura',
    cycles: ['CS'],
    topics: ['operacions-enters'],
    build: ({settingPrefix}) => {
      const startFloor = -randInt(1, 3);
      const up1 = randInt(5, 9);
      const down1 = randInt(3, 6);
      const up2 = randInt(2, 5);
      const endFloor = startFloor + up1 - down1 + up2;
      const expr = `(${startFloor}) + ${up1} − ${down1} + ${up2}`;
      return {
        templateKey: 's4-cs-enters-ascensor-temperatura',
        title: 'El codi de plantes de l’ascensor (nombres enters)',
        statement: capFirst(
          `${settingPrefix}un ascensor comença al soterrani a la planta ${startFloor}. Primer puja ${up1} plantes, després baixa ${down1} plantes i finalment torna a pujar ${up2} plantes. Codifica el recorregut amb nombres enters i signes (+ / −): a quina planta acaba?`,
        ),
        numberlessStatement: capFirst(
          `${settingPrefix}un ascensor surt d’una planta subterrània i fa diversos moviments de pujada i baixada. Volem traduir-ho amb nombres enters.`,
        ),
        hint: 'Representa els soterranis amb signe negatiu (−), pujar amb (+) i baixar amb (−) sobre una recta vertical.',
        hintLevel2: `Traducció: ${expr}. Primer pas: ${startFloor} + ${up1} = ${startFloor + up1}. Continua des d’aquí!`,
        startingQuestions: [
          'Com escrivim les plantes sota terra amb nombres enters?',
          'Per quina planta passem entre el −1 i el +1?',
        ],
        solutionSteps: [
          `1. Codifiquem el trajecte: ${expr}.`,
          `2. Pas 1: ${startFloor} + ${up1} = +${startFloor + up1}.`,
          `3. Pas 2: ${startFloor + up1} − ${down1} = ${startFloor + up1 - down1}.`,
          `4. Pas 3: ${startFloor + up1 - down1} + ${up2} = +${endFloor}.`,
        ],
        finalAnswer: `Expressió: ${expr}. L’ascensor acaba a la planta +${endFloor}.`,
        lowThresholdEntry: 'Dibuixa un termòmetre o escala vertical passant pel 0 (planta baixa) i fes els salts.',
        highCeilingExtension: `Quantes plantes ha recorregut l’ascensor en total (sumant pujades i baixades)?`,
        teacherGuide: {
          expectedApproaches: ['Recta numèrica amb negatius i codificació amb nombres enters.'],
          commonErrors: ['Saltar-se la planta 0 en travessar de negatiu a positiu.'],
          unblockingQuestions: ['Si ets a la planta −2 i puges 2 plantes, a quina planta arribes?'],
          convincingPrompt: 'Mostra cada salt a la recta numèrica passant pel 0.',
        },
        diagram: {
          type: 'number-line',
          title: 'Plantes de l’edifici (nombres enters)',
          min: -4,
          max: Math.max(10, endFloor + 2),
          step: 2,
          markers: [
            {value: startFloor, label: `Inici (${startFloor})`},
            {value: 0, label: 'Planta 0'},
            {value: endFloor, label: 'Final (?)'},
          ],
          caption: `Recorregut codificat: ${expr}`,
        },
      };
    },
  },
];

// ============================================================================
// STRATEGY 5 · INVERSIÓ (ANAR ENRERE)
// ============================================================================
const S5_TEMPLATES: StrategyTemplateEntry[] = [
  {
    key: 's5-ci-un-pas-galetes',
    cycles: ['CI'],
    topics: ['sumes-restes'],
    build: ({rank, diff, settingPrefix}) => {
      const name = pick(ALL_NAMES);
      const start = rank === 1 ? (diff <= 3 ? randInt(8, 15) : randInt(12, 20)) : randInt(25, 65);
      const eaten = rank === 1 ? randInt(3, start - 3) : randInt(8, Math.floor(start / 2));
      const left = start - eaten;
      const contexts = [
        {title: 'Les galetes de la safata', item: 'galetes', action: `n’hem menjat ${eaten}`, state: `ara en queden ${left}`},
        {title: `Els globus de ${bareName(name)}`, item: 'globus', action: `se n’han escapat ${eaten}`, state: `ara en té ${left}`},
        {title: 'Les maduixes del cistell', item: 'maduixes', action: `${name} n’ha regalat ${eaten}`, state: `ara n’hi queden ${left}`},
      ];
      const ctx = pick(contexts);
      return {
        templateKey: 's5-ci-un-pas-galetes',
        title: ctx.title,
        statement: capFirst(
          `${settingPrefix}al principi hi havia un munt de ${ctx.item}. Després ${ctx.action} i ${ctx.state}. Quantes ${ctx.item} hi havia al principi?`,
        ),
        numberlessStatement: capFirst(
          `${settingPrefix}al principi teníem unes quantes ${ctx.item}. Després n’han marxat algunes i sabem quantes en queden ara.`,
        ),
        hint: `Pensa al revés: al principi n’hi havia MÉS que ara (${left}). Quina operació ajunta les que queden amb les que han marxat?`,
        hintLevel2: `Torna a posar les ${eaten} que havien marxat juntes amb les ${left} que queden: ${left} + ${eaten}!`,
        startingQuestions: [
          `Al principi hi havia més o menys de ${left} ${ctx.item}?`,
          'Si desfem el que ha passat, hem de sumar o restar?',
        ],
        solutionSteps: [
          `1. Comencem pel final: ara queden ${left} ${ctx.item}.`,
          `2. Desfem el canvi sumant les ${eaten} que havien marxat: ${left} + ${eaten} = ${start}.`,
          `3. Comprovem endavant: ${start} − ${eaten} = ${left} ✓.`,
        ],
        finalAnswer: `Al principi hi havia ${start} ${ctx.item}.`,
        lowThresholdEntry: `Posa ${left} fitxes a la taula i afegeix-hi les ${eaten} que havien marxat.`,
        highCeilingExtension: `Si n’haguessin marxat 2 més, quantes n’haurien quedat?`,
        manipulatives: ['Policubs', 'Fitxes bicolors'],
        teacherGuide: {
          expectedApproaches: ['Anar enrere desfent una resta amb una suma.'],
          commonErrors: [`Restar ${left} − ${eaten} per associar «menjar / escapar» automàticament amb restar.`],
          unblockingQuestions: ['Si al principi en tenies menys que al final, té sentit després d’haver-ne tret?'],
          convincingPrompt: `Comprova la història des del principi: si comences amb ${start} i en treus ${eaten}, en queden ${left}?`,
        },
        diagram: {
          type: 'flow-inverse',
          startLabel: `Inici: ? ${ctx.item}`,
          operationLabel: `− ${eaten}`,
          endLabel: `Ara: ${left}`,
          caption: 'Anem enrere de dreta a esquerra desfent la resta',
        },
      };
    },
  },
  {
    key: 's5-cm-autobus-dues-parades',
    cycles: ['CM'],
    topics: ['sumes-restes'],
    build: ({rank, settingPrefix}) => {
      const start = rank === 3 ? randInt(18, 45) : randInt(35, 95);
      const down = randInt(7, Math.floor(start / 2));
      const up = randInt(5, 25);
      const after1 = start - down;
      const end = after1 + up;
      return {
        templateKey: 's5-cm-autobus-dues-parades',
        title: 'Les parades de l’autobús escolar',
        statement: capFirst(
          `${settingPrefix}un autobús escolar surt de l’escola amb un grup d’infants. A la primera parada en baixen ${down} i a la segona parada hi pugen ${up} infants nous. Quan arriba al museu hi baixen els ${end} infants que quedaven dins. Quants infants havien sortit de l’escola?`,
        ),
        numberlessStatement: capFirst(
          `${settingPrefix}un autobús escolar fa dues parades on baixen i pugen infants fins a arribar al museu amb un nombre conegut de passatgers.`,
        ),
        hint: `Comença pel final (${end} infants) i desfés les parades de l’última cap a la primera!`,
        hintLevel2: `Abans que en pugessin ${up}, hi havia ${end} − ${up} = ${after1}. Ara suma els ${down} que havien baixat!`,
        startingQuestions: [
          'Quina és l’última parada que hem de desfer primer?',
          'Quina operació desfà «pujar» i quina desfà «baixar»?',
        ],
        solutionSteps: [
          `1. Sortim del final: ${end} infants al museu.`,
          `2. Desfem la 2a parada (pugen ${up} → restem): ${end} − ${up} = ${after1}.`,
          `3. Desfem la 1a parada (baixen ${down} → sumem): ${after1} + ${down} = ${start}.`,
          `4. Comprovació: ${start} − ${down} + ${up} = ${end} ✓.`,
        ],
        finalAnswer: `Havien sortit ${start} infants de l’escola.`,
        lowThresholdEntry: `Escriu la cadena: [ ? ] → (−${down}) → (+${up}) → [ ${end} ] i ves cap enrere.`,
        highCeilingExtension: `A quina parada hi havia menys passatgers dins l’autobús?`,
        teacherGuide: {
          expectedApproaches: ['Diagrama de flux invertit pas a pas.'],
          commonErrors: [`Fer ${end} − ${down} + ${up} sense invertir els signes.`],
          unblockingQuestions: ['Comprova la teva resposta fent el viatge de l’escola al museu!'],
          convincingPrompt: 'Mostra la comprovació endavant des del resultat trobat.',
        },
        diagram: {
          type: 'flow-inverse',
          startLabel: 'Escola: ? infants',
          operationLabel: `−${down}  →  +${up}`,
          endLabel: `Museu: ${end}`,
          caption: 'Desfés les dues parades de dreta a esquerra',
        },
      };
    },
  },
  {
    key: 's5-cm-cs-maquina-multiplicativa',
    cycles: ['CM', 'CS'],
    topics: ['mult-div', 'patrons-algebra'],
    build: ({rank, settingPrefix}) => {
      const mult = rank <= 4 ? 2 : pick([2, 3]);
      const start = rank <= 4 ? randInt(6, 22) : randInt(14, 48);
      const added = randInt(5, 24);
      const end = start * mult + added;
      return {
        templateKey: 's5-cm-cs-maquina-multiplicativa',
        title: 'El codi invers de la màquina secreta',
        statement: capFirst(
          `${settingPrefix}en un escape room, una màquina pren un nombre secret, el multiplica per ${mult} i després li suma ${added}. Al marcador final apareix el nombre ${end}. Quin era el nombre secret inicial?`,
        ),
        numberlessStatement: capFirst(
          `${settingPrefix}una màquina aplica dues operacions consecutives a un nombre desconegut fins a mostrar un resultat final.`,
        ),
        hint: `Surt de ${end} i desfés primer l’última operació (+${added}), i després la primera (×${mult}).`,
        hintLevel2: `Primer: ${end} − ${added} = ${start * mult}. Ara divideix entre ${mult}!`,
        startingQuestions: [
          'Quina operació s’ha fet al final?',
          'Per què no podem dividir entre ' + mult + ' abans de restar ' + added + '?',
        ],
        solutionSteps: [
          `1. Resultat final: ${end}.`,
          `2. Desfem +${added}: ${end} − ${added} = ${start * mult}.`,
          `3. Desfem ×${mult}: ${start * mult} ÷ ${mult} = ${start}.`,
          `4. Comprovació: ${start} × ${mult} + ${added} = ${end} ✓.`,
        ],
        finalAnswer: `El nombre secret inicial era el ${start}.`,
        lowThresholdEntry: 'Prova amb un nombre fàcil com 10 i mira si et quedes curt o llarg.',
        highCeilingExtension: `Si la màquina fes primer +${added} i després ×${mult} sobre el nombre ${start}, quin resultat donaria?`,
        teacherGuide: {
          expectedApproaches: ['Inversió exacta en ordre invers amb diagrama de flux.'],
          commonErrors: ['Invertir les operacions sense invertir-ne l’ordre.'],
          unblockingQuestions: ['Què és l’últim que ha fet la màquina?'],
          convincingPrompt: 'Torna a passar el nombre trobat per la màquina de principi a fi.',
        },
        diagram: {
          type: 'flow-inverse',
          startLabel: 'Nombre secret: ?',
          operationLabel: `× ${mult}  →  + ${added}`,
          endLabel: `Final: ${end}`,
          caption: 'Desfés de dreta a esquerra: primer resta, després divideix',
        },
      };
    },
  },
  {
    key: 's5-cs-descompte-invers',
    cycles: ['CS'],
    topics: ['fraccions-percentatges', 'mesura-proporcionalitat'],
    build: ({settingPrefix}) => {
      const options = [
        {pct: 20, keepPct: 80, factorNum: 4, factorDen: 5},
        {pct: 25, keepPct: 75, factorNum: 3, factorDen: 4},
        {pct: 50, keepPct: 50, factorNum: 1, factorDen: 2},
      ];
      const opt = pick(options);
      const unitPart = randInt(8, 30);
      const original = unitPart * opt.factorDen;
      const finalPrice = unitPart * opt.factorNum;
      const item = pick(['una bicicleta', 'una tauleta digital', 'unes vambes esportives', 'un patinet elèctric']);
      return {
        templateKey: 's5-cs-descompte-invers',
        title: `El preu original abans del −${opt.pct}%`,
        statement: capFirst(
          `${settingPrefix}en rebaixes han aplicat un descompte del ${opt.pct}% a ${item} i ara costa ${finalPrice} €. Quin era el seu preu original abans de les rebaixes?`,
        ),
        numberlessStatement: capFirst(
          `${settingPrefix}coneixem el preu rebaixat d’un article després d’un descompte en percentatge i volem recuperar el preu original.`,
        ),
        hint: `Atenció! Els ${finalPrice} € no són el 100%, sinó el ${opt.keepPct}% (${opt.factorNum}/${opt.factorDen}) del preu original.`,
        hintLevel2: `Si ${opt.factorNum} parts de ${opt.factorDen} valen ${finalPrice} €, cada part val ${finalPrice} ÷ ${opt.factorNum} = ${unitPart} €. Quant valen les ${opt.factorDen} parts?`,
        startingQuestions: [
          `Quin percentatge del preu original representa pagar després d’un descompte del ${opt.pct}%?`,
          `Per què NO funciona sumar el ${opt.pct}% de ${finalPrice} €?`,
        ],
        solutionSteps: [
          `1. Amb un −${opt.pct}%, paguem el ${opt.keepPct}% = ${opt.factorNum}/${opt.factorDen} del preu original.`,
          `2. Trobem 1/${opt.factorDen} del preu original: ${finalPrice} ÷ ${opt.factorNum} = ${unitPart} €.`,
          `3. Preu original (${opt.factorDen}/${opt.factorDen}): ${unitPart} × ${opt.factorDen} = ${original} €.`,
          `4. Comprovació: ${opt.pct}% de ${original} € = ${original - finalPrice} €; ${original} − ${original - finalPrice} = ${finalPrice} € ✓.`,
        ],
        finalAnswer: `El preu original era de ${original} €.`,
        lowThresholdEntry: `Dibuixa una barra de ${opt.factorDen} parts iguals: ${opt.factorNum} parts sumen ${finalPrice} €.`,
        highCeilingExtension: `Quants euros exactes ens hem estalviat gràcies al descompte del ${opt.pct}%?`,
        teacherGuide: {
          expectedApproaches: ['Model de barres de fraccions equivalents o regla inversa sobre el percentatge restant.'],
          commonErrors: [`Calcular el ${opt.pct}% de ${finalPrice} € i sumar-ho (error clàssic del percentatge invers).`],
          unblockingQuestions: [`Si el preu fos el que proposes i li restessis el ${opt.pct}%, et donaria exactament ${finalPrice} €?`],
          convincingPrompt: `Comprova aplicant el −${opt.pct}% al preu original que has trobat.`,
        },
        diagram: {
          type: 'flow-inverse',
          startLabel: 'Preu original (100%): ?',
          operationLabel: `−${opt.pct}% (queda ${opt.keepPct}%)`,
          endLabel: `Rebaixat: ${finalPrice} €`,
          caption: `Desfés el descompte sabent que ${finalPrice} € és ${opt.factorNum}/${opt.factorDen} del total`,
        },
      };
    },
  },
];

// ============================================================================
// STRATEGY 6 · ANALOGIA (CONNECTAR)
// ============================================================================
const S6_TEMPLATES: StrategyTemplateEntry[] = [
  {
    key: 's6-ci-dobles-veins',
    cycles: ['CI'],
    topics: ['sumes-restes'],
    build: ({rank, settingPrefix}) => {
      const d = rank === 1 ? randInt(3, 8) : randInt(10, 30);
      const dbl = d + d;
      const ans = dbl + 1;
      const item = pick(['maduixes', 'bales', 'cromos', 'blocs']);
      return {
        templateKey: 's6-ci-dobles-veins',
        title: `Connectem amb el doble (${d} + ${d + 1})`,
        statement: capFirst(
          `${settingPrefix}ja sabem que ${d} + ${d} = ${dbl}. Fent servir aquesta mateixa idea, quantes ${item} tenim en total si en posem ${d} en un plat i ${d + 1} en un altre plat?`,
        ),
        numberlessStatement: capFirst(
          `${settingPrefix}volem sumar dues quantitats gairebé iguals aprofitant un doble que ja coneixem de memòria.`,
        ),
        hint: `Pensa en el doble ${d} + ${d} = ${dbl} i afegeix-hi només 1 més!`,
        hintLevel2: `Com que ${d + 1} és ${d} + 1, fem ${d} + ${d} = ${dbl}, i després ${dbl} + 1.`,
        startingQuestions: [
          `En què s’assembla ${d} + ${d + 1} al doble ${d} + ${d}?`,
          'Quin petit canvi hem d’afegir al final?',
        ],
        solutionSteps: [
          `1. Recordem el doble conegut: ${d} + ${d} = ${dbl}.`,
          `2. Com que el segon plat en té 1 més, sumem 1: ${dbl} + 1 = ${ans} ${item}.`,
        ],
        finalAnswer: `Tenim ${ans} ${item} en total.`,
        lowThresholdEntry: `Fes dues fileres de ${d} policubs i afegeix-ne 1 més a la segona filera.`,
        highCeilingExtension: `Fent servir la mateixa connexió, quant seria ${d} + ${d + 2}?`,
        manipulatives: ['Policubs', 'Reglets de Cuisenaire'],
        teacherGuide: {
          expectedApproaches: ['Estratègia de càlcul mental de «gairebé dobles».'],
          commonErrors: ['Comptar d’un en un des de l’1 sense aprofitar el doble conegut.'],
          unblockingQuestions: ['Què canvia entre tenir-ne iguals als dos plats i tenir-ne 1 més?'],
          convincingPrompt: 'Explica com el doble t’ha estalviat haver de comptar-los tots d’un en un.',
        },
        diagram: {
          type: 'number-boxes',
          title: 'Connectem amb el doble',
          boxes: [
            {label: 'Ja ho sé', value: `${d} + ${d} = ${dbl}`},
            {label: 'Nou repte', value: `${d} + ${d + 1} = ?`},
          ],
          caption: 'Aprofita el doble que ja coneixes',
        },
      };
    },
  },
  {
    key: 's6-ci-dits-i-arbres',
    cycles: ['CI'],
    topics: ['sumes-restes', 'geometria-arees'],
    build: ({rank, settingPrefix}) => {
      const trees = rank === 1 ? randInt(4, 6) : randInt(5, 8);
      const gaps = trees - 1;
      const dist = rank === 1 ? 1 : 2;
      const totalDist = gaps * dist;
      return {
        templateKey: 's6-ci-dits-i-arbres',
        title: `Com els dits d’una mà (${trees} arbres)`,
        statement: capFirst(
          `${settingPrefix}en una mà hi ha 5 dits i només 4 espais entremig. Si plantem ${trees} arbres en fila separats ${dist} ${dist === 1 ? 'metre' : 'metres'} l’un de l’altre, quants espais hi ha entre els arbres i quants metres hi ha del primer a l’últim?`,
        ),
        numberlessStatement: capFirst(
          `${settingPrefix}plantem diversos arbres en fila a la mateixa distància, igual que els dits d’una mà separats per espais.`,
        ),
        hint: `Dibuixa ${trees} palets com els dits i compta els espais que queden entremig!`,
        hintLevel2: `Entre ${trees} arbres hi ha sempre ${gaps} espais (1 menys que arbres). Cada espai mesura ${dist} m.`,
        startingQuestions: [
          'Hi ha més arbres o més espais entre arbres?',
          'Quants espais hi ha entre 2 arbres? I entre 3?',
        ],
        solutionSteps: [
          `1. Per analogia amb els dits de la mà, entre ${trees} arbres hi ha ${trees} − 1 = ${gaps} espais.`,
          `2. Distància total: ${Array(gaps).fill(dist).join(' + ')} = ${totalDist} metres.`,
        ],
        finalAnswer: `Hi ha ${gaps} espais i ${totalDist} metres del primer a l’últim arbre.`,
        lowThresholdEntry: 'Obre la mà i compta els dits i els espais entre dits.',
        highCeilingExtension: `Si plantem 1 arbre més al final de la fila, quants metres més allargarà el camí?`,
        manipulatives: ['Policubs', 'Recta numèrica buida'],
        teacherGuide: {
          expectedApproaches: ['Dibuixar els arbres i comptar els salts entremig.'],
          commonErrors: [`Multiplicar o comptar ${trees} espais en lloc de ${gaps}.`],
          unblockingQuestions: ['Dibuixa només 3 arbres: quants salts fas per anar del 1r al 3r?'],
          convincingPrompt: 'Mostra al dibuix per què sempre hi ha un espai menys que arbres.',
        },
        diagram: {
          type: 'number-line',
          title: `${trees} arbres en fila`,
          min: 0,
          max: totalDist,
          step: dist,
          markers: [
            {value: 0, label: '1r arbre'},
            {value: dist, label: '2n arbre'},
            {value: totalDist, label: `${trees}è arbre`},
          ],
          caption: 'Compta els salts entre el primer arbre i l’últim',
        },
      };
    },
  },
  {
    key: 's6-cm-cs-encaixades-torneig',
    cycles: ['CM', 'CS'],
    topics: ['logica-combinatoria', 'patrons-algebra'],
    build: ({rank, settingPrefix}) => {
      const n = rank <= 4 ? randInt(4, 6) : randInt(6, 9);
      const total = (n * (n - 1)) / 2;
      const sumList = Array.from({length: n - 1}, (_, i) => n - 1 - i);
      const ctx = pick([
        {title: `Torneig de futbol de ${n} equips`, who: 'equips de futbol', action: 'juguen un sol partit tots contra tots', unit: 'partits'},
        {title: `Xarxa de ${n} satèl·lits`, who: 'satèl·lits', action: 'es connecten tots entre si amb un senyal directe', unit: 'connexions'},
      ]);
      return {
        templateKey: 's6-cm-cs-encaixades-torneig',
        title: ctx.title,
        statement: capFirst(
          `${settingPrefix}hi ha ${n} ${ctx.who} que ${ctx.action}. Connecta-ho amb el problema clàssic de les encaixades de mans: quantes ${ctx.unit} hi haurà en total sense repetir-ne cap?`,
        ),
        numberlessStatement: capFirst(
          `${settingPrefix}un grup d’equips o elements s’han de connectar tots amb tots una sola vegada i volem comptar quantes parelles surten.`,
        ),
        hint: 'Recorda l’analogia de les encaixades de mans: prova amb 3 i 4 elements i observa el patró de sumes.',
        hintLevel2: `El 1r element fa ${n - 1} ${ctx.unit}, el 2n n’afegeix ${n - 2}... Suma ${sumList.join(' + ')}.`,
        startingQuestions: [
          'Per què cada parella només es compta una vegada?',
          'Com s’assembla això a comptar les encaixades de mans d’un grup?',
        ],
        solutionSteps: [
          `1. Analogia amb encaixades de mans entre ${n} persones.`,
          `2. Sumem les ${ctx.unit} noves: ${sumList.join(' + ')} = ${total}.`,
          `3. Comprovació: (${n} × ${n - 1}) ÷ 2 = ${total}.`,
        ],
        finalAnswer: `Hi haurà ${total} ${ctx.unit} en total.`,
        lowThresholdEntry: 'Dibuixa 4 punts en cercle i uneix-los tots amb línies per veure que surten 6.',
        highCeilingExtension: `Si s’hi afegeix un element més (${n + 1}), quantes ${ctx.unit} noves s’hi sumaran?`,
        teacherGuide: {
          expectedApproaches: ['Dibuix de graf complet o suma decreixent (n−1)+(n−2)+...+1.'],
          commonErrors: [`Calcular ${n} × ${n - 1} sense dividir per 2.`],
          unblockingQuestions: ['El partit A contra B és el mateix que B contra A?'],
          convincingPrompt: 'Justifica per què dividir entre 2 corregeix exactament els duplicats.',
        },
        diagram: {
          type: 'number-boxes',
          title: `Analogia: tots contra tots (${n})`,
          boxes: [
            {label: '3 elements', value: '3'},
            {label: '4 elements', value: '6'},
            {label: '5 elements', value: '10'},
            {label: `${n} elements`, value: '?'},
          ],
          caption: 'Transfereix la mateixa estructura dels casos petits',
        },
      };
    },
  },
  {
    key: 's6-cm-cs-proporcionalitat-recepta',
    cycles: ['CM', 'CS'],
    topics: ['mesura-proporcionalitat', 'fraccions-percentatges'],
    build: ({rank, settingPrefix}) => {
      const basePpl = 4;
      const targetPpl = rank <= 4 ? pick([8, 12]) : pick([6, 10, 14]);
      const baseFlour = rank <= 4 ? 200 : 240;
      const baseMilk = rank <= 4 ? 400 : 320;
      const ratio = targetPpl / basePpl;
      const newFlour = baseFlour * ratio;
      const newMilk = baseMilk * ratio;
      return {
        templateKey: 's6-cm-cs-proporcionalitat-recepta',
        title: `Recepta proporcional per a ${targetPpl} persones`,
        statement: capFirst(
          `${settingPrefix}una recepta de creps per a ${basePpl} persones porta ${baseFlour} g de farina i ${baseMilk} ml de llet. Per analogia proporcional, quants grams de farina i quants mil·lilitres de llet necessitarem per fer creps per a ${targetPpl} persones?`,
        ),
        numberlessStatement: capFirst(
          `${settingPrefix}tenim les quantitats d’una recepta per a un grup petit i volem adaptar-la proporcionalment a un grup més gran.`,
        ),
        hint:
          targetPpl % basePpl === 0
            ? `Mira quantes vegades més persones són ${targetPpl} que ${basePpl} (×${ratio})!`
            : `Troba primer quant necessita 1 sola persona (o 2 persones) i multiplica-ho fins a ${targetPpl}!`,
        hintLevel2: `Per a 1 persona calen ${baseFlour / basePpl} g de farina i ${baseMilk / basePpl} ml de llet. Multiplica ara per ${targetPpl}!`,
        startingQuestions: [
          'Quanta farina correspon a 1 sola persona (o a 2 persones)?',
          'Si augmentem les persones, les quantitats creixen sumant o multiplicant?',
        ],
        solutionSteps: [
          `1. Reduïm a la unitat (1 persona): ${baseFlour} ÷ ${basePpl} = ${baseFlour / basePpl} g de farina i ${baseMilk} ÷ ${basePpl} = ${baseMilk / basePpl} ml de llet.`,
          `2. Multipliquem per ${targetPpl} persones: ${baseFlour / basePpl} × ${targetPpl} = ${newFlour} g de farina.`,
          `3. Llet: ${baseMilk / basePpl} × ${targetPpl} = ${newMilk} ml de llet.`,
        ],
        finalAnswer: `Necessitarem ${newFlour} g de farina i ${newMilk} ml de llet.`,
        lowThresholdEntry: `Calcula primer les quantitats per a 2 persones (la meitat de la recepta).`,
        highCeilingExtension: `Si només tenim 1 litre (1.000 ml) de llet, per a quantes persones com a màxim podrem fer creps?`,
        teacherGuide: {
          expectedApproaches: ['Reducció a la unitat o taula de proporcionalitat (dobles i meitats).'],
          commonErrors: [`Sumar ${targetPpl - basePpl} als grams de farina (error additiu en lloc de proporcional).`],
          unblockingQuestions: ['Si venen el doble de persones, posem el doble de farina o 4 grams més?'],
          convincingPrompt: 'Construeix una taula de proporcionalitat (2, 4, 6, 8...) per verificar-ho.',
        },
        diagram: {
          type: 'double-entry-table',
          title: 'Taula de proporcionalitat',
          cornerLabel: 'Ingredient',
          colHeaders: [`${basePpl} pers.`, '1 pers.', `${targetPpl} pers.`],
          rowHeaders: ['Farina (g)', 'Llet (ml)'],
          cells: [
            [String(baseFlour), '?', '?'],
            [String(baseMilk), '?', '?'],
          ],
          caption: 'Passa per 1 persona (o per 2) per escalar la recepta',
        },
      };
    },
  },
];

// ============================================================================
// STRATEGY 7 · CASOS EXTREMS (PORTAR AL LÍMIT)
// ============================================================================
const S7_TEMPLATES: StrategyTemplateEntry[] = [
  {
    key: 's7-ci-mitjons-calaix',
    cycles: ['CI'],
    topics: ['logica-combinatoria', 'sumes-restes'],
    build: ({rank, settingPrefix}) => {
      const numColors = rank === 1 ? 2 : pick([2, 3]);
      const cols = [
        {name: 'vermells', hex: '#ef4444'},
        {name: 'blaus', hex: '#3b82f6'},
        {name: 'grocs', hex: '#eab308'},
      ].slice(0, numColors);
      const ans = numColors + 1;
      return {
        templateKey: 's7-ci-mitjons-calaix',
        title: `Els mitjons a les fosques (${numColors} colors)`,
        statement: capFirst(
          `${settingPrefix}al calaix hi ha mitjons ${cols.map((c) => c.name).join(', ')} barrejats. Si els agafem a les fosques sense mirar, quants mitjons hem de treure per tenir SEGUR dos mitjons del mateix color?`,
        ),
        numberlessStatement: capFirst(
          `${settingPrefix}dins un calaix a les fosques hi ha mitjons de diversos colors barrejats i volem treure’n una parella igual sense mirar.`,
        ),
        hint: `Imagina que tens molta mala sort: els primers ${numColors} mitjons et surten tots de colors diferents! Què passa amb el següent?`,
        hintLevel2: `En el pitjor cas treus 1 de cada color (${numColors} mitjons diferents). El mitjó número ${ans} coincidirà segur amb un dels que ja tens!`,
        startingQuestions: [
          'Si només en treus 2, podrien ser de colors diferents?',
          'Quants mitjons diferents pots treure com a màxim abans de repetir color?',
        ],
        solutionSteps: [
          `1. En el pitjor cas treiem 1 mitjó de cada color: ${numColors} mitjons diferents.`,
          `2. El mitjó següent (${numColors} + 1 = ${ans}) repeteix color obligatòriament.`,
        ],
        finalAnswer: `Hem de treure ${ans} mitjons per tenir segur una parella del mateix color.`,
        lowThresholdEntry: 'Fes la prova real amb fitxes de colors dins una bossa opaca!',
        highCeilingExtension: `I si hi hagués 1 color més al calaix (${numColors + 1} colors), quants mitjons caldria treure?`,
        manipulatives: ['Fitxes bicolors', 'Policubs'],
        teacherGuide: {
          expectedApproaches: ['Simulació amb fitxes pensant en el cas de màxima mala sort.'],
          commonErrors: ['Respondre «2» pensant en el cas de bona sort.'],
          unblockingQuestions: ['Si tens mala sort i els 2 primers surten diferents, ja tens parella?'],
          convincingPrompt: 'Demostra amb fitxes per què amb el número trobat és impossible no repetir.',
        },
        diagram: {
          type: 'color-items',
          title: `Colors al calaix (${numColors} colors)`,
          colors: cols,
          caption: 'Quin és el pitjor cas abans de repetir color?',
        },
      };
    },
  },
  {
    key: 's7-cm-cs-colomar-fitxes',
    cycles: ['CM', 'CS'],
    topics: ['logica-combinatoria'],
    build: ({rank, diff, settingPrefix}) => {
      const palette = [
        {name: 'Vermell', hex: '#ef4444'},
        {name: 'Blau', hex: '#3b82f6'},
        {name: 'Verd', hex: '#22c55e'},
        {name: 'Groc', hex: '#eab308'},
        {name: 'Lila', hex: '#a855f7'},
      ];
      const numColors = rank <= 4 ? randInt(3, 4) : randInt(4, 5);
      const sameNeeded = rank >= 5 && diff >= 3 ? 3 : 2;
      const chosen = palette.slice(0, numColors);
      const perColor = randInt(8, 15);
      const worst = numColors * (sameNeeded - 1);
      const ans = worst + 1;
      const goal = sameNeeded === 2 ? '2 peces del mateix color' : '3 peces del mateix color';
      return {
        templateKey: 's7-cm-cs-colomar-fitxes',
        title: `Certesa sense mirar (${numColors} colors)`,
        statement: capFirst(
          `${settingPrefix}en una caixa opaca hi ha ${perColor} peces de cadascun d’aquests ${numColors} colors: ${chosen.map((c) => c.name.toLowerCase()).join(', ')}. Quantes peces hem de treure sense mirar com a mínim per garantir al 100% que tenim ${goal}?`,
        ),
        numberlessStatement: capFirst(
          `${settingPrefix}dins d’una caixa opaca hi ha peces de diversos colors barrejades i volem garantir que en traiem diverses del mateix color sense mirar.`,
        ),
        hint: 'Imagina la pitjor sort possible: quantes peces pots arribar a treure sense aconseguir encara el grup?',
        hintLevel2: `En el pitjor cas treus ${sameNeeded - 1} de cada un dels ${numColors} colors (${worst} peces). La següent (${ans}) tanca el grup segur!`,
        startingQuestions: [
          'Quina diferència hi ha entre «és possible» i «és segur»?',
          `Influeix el fet que hi hagi ${perColor} peces de cada color?`,
        ],
        solutionSteps: [
          `1. Pitjor escenari possible: treure ${sameNeeded - 1} peces de cada color = ${numColors} × ${sameNeeded - 1} = ${worst} peces.`,
          `2. La peça següent (${worst} + 1 = ${ans}) completa obligatòriament ${goal}.`,
        ],
        finalAnswer: `Cal treure com a mínim ${ans} peces per assegurar ${goal}.`,
        lowThresholdEntry: 'Prova-ho primer amb només 2 colors i després amplia-ho.',
        highCeilingExtension: `I si volguéssim garantir ${sameNeeded + 1} peces del mateix color?`,
        teacherGuide: {
          expectedApproaches: ['Principi del colomar analitzant l’escenari límit de mala sort.'],
          commonErrors: [`Respondre ${sameNeeded} (bona sort) o multiplicar per ${perColor}.`],
          unblockingQuestions: [`Amb ${worst} peces, podries encara no tenir ${goal}?`],
          convincingPrompt: 'Justifica per què és impossible treure’n una més sense completar el grup.',
        },
        diagram: {
          type: 'color-items',
          title: `Caixa opaca (${numColors} colors)`,
          colors: chosen,
          caption: `Objectiu segur: ${goal}`,
        },
      };
    },
  },
  {
    key: 's7-cm-cs-minim-maxim-ascensor',
    cycles: ['CM', 'CS'],
    topics: ['mult-div', 'mesura-proporcionalitat'],
    build: ({rank, settingPrefix}) => {
      const cap = rank <= 4 ? pick([4, 6, 8]) : pick([6, 8, 12]);
      const students = cap * randInt(4, 7) + randInt(1, cap - 1);
      const fullTrips = Math.floor(students / cap);
      const rem = students % cap;
      const minTrips = fullTrips + 1;
      const vehicle = pick(['furgonetes de colònies', 'barques al llac', 'taules de laboratori', 'tendes de campanya']);
      return {
        templateKey: 's7-cm-cs-minim-maxim-ascensor',
        title: `El cas límit del residu (${vehicle})`,
        statement: capFirst(
          `${settingPrefix}som ${students} alumnes i en cadascuna de les ${vehicle} hi caben com a màxim ${cap} persones. Si ningú no es pot quedar fora, quantes ${vehicle} necessitarem com a mínim i quantes places sobraran a l’última?`,
        ),
        numberlessStatement: capFirst(
          `${settingPrefix}hem de repartir tot un grup d’alumnes en vehicles o espais amb capacitat limitada sense deixar ningú fora.`,
        ),
        hint: `Fes la divisió ${students} ÷ ${cap} i fixa’t molt bé en què hem de fer amb el residu!`,
        hintLevel2: `${fullTrips} × ${cap} = ${fullTrips * cap} alumnes, i encara en queden ${rem} sense plaça! Necessitem 1 més.`,
        startingQuestions: [
          'Què passa amb els alumnes que queden al residu de la divisió?',
          'Hem d’arrodonir el nombre de places cap avall o cap amunt?',
        ],
        solutionSteps: [
          `1. Dividim: ${students} ÷ ${cap} = ${fullTrips} completes i en sobren ${rem} alumnes (residu ${rem}).`,
          `2. Com que ningú pot quedar fora, afegim 1 unitat més: ${fullTrips} + 1 = ${minTrips}.`,
          `3. A l’última hi van ${rem} persones, així que sobren ${cap} − ${rem} = ${cap - rem} places lliures.`,
        ],
        finalAnswer: `Necessitarem com a mínim ${minTrips} ${vehicle} i sobraran ${cap - rem} places a l’última.`,
        lowThresholdEntry: `Ves sumant grups de ${cap} fins a superar ${students}.`,
        highCeilingExtension: `Quants alumnes nous s’hi podrien apuntar sense haver de llogar-ne cap més?`,
        teacherGuide: {
          expectedApproaches: ['Interpretació realista del residu en una divisió per excés.'],
          commonErrors: [`Respondre ${fullTrips} ignorant els ${rem} alumnes del residu.`],
          unblockingQuestions: [`Si només n’agafem ${fullTrips}, on van els ${rem} alumnes que sobren?`],
          convincingPrompt: 'Comprova multiplicant el nombre final per la capacitat per verificar que hi cap tothom.',
        },
        diagram: {
          type: 'number-boxes',
          title: `Repartiment amb límit (${cap} per grup)`,
          boxes: [
            {label: 'Alumnes', value: String(students)},
            {label: 'Màxim / grup', value: String(cap)},
            {label: 'Grups mínims', value: '?'},
          ],
          caption: 'Interpreta el residu: ningú pot quedar fora',
        },
      };
    },
  },
];

// ============================================================================
// STRATEGY 8 · SUPOSICIÓ DE PROBLEMA RESOLT (IMAGINAR EL FINAL)
// ============================================================================
const S8_TEMPLATES: StrategyTemplateEntry[] = [
  {
    key: 's8-ci-balanca-senzilla',
    cycles: ['CI'],
    topics: ['sumes-restes'],
    build: ({rank, settingPrefix}) => {
      const box = rank === 1 ? randInt(3, 9) : randInt(10, 28);
      const extra = rank === 1 ? randInt(2, 7) : randInt(6, 20);
      const right = box + extra;
      return {
        templateKey: 's8-ci-balanca-senzilla',
        title: 'La caixa secreta de la balança',
        statement: capFirst(
          `${settingPrefix}una balança està equilibrada. A l’esquerra hi ha una caixa secreta i ${extra} blocs. A la dreta hi ha ${right} blocs. Quants blocs hi ha amagats dins la caixa secreta?`,
        ),
        numberlessStatement: capFirst(
          `${settingPrefix}una balança té el mateix pes als dos plats: en un costat hi ha una caixa tancada amb alguns blocs al costat, i a l’altre tots els blocs a la vista.`,
        ),
        hint: `Treu ${extra} blocs de cada plat de la balança alhora i veuràs què queda davant la caixa!`,
        hintLevel2: `Si treiem ${extra} blocs dels dos plats: ${right} − ${extra} = ?`,
        startingQuestions: [
          'Si treiem el mateix dels dos plats, la balança continua equilibrada?',
          'Quants blocs queden a la dreta quan deixem la caixa sola?',
        ],
        solutionSteps: [
          `1. Equilibri inicial: Caixa + ${extra} = ${right}.`,
          `2. Treiem ${extra} blocs de tots dos plats: Caixa = ${right} − ${extra} = ${box} blocs.`,
          `3. Comprovació: ${box} + ${extra} = ${right} ✓.`,
        ],
        finalAnswer: `Dins la caixa secreta hi ha ${box} blocs.`,
        lowThresholdEntry: `Posa ${right} policubs a la taula, aparta’n ${extra} i compta quants en queden.`,
        highCeilingExtension: `Si posem 2 caixes iguals juntes, quants blocs pesarien?`,
        manipulatives: ['Balança de plats', 'Policubs'],
        teacherGuide: {
          expectedApproaches: ['Treure el mateix pes dels dos plats (equivalència).'],
          commonErrors: [`Sumar ${right} + ${extra} en lloc de restar.`],
          unblockingQuestions: ['La caixa sola pot pesar més que tot el plat dret sencer?'],
          convincingPrompt: 'Suma els blocs de la caixa i els de fora per comprovar l’equilibri.',
        },
        diagram: {
          type: 'balance-scale',
          title: 'Balança equilibrada',
          leftPan: `1 caixa + ${extra} blocs`,
          rightPan: `${right} blocs`,
          status: 'balanced',
          caption: `Treu ${extra} blocs dels dos plats`,
        },
      };
    },
  },
  {
    key: 's8-cm-cs-balanca-multiples',
    cycles: ['CM', 'CS'],
    topics: ['mult-div', 'patrons-algebra'],
    build: ({rank, settingPrefix}) => {
      const k = rank <= 4 ? pick([2, 3]) : pick([3, 4]);
      const box = rank <= 4 ? randInt(4, 14) : randInt(8, 25);
      const extra = randInt(4, 18);
      const right = k * box + extra;
      return {
        templateKey: 's8-cm-cs-balanca-multiples',
        title: `Equilibri amb ${k} caixes idèntiques`,
        statement: capFirst(
          `${settingPrefix}una balança està en equilibri perfecte. Al plat esquerre hi ha ${k} caixes idèntiques i una pesa de ${extra} kg. Al plat dret hi ha ${right} kg en total. Quant pesa cada caixa?`,
        ),
        numberlessStatement: capFirst(
          `${settingPrefix}una balança està equilibrada amb diverses caixes iguals i una pesa en un plat, i una pesa total a l’altre.`,
        ),
        hint: `Treu primer ${extra} kg dels dos plats i després reparteix el pes restant entre les ${k} caixes iguals.`,
        hintLevel2: `${right} − ${extra} = ${right - extra} kg per a ${k} caixes. Ara divideix entre ${k}!`,
        startingQuestions: [
          'Què hem de treure primer dels dos plats per deixar les caixes soles?',
          'Un cop soles, quina operació dona el pes d’una sola caixa?',
        ],
        solutionSteps: [
          `1. ${k} caixes + ${extra} kg = ${right} kg.`,
          `2. Restem ${extra} kg als dos plats: ${k} caixes = ${right - extra} kg.`,
          `3. Dividim entre ${k}: ${right - extra} ÷ ${k} = ${box} kg cada caixa.`,
          `4. Comprovació: ${k} × ${box} + ${extra} = ${right} kg ✓.`,
        ],
        finalAnswer: `Cada caixa pesa ${box} kg.`,
        lowThresholdEntry: `Descompta primer els ${extra} kg dels ${right} kg del plat dret.`,
        highCeilingExtension: `Si afegim 1 caixa més a l’esquerra i 5 kg a la dreta, cap a on s’inclinaria la balança?`,
        manipulatives: ['Balança de plats', 'Policubs'],
        teacherGuide: {
          expectedApproaches: ['Equivalència en balança: eliminar el terme conegut i repartir.'],
          commonErrors: [`Dividir ${right} entre ${k} abans de restar ${extra}.`],
          unblockingQuestions: ['Com deixem les caixes totes soles al plat esquerre?'],
          convincingPrompt: 'Substitueix les caixes pel pes trobat i comprova que tots dos plats sumen igual.',
        },
        diagram: {
          type: 'balance-scale',
          title: 'Balança en equilibri',
          leftPan: `${k} caixes + ${extra} kg`,
          rightPan: `${right} kg`,
          status: 'balanced',
          caption: 'Imagina la balança resolta i treu el pes conegut dels dos plats',
        },
      };
    },
  },
  {
    key: 's8-cm-cs-suma-diferencia',
    cycles: ['CM', 'CS'],
    topics: ['sumes-restes', 'mult-div', 'patrons-algebra'],
    build: ({rank, settingPrefix}) => {
      const small = rank <= 4 ? randInt(8, 22) : randInt(16, 48);
      const delta = rank <= 4 ? randInt(4, 12) : randInt(8, 24);
      const big = small + delta;
      const sum = small + big;
      return {
        templateKey: 's8-cm-cs-suma-diferencia',
        title: 'El còmic i el joc de taula (suma i diferència)',
        statement: capFirst(
          `${settingPrefix}un còmic i un joc de taula costen junts ${sum} €. El joc de taula costa ${delta} € més que el còmic. Imagina les dues barres ja dibuixades: quant costa cadascun?`,
        ),
        numberlessStatement: capFirst(
          `${settingPrefix}sabem quant costen junts dos articles i quants euros més car és l’un que l’altre.`,
        ),
        hint: `Si treus la diferència de ${delta} € del total (${sum} €), et queden dues parts exactament iguals!`,
        hintLevel2: `${sum} − ${delta} = ${sum - delta} €. Reparteix-ho entre 2 per trobar el preu del còmic!`,
        startingQuestions: [
          'Què queda si retallem l’excés del joc de taula?',
          'Com comprovem que la solució compleix les dues condicions?',
        ],
        solutionSteps: [
          `1. Traiem la diferència: ${sum} − ${delta} = ${sum - delta} € (dues parts iguals).`,
          `2. Preu del còmic: ${sum - delta} ÷ 2 = ${small} €.`,
          `3. Preu del joc: ${small} + ${delta} = ${big} €.`,
          `4. Comprovació: ${small} + ${big} = ${sum} € i ${big} − ${small} = ${delta} € ✓.`,
        ],
        finalAnswer: `El còmic costa ${small} € i el joc de taula costa ${big} €.`,
        lowThresholdEntry: 'Dibuixa dues barres: una curta i una de llarga amb el tros extra marcat.',
        highCeilingExtension: `I si el joc costés ${delta + 2} € més i junts seguissin costant ${sum} €?`,
        teacherGuide: {
          expectedApproaches: ['Model de barres restant la diferència i dividint per 2.'],
          commonErrors: [`Pensar que ${sum} − ${delta} ja és el preu d’un dels articles.`],
          unblockingQuestions: ['Si un valgués això, sumarien tots dos el total demanat?'],
          convincingPrompt: 'Comprova alhora la suma i la diferència dels dos preus trobats.',
        },
        diagram: {
          type: 'bars',
          title: `Preu conjunt: ${sum} €`,
          items: [
            {label: 'Còmic (?)', value: small, unit: '€'},
            {label: `Joc (+${delta} €)`, value: big, unit: '€'},
          ],
        },
      };
    },
  },
];

// ============================================================================
// STRATEGY 9 · ESTIMAR (APROXIMAR)
// ============================================================================
const S9_TEMPLATES: StrategyTemplateEntry[] = [
  {
    key: 's9-ci-monedero-arriba',
    cycles: ['CI'],
    topics: ['sumes-restes', 'mesura-proporcionalitat'],
    build: ({rank, diff, settingPrefix}) => {
      const budget = rank === 1 ? (diff <= 3 ? 10 : 20) : 50;
      const p1 = rank === 1 ? (budget === 10 ? randInt(4, 6) : randInt(7, 11)) : randInt(17, 24);
      const p2 = rank === 1 ? (budget === 10 ? randInt(3, 6) : randInt(6, 11)) : randInt(18, 29);
      const exact = p1 + p2;
      const enough = exact <= budget;
      const rem = Math.abs(budget - exact);
      return {
        templateKey: 's9-ci-monedero-arriba',
        title: `En tenim prou amb ${budget} €?`,
        statement: capFirst(
          `${settingPrefix}portem un bitllet de ${budget} € per comprar un conte de ${p1} € i una pilota de ${p2} €. Sense comptar encara, creus que ens arribaran els diners? Comprova-ho: en tenim prou i quants euros sobren o falten?`,
        ),
        numberlessStatement: capFirst(
          `${settingPrefix}portem un bitllet per comprar dues joguines i volem anticipar si els diners ens arribaran.`,
        ),
        hint: `Pensa si cada preu és més a prop de la meitat de ${budget} € (${budget / 2} €) i després suma’ls exactament!`,
        hintLevel2: `Suma exactament ${p1} + ${p2} = ${exact} € i compara-ho amb ${budget} €.`,
        startingQuestions: [
          `Com pots saber ràpidament si ${p1} + ${p2} passa de ${budget} €?`,
          'Quina diferència hi ha entre el preu total i el bitllet?',
        ],
        solutionSteps: [
          `1. Estimem comparant amb la meitat (${budget / 2} € + ${budget / 2} € = ${budget} €).`,
          `2. Càlcul exacte: ${p1} + ${p2} = ${exact} €.`,
          `3. Comparació amb ${budget} €: ${enough ? `Sí, i sobren ${rem} €` : `No, falten ${rem} €`}.`,
        ],
        finalAnswer: `Costen ${exact} € en total. ${enough ? `Sí que arriben i sobren ${rem} €.` : `No arriben; falten ${rem} €.`}`,
        lowThresholdEntry: `Compara ${p1} € i ${p2} € amb ${budget / 2} € (la meitat de ${budget} €).`,
        highCeilingExtension: `Si el conte costés 2 € menys, quants diners ens sobrarien o faltarien?`,
        manipulatives: ['Monedes i bitllets', 'Recta numèrica buida'],
        teacherGuide: {
          expectedApproaches: ['Comparació amb referents (meitat del bitllet / desenes) i comprovació exacta.'],
          commonErrors: ['No contestar la segona pregunta (quants en sobren o falten).'],
          unblockingQuestions: [`Si tots dos valguessin ${budget / 2} €, què passaria?`],
          convincingPrompt: 'Explica si la teva estimació inicial ha coincidit amb el resultat exacte.',
        },
        diagram: {
          type: 'step-target',
          bigValue: `${budget} €`,
          subLabel: 'Bitllet disponible',
          options: [`Conte: ${p1} €`, `Pilota: ${p2} €`],
          caption: 'Anticipa primer si arriben els diners i després calcula-ho',
        },
      };
    },
  },
  {
    key: 's9-cm-cs-pressupost-arrodonit',
    cycles: ['CM', 'CS'],
    topics: ['sumes-restes', 'mesura-proporcionalitat'],
    build: ({rank, diff, settingPrefix}) => {
      const count = rank <= 4 ? 3 : 4;
      const baseStep = rank <= 4 ? 20 : 30;
      const prices = Array.from({length: count}, () => randInt(1, 3) * baseStep - randInt(1, 3));
      const rounded = prices.map((p) => Math.round(p / 10) * 10);
      const est = rounded.reduce((s, v) => s + v, 0);
      const exact = prices.reduce((s, v) => s + v, 0);
      const budget = diff % 2 === 0 ? est : est - 10;
      const enough = exact <= budget;
      const rem = Math.abs(budget - exact);
      const items = ['jocs de taula', 'pilotes', 'llibres il·lustrats', 'kits de ciència'];
      return {
        templateKey: 's9-cm-cs-pressupost-arrodonit',
        title: `Estimació de pressupost (${budget} €)`,
        statement: capFirst(
          `${settingPrefix}la classe té ${budget} € per comprar: ${prices.map((p, i) => `${items[i]} (${p} €)`).join(', ')}. Estima primer arrodonint a la desena si en tindreu prou i després comprova-ho amb el càlcul exacte: arriben els diners i quants en sobren o falten?`,
        ),
        numberlessStatement: capFirst(
          `${settingPrefix}volem comprar diversos materials d’aula amb un pressupost fix i estimarem abans de calcular si ens arriben els diners.`,
        ),
        hint: `Arrodoneix cada preu a la desena (${rounded.join(' €, ')} €) per anticipar el resultat!`,
        hintLevel2: `Estimació: ${rounded.join(' + ')} = ${est} € (per excés). Ara fes la suma exacta (${exact} €) i compara-la amb ${budget} €.`,
        startingQuestions: [
          'La nostra estimació queda una mica per sobre o per sota del cost real?',
          'Quants euros hem arrodonit cap amunt en total?',
        ],
        solutionSteps: [
          `1. Estimació per desenes: ${rounded.join(' + ')} = ${est} €.`,
          `2. Càlcul exacte (o per compensació): ${prices.join(' + ')} = ${exact} €.`,
          `3. Respecte als ${budget} €: ${enough ? `Sí, sobren ${rem} €` : `No, falten ${rem} €`}.`,
        ],
        finalAnswer: `Estimació: ~${est} €. Exacte: ${exact} €. ${enough ? `Sí que arriben i sobren ${rem} €.` : `No arriben; falten ${rem} €.`}`,
        lowThresholdEntry: 'Arrodoneix cada preu al múltiple de 10 més proper.',
        highCeilingExtension: `Si ens fan un descompte del 10% sobre el total exacte, quant pagaríem aproximadament?`,
        teacherGuide: {
          expectedApproaches: ['Arrodoniment + compensació mental per validar l’ordre de magnitud.'],
          commonErrors: ['Saltar-se l’estimació i fer un error de càlcul sense detectar que és absurd.'],
          unblockingQuestions: ['El cost real serà una mica més petit o més gran que l’estimació?'],
          convincingPrompt: 'Mostra com pots calcular el valor exacte restant els cèntims/euros arrodonits.',
        },
        diagram: {
          type: 'step-target',
          bigValue: `${budget} €`,
          subLabel: 'Pressupost d’aula',
          options: prices.map((p, i) => `${items[i]}: ${p} €`),
          caption: 'Estima arrodonint a desenes abans de calcular exactament',
        },
      };
    },
  },
  {
    key: 's9-cs-decimals-compra',
    cycles: ['CS'],
    topics: ['fraccions-percentatges', 'mesura-proporcionalitat'],
    build: ({settingPrefix}) => {
      const p1 = randInt(3, 8) + 0.95;
      const p2 = randInt(4, 9) + 0.9;
      const p3 = randInt(2, 6) + 0.85;
      const est = Math.round(p1) + Math.round(p2) + Math.round(p3);
      const exact = Math.round((p1 + p2 + p3) * 100) / 100;
      const paid = Math.ceil(est / 5) * 5;
      const change = Math.round((paid - exact) * 100) / 100;
      return {
        templateKey: 's9-cs-decimals-compra',
        title: 'Estimar una compra amb decimals',
        statement: capFirst(
          `${settingPrefix}compres tres articles amb preus decimals: un quadern de ${formatEuro(p1)}, un estoig de ${formatEuro(p2)} i una regla de ${formatEuro(p3)}. Estima primer arrodonint a l’euro sencer quant pagaràs i calcula després el preu exacte i el canvi si pagues amb ${formatEuro(paid)}.`,
        ),
        numberlessStatement: capFirst(
          `${settingPrefix}comprem tres articles escolars amb preus decimals molt propers a euros sencers i volem estimar el total i el canvi.`,
        ),
        hint: `Arrodoneix cada preu a l’euro més proper (${Math.round(p1)} €, ${Math.round(p2)} € i ${Math.round(p3)} €) i resta després els cèntims que has afegit!`,
        hintLevel2: `Estimació: ${Math.round(p1)} + ${Math.round(p2)} + ${Math.round(p3)} = ${est} €. Hem afegit 0,05 + 0,10 + 0,15 = 0,30 € de més!`,
        startingQuestions: [
          'A quin euro sencer s’acosta més cada preu?',
          'Quants cèntims en total hem arrodonit cap amunt?',
        ],
        solutionSteps: [
          `1. Estimació a l’euro: ${Math.round(p1)} + ${Math.round(p2)} + ${Math.round(p3)} = ${est} €.`,
          `2. Compensació exacte: ${est} € − 0,30 € = ${formatEuro(exact)}.`,
          `3. Canvi de ${formatEuro(paid)}: ${formatEuro(paid)} − ${formatEuro(exact)} = ${formatEuro(change)}.`,
        ],
        finalAnswer: `Estimació: ~${est} €. Cost exacte: ${formatEuro(exact)}. Canvi: ${formatEuro(change)}.`,
        lowThresholdEntry: 'Arrodoneix cada preu a l’euro sencer i comprova que el total ha d’estar just per sota.',
        highCeilingExtension: 'Si compres 2 quaderns i 2 regles, quant costaria exactament fent compensació mental?',
        teacherGuide: {
          expectedApproaches: ['Arrodoniment a la unitat + compensació de cèntims.'],
          commonErrors: ['Desalinear les comes decimals en sumar en vertical.'],
          unblockingQuestions: ['Quants cèntims falten a cada preu per arribar a l’euro següent?'],
          convincingPrompt: 'Verifica que el preu exacte és coherent amb la teva estimació.',
        },
        diagram: {
          type: 'step-target',
          bigValue: formatEuro(paid),
          subLabel: 'Pagament en caixa',
          options: [`Quadern: ${formatEuro(p1)}`, `Estoig: ${formatEuro(p2)}`, `Regla: ${formatEuro(p3)}`],
          caption: 'Arrodoneix a l’euro sencer i compensa els cèntims',
        },
      };
    },
  },
];

// ============================================================================
// STRATEGY 10 · TEMPTEIG (PROVAR I AJUSTAR)
// ============================================================================
const S10_TEMPLATES: StrategyTemplateEntry[] = [
  {
    key: 's10-ci-targetes-suma',
    cycles: ['CI'],
    topics: ['sumes-restes'],
    build: ({rank, settingPrefix}) => {
      const cards = rank === 1 ? [2, 3, 5, 6, 8] : [7, 12, 15, 18, 23];
      const i = randInt(0, 2);
      const j = randInt(i + 1, cards.length - 1);
      const target = cards[i] + cards[j];
      return {
        templateKey: 's10-ci-targetes-suma',
        title: `Quines dues targetes sumen ${target}?`,
        statement: capFirst(
          `${settingPrefix}tenim 5 targetes sobre la taula amb els nombres: ${cards.join(', ')}. Prova parelles i ajusta fins a descobrir quines DUES targetes diferents sumen exactament ${target}?`,
        ),
        numberlessStatement: capFirst(
          `${settingPrefix}tenim diverses targetes amb nombres sobre la taula i volem trobar quines dues sumen exactament un nombre objectiu.`,
        ),
        hint: 'Prova una parella qualsevol: si et quedes curt, canvia una targeta per una de més gran; si et passes, per una de més petita!',
        hintLevel2: `Si proves la targeta ${cards[i]}, quant li falta per arribar a ${target}? Busca aquest nombre entre les altres targetes!`,
        startingQuestions: [
          'Quina parella provaràs primer?',
          'Si t’has passat del resultat, has de provar nombres més grans o més petits?',
        ],
        solutionSteps: [
          `1. Provem parelles de manera ordenada i comparem amb ${target}.`,
          `2. Solució exacta: ${cards[i]} + ${cards[j]} = ${target} ✓.`,
        ],
        finalAnswer: `Les dues targetes són el ${cards[i]} i el ${cards[j]} (${cards[i]} + ${cards[j]} = ${target}).`,
        lowThresholdEntry: 'Fes servir targetes de paper reals per ajuntar-les de dues en dues.',
        highCeilingExtension: `Quina és la suma més gran i la més petita que pots fer amb dues d’aquestes targetes?`,
        manipulatives: ['Targetes numèriques', 'Policubs'],
        teacherGuide: {
          expectedApproaches: ['Tempteig ordenat ajustant per excés o per defecte.'],
          commonErrors: ['Repetir la mateixa targeta dues vegades.'],
          unblockingQuestions: ['Amb aquesta prova t’has quedat curt o t’has passat?'],
          convincingPrompt: 'Mostra les proves que has descartat i per què aquesta és exacta.',
        },
        diagram: {
          type: 'number-boxes',
          title: `Objectiu: sumar ${target}`,
          boxes: cards.map((c, idx) => ({label: `Targeta ${idx + 1}`, value: String(c)})),
          caption: `Tria 2 targetes diferents que sumin exactament ${target}`,
        },
      };
    },
  },
  {
    key: 's10-cm-cs-rodes-robots',
    cycles: ['CM', 'CS'],
    topics: ['mult-div', 'logica-combinatoria'],
    build: ({rank, settingPrefix}) => {
      const ctx = pick([
        {title: 'Robots de 2 i 4 rodes', all: 'robots', aName: 'robots de 2 rodes', bName: 'robots de 4 rodes', vA: 2, vB: 4, unit: 'rodes'},
        {title: 'Bicicletes i tricicles', all: 'vehicles', aName: 'bicicletes (2 rodes)', bName: 'tricicles (3 rodes)', vA: 2, vB: 3, unit: 'rodes'},
        {title: 'Equips de 3 i 4 jugadors', all: 'equips', aName: 'equips de 3 jugadors', bName: 'equips de 4 jugadors', vA: 3, vB: 4, unit: 'jugadors'},
      ]);
      const cA = rank <= 4 ? randInt(3, 6) : randInt(5, 10);
      const cB = rank <= 4 ? randInt(3, 6) : randInt(4, 9);
      const totalItems = cA + cB;
      const totalUnits = cA * ctx.vA + cB * ctx.vB;
      const midA = Math.floor(totalItems / 2);
      const midB = totalItems - midA;
      const midU = midA * ctx.vA + midB * ctx.vB;
      return {
        templateKey: 's10-cm-cs-rodes-robots',
        title: ctx.title,
        statement: capFirst(
          `${settingPrefix}hi ha ${totalItems} ${ctx.all} en total, repartits entre ${ctx.aName} i ${ctx.bName}. Si en total comptem ${totalUnits} ${ctx.unit}, quants n’hi ha de cada tipus?`,
        ),
        numberlessStatement: capFirst(
          `${settingPrefix}tenim diversos ${ctx.all} de dos tipus diferents. Sabem quants n’hi ha en total i quantes ${ctx.unit} sumen entre tots.`,
        ),
        hint: `Fes una taula de tempteig començant per ${midA} i ${midB} i ajusta segons si et quedes curt o et passes de ${totalUnits}.`,
        hintLevel2: `Amb ${midA} i ${midB} surten ${midU} ${ctx.unit}. Cada canvi d’un tipus per l’altre varia el total en ${ctx.vB - ctx.vA} ${ctx.unit}!`,
        startingQuestions: [
          `Quina primera prova fàcil que sumi ${totalItems} ${ctx.all} anotem?`,
          'Cap a on hem d’ajustar el següent intent?',
        ],
        solutionSteps: [
          `1. Primera prova: ${midA}×${ctx.vA} + ${midB}×${ctx.vB} = ${midU} ${ctx.unit}.`,
          `2. Ajustem sistemàticament fins arribar a ${totalUnits} ${ctx.unit}.`,
          `3. Solució exacta: ${cA} × ${ctx.vA} + ${cB} × ${ctx.vB} = ${totalUnits} ${ctx.unit} (${cA} + ${cB} = ${totalItems} ✓).`,
        ],
        finalAnswer: `Hi ha ${cA} ${ctx.aName} i ${cB} ${ctx.bName}.`,
        lowThresholdEntry: `Anota cada prova en una fila de la taula mantenint sempre ${totalItems} ${ctx.all}.`,
        highCeilingExtension: `Si hi hagués ${ctx.vB - ctx.vA} ${ctx.unit} més amb els mateixos ${totalItems} ${ctx.all}, com canviaria la resposta?`,
        teacherGuide: {
          expectedApproaches: ['Taula de tempteig ordenat amb columna d’excés/defecte.'],
          commonErrors: [`Provar parelles que no sumen ${totalItems}.`],
          unblockingQuestions: ['Què t’ha ensenyat aquesta prova per millorar la següent?'],
          convincingPrompt: 'Verifica a la taula que es compleixen totes dues condicions alhora.',
        },
        diagram: {
          type: 'double-entry-table',
          title: 'Taula de tempteig (provar i ajustar)',
          cornerLabel: 'Intent',
          colHeaders: [`Tipus (${ctx.vA})`, `Tipus (${ctx.vB})`, `Total ${ctx.unit}`, 'Ajust'],
          rowHeaders: ['Prova 1', 'Prova 2', 'Final'],
          cells: [
            [String(midA), String(midB), String(midU), midU === totalUnits ? 'Exacte!' : midU < totalUnits ? 'Falta ↑' : 'Passa ↓'],
            ['?', '?', '?', '?'],
            ['?', '?', String(totalUnits), 'Exacte!'],
          ],
          caption: `Objectiu: ${totalItems} ${ctx.all} i ${totalUnits} ${ctx.unit}`,
        },
      };
    },
  },
  {
    key: 's10-cs-entrades-cine',
    cycles: ['CS'],
    topics: ['mult-div', 'mesura-proporcionalitat'],
    build: ({settingPrefix}) => {
      const pChild = 6;
      const pAdult = 10;
      const nChild = randInt(5, 11);
      const nAdult = randInt(3, 8);
      const totalPeople = nChild + nAdult;
      const totalMoney = nChild * pChild + nAdult * pAdult;
      const midC = Math.floor(totalPeople / 2);
      const midA = totalPeople - midC;
      const midMoney = midC * pChild + midA * pAdult;
      return {
        templateKey: 's10-cs-entrades-cine',
        title: 'Entrades de cinema del grup escolar',
        statement: capFirst(
          `${settingPrefix}un grup de ${totalPeople} persones entre infants (entrada a ${pChild} €) i adults (entrada a ${pAdult} €) paga exactament ${totalMoney} € a taquilla. Fent tempteig ajustat, quants infants i quants adults hi ha al grup?`,
        ),
        numberlessStatement: capFirst(
          `${settingPrefix}un grup mixt d’infants i adults compra entrades de dos preus diferents i coneixem el total de persones i l’import total pagat.`,
        ),
        hint: `Prova primer ${midC} infants i ${midA} adults (${midMoney} €) i ajusta sabent que cada bescanvi canvia el preu en ${pAdult - pChild} €!`,
        hintLevel2: `Diferència respecte de ${totalMoney} €: ${Math.abs(totalMoney - midMoney)} €. Com que cada canvi modifica ${pAdult - pChild} €, divideix per saber quants passos d’ajust calen!`,
        startingQuestions: [
          'Quina diferència de preu hi ha entre una entrada d’adult i una d’infant?',
          'Si el nostre intent surt massa car, hem de posar més infants o més adults?',
        ],
        solutionSteps: [
          `1. Intent inicial: ${midC} × ${pChild} + ${midA} × ${pAdult} = ${midMoney} €.`,
          `2. Ajustem en passos de ${pAdult - pChild} € fins a arribar exactament a ${totalMoney} €.`,
          `3. Solució: ${nChild} infants (${nChild * pChild} €) + ${nAdult} adults (${nAdult * pAdult} €) = ${totalMoney} € (${nChild + nAdult} persones ✓).`,
        ],
        finalAnswer: `Hi ha ${nChild} infants i ${nAdult} adults.`,
        lowThresholdEntry: 'Construeix una taula amb 4 columnes: Infants, Adults, Import total i Diferència.',
        highCeilingExtension: `Seria possible que ${totalPeople} persones paguessin exactament ${totalMoney + 2} €? Per què?`,
        teacherGuide: {
          expectedApproaches: ['Tempteig dirigit calculant el pas d’ajust de 4 € per bescanvi.'],
          commonErrors: ['No mantenir constant la suma total de persones entre intents.'],
          unblockingQuestions: ['Si canvies 1 adult per 1 infant, el preu puja o baixa 4 €?'],
          convincingPrompt: 'Mostra la comprovació dels dos totals (persones i euros).',
        },
        diagram: {
          type: 'double-entry-table',
          title: `Taquilla: ${totalPeople} pers. · ${totalMoney} €`,
          cornerLabel: 'Intent',
          colHeaders: ['Infants (6€)', 'Adults (10€)', 'Total €', 'Ajust'],
          rowHeaders: ['Prova 1', 'Prova 2', 'Solució'],
          cells: [
            [String(midC), String(midA), `${midMoney} €`, midMoney === totalMoney ? 'Exacte!' : midMoney < totalMoney ? 'Massa baix ↑' : 'Massa alt ↓'],
            ['?', '?', '?', '?'],
            ['?', '?', `${totalMoney} €`, 'Exacte!'],
          ],
          caption: 'Cada bescanvi modifica el preu en 4 €',
        },
      };
    },
  },
];

// ============================================================================
// STRATEGY 11 · CERCA DE REGULARITATS (VEURE EL PATRÓ)
// ============================================================================
const S11_TEMPLATES: StrategyTemplateEntry[] = [
  {
    key: 's11-ci-collar-colors',
    cycles: ['CI'],
    topics: ['patrons-algebra', 'sumes-restes'],
    build: ({rank, diff, settingPrefix}) => {
      const palette = [
        {name: 'verd', hex: '#22c55e'},
        {name: 'groc', hex: '#eab308'},
        {name: 'blau', hex: '#3b82f6'},
      ];
      const cycleLen = rank === 1 && diff <= 2 ? 2 : 3;
      const seq = palette.slice(0, cycleLen);
      const targetPos = rank === 1 ? (diff <= 3 ? randInt(7, 10) : randInt(10, 14)) : randInt(13, 20);
      const rem = targetPos % cycleLen;
      const color = seq[rem === 0 ? cycleLen - 1 : rem - 1].name;
      const name = pick(ALL_NAMES);
      return {
        templateKey: 's11-ci-collar-colors',
        title: `El collar de colors de ${bareName(name)} (peça ${targetPos})`,
        statement: capFirst(
          `${settingPrefix}${name} fa un collar repetint sempre els mateixos colors: ${seq.map((c) => c.name).join(', ')}, ${seq[0].name}, ${seq[1].name}... De quin color serà la peça número ${targetPos}?`,
        ),
        numberlessStatement: capFirst(
          `${settingPrefix}${name} munta un collar repetint una sèrie de colors i vol endevinar quin color tocarà més endavant.`,
        ),
        hint: `Encercla el grup de ${cycleLen} colors que es repeteix i ves comptant de ${cycleLen} en ${cycleLen}!`,
        hintLevel2: `Les peces ${cycleLen}, ${cycleLen * 2}, ${cycleLen * 3}... sempre són de color ${seq[cycleLen - 1].name}. Compta fins a ${targetPos}!`,
        startingQuestions: [
          'Quin petit grup de colors es repeteix tota l’estona?',
          'Pots descobrir el color sense dibuixar tot el collar?',
        ],
        solutionSteps: [
          `1. El bloc que es repeteix té ${cycleLen} colors: ${seq.map((c) => c.name).join(' – ')}.`,
          `2. Comptem blocs de ${cycleLen} fins arribar a la posició ${targetPos}.`,
          `3. La peça número ${targetPos} toca de color ${color}.`,
        ],
        finalAnswer: `La peça número ${targetPos} serà de color ${color}.`,
        lowThresholdEntry: 'Construeix l’inici del collar amb policubs de colors i continua’l comptant.',
        highCeilingExtension: `Quantes peces de color ${seq[0].name} hi ha fins a la posició ${targetPos}?`,
        manipulatives: ['Policubs', 'Fitxes bicolors'],
        teacherGuide: {
          expectedApproaches: ['Identificar la unitat de repetició i avançar a salts del cicle.'],
          commonErrors: ['Saltar-se un color en continuar la sèrie.'],
          unblockingQuestions: [`De quin color és la peça número ${cycleLen}? I la ${cycleLen * 2}?`],
          convincingPrompt: 'Pinta el patró numerat per demostrar la resposta.',
        },
        diagram: {
          type: 'color-items',
          title: `Sèrie que es repeteix (${cycleLen} colors)`,
          colors: seq,
          caption: `Quin color toca a la peça número ${targetPos}?`,
        },
      };
    },
  },
  {
    key: 's11-cm-cs-taules-cadires',
    cycles: ['CM', 'CS'],
    topics: ['patrons-algebra', 'mult-div'],
    build: ({rank, settingPrefix}) => {
      const f1 = rank <= 4 ? 4 : randInt(4, 6);
      const step = rank <= 4 ? 2 : randInt(2, 4);
      const targetN = rank <= 4 ? randInt(8, 12) : randInt(15, 25);
      const f2 = f1 + step;
      const f3 = f1 + 2 * step;
      const f4 = f1 + 3 * step;
      const ans = f1 + (targetN - 1) * step;
      return {
        templateKey: 's11-cm-cs-taules-cadires',
        title: `Seqüència creixent de panells (pas ${targetN})`,
        statement: capFirst(
          `${settingPrefix}en una sèrie de figures fetes amb llums LED, el pas 1 té ${f1} llums, el pas 2 en té ${f2}, el pas 3 en té ${f3} i el pas 4 en té ${f4}. Si el patró creix sempre igual, quants llums tindrà el pas número ${targetN}?`,
        ),
        numberlessStatement: capFirst(
          `${settingPrefix}observem una seqüència de figures que creix seguint una pauta regular i volem predir un pas avançat.`,
        ),
        hint: `Observa quants llums s’afegeixen sempre d’un pas al següent (+${step}) i quants salts hi ha del pas 1 al pas ${targetN}.`,
        hintLevel2: `Cada pas afegeix +${step}. Del pas 1 (${f1}) al pas ${targetN} fem ${targetN - 1} salts de +${step}!`,
        startingQuestions: [
          'Què canvia sempre d’una figura a la següent?',
          `Per què el resultat no és ${f1} × ${targetN}?`,
        ],
        solutionSteps: [
          `1. Patró: ${f1} → ${f2} (+${step}) → ${f3} (+${step}) → ${f4} (+${step}).`,
          `2. Salts des del pas 1 fins al pas ${targetN}: ${targetN} − 1 = ${targetN - 1} salts.`,
          `3. Càlcul: ${f1} + (${targetN - 1} × ${step}) = ${ans} llums.`,
        ],
        finalAnswer: `El pas número ${targetN} tindrà ${ans} llums.`,
        lowThresholdEntry: 'Troba primer els passos 5 i 6 en una taula.',
        highCeilingExtension: `Quina expressió general dona els llums per a qualsevol pas n?`,
        teacherGuide: {
          expectedApproaches: ['Taula de passos o regla general lineal f1 + (n−1)·d.'],
          commonErrors: [`Multiplicar ${f1} × ${targetN} assumint proporcionalitat directa.`],
          unblockingQuestions: ['El pas 2 té el doble de llums que el pas 1?'],
          convincingPrompt: 'Comprova la teva regla amb els passos 1, 2, 3 i 4.',
        },
        diagram: {
          type: 'led-frames',
          frames: [f1, f2, f3, f4],
          caption: `Pas 1 (${f1}), Pas 2 (${f2}), Pas 3 (${f3}), Pas 4 (${f4}) → Pas ${targetN}?`,
        },
      };
    },
  },
  {
    key: 's11-cs-potencies-duplicacio',
    cycles: ['CS'],
    topics: ['potencies-arrels', 'patrons-algebra'],
    build: ({settingPrefix}) => {
      const targetDay = randInt(5, 7);
      const ans = Math.pow(2, targetDay - 1);
      const totalAll = Math.pow(2, targetDay) - 1;
      return {
        templateKey: 's11-cs-potencies-duplicacio',
        title: `El repte viral que es duplica (dia ${targetDay})`,
        statement: capFirst(
          `${settingPrefix}en una campanya de lectura escolar, el dia 1 hi participa 1 alumne, el dia 2 s’hi apunten 2 alumnes nous, el dia 3 s’hi apunten 4 alumnes nous, el dia 4 en són 8 de nous... Cada dia es duplica el nombre de nous participants. Quants alumnes nous s’hi apuntaran el dia ${targetDay} i quants hi participaran en total sumant tots els dies?`,
        ),
        numberlessStatement: capFirst(
          `${settingPrefix}una campanya escolar duplica cada dia el nombre de nous participants. Volem descobrir la regularitat i predir què passarà al cap d’uns dies.`,
        ),
        hint: 'Observa que cada dia multipliquem per 2 (potències de 2: 1, 2, 4, 8, 16...).',
        hintLevel2: `Dia 1: 1 · Dia 2: 2 · Dia 3: 4 · Dia 4: 8 · Dia 5: 16... Continua duplicant fins al dia ${targetDay} i després suma la fila!`,
        startingQuestions: [
          'Aquest patró creix sumant sempre el mateix o multiplicant per 2?',
          'Quina curiosa relació hi ha entre la suma total fins a un dia i el nombre del dia següent?',
        ],
        solutionSteps: [
          `1. Escrivim la seqüència duplicant cada dia: ${Array.from({length: targetDay}, (_, i) => Math.pow(2, i)).join(', ')}.`,
          `2. El dia ${targetDay} s’hi apunten 2^(${targetDay - 1}) = ${ans} alumnes nous.`,
          `3. Suma acumulada dels ${targetDay} dies: ${totalAll} alumnes (curiosament és 2^${targetDay} − 1!).`,
        ],
        finalAnswer: `El dia ${targetDay} s’hi apunten ${ans} alumnes nous, i en total sumen ${totalAll} participants.`,
        lowThresholdEntry: 'Omple dia a dia multiplicant per 2 fins al dia 5.',
        highCeilingExtension: 'Quin dia se superarien els 100 alumnes nous en un sol dia?',
        teacherGuide: {
          expectedApproaches: ['Taula de potències de 2 (creixement exponencial) i suma acumulada.'],
          commonErrors: ['Pensar que creix de 2 en 2 (creixement lineal en lloc de duplicar).'],
          unblockingQuestions: ['Del dia 3 (4) al dia 4 (8), hem sumat 2 o hem multiplicat per 2?'],
          convincingPrompt: 'Observa que 1+2=3, 1+2+4=7, 1+2+4+8=15... Per què sempre és 1 menys que el següent?',
        },
        diagram: {
          type: 'led-frames',
          frames: [1, 2, 4, 8],
          caption: `Dia 1 (1), Dia 2 (2), Dia 3 (4), Dia 4 (8) → Dia ${targetDay}?`,
        },
      };
    },
  },
];

// ============================================================================
// STRATEGY 12 · INDUCCIÓ (CONJECTURAR)
// ============================================================================
const S12_TEMPLATES: StrategyTemplateEntry[] = [
  {
    key: 's12-ci-parells-senars',
    cycles: ['CI'],
    topics: ['sumes-restes', 'patrons-algebra'],
    build: ({rank, settingPrefix}) => {
      const isOdd = rank === 2;
      const examples = isOdd ? ['1 + 3 = 4', '3 + 5 = 8', '5 + 7 = 12'] : ['2 + 2 = 4', '2 + 4 = 6', '4 + 6 = 10'];
      const testA = isOdd ? pick([3, 5, 7]) : pick([4, 6, 8]);
      const testB = isOdd ? pick([5, 7, 9]) : pick([6, 8, 10]);
      const testSum = testA + testB;
      const label = isOdd ? 'dos nombres senars' : 'dos nombres parells';
      return {
        templateKey: 's12-ci-parells-senars',
        title: `Sempre dona parell? (${label})`,
        statement: capFirst(
          `${settingPrefix}observa aquestes sumes de ${label}: ${examples.join(', ')}. Prova també ${testA} + ${testB}. Creus que en sumar ${label} el resultat és SEMPRE un nombre parell? Com ho pots comprovar amb policubs?`,
        ),
        numberlessStatement: capFirst(
          `${settingPrefix}estem investigant amb blocs si en ajuntar ${label} el resultat sempre forma parelles exactes.`,
        ),
        hint: isOdd
          ? 'Construeix dos nombres senars en parelles de 2 blocs: a cadascun li sobra 1 bloc solt. Què passa quan ajuntes els dos blocs solts?'
          : 'Construeix dos nombres parells en parelles de 2 blocs: sobra algun bloc solt en ajuntar-los?',
        hintLevel2: `${testA} + ${testB} = ${testSum} (és parell!). ${isOdd ? 'Els 2 blocs solts formen una parella nova exacta!' : 'Com que cap dels dos té blocs solts, la suma sempre fa parelles exactes!'}`,
        startingQuestions: [
          'Què tenen en comú tots els resultats que han sortit?',
          'Pots trobar algun exemple que trenqui aquesta regla?',
        ],
        solutionSteps: [
          `1. Provem casos: ${examples.join('; ')} i ${testA} + ${testB} = ${testSum} (tots parells).`,
          `2. Conjectura: sumar ${label} dona SEMPRE un nombre parell.`,
          isOdd
            ? '3. Justificació amb blocs: cada nombre senar té 1 bloc solt; en ajuntar-los, els 2 blocs solts fan una parella exacta.'
            : '3. Justificació amb blocs: els nombres parells estan fets de parelles exactes; en ajuntar-los no sobra mai cap bloc.',
        ],
        finalAnswer: `Sí, sempre dona un nombre parell (${testA} + ${testB} = ${testSum}).`,
        lowThresholdEntry: 'Construeix 2 + 4 o 3 + 5 amb parelles de policubs sobre la taula.',
        highCeilingExtension: 'I què passa quan sumes un nombre parell amb un nombre senar? Dona parell o senar?',
        manipulatives: ['Policubs', 'Fitxes bicolors'],
        teacherGuide: {
          expectedApproaches: ['Experimentar amb casos petits, conjecturar i justificar amb parelles de blocs.'],
          commonErrors: ['Donar només un exemple sense intentar explicar per què passa sempre.'],
          unblockingQuestions: ['Què passa amb el bloc que queda desaparellat quan n’ajuntes dos?'],
          convincingPrompt: 'Convèn un company amb blocs que funcionarà també per a nombres molt grans.',
        },
        diagram: {
          type: 'number-boxes',
          title: `Investigació: suma de ${label}`,
          boxes: [
            {label: 'Cas 1', value: examples[0]},
            {label: 'Cas 2', value: examples[1]},
            {label: 'Cas 3', value: examples[2]},
            {label: 'Prova', value: `${testA} + ${testB} = ?`},
          ],
          caption: 'Observa els casos i busca una regla que funcioni sempre',
        },
      };
    },
  },
  {
    key: 's12-cm-cs-consecutius',
    cycles: ['CM', 'CS'],
    topics: ['sumes-restes', 'mult-div', 'patrons-algebra'],
    build: ({rank, settingPrefix}) => {
      const mid = rank <= 4 ? randInt(10, 25) : randInt(25, 75);
      const targetSum = mid * 3;
      return {
        templateKey: 's12-cm-cs-consecutius',
        title: `La conjectura dels 3 nombres seguits (${targetSum})`,
        statement: capFirst(
          `${settingPrefix}investiguem la suma de 3 nombres consecutius: 1+2+3 = 6, 2+3+4 = 9, 4+5+6 = 15. Formula una regla general relacionant cada suma amb el nombre del mig i descobreix quins 3 nombres consecutius sumen exactament ${targetSum}?`,
        ),
        numberlessStatement: capFirst(
          `${settingPrefix}estem buscant una regla general que expliqui què tenen en comú totes les sumes de tres nombres consecutius.`,
        ),
        hint: 'Compara 6 amb 2, 9 amb 3 i 15 amb 5: quantes vegades és la suma respecte del nombre del mig?',
        hintLevel2: `Sempre és el triple del del mig! Divideix ${targetSum} ÷ 3 per trobar el nombre del mig.`,
        startingQuestions: [
          'Què passa si el nombre gran cedeix 1 unitat al nombre petit?',
          'Pot qualsevol nombre ser suma de 3 consecutius?',
        ],
        solutionSteps: [
          '1. Casos particulars: 6 = 3×2, 9 = 3×3, 15 = 3×5.',
          '2. Conjectura: la suma de 3 consecutius sempre és 3 × (nombre del mig).',
          `3. Nombre del mig: ${targetSum} ÷ 3 = ${mid}.`,
          `4. Els 3 nombres són ${mid - 1}, ${mid} i ${mid + 1} (${mid - 1}+${mid}+${mid + 1} = ${targetSum} ✓).`,
        ],
        finalAnswer: `Regla: sempre és 3 vegades el del mig. Els nombres són ${mid - 1}, ${mid} i ${mid + 1}.`,
        lowThresholdEntry: 'Construeix les torres 2, 3 i 4 amb policubs i mou 1 bloc de la torre alta a la baixa.',
        highCeilingExtension: 'Pot existir una suma de 3 nombres consecutius que doni 50? Justifica-ho!',
        teacherGuide: {
          expectedApproaches: ['Inducció a partir de casos petits + justificació per compensació (+1/−1).'],
          commonErrors: ['Donar només una prova sense enunciar la regla general.'],
          unblockingQuestions: ['Si iguales les tres torres movent un bloc, quant mesura cada torre?'],
          convincingPrompt: 'Justifica per què 50 no pot ser mai suma de tres consecutius.',
        },
        diagram: {
          type: 'number-boxes',
          title: 'De casos particulars a regla general',
          boxes: [
            {label: '1+2+3', value: '6 (3×2)'},
            {label: '2+3+4', value: '9 (3×3)'},
            {label: '4+5+6', value: '15 (3×5)'},
            {label: '?+?+?', value: String(targetSum)},
          ],
          caption: 'Conjectura la regla general i aplica-la',
        },
      };
    },
  },
  {
    key: 's12-cm-cs-vora-quadrat',
    cycles: ['CM', 'CS'],
    topics: ['geometria-arees', 'patrons-algebra', 'potencies-arrels'],
    build: ({rank, settingPrefix}) => {
      const targetN = rank <= 4 ? randInt(7, 10) : randInt(10, 18);
      const ans = 4 * targetN - 4;
      return {
        templateKey: 's12-cm-cs-vora-quadrat',
        title: `Regla general de la vora (${targetN}×${targetN})`,
        statement: capFirst(
          `${settingPrefix}volem saber quantes rajoles formen la vora d’un quadrat: en un de 2×2 n’hi ha 4; en un de 3×3 n’hi ha 8; en un de 4×4 n’hi ha 12. Comprova el 5×5, formula una regla general per a qualsevol quadrat n×n i calcula les rajoles de vora d’un quadrat de ${targetN}×${targetN}?`,
        ),
        numberlessStatement: capFirst(
          `${settingPrefix}investiguem quantes rajoles formen el contorn exterior de quadrats cada cop més grans per trobar una fórmula general.`,
        ),
        hint: 'Vigila amb les 4 cantonades: pertanyen a dos costats alhora!',
        hintLevel2: `4 costats de ${targetN} són ${4 * targetN}, però restant les 4 cantonades comptades doble surt ${4 * targetN} − 4!`,
        startingQuestions: [
          'Quantes rajoles de vora surten al cas 5×5?',
          'De quantes maneres equivalents es pot escriure aquesta regla?',
        ],
        solutionSteps: [
          '1. Casos: 2×2 → 4; 3×3 → 8; 4×4 → 12; 5×5 → 16.',
          '2. Conjectura general: 4 × n − 4 (o 4 × (n − 1)).',
          `3. Per a n = ${targetN}: 4 × ${targetN} − 4 = ${ans} rajoles.`,
        ],
        finalAnswer: `Regla: 4n − 4. El quadrat de ${targetN}×${targetN} té ${ans} rajoles de vora.`,
        lowThresholdEntry: 'Pinta la vora dels quadrats 3×3, 4×4 i 5×5 en paper quadriculat.',
        highCeilingExtension: `Quantes rajoles queden a l’interior (sense ser vora) dins del quadrat de ${targetN}×${targetN}?`,
        manipulatives: ['Graella quadriculada', 'Policubs'],
        teacherGuide: {
          expectedApproaches: ['4n − 4, 4(n − 1), 2n + 2(n − 2) o n² − (n − 2)².'],
          commonErrors: [`Respondre 4 × ${targetN} = ${4 * targetN} sense restar les 4 cantonades.`],
          unblockingQuestions: ['Quines rajoles has comptat dues vegades si sumes els 4 costats sencers?'],
          convincingPrompt: 'Mostra amb colors sobre un dibuix 5×5 per què la teva fórmula sempre encerta.',
        },
        diagram: {
          type: 'led-frames',
          frames: [4, 8, 12, 16],
          caption: `2×2 (4), 3×3 (8), 4×4 (12), 5×5 (16) → Quant per a ${targetN}×${targetN}?`,
        },
      };
    },
  },
];

const STRATEGY_REGISTRY: Record<StrategyId, StrategyTemplateEntry[]> = {
  1: S1_TEMPLATES,
  2: S2_TEMPLATES,
  3: S3_TEMPLATES,
  4: S4_TEMPLATES,
  5: S5_TEMPLATES,
  6: S6_TEMPLATES,
  7: S7_TEMPLATES,
  8: S8_TEMPLATES,
  9: S9_TEMPLATES,
  10: S10_TEMPLATES,
  11: S11_TEMPLATES,
  12: S12_TEMPLATES,
};

function selectAndBuildBlueprint(
  strategyId: StrategyId,
  level: GradeLevel,
  topicId: MathTopicId,
  diff: DifficultyLevel,
  customSetting?: string,
  avoidTitles?: string[],
  previousStatement?: string,
  variantSeed?: number,
): GeneratedBlueprint {
  const rank = gradeRank(level);
  const cycle = getCycleForLevel(level);
  const cleanSetting = (customSetting || '').trim();
  const settingPrefix = cleanSetting ? `A ${cleanSetting}, ` : '';
  const ctx: GeneratorContext = {rank, cycle, level, diff, topicId, settingPrefix};

  const allEntries = STRATEGY_REGISTRY[strategyId];
  // 1. Filter strictly by cycle first! Never give CS algebra to CI or CI counting to CS.
  const cycleEntries = allEntries.filter((e) => e.cycles.includes(cycle));
  const eligible = cycleEntries.length > 0 ? cycleEntries : allEntries;

  // 2. Prefer templates matching the selected math topic if available
  const topicMatched = eligible.filter((e) => e.topics?.includes(topicId));
  const primaryPool = topicMatched.length > 0 ? topicMatched : eligible;

  // 3. Avoid recently used templates so repeated clicks ALWAYS feel fresh
  const freshInPrimary = primaryPool.filter((e) => !recentTemplateKeys.includes(e.key));
  const freshInEligible = eligible.filter((e) => !recentTemplateKeys.includes(e.key));

  // If topicMatched only has 1 template and it was JUST used, rotate through other cycle templates on subsequent clicks so user gets genuinely NEW problems!
  const candidatePool =
    freshInPrimary.length > 0
      ? freshInPrimary
      : freshInEligible.length > 0
        ? freshInEligible
        : eligible;

  const avoidSet = new Set((avoidTitles || []).map((t) => t.trim().toLowerCase()));
  let chosenEntry =
    variantSeed !== undefined
      ? candidatePool[variantSeed % candidatePool.length]
      : pick(candidatePool);

  let result = chosenEntry.build(ctx);
  for (let attempt = 0; attempt < 6; attempt++) {
    const sameStmt =
      previousStatement && result.statement.trim() === previousStatement.trim();
    const repeatedTitle = avoidSet.has(result.title.trim().toLowerCase());
    if (!sameStmt && (!repeatedTitle || attempt >= 3)) {
      break;
    }
    chosenEntry = candidatePool[(attempt + 1) % candidatePool.length];
    result = chosenEntry.build(ctx);
  }

  recordTemplateKey(result.templateKey);
  return result;
}

export function generateLocalProblem(params: LocalProblemParams): Challenge {
  const strategy = STRATEGIES.find((s) => s.id === params.strategyId) ?? STRATEGIES[0];
  const topic = MATH_TOPICS.find((t) => t.id === params.topicId) ?? MATH_TOPICS[0];
  const gradeInfo = getGradeInfo(params.level);

  const bp = selectAndBuildBlueprint(
    strategy.id,
    params.level,
    topic.id,
    params.difficulty,
    params.customSetting,
    params.avoidTitles,
    params.previousStatement,
    params.variantSeed,
  );

  const diagram: DiagramConfig =
    params.preferredDiagramType &&
    params.preferredDiagramType !== '__AUTO__' &&
    params.preferredDiagramType !== bp.diagram.type
      ? params.preferredDiagramType === 'none'
        ? {type: 'none'}
        : createDefaultDiagram(params.preferredDiagramType as DiagramConfig['type'])
      : bp.diagram;

  const codeNum = params.codeNumber ?? 1;
  return {
    id: `local-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    code: `REPTE ${String(codeNum).padStart(2, '0')}`,
    title: bp.title,
    strategyId: strategy.id,
    secondaryStrategyIds: [],
    topicId: topic.id,
    level: params.level,
    difficulty: params.difficulty,
    statement: bp.statement,
    hint: bp.hint,
    hintLevel2: bp.hintLevel2,
    startingQuestions: bp.startingQuestions,
    solutionSteps: bp.solutionSteps,
    finalAnswer: bp.finalAnswer,
    diagram,
    lowThresholdEntry: bp.lowThresholdEntry,
    highCeilingExtension: bp.highCeilingExtension,
    manipulatives: bp.manipulatives ?? gradeInfo.defaultManipulatives.slice(0, 3),
    numberlessStatement: bp.numberlessStatement,
    teacherGuide: bp.teacherGuide,
    qualityChecks: {
      clearQuestion: true,
      allDataPresent: true,
      invitesThinking: true,
      verifiable: true,
    },
    isOfficial: false,
    updatedAt: new Date().toISOString().slice(0, 10),
  };
}

export function generateLocalBatch(params: {
  slots: {
    strategyId: StrategyId;
    topicId: MathTopicId;
    difficulty: DifficultyLevel;
  }[];
  level: GradeLevel;
  customSetting?: string;
  preferredDiagramType?: string;
  avoidTitles?: string[];
  existingBankLength: number;
}): Challenge[] {
  const seenTitles = [...(params.avoidTitles || [])];
  const created: Challenge[] = [];

  params.slots.forEach((slot, idx) => {
    const ch = generateLocalProblem({
      strategyId: slot.strategyId,
      topicId: slot.topicId,
      level: params.level,
      difficulty: slot.difficulty,
      customSetting: params.customSetting,
      preferredDiagramType: params.preferredDiagramType,
      avoidTitles: seenTitles,
      codeNumber: params.existingBankLength + idx + 1,
      variantSeed: idx,
    });
    seenTitles.push(ch.title);
    created.push(ch);
  });

  return created;
}

export function generateLocalDuaVersions(challenge: Challenge): LocalDuaVersion[] {
  const gradeInfo = getGradeInfo(challenge.level);
  const supportBp = selectAndBuildBlueprint(
    challenge.strategyId,
    challenge.level,
    challenge.topicId,
    1,
    undefined,
    undefined,
    undefined,
    0,
  );
  const baseBp = selectAndBuildBlueprint(
    challenge.strategyId,
    challenge.level,
    challenge.topicId,
    3,
    undefined,
    undefined,
    undefined,
    1,
  );
  const extBp = selectAndBuildBlueprint(
    challenge.strategyId,
    challenge.level,
    challenge.topicId,
    5,
    undefined,
    undefined,
    undefined,
    2,
  );

  return [
    {
      tier: 'suport',
      tierLabel: '1. Suport · Porta baixa',
      difficulty: 1,
      title: `${supportBp.title} (Suport)`,
      statement: supportBp.statement,
      hint: supportBp.hint,
      hintLevel2: supportBp.hintLevel2,
      startingQuestions: supportBp.startingQuestions,
      solutionSteps: supportBp.solutionSteps,
      finalAnswer: supportBp.finalAnswer,
      duaScaffolding: `Calibrat per a ${challenge.level} (porta baixa): nombres més accessibles, enunciat directe i suport manipulatiu immediat.`,
      lowThresholdEntry: supportBp.lowThresholdEntry,
      highCeilingExtension: supportBp.highCeilingExtension,
      manipulatives: supportBp.manipulatives ?? gradeInfo.defaultManipulatives.slice(0, 3),
      numberlessStatement: supportBp.numberlessStatement,
    },
    {
      tier: 'base',
      tierLabel: '2. Base · Estàndard de curs',
      difficulty: 3,
      title: challenge.title || baseBp.title,
      statement: challenge.statement || baseBp.statement,
      hint: challenge.hint || baseBp.hint,
      hintLevel2: challenge.hintLevel2 || baseBp.hintLevel2,
      startingQuestions:
        challenge.startingQuestions.length > 0
          ? challenge.startingQuestions
          : baseBp.startingQuestions,
      solutionSteps:
        challenge.solutionSteps.length > 0 ? challenge.solutionSteps : baseBp.solutionSteps,
      finalAnswer: challenge.finalAnswer || baseBp.finalAnswer,
      duaScaffolding: `Repte nuclear calibrat exactament per a ${challenge.level} mantenint tota la riquesa de l’estratègia.`,
      lowThresholdEntry: challenge.lowThresholdEntry || baseBp.lowThresholdEntry,
      highCeilingExtension: challenge.highCeilingExtension || baseBp.highCeilingExtension,
      manipulatives: challenge.manipulatives ?? gradeInfo.defaultManipulatives.slice(0, 3),
      numberlessStatement: challenge.numberlessStatement || baseBp.numberlessStatement,
    },
    {
      tier: 'ampliacio',
      tierLabel: '3. Ampliació · Sostre alt',
      difficulty: 5,
      title: `${extBp.title} (Ampliació)`,
      statement: `${extBp.statement} A més, ${extBp.highCeilingExtension.charAt(0).toLowerCase()}${extBp.highCeilingExtension.slice(1)}`,
      hint: extBp.hint,
      hintLevel2: extBp.hintLevel2,
      startingQuestions: extBp.startingQuestions,
      solutionSteps: [
        ...extBp.solutionSteps,
        '• Extensió: justifica i comprova la pregunta d’ampliació.',
      ],
      finalAnswer: `${extBp.finalAnswer} (+ extensió argumentada).`,
      duaScaffolding: `Sostre alt dins de ${challenge.level}: rang numèric superior i pregunta oberta d’extensió o justificació.`,
      lowThresholdEntry: extBp.lowThresholdEntry,
      highCeilingExtension: extBp.highCeilingExtension,
      manipulatives: extBp.manipulatives ?? gradeInfo.defaultManipulatives.slice(0, 3),
      numberlessStatement: extBp.numberlessStatement,
    },
  ];
}

export function generateLocalDifficultyAdjustment(
  challenge: Challenge,
  targetDifficulty: DifficultyLevel,
): {
  difficulty: DifficultyLevel;
  title: string;
  statement: string;
  hint: string;
  hintLevel2: string;
  startingQuestions: string[];
  solutionSteps: string[];
  finalAnswer: string;
  lowThresholdEntry: string;
  highCeilingExtension: string;
  numberlessStatement: string;
  diagram: DiagramConfig;
} {
  const bp = selectAndBuildBlueprint(
    challenge.strategyId,
    challenge.level,
    challenge.topicId,
    targetDifficulty,
    undefined,
    undefined,
    challenge.statement,
  );
  return {
    difficulty: targetDifficulty,
    title: bp.title,
    statement: bp.statement,
    hint: bp.hint,
    hintLevel2: bp.hintLevel2,
    startingQuestions: bp.startingQuestions,
    solutionSteps: bp.solutionSteps,
    finalAnswer: bp.finalAnswer,
    lowThresholdEntry: bp.lowThresholdEntry,
    highCeilingExtension: bp.highCeilingExtension,
    numberlessStatement: bp.numberlessStatement,
    diagram: bp.diagram,
  };
}

export function generateLocalVariants(challenge: Challenge): LocalStatementVariant[] {
  const diff = challenge.difficulty ?? 3;
  const settings = [
    {label: 'Esports i gimcana', setting: 'la gimcana esportiva de l’escola'},
    {label: 'Sostenibilitat i hort', setting: 'l’hort ecològic del centre'},
    {label: 'Robòtica i ciència', setting: 'el taller de robòtica i ciència'},
  ];

  return settings.map((item, idx) => {
    const bp = selectAndBuildBlueprint(
      challenge.strategyId,
      challenge.level,
      challenge.topicId,
      diff,
      item.setting,
      undefined,
      challenge.statement,
      idx,
    );
    return {
      themeLabel: item.label,
      title: bp.title,
      statement: bp.statement,
      hint: bp.hint,
    };
  });
}

export function generateLocalTieredHints(challenge: Challenge): {
  hintLevel1: string;
  hintLevel2: string;
} {
  const strategy = STRATEGIES.find((s) => s.id === challenge.strategyId) ?? STRATEGIES[0];
  const firstStep = challenge.solutionSteps[0]
    ? challenge.solutionSteps[0].replace(/^\d+\.\s*/, '')
    : strategy.helpingQuestions[0];
  const secondStep = challenge.solutionSteps[1]
    ? challenge.solutionSteps[1].replace(/^\d+\.\s*/, '')
    : `Aplica l’estratègia «${strategy.name}» per connectar les dades principals abans del càlcul final.`;

  return {
    hintLevel1:
      challenge.hint?.trim() ||
      `${strategy.keyQuestion} Prova d’aplicar l’estratègia «${strategy.name}» (${strategy.verb.toLowerCase()}).`,
    hintLevel2: `Primer pas concret: ${firstStep} Tot seguit: ${secondStep}`,
  };
}

export function generateLocalDiagram(
  challenge: Challenge,
  preferredDiagramType?: string,
): DiagramConfig {
  if (preferredDiagramType && preferredDiagramType !== '__AUTO__') {
    if (preferredDiagramType === 'none') return {type: 'none'};
    return createDefaultDiagram(preferredDiagramType as DiagramConfig['type']);
  }
  const bp = selectAndBuildBlueprint(
    challenge.strategyId,
    challenge.level,
    challenge.topicId,
    challenge.difficulty ?? 3,
  );
  return bp.diagram;
}

export function generateLocalSimplifiedConcept(
  concept: string,
  targetLevel: GradeLevel,
  strategyId?: StrategyId,
): LocalSimplifiedConcept {
  const clean = concept.trim();
  const gradeInfo = getGradeInfo(targetLevel);
  const chosenId: StrategyId = strategyId ?? gradeInfo.priorityStrategies[0] ?? 1;
  const strategy = STRATEGIES.find((s) => s.id === chosenId) ?? STRATEGIES[0];

  return {
    title: `Abans de començar: ${clean}`,
    explanation: `A ${targetLevel} (${gradeInfo.ageRange}), treballar «${clean}» vol dir entendre què representa cada quantitat i com es relacionen les dades abans de fer cap operació.`,
    everydayExample: `Pensa en una situació real de l’aula: ${strategy.cycleExamples[gradeInfo.cycle]}`,
    keyTakeaway: `Consell d’estratègia (${strategy.name}): ${strategy.keyQuestion}`,
    suggestedStrategyId: strategy.id,
  };
}
