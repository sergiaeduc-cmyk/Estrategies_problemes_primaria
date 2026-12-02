import {
  getPriorityStrategiesForLevel,
  getTopicsForLevel,
  MATH_TOPICS,
  STRATEGIES,
} from '../data/gimcamaticaData';
import type {
  Challenge,
  DifficultyLevel,
  GradeLevel,
  MathTopicId,
  StrategyId,
  TeacherConversationGuide,
} from '../types/gimcamatica';
import {shouldTryRemoteGemini} from './aiClient';
import {callGeminiEndpoint} from './directGeminiClient';
import {generateLocalBatch} from './localProblemGenerator';

export interface BatchSlotInput {
  strategyId: StrategyId;
  strategyName: string;
  topicId: MathTopicId;
  topicName: string;
  difficulty: DifficultyLevel;
}

export interface StatementQualityReport {
  hasNumericElement: boolean;
  numericCount: number;
  hasClearQuestion: boolean;
  isPlaceholderOrShort: boolean;
  warnings: string[];
  isReady: boolean;
}

export function analyzeStatementQuality(statement: string): StatementQualityReport {
  const clean = (statement || '').replace(/\s+/g, ' ').trim();
  const isPlaceholder =
    clean.length < 25 || clean.startsWith('Escriu aquí l’enunciat');

  const digitMatches = clean.match(/[−-]?\d+(?:[.,]\d+)?(?:\s*\/\s*\d+)?\s*%?/g) ?? [];
  const wordMatches =
    clean.match(
      /\b(dos|dues|tres|quatre|cinc|sis|set|vuit|nou|deu|onze|dotze|quinze|vint|trenta|quaranta|cinquanta|seixanta|setanta|vuitanta|noranta|cent|cents|mil|meitat|doble|triple|quàdruple|terç|quart)\b/gi,
    ) ?? [];

  const numericCount = digitMatches.length + wordMatches.length;
  const hasNumericElement = !isPlaceholder && numericCount > 0;
  const hasClearQuestion = !isPlaceholder && /[^?\s]{5,}\?/.test(clean);

  const warnings: string[] = [];
  if (isPlaceholder) {
    warnings.push('L’enunciat encara és massa breu o conserva el text de plantilla.');
  } else {
    if (!hasNumericElement) {
      warnings.push(
        'Falta almenys un element numèric (xifra, mesura, percentatge o quantitat) a l’enunciat.',
      );
    } else if (digitMatches.length === 1 && wordMatches.length === 0) {
      warnings.push(
        'Només s’ha detectat 1 dada numèrica; comprova que no falti cap dada per resoldre el repte.',
      );
    }
    if (!hasClearQuestion) {
      warnings.push(
        'Falta una pregunta clara acabada amb «?» perquè l’alumnat sàpiga què ha d’esbrinar.',
      );
    }
  }

  return {
    hasNumericElement,
    numericCount,
    hasClearQuestion,
    isPlaceholderOrShort: isPlaceholder,
    warnings,
    isReady: !isPlaceholder && hasNumericElement && hasClearQuestion && warnings.length === 0,
  };
}

export function formatClientErrorMessage(raw: string, fallback: string): string {
  const clean = (raw || '').trim();
  if (!clean) return fallback;

  const lower = clean.toLowerCase();
  if (
    lower.includes('límit temporal') ||
    lower.includes('límit diari') ||
    lower.includes('molts docents generant') ||
    lower.includes('no està activat actualment')
  ) {
    return clean;
  }
  if (
    lower.includes('503') ||
    lower.includes('unavailable') ||
    lower.includes('high demand') ||
    lower.includes('overloaded')
  ) {
    return 'El servei d’IA està molt sol·licitat en aquest moment (error 503). Espera uns segons i torna-ho a provar.';
  }
  if (lower.includes('429') || lower.includes('resource_exhausted')) {
    return 'S’ha assolit temporalment el límit de peticions del servei d’IA. Espera uns segons abans de tornar-ho a intentar.';
  }
  if (clean.startsWith('{') || clean.startsWith('<!doctype') || clean.startsWith('<html')) {
    return fallback;
  }
  return clean;
}

