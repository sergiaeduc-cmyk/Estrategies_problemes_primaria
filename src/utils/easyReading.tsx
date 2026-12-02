import React from 'react';

const KEY_DATA_REGEX =
  /([−-]?\d+(?:[.,]\d+)?(?:\s*\/\s*\d+)?(?:\s*(?:%|€)|(?:\s+(?:km|hm|dam|dm|cm²|m²|cm³|m³|cm|mm|m|kg|hg|dag|mg|g|kl|hl|dal|dl|cl|ml|l|hores?|hora|h|minuts?|min|segons?|s|dies|dia|setmanes|anys|vegades|cops|punts|euros?)|(?:cm²|m²|cm³|m³|km|cm|mm|kg|ml|min|h|m|g|l))(?=\b))?|\b(?:meitat|doble|triple|quàdruple|terç|quart|quinta|sisena|cadascú|cadascun|cadascuna|en total|almenys|com a màxim|com a mínim|a parts iguals|sobrants?|resta|diferència)\b)/gi;

function highlightDataTokens(
  segment: string,
  variant: 'light' | 'dark' | 'minimalist',
  keyPrefix: string,
): React.ReactNode[] {
  if (!segment) return [];
  const parts = segment.split(KEY_DATA_REGEX);
  const dataClass =
    variant === 'dark'
      ? 'rounded px-1 py-0.5 font-bold bg-amber-400/25 text-amber-200 border border-amber-400/40'
      : variant === 'minimalist'
        ? 'rounded px-1 font-bold text-slate-950 border border-slate-400 bg-slate-100'
        : 'rounded px-1 py-0.5 font-bold bg-amber-100/90 text-amber-950 ring-1 ring-amber-300/70';

  return parts.map((part, idx) => {
    if (!part) return null;
    if (idx % 2 === 1 && part.trim().length > 0) {
      return (
        <mark key={`${keyPrefix}-d-${idx}`} className={dataClass}>
          {part}
        </mark>
      );
    }
    return <React.Fragment key={`${keyPrefix}-t-${idx}`}>{part}</React.Fragment>;
  });
}

export function renderEasyReadingStatement(
  statement: string,
  enabled?: boolean,
  variant: 'light' | 'dark' | 'minimalist' = 'light',
): React.ReactNode {
  if (!enabled || !statement.trim()) {
    return statement;
  }

  const chunks = statement.match(/[^.!?]+[.!?]+(?:\s+|$)|[^.!?]+$/g) ?? [statement];

  const questionClass =
    variant === 'dark'
      ? 'rounded px-1.5 py-0.5 font-semibold bg-teal-500/25 text-teal-100 underline decoration-teal-300 decoration-2 underline-offset-4'
      : variant === 'minimalist'
        ? 'font-bold underline decoration-slate-900 decoration-2 underline-offset-2'
        : 'rounded px-1 py-0.5 font-semibold bg-teal-100/80 text-teal-950 underline decoration-teal-600 decoration-2 underline-offset-2';

  return chunks.map((chunk, idx) => {
    const isQuestion = /\?\s*$/.test(chunk);
    const trailingMatch = chunk.match(/(\s+)$/);
    const trailingWs = trailingMatch ? trailingMatch[1] : '';
    const body = trailingWs ? chunk.slice(0, -trailingWs.length) : chunk;

    if (isQuestion) {
      return (
        <React.Fragment key={`q-${idx}`}>
          <span className={questionClass}>
            {highlightDataTokens(body, variant, `qc-${idx}`)}
          </span>
          {trailingWs}
        </React.Fragment>
      );
    }

    return (
      <React.Fragment key={`s-${idx}`}>
        {highlightDataTokens(chunk, variant, `sc-${idx}`)}
      </React.Fragment>
    );
  });
}

/**
 * Stage 2 of Notice & Wonder: keeps all numbers and context, but hides the final question
 * so students can invent possible mathematical questions first.
 */
export function buildStatementWithoutQuestion(statement: string): string {
  const clean = (statement || '').trim();
  if (!clean) return '';
  const sentences = clean.match(/[^.!?]+[.!?]+|[^.!?]+$/g) ?? [clean];
  const nonQuestions = sentences.filter((s) => !/\?\s*$/.test(s.trim()));
  if (nonQuestions.length === 0) {
    return clean.replace(/\?+$/, '.');
  }
  return nonQuestions.map((s) => s.trim()).join(' ');
}

/**
 * Stage 1 of Notice & Wonder (Numberless fallback): removes the question sentence and masks
 * explicit numeric quantities when a dedicated numberlessStatement was not authored.
 */
export function buildAutomaticNumberlessStatement(statement: string): string {
  const withoutQuestion = buildStatementWithoutQuestion(statement);
  if (!withoutQuestion) return '';
  return withoutQuestion
    .replace(/\b\d+(?:[.,]\d+)?\s*(?:\/|\s*de\s*)\s*\d+\b/gi, 'una part')
    .replace(/\b\d+(?:[.,]\d+)?\s*%/g, 'un tant per cent')
    .replace(/[−-]?\d+(?:[.,]\d+)?\s*€/g, 'una quantitat d’euros')
    .replace(/\b\d+(?:[.,]\d+)?\b/g, 'uns quants')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

/**
 * Stage 3 of Interactive Notice & Wonder: extracts the question sentence(s) of the problem
 * so students can unveil the exact challenge question after analyzing the context and data.
 */
export function extractQuestionSentence(statement: string): string {
  const clean = (statement || '').trim();
  if (!clean) return '';
  const sentences = clean.match(/[^.!?]+[.!?]+|[^.!?]+$/g) ?? [clean];
  const questions = sentences.filter((s) => /\?\s*$/.test(s.trim()));
  if (questions.length > 0) {
    return questions.map((q) => q.trim()).join(' ');
  }
  return sentences[sentences.length - 1]?.trim() || clean;
}

