import type {Challenge} from '../types/gimcamatica';
import {buildStatementWithoutQuestion, extractQuestionSentence} from './easyReading';

export type ComprehensionModeId = 'normal' | 'invent-question' | 'extra-data' | 'missing-data';

export interface ComprehensionModeOption {
  id: ComprehensionModeId;
  shortLabel: string;
  label: string;
  description: string;
  aiInstruction: string;
}

export const COMPREHENSION_MODES: ComprehensionModeOption[] = [
  {
    id: 'normal',
    shortLabel: 'Estàndard',
    label: 'Problema estàndard',
    description: 'Enunciat complet amb totes les dades necessàries i pregunta clara.',
    aiInstruction: '',
  },
  {
    id: 'invent-question',
    shortLabel: 'Inventa la pregunta',
    label: 'Inventa la pregunta (sense pregunta final)',
    description:
      'Presenta la situació i les dades sense pregunta perquè l’alumnat formuli i resolgui preguntes matemàtiques.',
    aiInstruction:
      'MODALITAT «INVENTA LA PREGUNTA»: NO incloguis una pregunta tancada final de càlcul únic. Presenta només el context ric i les dades numèriques, i acaba l’enunciat amb: «Quines preguntes matemàtiques podem fer i resoldre amb aquestes dades? Escriu-ne dues i resol-les.» Al solucionari, inclou 2 preguntes model d’alumnat amb la seva resolució.',
  },
  {
    id: 'extra-data',
    shortLabel: 'Dada sobrera',
    label: 'Amb dada sobrera (comprensió lectora)',
    description:
      'Inclou una dada realista que NO cal per resoldre el problema, per entrenar la selecció d’informació.',
    aiInstruction:
      'MODALITAT «DADA SOBRERA»: Integra de forma natural dins l’enunciat exactament UNA dada numèrica realista que NO sigui necessària per respondre la pregunta (distractor de comprensió lectora). Al primer pas del solucionari, indica explícitament quina és la dada sobrera i per què es descarta.',
  },
  {
    id: 'missing-data',
    shortLabel: 'Falta una dada',
    label: 'Falta una dada (detectar i completar)',
    description:
      'Omet una dada indispensable perquè l’alumnat identifiqui què falta, proposi un valor coherent i el resolgui.',
    aiInstruction:
      'MODALITAT «FALTA UNA DADA»: Deixa fora expressament UNA dada numèrica indispensable per poder resoldre el problema i afegeix al final: «Es pot resoldre amb les dades que tenim? Quina dada falta? Inventa un valor realista i resol-lo.» Al solucionari, explica quina dada falta i mostra un exemple de resolució amb un valor coherent.',
  },
];

const EXTRA_DATA_SNIPPETS = [
  'L’activitat comença a les 10 del matí i dura 45 minuts.',
  'A la classe hi ha 24 alumnes repartits en 4 taules.',
  'Cada grup porta una carpeta blava i 3 retoladors de colors.',
  'L’espai de treball té 12 cadires i 2 pissarres grans.',
  'L’escola té 6 aules de Primària i un pati de 200 metres quadrats.',
];

/**
 * Deterministic post-processor so Motor Instantani (and any existing challenge)
 * immediately supports Inventa la pregunta, Dada sobrera, and Falta una dada.
 */