export async function parseApiJson<T>(response: Response, fallbackError: string): Promise<T> {
  const text = await response.text();
  let data: (T & {error?: string; retryAfterSeconds?: number; code?: string}) | null = null;
  try {
    data = text
      ? (JSON.parse(text) as T & {error?: string; retryAfterSeconds?: number; code?: string})
      : null;
  } catch {
    data = null;
  }
  if (!response.ok) {
    if (response.status === 429 && !data?.error) {
      const retryHeader = Number(response.headers.get('Retry-After'));
      const waitHint =
        Number.isFinite(retryHeader) && retryHeader > 0
          ? ` Espera uns ${retryHeader < 60 ? `${retryHeader} segons` : `${Math.ceil(retryHeader / 60)} minuts`}.`
          : '';
      throw new Error(
        `S’ha assolit temporalment el límit de generacions d’IA per protegir la quota compartida.${waitHint} Mentrestant pots continuar utilitzant el Banc de Reptes, les fitxes A4 i la Pissarra.`,
      );
    }
    const rawMsg = data?.error || text || fallbackError;
    throw new Error(formatClientErrorMessage(rawMsg, fallbackError));
  }
  if (!data) {
    throw new Error(fallbackError);
  }
  return data;
}

export function fisherYatesShuffle<T>(items: readonly T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function buildRandomBatchSlots(options: {
  count: number;
  varyContent: boolean;
  progressiveDifficulty: boolean;
  baseStrategyId: StrategyId;
  baseTopicId: MathTopicId;
  baseDifficulty: DifficultyLevel;
  level?: GradeLevel;
  onlyPriorityStrategies?: boolean;
}): BatchSlotInput[] {
  const safeCount = Math.max(1, Math.min(12, Math.round(options.count)));
  const baseStrategy =
    STRATEGIES.find((s) => s.id === options.baseStrategyId) ?? STRATEGIES[0];
  const baseTopic =
    MATH_TOPICS.find((t) => t.id === options.baseTopicId) ?? MATH_TOPICS[0];

  const strategyPool =
    options.level && options.onlyPriorityStrategies !== false
      ? getPriorityStrategiesForLevel(options.level)
      : STRATEGIES;
  const topicPool = options.level ? getTopicsForLevel(options.level) : MATH_TOPICS;

  const strategyDeck = fisherYatesShuffle(strategyPool.length > 0 ? strategyPool : STRATEGIES);
  const topicDeck = fisherYatesShuffle(topicPool.length > 0 ? topicPool : MATH_TOPICS);

  return Array.from({length: safeCount}).map((_, idx) => {
    const strat = options.varyContent
      ? strategyDeck[idx % strategyDeck.length]
      : baseStrategy;
    const topicShift = Math.floor(idx / topicDeck.length);
    const topic = options.varyContent
      ? topicDeck[(idx + topicShift) % topicDeck.length]
      : baseTopic;

    const slotDifficulty: DifficultyLevel = options.progressiveDifficulty
      ? safeCount === 1
        ? options.baseDifficulty
        : (Math.min(
            5,
            Math.max(1, Math.round(1 + (idx / Math.max(1, safeCount - 1)) * 4)),
          ) as DifficultyLevel)
      : options.baseDifficulty;

    return {
      strategyId: strat.id,
      strategyName: strat.name,
      topicId: topic.id,
      topicName: topic.name,
      difficulty: slotDifficulty,
    };
  });
}

export async function generateChallengeBatch(params: {
  slots: BatchSlotInput[];
  level: GradeLevel;
  difficulty: DifficultyLevel;
  customSetting?: string;
  theme2026?: string;
  customConditions?: string;
  preferredDiagramType?: string;
  statementTone?: string;
  avoidTitles: string[];
  existingBankLength: number;
  onChunkProgress?: (startNum: number, endNum: number, total: number) => void;
}): Promise<Challenge[]> {
  const {
    slots,
    level,
    difficulty,
    customSetting = '',
    theme2026 = '__AUTO__',
    customConditions = '',
    preferredDiagramType = '__AUTO__',
    statementTone = 'equilibrat',
    avoidTitles,
    existingBankLength,
    onChunkProgress,
  } = params;

  const created: Challenge[] = [];
  const localAvoidTitles = [...avoidTitles];
  const today = new Date().toISOString().slice(0, 10);
  const total = slots.length;

  const useRemote = await shouldTryRemoteGemini();
  if (!useRemote) {
    onChunkProgress?.(1, total, total);
    return generateLocalBatch({
      slots,
      level,
      customSetting: customSetting.trim(),
      preferredDiagramType,
      avoidTitles: localAvoidTitles,
      existingBankLength,
    });
  }

  for (let offset = 0; offset < slots.length; offset += 2) {
    const chunkSlots = slots.slice(offset, offset + 2);
    const startNum = offset + 1;
    const endNum = Math.min(offset + chunkSlots.length, total);
    onChunkProgress?.(startNum, endNum, total);

    const res = await callGeminiEndpoint<{
      challenges?: {
        strategyId: StrategyId;
        topicId: MathTopicId;
        difficulty?: number;
        title: string;
        statement: string;
        hint: string;
        hintLevel2?: string;
        startingQuestions: string[];
        solutionSteps: string[];
        finalAnswer: string;
        lowThresholdEntry?: string;
        highCeilingExtension?: string;
        manipulatives?: string[];
        numberlessStatement?: string;
        teacherGuide?: TeacherConversationGuide;
        diagram: Challenge['diagram'];
      }[];
    }>('generate-batch', {
      slots: chunkSlots,
      level,
      difficulty,
      customSetting: customSetting.trim(),
      theme2026,
      customConditions,
      preferredDiagramType,
      statementTone,
      avoidTitles: localAvoidTitles,
    });

    if (!res.ok || !res.data) {
      const remaining = generateLocalBatch({
        slots: slots.slice(offset),
        level,
        customSetting: customSetting.trim(),
        preferredDiagramType,
        avoidTitles: localAvoidTitles,
        existingBankLength: existingBankLength + created.length,
      });
      created.push(...remaining);
      return created;
    }

    const data = res.data;

    (data.challenges || []).forEach((item, chunkIdx) => {
      const globalIdx = offset + chunkIdx;
      const slotMeta = chunkSlots[chunkIdx];
      const resolvedDiff = (
        item.difficulty && item.difficulty >= 1 && item.difficulty <= 5
          ? item.difficulty
          : slotMeta?.difficulty ?? difficulty
      ) as DifficultyLevel;

      if (item.title) {
        localAvoidTitles.push(item.title);
      }
      const itemQuality = analyzeStatementQuality(item.statement);

      created.push({
        id: `custom-${Date.now()}-${globalIdx}-${Math.random().toString(36).slice(2, 5)}`,
        code: `REPTE ${String(existingBankLength + globalIdx + 1).padStart(2, '0')}`,
        title: item.title,
        strategyId: item.strategyId,
        secondaryStrategyIds: [],
        topicId: item.topicId,
        level,
        difficulty: resolvedDiff,
        statement: item.statement,
        hint: item.hint,
        hintLevel2: item.hintLevel2?.trim() || undefined,
        startingQuestions: Array.isArray(item.startingQuestions) ? item.startingQuestions : [],
        solutionSteps: Array.isArray(item.solutionSteps) ? item.solutionSteps : [],
        finalAnswer: item.finalAnswer || '',
        lowThresholdEntry: item.lowThresholdEntry?.trim() || undefined,
        highCeilingExtension: item.highCeilingExtension?.trim() || undefined,
        manipulatives: Array.isArray(item.manipulatives)
          ? item.manipulatives.filter((m) => typeof m === 'string' && m.trim())
          : undefined,
        numberlessStatement: item.numberlessStatement?.trim() || undefined,
        teacherGuide: item.teacherGuide,
        diagram: item.diagram || {type: 'none'},
        qualityChecks: {
          clearQuestion: itemQuality.hasClearQuestion,
          allDataPresent: itemQuality.hasNumericElement,
          invitesThinking: true,
          verifiable: true,
        },
        isOfficial: false,
        updatedAt: today,
      });
    });
  }

  return created;
}
