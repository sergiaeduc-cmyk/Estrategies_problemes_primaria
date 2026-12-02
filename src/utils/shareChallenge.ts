import {MATH_TOPICS, normalizeLegacyLevel, STRATEGIES} from '../data/gimcamaticaData';
import type {Challenge, DifficultyLevel, MathTopicId, StrategyId} from '../types/gimcamatica';

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function base64UrlToBytes(str: string): Uint8Array {
  const padded = str.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((str.length + 3) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export function encodeChallengeToShareParam(challenge: Challenge): string {
  // Strip potentially huge base64 image diagrams from URL payloads so links stay compact
  const compactDiagram =
    challenge.diagram.type === 'image' && challenge.diagram.src.startsWith('data:')
      ? {type: 'none' as const}
      : challenge.diagram;

  const minimal = {
    v: 1,
    code: challenge.code,
    title: challenge.title,
    strategyId: challenge.strategyId,
    secondaryStrategyIds: challenge.secondaryStrategyIds,
    topicId: challenge.topicId,
    level: challenge.level,
    difficulty: challenge.difficulty ?? 3,
    statement: challenge.statement,
    hint: challenge.hint,
    hintLevel2: challenge.hintLevel2,
    startingQuestions: challenge.startingQuestions,
    solutionSteps: challenge.solutionSteps,
    finalAnswer: challenge.finalAnswer,
    diagram: compactDiagram,
    lowThresholdEntry: challenge.lowThresholdEntry,
    highCeilingExtension: challenge.highCeilingExtension,
    manipulatives: challenge.manipulatives,
    numberlessStatement: challenge.numberlessStatement,
    teacherGuide: challenge.teacherGuide,
  };

  const json = JSON.stringify(minimal);
  const bytes = new TextEncoder().encode(json);
  return bytesToBase64Url(bytes);
}

export function decodeChallengeFromShareParam(param: string): Challenge | null {
  try {
    const clean = param.trim();
    if (!clean || clean.length > 20000) return null;
    const bytes = base64UrlToBytes(clean);
    const json = new TextDecoder().decode(bytes);
    const raw = JSON.parse(json) as Record<string, unknown>;
    if (!raw || typeof raw !== 'object') return null;
    if (typeof raw.title !== 'string' || typeof raw.statement !== 'string') return null;

    const strategyNum = Number(raw.strategyId);
    const strategyId: StrategyId =
      Number.isInteger(strategyNum) && strategyNum >= 1 && strategyNum <= 12
        ? (strategyNum as StrategyId)
        : 1;

    const validTopic = MATH_TOPICS.some((t) => t.id === raw.topicId)
      ? (raw.topicId as MathTopicId)
      : 'sumes-restes';

    const diffNum = Number(raw.difficulty);
    const difficulty: DifficultyLevel =
      Number.isInteger(diffNum) && diffNum >= 1 && diffNum <= 5
        ? (diffNum as DifficultyLevel)
        : 3;

    const toStrArr = (val: unknown): string[] =>
      Array.isArray(val) ? val.filter((x): x is string => typeof x === 'string' && x.trim() !== '') : [];

    return {
      id: `shared-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      code: typeof raw.code === 'string' && raw.code.trim() ? raw.code.trim() : 'REPTE COMPARTIT',
      title: raw.title.trim().slice(0, 180),
      strategyId,
      secondaryStrategyIds: Array.isArray(raw.secondaryStrategyIds)
        ? raw.secondaryStrategyIds
            .map(Number)
            .filter((n): n is StrategyId => Number.isInteger(n) && n >= 1 && n <= 12)
        : [],
      topicId: validTopic,
      level: normalizeLegacyLevel(typeof raw.level === 'string' ? raw.level : '4t Primària'),
      difficulty,
      statement: raw.statement.trim(),
      hint: typeof raw.hint === 'string' ? raw.hint.trim() : '',
      hintLevel2: typeof raw.hintLevel2 === 'string' ? raw.hintLevel2.trim() || undefined : undefined,
      startingQuestions: toStrArr(raw.startingQuestions),
      solutionSteps: toStrArr(raw.solutionSteps),
      finalAnswer: typeof raw.finalAnswer === 'string' ? raw.finalAnswer.trim() : '',
      diagram:
        raw.diagram && typeof raw.diagram === 'object' && 'type' in raw.diagram
          ? (raw.diagram as Challenge['diagram'])
          : {type: 'none'},
      lowThresholdEntry:
        typeof raw.lowThresholdEntry === 'string' ? raw.lowThresholdEntry.trim() || undefined : undefined,
      highCeilingExtension:
        typeof raw.highCeilingExtension === 'string'
          ? raw.highCeilingExtension.trim() || undefined
          : undefined,
      manipulatives: toStrArr(raw.manipulatives),
      numberlessStatement:
        typeof raw.numberlessStatement === 'string'
          ? raw.numberlessStatement.trim() || undefined
          : undefined,
      teacherGuide:
        raw.teacherGuide && typeof raw.teacherGuide === 'object'
          ? (raw.teacherGuide as Challenge['teacherGuide'])
          : undefined,
      qualityChecks: {
        clearQuestion: true,
        allDataPresent: true,
        invitesThinking: true,
        verifiable: true,
      },
      isOfficial: false,
      updatedAt: new Date().toISOString().slice(0, 10),
    };
  } catch {
    return null;
  }
}

export function buildShareChallengeUrl(challenge: Challenge): string {
  const encoded = encodeChallengeToShareParam(challenge);
  if (
    typeof window !== 'undefined' &&
    (window.location.protocol === 'http:' || window.location.protocol === 'https:')
  ) {
    const base = `${window.location.origin}${window.location.pathname}`;
    return `${base}?repte=${encoded}`;
  }
  return `https://estrategiesproblemesprimaria.vercel.app/?repte=${encoded}`;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function formatChallengeAsPlainText(challenge: Challenge): string {
  const strategy = STRATEGIES.find((s) => s.id === challenge.strategyId) ?? STRATEGIES[0];
  const topic = MATH_TOPICS.find((t) => t.id === challenge.topicId) ?? MATH_TOPICS[0];
  const lines: string[] = [
    `${challenge.title.toUpperCase()}`,
    `${challenge.level} · Estratègia ${String(strategy.id).padStart(2, '0')}: ${strategy.name} (${strategy.verb}) · ${topic.shortName} · Dificultat ${challenge.difficulty ?? 3}/5`,
    '',
    'ENUNCIAT:',
    challenge.statement,
    '',
  ];

  if (challenge.hint) {
    lines.push(`PISTA 1: ${challenge.hint}`);
  }
  if (challenge.hintLevel2) {
    lines.push(`PISTA 2: ${challenge.hintLevel2}`);
  }
  if (challenge.lowThresholdEntry) {
    lines.push(`PORTA BAIXA: ${challenge.lowThresholdEntry}`);
  }
  if (challenge.highCeilingExtension) {
    lines.push(`SOSTRE ALT (EXTENSIÓ): ${challenge.highCeilingExtension}`);
  }
  if (challenge.manipulatives && challenge.manipulatives.length > 0) {
    lines.push(`MATERIALS SUGGERITS: ${challenge.manipulatives.join(', ')}`);
  }

  lines.push('', '--- SOLUCIONARI DOCENT ---');
  challenge.solutionSteps.forEach((step) => lines.push(`- ${step}`));
  if (challenge.finalAnswer) {
    lines.push(`RESPOSTA FINAL: ${challenge.finalAnswer}`);
  }
  return lines.join('\n');
}

export function formatChallengeAsRichHtml(challenge: Challenge): string {
  const strategy = STRATEGIES.find((s) => s.id === challenge.strategyId) ?? STRATEGIES[0];
  const topic = MATH_TOPICS.find((t) => t.id === challenge.topicId) ?? MATH_TOPICS[0];

  const stepsHtml = challenge.solutionSteps.length
    ? `<ul>${challenge.solutionSteps.map((s) => `<li>${escapeHtml(s)}</li>`).join('')}</ul>`
    : '';

  return `<div style="font-family: Arial, sans-serif; color: #0f172a; line-height: 1.5;">
  <h2 style="margin: 0 0 4px 0; color: #0f766e;">${escapeHtml(challenge.title)}</h2>
  <p style="margin: 0 0 12px 0; font-size: 12px; color: #475569;">
    <strong>${escapeHtml(challenge.level)}</strong> · Estratègia ${String(strategy.id).padStart(2, '0')}: ${escapeHtml(strategy.name)} (${escapeHtml(strategy.verb)}) · ${escapeHtml(topic.shortName)} · Dificultat ${challenge.difficulty ?? 3}/5
  </p>
  <p style="margin: 0 0 12px 0; font-size: 14px;"><strong>Enunciat:</strong> ${escapeHtml(challenge.statement)}</p>
  ${challenge.hint ? `<p style="margin: 0 0 6px 0; font-size: 13px;"><strong>Pista 1:</strong> ${escapeHtml(challenge.hint)}</p>` : ''}
  ${challenge.hintLevel2 ? `<p style="margin: 0 0 6px 0; font-size: 13px;"><strong>Pista 2:</strong> ${escapeHtml(challenge.hintLevel2)}</p>` : ''}
  ${challenge.lowThresholdEntry ? `<p style="margin: 0 0 6px 0; font-size: 13px;"><strong>Porta baixa:</strong> ${escapeHtml(challenge.lowThresholdEntry)}</p>` : ''}
  ${challenge.highCeilingExtension ? `<p style="margin: 0 0 6px 0; font-size: 13px;"><strong>Sostre alt:</strong> ${escapeHtml(challenge.highCeilingExtension)}</p>` : ''}
  ${challenge.manipulatives && challenge.manipulatives.length > 0 ? `<p style="margin: 0 0 12px 0; font-size: 13px;"><strong>Materials manipulatius:</strong> ${escapeHtml(challenge.manipulatives.join(', '))}</p>` : ''}
  <hr style="border: none; border-top: 1px solid #cbd5e1; margin: 12px 0;" />
  <p style="margin: 0 0 6px 0; font-size: 13px; color: #0f766e;"><strong>Solucionari docent</strong></p>
  ${stepsHtml}
  ${challenge.finalAnswer ? `<p style="margin: 6px 0 0 0; font-size: 13px;"><strong>Resposta final:</strong> ${escapeHtml(challenge.finalAnswer)}</p>` : ''}
</div>`;
}

export async function copyTextToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback below
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.left = '-9999px';
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

export async function copyChallengeForDocs(challenge: Challenge): Promise<boolean> {
  const plain = formatChallengeAsPlainText(challenge);
  const html = formatChallengeAsRichHtml(challenge);
  try {
    if (navigator.clipboard?.write && typeof ClipboardItem !== 'undefined') {
      const item = new ClipboardItem({
        'text/html': new Blob([html], {type: 'text/html'}),
        'text/plain': new Blob([plain], {type: 'text/plain'}),
      });
      await navigator.clipboard.write([item]);
      return true;
    }
  } catch {
    // Fall back to plain text copy
  }
  return copyTextToClipboard(plain);
}