export function applyComprehensionModeToChallenge(
  challenge: Challenge,
  mode: ComprehensionModeId,
): Challenge {
  if (mode === 'normal') return challenge;

  const originalQuestion = extractQuestionSentence(challenge.statement);
  const bodyWithoutQuestion = buildStatementWithoutQuestion(challenge.statement);

  if (mode === 'invent-question') {
    const cleanBody = bodyWithoutQuestion.replace(/[.?!\s]+$/, '');
    const nextStatement = `${cleanBody}. Quines preguntes matemàtiques podríem fer i resoldre amb aquestes dades? Escriu-ne dues i resol-les.`;
    return {
      ...challenge,
      title: `${challenge.title} · Inventa la pregunta`,
      statement: nextStatement,
      hint: 'Llegeix bé totes les dades i pensa què pots comparar, ajuntar, repartir o esbrinar.',
      startingQuestions: [
        'Quines dades numèriques ens dona la situació?',
        'Quina pregunta fàcil i quina pregunta més exigent podem formular?',
      ],
      solutionSteps: [
        `Pregunta model 1 (original): ${originalQuestion || 'Calcula el total o diferència principal.'}`,
        ...challenge.solutionSteps,
        'Pregunta model 2 (oberta): Com canviaria el resultat si variem una de les dades inicials?',
      ],
      finalAnswer: `Resposta oberta segons la pregunta formulada. Exemple (pregunta original): ${challenge.finalAnswer}`,
      tags: Array.from(new Set([...(challenge.tags ?? []), 'Inventa la pregunta'])),
    };
  }

  if (mode === 'extra-data') {
    const hash = Array.from(challenge.title + challenge.statement).reduce(
      (acc, ch) => acc + ch.charCodeAt(0),
      0,
    );
    const distractor = EXTRA_DATA_SNIPPETS[hash % EXTRA_DATA_SNIPPETS.length];
    const nextStatement = originalQuestion
      ? `${bodyWithoutQuestion} ${distractor} ${originalQuestion}`
      : `${challenge.statement} ${distractor}`;
    return {
      ...challenge,
      title: `${challenge.title} · Dada sobrera`,
      statement: nextStatement,
      hint: `Abans de calcular, subratlla només les dades que realment necessita la pregunta. ${challenge.hint}`,
      startingQuestions: [
        'Totes les dades que apareixen a l’enunciat fan falta per respondre?',
        'Quina informació podem descartar abans de començar?',
      ],
      solutionSteps: [
        `Dada sobrera (es descarta): «${distractor}» no influeix en la pregunta.`,
        ...challenge.solutionSteps,
      ],
      tags: Array.from(new Set([...(challenge.tags ?? []), 'Dada sobrera'])),
    };
  }

  // 'missing-data'
  const numberMatches = Array.from(bodyWithoutQuestion.matchAll(/\b\d+(?:[.,]\d+)?\b/g));
  const targetMatch =
    numberMatches.length >= 2
      ? numberMatches[numberMatches.length - 1]
      : numberMatches[0];

  let maskedBody = bodyWithoutQuestion;
  let removedValue = 'una quantitat clau';
  if (targetMatch && typeof targetMatch.index === 'number') {
    removedValue = targetMatch[0];
    const start = targetMatch.index;
    const end = start + removedValue.length;
    maskedBody = `${bodyWithoutQuestion.slice(0, start)}[ ___ ]${bodyWithoutQuestion.slice(end)}`;
  }

  const nextStatement = `${maskedBody} ${originalQuestion ? `${originalQuestion} ` : ''}Es pot resoldre amb les dades que tenim? Quina dada falta? Inventa un valor realista per completar el buit i resol-lo.`;

  return {
    ...challenge,
    title: `${challenge.title} · Falta una dada`,
    statement: nextStatement,
    hint: 'Comprova si tens totes les dades per fer el càlcul. Fixa’t en la informació que falta abans d’operar.',
    startingQuestions: [
      'Podem trobar la resposta només amb el que diu l’enunciat?',
      'Quina dada concreta falta i quin valor realista tindria sentit posar-hi?',
    ],
    solutionSteps: [
      `Dada que falta: falta completar el valor ocult [ ___ ] (a la versió original era ${removedValue}).`,
      `Exemple de resolució si l’alumnat tria el valor ${removedValue}:`,
      ...challenge.solutionSteps,
    ],
    finalAnswer: `Cal identificar la dada que falta. Amb el valor d’exemple (${removedValue}): ${challenge.finalAnswer}`,
    tags: Array.from(new Set([...(challenge.tags ?? []), 'Falta una dada'])),
  };
}
