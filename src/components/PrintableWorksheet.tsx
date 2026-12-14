import React from 'react';
import {
  Award,
  BookOpen,
  Blocks,
  CheckCircle2,
  ClipboardCheck,
  Compass,
  DoorOpen,
  FileText,
  HelpCircle,
  Lightbulb,
  MessageSquare,
  PenTool,
  Scissors,
  Search,
  Sparkles,
  Target,
} from 'lucide-react';
import {
  getCycleInfo,
  getCycleForLevel,
  getProcessById,
  MATH_TOPICS,
  STRATEGIES,
} from '../data/gimcamaticaData';
import type {
  Challenge,
  GradeLevel,
  WorksheetFontFamily,
  WorksheetFontSize,
  WorksheetOptions,
  WorksheetVisualStyle,
} from '../types/gimcamatica';
import {renderEasyReadingStatement} from '../utils/easyReading';
import {ChallengeDiagram} from './ChallengeDiagram';

export interface ResolvedWorksheetTypography {
  effectiveFamily: 'standard' | 'impremta' | 'lligada' | 'pal';
  effectiveSize: 'petit' | 'mitja' | 'gran';
  familyLabel: string;
  sizeLabel: string;
  fontClass: string;
  titleClass: string;
  compactTitleClass: string;
  posterTitleClass: string;
  statementClass: string;
  compactStatementClass: string;
  posterStatementClass: string;
  bodyClass: string;
  compactBodyClass: string;
  polyaHeadingClass: string;
}

export function getEffectiveWorksheetTypography(
  level: GradeLevel,
  fontFamily: WorksheetFontFamily = 'auto',
  fontSize: WorksheetFontSize | string = 'auto',
  isExpandedWriting = false,
): ResolvedWorksheetTypography {
  const cycle = getCycleForLevel(level);

  const effectiveFamily: ResolvedWorksheetTypography['effectiveFamily'] =
    fontFamily === 'auto'
      ? cycle === 'CS'
        ? 'standard'
        : 'impremta'
      : fontFamily;

  const normalizedSize: WorksheetFontSize =
    fontSize === 'petit' || fontSize === 'mitja' || fontSize === 'gran' || fontSize === 'auto'
      ? fontSize
      : fontSize === 'molt-gran'
        ? 'gran'
        : fontSize === 'normal'
          ? 'mitja'
          : 'auto';

  const effectiveSize: ResolvedWorksheetTypography['effectiveSize'] =
    normalizedSize === 'auto'
      ? cycle === 'CI'
        ? 'gran'
        : cycle === 'CM'
          ? 'mitja'
          : 'petit'
      : normalizedSize;

  const familyLabel =
    effectiveFamily === 'lligada'
      ? 'Lletra lligada'
      : effectiveFamily === 'pal'
        ? 'Lletra de pal'
        : effectiveFamily === 'impremta'
          ? 'Impremta'
          : 'Impremta';

  const sizeLabel =
    effectiveSize === 'gran' ? 'Gran' : effectiveSize === 'mitja' ? 'Mitjà' : 'Petit';

  const fontClass =
    effectiveFamily === 'lligada'
      ? 'worksheet-font-lligada'
      : effectiveFamily === 'pal'
        ? 'worksheet-font-pal'
        : effectiveFamily === 'impremta'
          ? 'worksheet-font-impremta'
          : '';

  const isCursive = effectiveFamily === 'lligada';
  const leadingStatement = isCursive ? 'leading-[1.82]' : 'leading-snug';
  const leadingBody = isCursive ? 'leading-[1.68]' : 'leading-snug';

  const titleClass =
    effectiveSize === 'gran'
      ? isCursive
        ? 'text-[19px] leading-snug'
        : 'text-[22px] leading-tight'
      : effectiveSize === 'mitja'
        ? isExpandedWriting
          ? 'text-[18.5px]'
          : 'text-[20px]'
        : isExpandedWriting
          ? 'text-[17px]'
          : 'text-[18px]';

  const compactTitleClass =
    effectiveSize === 'gran'
      ? 'text-[16.5px] leading-snug'
      : effectiveSize === 'mitja'
        ? isExpandedWriting
          ? 'text-[15px]'
          : 'text-base'
        : 'text-[14px] leading-snug';

  const posterTitleClass =
    effectiveSize === 'gran'
      ? 'text-[26px] leading-snug'
      : effectiveSize === 'mitja'
        ? 'text-2xl'
        : 'text-[21px]';

  const statementClass =
    effectiveSize === 'gran'
      ? isCursive
        ? `text-[15.5px] ${leadingStatement}`
        : `text-[16.5px] ${leadingStatement}`
      : effectiveSize === 'mitja'
        ? isCursive
          ? `text-[13.5px] ${leadingStatement}`
          : `text-[14.5px] ${leadingStatement}`
        : isCursive
          ? `text-[12px] ${leadingStatement}`
          : isExpandedWriting
            ? `text-[12px] ${leadingStatement}`
            : `text-[12.5px] ${leadingStatement}`;

  const compactStatementClass =
    effectiveSize === 'gran'
      ? isCursive
        ? `text-[13.5px] ${leadingStatement}`
        : `text-[14.5px] ${leadingStatement}`
      : effectiveSize === 'mitja'
        ? isCursive
          ? `text-[12.5px] ${leadingStatement}`
          : `text-[13px] ${leadingStatement}`
        : isCursive
          ? `text-[11.5px] ${leadingStatement}`
          : `text-[11.5px] ${leadingStatement}`;

  const posterStatementClass =
    effectiveSize === 'gran'
      ? isCursive
        ? 'text-[17.5px] leading-[1.85]'
        : 'text-[19px] leading-relaxed'
      : effectiveSize === 'mitja'
        ? isCursive
          ? 'text-[15.5px] leading-[1.8]'
          : 'text-[16.5px] leading-relaxed'
        : isExpandedWriting
          ? 'text-[14px] leading-relaxed'
          : 'text-[14.5px] leading-relaxed';

  const bodyClass =
    effectiveSize === 'gran'
      ? `text-[12.5px] ${leadingBody}`
      : effectiveSize === 'mitja'
        ? `text-[11.5px] ${leadingBody}`
        : `text-[10.5px] ${leadingBody}`;

  const compactBodyClass =
    effectiveSize === 'gran'
      ? `text-[11.5px] ${leadingBody}`
      : effectiveSize === 'mitja'
        ? `text-[10.5px] ${leadingBody}`
        : `text-[10px] ${leadingBody}`;

  const polyaHeadingClass =
    effectiveSize === 'gran'
      ? 'text-[13px]'
      : effectiveSize === 'mitja'
        ? 'text-xs'
        : 'text-[11px]';

  return {
    effectiveFamily,
    effectiveSize,
    familyLabel,
    sizeLabel,
    fontClass,
    titleClass,
    compactTitleClass,
    posterTitleClass,
    statementClass,
    compactStatementClass,
    posterStatementClass,
    bodyClass,
    compactBodyClass,
    polyaHeadingClass,
  };
}

interface PrintableWorksheetProps {
  challenges: Challenge[];
  options: WorksheetOptions;
}

function getStrategy(id: number) {
  return STRATEGIES.find((s) => s.id === id) ?? STRATEGIES[0];
}

function getTopic(topicId: string) {
  return MATH_TOPICS.find((t) => t.id === topicId) ?? MATH_TOPICS[0];
}

export function isEarlyPrimaryCleanModeActive(
  level: GradeLevel,
  options: WorksheetOptions,
): boolean {
  const mode = options.earlyPrimaryMode ?? 'auto';
  if (mode === 'on') return true;
  if (mode === 'off') return false;
  return getCycleForLevel(level) === 'CI';
}

export function isScaffoldingCardsEffective(
  challenges: Challenge[],
  options: WorksheetOptions,
): boolean {
  const setting = options.includeScaffoldingCards ?? 'auto';
  if (setting === 'on') return true;
  if (setting === 'off') return false;
  return challenges.some((c) => isEarlyPrimaryCleanModeActive(c.level, options));
}

export type ScaffoldingCardKind = 'low-threshold' | 'hint-1' | 'hint-2' | 'high-ceiling';

export interface ScaffoldingCardItem {
  id: string;
  kind: ScaffoldingCardKind;
  challengeIndex: number;
  challengeRef: string;
  challengeTitle: string;
  level: GradeLevel;
  strategyName: string;
  badgeTitle: string;
  bodyText: string;
  bulletItems?: string[];
  footerCue: string;
}

function stripLeadingStepNumber(text: string): string {
  return text.replace(/^\s*\d+[\.\)\-:]\s*/, '').trim();
}

export function buildScaffoldingCardsForChallenges(
  challenges: Challenge[],
  options: WorksheetOptions,
): ScaffoldingCardItem[] {
  const includeHints = options.scaffoldingCardHints !== false;
  const includeLowHigh = options.scaffoldingCardLowHigh !== false;

  if (!includeHints && !includeLowHigh) return [];

  const cards: ScaffoldingCardItem[] = [];

  challenges.forEach((ch, idx) => {
    const strategy = getStrategy(ch.strategyId);
    const shortGrade = ch.level.replace(' Primària', '');
    const refCode = `#${String(idx + 1).padStart(2, '0')} · ${shortGrade}`;
    const cleanQuestions = (ch.startingQuestions ?? []).map((q) => q.trim()).filter(Boolean);

    if (includeLowHigh) {
      const lowEntry = (ch.lowThresholdEntry || '').trim();
      const bodyText = lowEntry
        ? lowEntry
        : cleanQuestions.length > 0
          ? 'Comença responent aquestes preguntes pas a pas:'
          : strategy.helpingQuestions[0] ||
            'Torna a llegir l’enunciat a poc a poc i encercla les dades importants.';
      const bulletItems = lowEntry
        ? cleanQuestions.slice(0, 1)
        : cleanQuestions.length > 0
          ? cleanQuestions.slice(0, 2)
          : strategy.helpingQuestions.slice(1, 2);

      cards.push({
        id: `${ch.id}-low`,
        kind: 'low-threshold',
        challengeIndex: idx,
        challengeRef: refCode,
        challengeTitle: ch.title,
        level: ch.level,
        strategyName: strategy.name,
        badgeTitle: 'Porta baixa · Per començar',
        bodyText,
        bulletItems: bulletItems.length > 0 ? bulletItems : undefined,
        footerCue: 'Per arrencar amb seguretat i ordenar les idees',
      });
    }

    if (includeHints) {
      const hint1 = (ch.hint || '').trim() || strategy.keyQuestion;
      cards.push({
        id: `${ch.id}-hint1`,
        kind: 'hint-1',
        challengeIndex: idx,
        challengeRef: refCode,
        challengeTitle: ch.title,
        level: ch.level,
        strategyName: strategy.name,
        badgeTitle: 'Pista 1 · Una empenteta',
        bodyText: hint1,
        footerCue: 'Llegeix-la amb calma i fes una prova al teu full',
      });

      const rawHint2 = (ch.hintLevel2 || '').trim();
      const firstStep = (ch.solutionSteps ?? []).map((s) => s.trim()).filter(Boolean)[0];
      const fallbackHint2 = firstStep
        ? `Prova de començar així: ${stripLeadingStepNumber(firstStep)}`
        : strategy.whatIDo;

      cards.push({
        id: `${ch.id}-hint2`,
        kind: 'hint-2',
        challengeIndex: idx,
        challengeRef: refCode,
        challengeTitle: ch.title,
        level: ch.level,
        strategyName: strategy.name,
        badgeTitle: 'Pista 2 · Gairebé ho tens',
        bodyText: rawHint2 || fallbackHint2,
        footerCue: 'Un pas més a prop: ara continua tu fins al final',
      });
    }

    if (includeLowHigh) {
      const highCeiling = (ch.highCeilingExtension || '').trim();
      const convincing = (ch.teacherGuide?.convincingPrompt || '').trim();
      const bodyText =
        highCeiling ||
        convincing ||
        'I si canvies una dada del problema? Inventa una pregunta nova i repta un company o companya a resoldre-la!';

      cards.push({
        id: `${ch.id}-high`,
        kind: 'high-ceiling',
        challengeIndex: idx,
        challengeRef: refCode,
        challengeTitle: ch.title,
        level: ch.level,
        strategyName: strategy.name,
        badgeTitle: 'Sostre alt · I si...?',
        bodyText,
        footerCue: 'Per continuar investigant quan ja tinguis la resposta',
      });
    }
  });

  return cards;
}

export function countScaffoldingPages(
  challenges: Challenge[],
  options: WorksheetOptions,
): number {
  if (!isScaffoldingCardsEffective(challenges, options)) return 0;
  const cards = buildScaffoldingCardsForChallenges(challenges, options);
  return Math.ceil(cards.length / 4);
}

export const PrintableWorksheet: React.FC<PrintableWorksheetProps> = ({
  challenges,
  options,
}) => {
  if (challenges.length === 0) {
    return (
      <div className="a4-sheet mx-auto flex items-center justify-center rounded-xl border border-slate-200 p-12 text-center shadow-sm">
        <div className="max-w-sm space-y-2">
          <p className="font-display text-lg font-semibold text-slate-800">
            Cap repte seleccionat per imprimir
          </p>
          <p className="text-sm text-slate-500">
            Selecciona almenys un repte del Banc o crea’n un al Generador per veure la fitxa A4.
          </p>
        </div>
      </div>
    );
  }

  const visualStyle: WorksheetVisualStyle = options.visualStyle ?? 'graphic-icons';
  const isMinimalist = visualStyle === 'minimalist';
  const hasIcons = visualStyle === 'graphic-icons';
  const isExpandedWriting = visualStyle === 'expanded-writing';

  const gridClass =
    options.gridStyle === 'square-grid'
      ? 'worksheet-square-grid'
      : options.gridStyle === 'lined'
        ? 'worksheet-lined'
        : 'bg-white';

  const earlyPrimaryGridClass =
    options.gridStyle === 'square-grid'
      ? 'worksheet-square-grid-ci'
      : options.gridStyle === 'lined'
        ? 'worksheet-lined-ci'
        : 'bg-white';

  const cleanSchoolName = (options.schoolName || '').trim();
  const cleanSchoolLogo = (options.schoolLogoDataUrl || '').trim();
  const cleanActivityDate = (options.activityDate || '').trim();
  const cleanStudentInstructions = (options.studentInstructions || '').trim();
  const cleanConceptIntroTitle = (options.conceptIntroTitle || '').trim();
  const cleanConceptIntroText = (options.conceptIntroText || '').trim();

  const scaffoldingCardsActive = isScaffoldingCardsEffective(challenges, options);
  const scaffoldingCards = scaffoldingCardsActive
    ? buildScaffoldingCardsForChallenges(challenges, options)
    : [];
  const hasScaffoldingPages = scaffoldingCards.length > 0;

  const renderGuidedSheet = (challenge: Challenge, idx: number, total: number) => {
    const strategy = getStrategy(challenge.strategyId);
    const curriculumProcess = getProcessById(strategy.processId);
    const topic = getTopic(challenge.topicId);
    const hasNextPage = idx < total - 1 || hasScaffoldingPages || options.includeTeacherSolution;
    const isCleanEarlyPrimary = isEarlyPrimaryCleanModeActive(challenge.level, options);
    const typo = getEffectiveWorksheetTypography(
      challenge.level,
      options.fontFamily ?? 'auto',
      options.fontSize ?? 'auto',
      isExpandedWriting,
    );

    if (isCleanEarlyPrimary) {
      return (
        <article
          key={challenge.id}
          className={`a4-sheet mx-auto flex flex-col justify-between gap-3 rounded-xl border border-slate-200 p-[10mm] shadow-sm print:rounded-none print:border-0 print:p-0 print:shadow-none ${
            hasNextPage ? 'print-page-break' : ''
          }`}
        >
          <div className="flex flex-1 min-h-0 flex-col gap-3">
            {/* Clean Early-Primary Header */}
            <header
              className={`flex items-start justify-between gap-4 border-b shrink-0 pb-2.5 ${
                isMinimalist
                  ? 'border-slate-300'
                  : hasIcons
                    ? 'border-teal-200'
                    : 'border-slate-200'
              }`}
            >
              <div className="flex min-w-0 items-start gap-3">
                {cleanSchoolLogo && (
                  <img
                    src={cleanSchoolLogo}
                    alt={cleanSchoolName || 'Logo de l’escola'}
                    className="mt-0.5 h-11 max-w-[30mm] shrink-0 object-contain"
                  />
                )}
                <div className="min-w-0">
                  <div
                    className={`flex flex-wrap items-center gap-2 text-[11px] font-medium ${
                      isMinimalist ? 'text-slate-600' : 'text-teal-700'
                    }`}
                  >
                    {hasIcons && <Compass className="h-3.5 w-3.5 shrink-0 text-teal-700" />}
                    <span>{options.eventLabel}</span>
                    {cleanSchoolName && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-semibold text-slate-800">{cleanSchoolName}</span>
                      </>
                    )}
                    <span aria-hidden="true">·</span>
                    <span>{challenge.level}</span>
                  </div>
                  <h2
                    className={`mt-1 font-display font-bold tracking-tight text-slate-900 ${typo.fontClass} ${typo.titleClass}`}
                  >
                    {challenge.title}
                  </h2>
                </div>
              </div>
              <div className="shrink-0 text-right font-mono text-[11px] text-slate-500 tabular-nums">
                <div>Fitxa {idx + 1}/{total}</div>
                {cleanActivityDate && (
                  <div className="mt-0.5 font-sans text-[10.5px] font-medium text-slate-700">
                    {cleanActivityDate}
                  </div>
                )}
              </div>
            </header>

            {/* Spacious Student Header Fields (Nom, Centre, Curs — no Equip) */}
            {options.showHeaderFields && (
              <div
                className={`grid grid-cols-12 gap-3 rounded-lg border shrink-0 text-[13px] text-slate-700 ${typo.fontClass} ${
                  isMinimalist
                    ? 'border-slate-300 bg-white px-3.5 py-2.5'
                    : 'border-slate-200 bg-slate-50/50 px-3.5 py-2.5'
                }`}
              >
                <div className="col-span-5 flex items-end gap-2">
                  <span className="font-semibold shrink-0">Nom:</span>
                  <div className="h-4 flex-1 border-b border-slate-400" />
                </div>
                <div className="col-span-4 flex items-end gap-2">
                  <span className="font-semibold shrink-0">Centre:</span>
                  {cleanSchoolName ? (
                    <span className="truncate font-medium text-slate-900">{cleanSchoolName}</span>
                  ) : (
                    <div className="h-4 flex-1 border-b border-slate-400" />
                  )}
                </div>
                <div className="col-span-3 flex items-end gap-2">
                  <span className="font-semibold shrink-0">Curs:</span>
                  <div className="h-4 flex-1 border-b border-slate-400" />
                </div>
              </div>
            )}

            {/* Optional Custom Student Instructions */}
            {cleanStudentInstructions && (
              <div
                className={`rounded-lg border shrink-0 text-slate-700 ${typo.fontClass} ${typo.bodyClass} ${
                  isMinimalist
                    ? 'border-slate-300 bg-white px-3.5 py-2'
                    : 'border-slate-200 bg-slate-50 px-3.5 py-2'
                }`}
              >
                <span className="font-semibold text-slate-900">Instruccions: </span>
                {cleanStudentInstructions}
              </div>
            )}

            {/* Optional Concept Introduction */}
            {cleanConceptIntroText && (
              <section
                className={`rounded-lg border shrink-0 text-slate-700 ${typo.fontClass} ${typo.bodyClass} ${
                  isMinimalist
                    ? 'border-slate-300 bg-white px-3.5 py-2'
                    : 'border-sky-200 bg-sky-50/55 px-3.5 py-2'
                }`}
              >
                <div className="font-semibold text-slate-900">
                  {cleanConceptIntroTitle || 'Recordem abans de començar'}
                </div>
                <p className="mt-0.5 whitespace-pre-line">{cleanConceptIntroText}</p>
              </section>
            )}

            {/* Clean Statement Card */}
            <section
              className={`rounded-xl border shrink-0 ${
                isMinimalist
                  ? 'border-slate-400 bg-white px-4 py-3.5'
                  : 'border-teal-200 bg-teal-50/45 px-4 py-3.5'
              }`}
            >
              {options.easyReadingHighlight && (
                <div className="mb-1 text-[10.5px] font-medium text-amber-800">
                  Lectura fàcil · Dades i pregunta destacades
                </div>
              )}
              <p className={`text-slate-900 ${typo.fontClass} ${typo.statementClass}`}>
                {renderEasyReadingStatement(
                  challenge.statement,
                  options.easyReadingHighlight,
                  isMinimalist ? 'minimalist' : 'light',
                )}
              </p>
            </section>

            {/* Optional Visual Diagram */}
            {options.showDiagram && challenge.diagram.type !== 'none' && (
              <div className="shrink-0">
                <ChallengeDiagram diagram={challenge.diagram} compact />
              </div>
            )}

            {/* Optional Compact Manipulatives Strip */}
            {options.showManipulatives &&
              challenge.manipulatives &&
              challenge.manipulatives.length > 0 && (
                <div
                  className={`flex flex-wrap items-center gap-x-2 gap-y-0.5 rounded-lg border shrink-0 ${typo.fontClass} ${typo.bodyClass} ${
                    isMinimalist
                      ? 'border-slate-300 bg-white px-3.5 py-1.5 text-slate-700'
                      : 'border-slate-200 bg-slate-50/70 px-3.5 py-1.5 text-slate-700'
                  }`}
                >
                  <span className="inline-flex items-center gap-1 font-semibold text-slate-900">
                    {hasIcons && <Blocks className="h-3.5 w-3.5 shrink-0 text-teal-700" />}
                    <span>Materials que podem fer servir:</span>
                  </span>
                  <span>{challenge.manipulatives.join(' · ')}</span>
                </div>
              )}

            {/* Large Open Resolution Workspace (Drawing, Manipulatives & Calculations) */}
            <section className={`flex flex-1 min-h-0 flex-col gap-3 ${typo.fontClass}`}>
              <div className="flex flex-1 min-h-[105mm] flex-col rounded-xl border border-slate-300 bg-white p-3">
                <div className="flex items-center justify-between gap-2 shrink-0">
                  <div
                    className={`flex items-center gap-1.5 font-bold text-slate-800 ${typo.polyaHeadingClass}`}
                  >
                    {hasIcons && <PenTool className="h-3.5 w-3.5 shrink-0 text-teal-700" />}
                    <span>El meu dibuix, càlculs i idees</span>
                  </div>
                  <span className="text-[10.5px] text-slate-400">
                    Pots dibuixar, ratllar o fer operacions
                  </span>
                </div>
                <div
                  className={`mt-2 flex-1 rounded-lg border border-slate-200/90 ${earlyPrimaryGridClass}`}
                />
              </div>

              {/* Generous Final Answer Box */}
              <div
                className={`rounded-xl border px-4 py-3 shrink-0 ${
                  isMinimalist
                    ? 'border-slate-400 bg-white'
                    : 'border-teal-300/90 bg-teal-50/35'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div
                    className={`flex items-center gap-1.5 font-bold ${typo.polyaHeadingClass} ${
                      isMinimalist ? 'text-slate-900' : 'text-teal-900'
                    }`}
                  >
                    {hasIcons && <Award className="h-4 w-4 shrink-0 text-teal-700" />}
                    <span>La meva resposta</span>
                  </div>
                  <span className="text-[10.5px] text-slate-500">Escriu el resultat clarament</span>
                </div>
                <div className="mt-6 border-b border-slate-400" />
              </div>
            </section>
          </div>

          <footer className="flex items-center justify-between border-t border-slate-200 pt-1.5 text-[10px] text-slate-500 shrink-0">
            <span>
              Laboratori de Problemes · {getCycleInfo(getCycleForLevel(challenge.level)).name}
            </span>
            <span>Pensa, dibuixa, prova i explica</span>
          </footer>
        </article>
      );
    }

    const isPolyaCompact = Boolean(options.showPolyaSteps);

    return (
      <article
        key={challenge.id}
        className={`a4-sheet mx-auto flex flex-col justify-between ${
          isPolyaCompact
            ? 'gap-1.5 px-[9mm] py-[8mm]'
            : isExpandedWriting
              ? 'gap-1.5 p-[10mm]'
              : 'gap-2.5 p-[10mm]'
        } rounded-xl border border-slate-200 shadow-sm print:rounded-none print:border-0 print:p-0 print:shadow-none ${
          hasNextPage ? 'print-page-break' : ''
        }`}
      >
        <div
          className={`flex flex-1 min-h-0 flex-col ${
            isPolyaCompact || isExpandedWriting ? 'gap-1.5' : 'gap-2.5'
          }`}
        >
          {/* Header */}
          <header
            className={`flex items-start justify-between gap-4 border-b shrink-0 ${
              isPolyaCompact
                ? isMinimalist
                  ? 'border-slate-300 pb-1.5'
                  : 'border-teal-200 pb-1.5'
                : isMinimalist
                  ? 'border-slate-300 pb-2'
                  : hasIcons
                    ? 'border-teal-200 pb-2.5'
                    : 'border-slate-200 pb-1.5'
            }`}
          >
            <div className="flex min-w-0 items-start gap-3">
              {cleanSchoolLogo && (
                <img
                  src={cleanSchoolLogo}
                  alt={cleanSchoolName || 'Logo de l’escola'}
                  className={`mt-0.5 shrink-0 object-contain ${
                    isPolyaCompact ? 'h-9 max-w-[26mm]' : 'h-11 max-w-[30mm]'
                  }`}
                />
              )}
              <div className="min-w-0">
                <div
                  className={`flex flex-wrap items-center gap-2 text-[10.5px] font-medium ${
                    isMinimalist ? 'text-slate-600' : 'text-teal-700'
                  }`}
                >
                  {hasIcons && <Compass className="h-3.5 w-3.5 shrink-0 text-teal-700" />}
                  <span>{options.eventLabel}</span>
                  {cleanSchoolName && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-semibold text-slate-800">{cleanSchoolName}</span>
                    </>
                  )}
                  <span aria-hidden="true">·</span>
                  <span>{curriculumProcess.name}</span>
                  <span aria-hidden="true">·</span>
                  <span>{challenge.level}</span>
                  {challenge.difficulty && options.showDifficultyBadge !== false && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">Dificultat {challenge.difficulty}/5</span>
                    </>
                  )}
                </div>
                <h2
                  className={`mt-0.5 font-display font-bold tracking-tight text-slate-900 ${typo.fontClass} ${
                    isPolyaCompact ? 'text-[17.5px] leading-tight' : typo.titleClass
                  }`}
                >
                  {challenge.title}
                </h2>
                <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[10.5px] text-slate-600">
                  <span className="font-semibold text-slate-800">
                    Estratègia {String(strategy.id).padStart(2, '0')}: {strategy.name} ({strategy.verb})
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>Contingut: {topic.name}</span>
                </div>
              </div>
            </div>
            <div className="shrink-0 text-right font-mono text-[10.5px] text-slate-500 tabular-nums">
              <div>Fitxa {idx + 1}/{total}</div>
              {cleanActivityDate && (
                <div className="mt-0.5 font-sans text-[10px] font-medium text-slate-700">
                  {cleanActivityDate}
                </div>
              )}
            </div>
          </header>

          {/* Student Header Fields (Nom, Centre, Curs) */}
          {options.showHeaderFields && (
            <div
              className={`grid grid-cols-12 gap-3 rounded-lg border shrink-0 text-slate-700 ${typo.fontClass} ${
                isPolyaCompact || isExpandedWriting
                  ? 'border-slate-200 bg-slate-50/50 px-2.5 py-1 text-[11px]'
                  : isMinimalist
                    ? 'border-slate-300 bg-white px-3 py-1.5 text-xs'
                    : 'border-slate-200 bg-slate-50/60 px-3 py-2 text-xs'
              }`}
            >
              <div className="col-span-5 flex items-end gap-1.5">
                <span className="font-semibold shrink-0">Nom:</span>
                <div className="h-3 flex-1 border-b border-slate-300" />
              </div>
              <div className="col-span-4 flex items-end gap-1.5">
                <span className="font-semibold shrink-0">Centre:</span>
                {cleanSchoolName ? (
                  <span className="truncate font-medium text-slate-900">{cleanSchoolName}</span>
                ) : (
                  <div className="h-3 flex-1 border-b border-slate-300" />
                )}
              </div>
              <div className="col-span-3 flex items-end gap-1.5">
                <span className="font-semibold shrink-0">Curs:</span>
                <div className="h-3 flex-1 border-b border-slate-300" />
              </div>
            </div>
          )}

          {/* Custom Student Instructions */}
          {cleanStudentInstructions && (
            <div
              className={`rounded-lg border shrink-0 text-slate-700 ${typo.fontClass} ${typo.bodyClass} ${
                isMinimalist
                  ? 'border-slate-300 bg-white px-3 py-1.5'
                  : isPolyaCompact || isExpandedWriting
                    ? 'border-slate-200 bg-slate-50/60 px-2.5 py-1'
                    : 'border-slate-200 bg-slate-50 px-3 py-1.5'
              }`}
            >
              <span className="inline-flex items-center gap-1 font-semibold text-slate-900">
                {hasIcons && <HelpCircle className="h-3 w-3 shrink-0 text-teal-700" />}
                <span>Instruccions per a l’alumnat: </span>
              </span>
              {cleanStudentInstructions}
            </div>
          )}

          {/* Simplified Concept Introduction */}
          {cleanConceptIntroText && (
            <section
              className={`rounded-lg border shrink-0 text-slate-700 ${typo.fontClass} ${typo.bodyClass} ${
                isMinimalist
                  ? 'border-slate-300 bg-white px-3 py-1.5'
                  : isPolyaCompact || isExpandedWriting
                    ? 'border-sky-200 bg-sky-50/40 px-2.5 py-1.5'
                    : 'border-sky-200 bg-sky-50/60 px-3 py-2'
              }`}
            >
              <div
                className={`flex items-center gap-1.5 font-semibold ${
                  isMinimalist ? 'text-slate-900' : 'text-sky-900'
                }`}
              >
                {hasIcons && <BookOpen className="h-3.5 w-3.5 shrink-0 text-sky-700" />}
                <span>{cleanConceptIntroTitle || 'Concepte clau abans de començar'}</span>
              </div>
              <p className="mt-0.5 whitespace-pre-line text-slate-700">{cleanConceptIntroText}</p>
            </section>
          )}

          {/* Statement */}
          <section
            className={`rounded-xl border shrink-0 ${
              isMinimalist
                ? 'border-slate-400 bg-white px-3 py-2'
                : isPolyaCompact || isExpandedWriting
                  ? 'border-teal-200 bg-teal-50/35 px-3 py-2'
                  : 'border-teal-200 bg-teal-50/50 px-3.5 py-2.5'
            }`}
          >
            <div
              className={`flex items-center justify-between gap-2 text-[10.5px] font-semibold ${
                isMinimalist ? 'text-slate-700' : 'text-teal-800'
              }`}
            >
              <span className="flex items-center gap-1.5">
                {hasIcons && <FileText className="h-3.5 w-3.5 shrink-0 text-teal-700" />}
                <span>Enunciat del repte</span>
              </span>
              {options.easyReadingHighlight && (
                <span className="text-[10px] font-medium text-amber-800">
                  Lectura fàcil · Dades i pregunta destacades
                </span>
              )}
            </div>
            <p
              className={`mt-0.5 text-slate-900 ${typo.fontClass} ${
                isPolyaCompact ? 'text-[13.5px] leading-snug' : typo.statementClass
              }`}
            >
              {renderEasyReadingStatement(
                challenge.statement,
                options.easyReadingHighlight,
                isMinimalist ? 'minimalist' : 'light',
              )}
            </p>
          </section>

          {/* Visual Diagram (automatically compact in Pólya layout to preserve solving space) */}
          {options.showDiagram && challenge.diagram.type !== 'none' && (
            <div className="shrink-0">
              <ChallengeDiagram diagram={challenge.diagram} compact={isExpandedWriting || isPolyaCompact} />
            </div>
          )}

          {/* Suggested Concrete Manipulatives */}
          {options.showManipulatives &&
            challenge.manipulatives &&
            challenge.manipulatives.length > 0 && (
              <div
                className={`flex flex-wrap items-center gap-x-2 gap-y-0.5 rounded-lg border shrink-0 ${typo.fontClass} ${typo.bodyClass} ${
                  isMinimalist
                    ? 'border-slate-300 bg-white px-2.5 py-1 text-slate-700'
                    : 'border-slate-200 bg-slate-50/70 px-2.5 py-1 text-slate-700'
                }`}
              >
                <span className="inline-flex items-center gap-1 font-semibold text-slate-900">
                  {hasIcons && <Blocks className="h-3 w-3 shrink-0 text-teal-700" />}
                  <span>Materials suggerits:</span>
                </span>
                <span>{challenge.manipulatives.join(' · ')}</span>
              </div>
            )}

          {/* Guiding Questions & Hint (streamlined in Pólya layout) */}
          {(options.showGuidingQuestions || options.showHint) && (
            <div
              className={`grid grid-cols-1 gap-1.5 sm:grid-cols-2 shrink-0 ${typo.fontClass} ${
                isPolyaCompact ? 'text-[10.5px] leading-snug' : typo.bodyClass
              }`}
            >
              {options.showGuidingQuestions &&
                challenge.startingQuestions.some((q) => q.trim()) && (
                <div
                  className={`rounded-lg border ${
                    isMinimalist
                      ? 'border-slate-300 bg-white px-2.5 py-1.5'
                      : isPolyaCompact || isExpandedWriting
                        ? 'border-slate-200 bg-slate-50/55 px-2.5 py-1.5'
                        : 'border-slate-200 bg-slate-50/70 px-3 py-2'
                  }`}
                >
                  <div className="flex items-center gap-1 font-semibold text-slate-800">
                    {hasIcons && <Target className="h-3 w-3 shrink-0 text-teal-700" />}
                    <span>Per començar a pensar</span>
                  </div>
                  <ul className="mt-0.5 list-disc space-y-0.5 pl-4 text-slate-600">
                    {challenge.startingQuestions
                      .filter((q) => q.trim())
                      .slice(0, isExpandedWriting ? 1 : isPolyaCompact ? 2 : undefined)
                      .map((q, qIdx) => (
                        <li key={qIdx}>{q}</li>
                      ))}
                  </ul>
                  {challenge.lowThresholdEntry?.trim() && !isExpandedWriting && !isPolyaCompact && (
                    <p className="mt-1 border-t border-slate-200/80 pt-1 text-slate-700">
                      <span className="font-semibold text-teal-800">Porta baixa:</span>{' '}
                      {challenge.lowThresholdEntry}
                    </p>
                  )}
                </div>
              )}
              {options.showHint && (challenge.hint || (options.showHintLevel2 && challenge.hintLevel2?.trim())) && (
                <div
                  className={`rounded-lg border ${
                    isMinimalist
                      ? 'border-slate-300 bg-white px-2.5 py-1.5'
                      : isPolyaCompact || isExpandedWriting
                        ? 'border-orange-200 bg-orange-50/40 px-2.5 py-1.5'
                        : 'border-orange-200 bg-orange-50/60 px-3 py-2'
                  }`}
                >
                  <div
                    className={`flex items-center gap-1 font-semibold ${
                      isMinimalist ? 'text-slate-800' : 'text-orange-800'
                    }`}
                  >
                    {hasIcons && <Lightbulb className="h-3 w-3 shrink-0 text-orange-600" />}
                    <span>
                      {options.showHintLevel2 && challenge.hintLevel2?.trim()
                        ? 'Pistes esglaonades'
                        : 'Pista d’estratègia'}
                    </span>
                  </div>
                  {options.showHintLevel2 && challenge.hintLevel2?.trim() ? (
                    <div className="mt-0.5 space-y-0.5 text-slate-700">
                      {challenge.hint && (
                        <p>
                          <strong className="font-semibold text-orange-900">1a:</strong>{' '}
                          {challenge.hint}
                        </p>
                      )}
                      <p>
                        <strong className="font-semibold text-orange-900">2a:</strong>{' '}
                        {challenge.hintLevel2}
                      </p>
                    </div>
                  ) : (
                    <p className="mt-0.5 text-slate-700">{challenge.hint}</p>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Student Problem Solving Workspace (optimized Pólya structure with generous Step 3 solving area) */}
          {options.showPolyaSteps ? (
            <section className={`flex flex-1 min-h-0 flex-col gap-1.5 ${typo.fontClass}`}>
              {/* Steps 1 & 2: Compact 2-column planning strip */}
              <div className="grid grid-cols-2 gap-2 shrink-0">
                <div
                  className={`rounded-lg border px-2.5 py-1.5 ${
                    isMinimalist
                      ? 'border-slate-300 bg-white'
                      : 'border-teal-200/80 bg-white'
                  }`}
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-1">
                    <div
                      className={`flex items-center gap-1 font-bold text-[11px] ${
                        isMinimalist ? 'text-slate-900' : 'text-teal-800'
                      }`}
                    >
                      {hasIcons && <Search className="h-3 w-3 shrink-0 text-teal-700" />}
                      <span>1. Comprenem</span>
                    </div>
                    <span className="text-[9.5px] text-slate-500">Dades i pregunta</span>
                  </div>
                  <div className="mt-1 worksheet-lined h-[14mm]" />
                </div>

                <div
                  className={`rounded-lg border px-2.5 py-1.5 ${
                    isMinimalist
                      ? 'border-slate-300 bg-white'
                      : 'border-orange-200/80 bg-white'
                  }`}
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-1">
                    <div
                      className={`flex items-center gap-1 font-bold text-[11px] ${
                        isMinimalist ? 'text-slate-900' : 'text-orange-700'
                      }`}
                    >
                      {hasIcons && <Compass className="h-3 w-3 shrink-0 text-orange-600" />}
                      <span>2. Planifiquem</span>
                    </div>
                    <span className="text-[9.5px] text-slate-500">Estratègia i pla</span>
                  </div>
                  <div className="mt-1 worksheet-lined h-[14mm]" />
                </div>
              </div>

              {/* Step 3: HERO Solving Workspace — expands to fill the majority of the A4 sheet */}
              <div className="flex flex-1 min-h-[76mm] flex-col rounded-lg border border-slate-300 bg-white p-2">
                <div className="flex items-center justify-between gap-2 shrink-0">
                  <div className="flex items-center gap-1.5 font-bold text-[11.5px] text-slate-900">
                    {hasIcons && <PenTool className="h-3.5 w-3.5 shrink-0 text-teal-700" />}
                    <span>3. Resolem</span>
                  </div>
                  <span className="text-[10px] text-slate-500">
                    Dibuix, esquema, taula, operacions i proves
                  </span>
                </div>
                <div className={`mt-1.5 flex-1 rounded border border-slate-200 ${gridClass}`} />
              </div>

              {/* Step 4: Compact Verification + Prominent Final Answer */}
              <div className="grid grid-cols-12 gap-2 items-stretch shrink-0">
                <div className="col-span-7 flex flex-col justify-between rounded-lg border border-slate-300 bg-white px-2.5 py-1.5">
                  <div className="flex flex-wrap items-baseline justify-between gap-1">
                    <div className="flex items-center gap-1 font-bold text-[11px] text-slate-900">
                      {hasIcons && <CheckCircle2 className="h-3 w-3 shrink-0 text-teal-700" />}
                      <span>4. Comprovem</span>
                    </div>
                    <span className="text-[9.5px] text-slate-500">
                      Té sentit? Com ho sé?
                    </span>
                  </div>
                  <div className="mt-1 worksheet-lined h-[11mm]" />
                </div>

                <div
                  className={`col-span-5 flex flex-col justify-between rounded-lg border px-2.5 py-1.5 ${
                    isMinimalist
                      ? 'border-slate-400 bg-white'
                      : 'border-teal-300 bg-teal-50/45'
                  }`}
                >
                  <div className="flex items-center gap-1 text-[11px] font-bold text-teal-950">
                    {hasIcons && <Award className="h-3.5 w-3.5 shrink-0 text-teal-700" />}
                    <span>Resposta final</span>
                  </div>
                  <div className="mt-3 mb-0.5 border-b border-slate-400" />
                </div>
              </div>

              {/* High Ceiling Extension (compact 1-line strip when enabled) */}
              {options.showHighCeiling && challenge.highCeilingExtension?.trim() && (
                <div
                  className={`rounded-lg border shrink-0 px-2.5 py-1 text-[10px] leading-snug ${
                    isMinimalist
                      ? 'border-slate-300 bg-white text-slate-800'
                      : 'border-amber-200 bg-amber-50/45 text-slate-800'
                  }`}
                >
                  <span className="inline-flex items-center gap-1 font-bold text-amber-900">
                    {hasIcons && <Sparkles className="h-3 w-3 shrink-0 text-amber-600" />}
                    <span>Sostre alt · I si...?</span>
                  </span>{' '}
                  <span>{challenge.highCeilingExtension}</span>
                </div>
              )}

              {/* Metacognitive Self-Assessment (sleek 1-line strip) */}
              {options.showMetacognition && !isExpandedWriting && (
                <div
                  className={`flex flex-wrap items-center justify-between gap-x-3 gap-y-0.5 rounded-lg border shrink-0 px-2.5 py-1 text-[9.5px] text-slate-700 ${
                    isMinimalist ? 'border-slate-300 bg-white' : 'border-slate-200 bg-slate-50/60'
                  }`}
                >
                  <span className="font-semibold text-slate-900">Autoavaluació:</span>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5">
                    <span>[ ] He comprovat el resultat</span>
                    <span>[ ] Ho sabria explicar</span>
                    <span>[ ] Fàcil · Repte · Difícil</span>
                  </div>
                </div>
              )}
            </section>
          ) : (
            <section
              className={`flex flex-1 flex-col rounded-lg border border-slate-300 p-3 ${typo.fontClass} ${
                isExpandedWriting ? 'min-h-[75mm]' : 'min-h-[40mm]'
              }`}
            >
              <div className={`flex items-center gap-1.5 font-bold text-slate-900 shrink-0 ${typo.polyaHeadingClass}`}>
                {hasIcons && <PenTool className="h-3.5 w-3.5 shrink-0 text-teal-700" />}
                <span>Espai de resolució i justificació</span>
              </div>
              <div className={`mt-2 flex-1 rounded border border-slate-200 ${gridClass}`} />
              <div className="mt-2.5 flex items-end gap-2 shrink-0">
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-800 shrink-0">
                  {hasIcons && <Award className="h-3.5 w-3.5 shrink-0 text-teal-700" />}
                  <span>Resposta final:</span>
                </span>
                <div className="h-5 flex-1 border-b border-slate-400" />
              </div>
              {options.showHighCeiling && challenge.highCeilingExtension?.trim() && (
                <div className={`mt-2 rounded border border-amber-200 bg-amber-50/40 px-2.5 py-1 text-slate-800 shrink-0 ${typo.bodyClass}`}>
                  <strong className="text-amber-900">Sostre alt:</strong>{' '}
                  {challenge.highCeilingExtension}
                </div>
              )}
            </section>
          )}
        </div>

        <footer className="flex items-center justify-between border-t border-slate-200 pt-1 text-[9.5px] text-slate-500 shrink-0">
          <span>
            Laboratori de Problemes · Primària · {getCycleInfo(getCycleForLevel(challenge.level)).name}
          </span>
          <span>Pensar, provar, revisar i explicar</span>
        </footer>
      </article>
    );
  };

  const renderCompactPairs = () => {
    const pairs: Challenge[][] = [];
    for (let i = 0; i < challenges.length; i += 2) {
      pairs.push(challenges.slice(i, i + 2));
    }

    return pairs.map((pair, pageIdx) => {
      const hasNext =
        pageIdx < pairs.length - 1 || hasScaffoldingPages || options.includeTeacherSolution;
      const pageTypo = getEffectiveWorksheetTypography(
        pair[0].level,
        options.fontFamily ?? 'auto',
        options.fontSize ?? 'auto',
        isExpandedWriting,
      );
      return (
        <article
          key={`pair-${pageIdx}`}
          className={`a4-sheet mx-auto flex flex-col justify-between ${
            isExpandedWriting ? 'gap-1.5' : 'gap-2'
          } rounded-xl border border-slate-200 p-[10mm] shadow-sm print:rounded-none print:border-0 print:p-0 print:shadow-none ${
            hasNext ? 'print-page-break' : ''
          }`}
        >
          <header
            className={`flex flex-wrap items-center justify-between gap-2 border-b pb-1.5 shrink-0 ${
              isMinimalist ? 'border-slate-300' : 'border-slate-200'
            }`}
          >
            <div className="flex flex-wrap items-center gap-2 text-xs">
              {cleanSchoolLogo && (
                <img
                  src={cleanSchoolLogo}
                  alt={cleanSchoolName || 'Logo de l’escola'}
                  className="h-7 max-w-[24mm] shrink-0 object-contain"
                />
              )}
              {hasIcons && !cleanSchoolLogo && <Compass className="h-3.5 w-3.5 shrink-0 text-teal-700" />}
              <span className={`font-semibold ${isMinimalist ? 'text-slate-900' : 'text-teal-800'}`}>
                {options.eventLabel}
              </span>
              {cleanSchoolName && (
                <>
                  <span className="text-slate-400" aria-hidden="true">·</span>
                  <span className="font-semibold text-slate-800">{cleanSchoolName}</span>
                </>
              )}
              {cleanActivityDate && (
                <>
                  <span className="text-slate-400" aria-hidden="true">·</span>
                  <span className="text-slate-600">{cleanActivityDate}</span>
                </>
              )}
            </div>
            {options.showHeaderFields ? (
              <div className={`flex items-center gap-4 text-xs text-slate-600 ${pageTypo.fontClass}`}>
                <span>Nom: ____________________</span>
                <span>Curs: ________</span>
              </div>
            ) : (
              <span className="font-mono text-xs text-slate-500">Pàgina {pageIdx + 1}</span>
            )}
          </header>

          {cleanStudentInstructions && (
            <div
              className={`rounded-md border px-2.5 py-1 text-slate-700 shrink-0 ${pageTypo.fontClass} ${pageTypo.compactBodyClass} ${
                isMinimalist ? 'border-slate-300 bg-white' : 'border-slate-200 bg-slate-50'
              }`}
            >
              <span className="font-semibold text-slate-900">Instruccions: </span>
              {cleanStudentInstructions}
            </div>
          )}

          {pageIdx === 0 && cleanConceptIntroText && (
            <section
              className={`rounded-md border px-2.5 py-1.5 text-slate-700 shrink-0 ${pageTypo.fontClass} ${pageTypo.compactBodyClass} ${
                isMinimalist ? 'border-slate-300 bg-white' : 'border-sky-200 bg-sky-50/50'
              }`}
            >
              <div className="flex items-center gap-1 font-semibold text-slate-900">
                {hasIcons && <BookOpen className="h-3 w-3 shrink-0 text-sky-700" />}
                <span>{cleanConceptIntroTitle || 'Concepte clau'}:</span>
              </div>
              <p className="mt-0.5 whitespace-pre-line">{cleanConceptIntroText}</p>
            </section>
          )}

          <div className="grid flex-1 min-h-0 grid-rows-2 divide-y divide-slate-300">
            {pair.map((ch) => {
              const strategy = getStrategy(ch.strategyId);
              const topic = getTopic(ch.topicId);
              const isCleanEarlyPrimary = isEarlyPrimaryCleanModeActive(ch.level, options);
              const typo = getEffectiveWorksheetTypography(
                ch.level,
                options.fontFamily ?? 'auto',
                options.fontSize ?? 'auto',
                isExpandedWriting,
              );
              return (
                <section
                  key={ch.id}
                  className={`flex min-h-0 flex-col justify-between py-2 first:pt-1 last:pb-1 ${
                    isExpandedWriting ? 'gap-1' : 'gap-1.5'
                  } print-avoid-break`}
                >
                  <div className={`${isExpandedWriting ? 'space-y-1' : 'space-y-1.5'} shrink-0`}>
                    <div className="flex items-baseline justify-between gap-2">
                      <div
                        className={`flex items-center gap-1 text-[11px] font-bold ${
                          isMinimalist ? 'text-slate-800' : 'text-teal-800'
                        }`}
                      >
                        {hasIcons && <Compass className="h-3 w-3 shrink-0 text-teal-700" />}
                        <span>
                          {isCleanEarlyPrimary
                            ? ch.level
                            : `Estratègia · ${strategy.name}`}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {isCleanEarlyPrimary
                          ? topic.shortName
                          : `${topic.shortName} · ${ch.level}${
                              ch.difficulty && options.showDifficultyBadge !== false
                                ? ` · Nivell ${ch.difficulty}/5`
                                : ''
                            }`}
                      </div>
                    </div>

                    <h3
                      className={`font-display font-bold leading-tight text-slate-900 ${typo.fontClass} ${typo.compactTitleClass}`}
                    >
                      {ch.title}
                    </h3>

                    <div
                      className={`rounded-lg border text-slate-900 ${typo.fontClass} ${typo.compactStatementClass} ${
                        isMinimalist
                          ? 'border-slate-300 bg-white px-3 py-2'
                          : isExpandedWriting
                            ? 'border-slate-200 bg-slate-50/60 px-2.5 py-1.5'
                            : 'border-teal-200/80 bg-teal-50/35 px-3 py-2'
                      }`}
                    >
                      {renderEasyReadingStatement(
                        ch.statement,
                        options.easyReadingHighlight,
                        isMinimalist ? 'minimalist' : 'light',
                      )}
                    </div>

                    {options.showDiagram && ch.diagram.type !== 'none' && (
                      <ChallengeDiagram diagram={ch.diagram} compact />
                    )}

                    {!isCleanEarlyPrimary &&
                      options.showHint &&
                      (ch.hint || (options.showHintLevel2 && ch.hintLevel2?.trim())) && (
                        <div className={`space-y-0.5 text-slate-700 ${typo.fontClass} ${typo.compactBodyClass}`}>
                          {ch.hint && (
                            <p className="flex items-start gap-1">
                              {hasIcons && (
                                <Lightbulb className="mt-0.5 h-3 w-3 shrink-0 text-orange-600" />
                              )}
                              <span>
                                <span
                                  className={`font-semibold ${
                                    isMinimalist ? 'text-slate-900' : 'text-teal-800'
                                  }`}
                                >
                                  {options.showHintLevel2 && ch.hintLevel2?.trim()
                                    ? 'Pista 1 (orientació) · '
                                    : 'Pista d’estratègia · '}
                                </span>
                                {ch.hint}
                              </span>
                            </p>
                          )}
                          {options.showHintLevel2 && ch.hintLevel2?.trim() && (
                            <p className="flex items-start gap-1 pl-4">
                              <span>
                                <span
                                  className={`font-semibold ${
                                    isMinimalist ? 'text-slate-900' : 'text-orange-800'
                                  }`}
                                >
                                  Pista 2 (quasi resolutiva) ·{' '}
                                </span>
                                {ch.hintLevel2}
                              </span>
                            </p>
                          )}
                        </div>
                      )}
                    {options.showManipulatives &&
                      ch.manipulatives &&
                      ch.manipulatives.length > 0 && (
                        <p className={`text-slate-600 ${typo.fontClass} ${typo.compactBodyClass}`}>
                          <span className="font-semibold text-slate-800">Materials:</span>{' '}
                          {ch.manipulatives.join(' · ')}
                        </p>
                      )}

                    {!isCleanEarlyPrimary &&
                      options.showHighCeiling &&
                      ch.highCeilingExtension?.trim() && (
                        <p className={`text-slate-700 ${typo.fontClass} ${typo.compactBodyClass}`}>
                          <span className="font-semibold text-amber-900">Sostre alt · I si...? </span>
                          {ch.highCeilingExtension}
                        </p>
                      )}
                  </div>

                  <div
                    className={`flex flex-1 flex-col pt-0.5 ${
                      isCleanEarlyPrimary
                        ? 'min-h-[30mm]'
                        : isExpandedWriting
                          ? 'min-h-[26mm]'
                          : 'min-h-[16mm]'
                    }`}
                  >
                    <div className={`flex items-center justify-between gap-2 text-[10.5px] font-semibold text-slate-600 shrink-0 ${typo.fontClass}`}>
                      <span className="inline-flex items-center gap-1">
                        {hasIcons && <PenTool className="h-3 w-3 shrink-0 text-teal-700" />}
                        <span>
                          {isCleanEarlyPrimary
                            ? 'El meu dibuix i càlculs:'
                            : 'Resolució i resposta:'}
                        </span>
                      </span>
                      {!isCleanEarlyPrimary && options.showMetacognition && (
                        <span className="text-[9.5px] font-normal text-slate-500">
                          [ ] Comprovat · [ ] Ho puc explicar
                        </span>
                      )}
                    </div>
                    <div
                      className={`mt-1 flex-1 rounded border border-slate-200 ${
                        isCleanEarlyPrimary ? earlyPrimaryGridClass : gridClass
                      }`}
                    />
                    {isCleanEarlyPrimary && (
                      <div className={`mt-1.5 flex items-end gap-2 shrink-0 text-xs ${typo.fontClass}`}>
                        <span className="font-bold text-slate-800 shrink-0">Resposta:</span>
                        <div className="h-4 flex-1 border-b border-slate-400" />
                      </div>
                    )}
                  </div>
                </section>
              );
            })}
          </div>

          <footer className="flex items-center justify-between border-t border-slate-200 pt-1.5 text-[10px] text-slate-500 shrink-0">
            <span>Laboratori de Problemes · Primària · Matemàtiques amb sentit</span>
            <span>Format dossier d’aula</span>
          </footer>
        </article>
      );
    });
  };

  const renderStationPosters = () => {
    return challenges.map((challenge, idx) => {
      const strategy = getStrategy(challenge.strategyId);
      const curriculumProcess = getProcessById(strategy.processId);
      const topic = getTopic(challenge.topicId);
      const hasNext =
        idx < challenges.length - 1 || hasScaffoldingPages || options.includeTeacherSolution;
      const typo = getEffectiveWorksheetTypography(
        challenge.level,
        options.fontFamily ?? 'auto',
        options.fontSize ?? 'auto',
        isExpandedWriting,
      );

      return (
        <article
          key={challenge.id}
          className={`a4-sheet mx-auto flex flex-col justify-between gap-3 rounded-xl border border-slate-200 p-[10mm] shadow-sm print:rounded-none print:border-0 print:p-0 print:shadow-none ${
            hasNext ? 'print-page-break' : ''
          }`}
        >
          <div className="flex flex-1 min-h-0 flex-col gap-3">
            <header
              className={`rounded-2xl px-5 py-3.5 shrink-0 ${
                isMinimalist
                  ? 'border-2 border-slate-900 bg-white text-slate-900'
                  : 'bg-slate-900 text-white'
              }`}
            >
              <div className="flex items-start gap-3.5">
                {cleanSchoolLogo && (
                  <img
                    src={cleanSchoolLogo}
                    alt={cleanSchoolName || 'Logo de l’escola'}
                    className={`mt-0.5 h-11 max-w-[30mm] shrink-0 object-contain ${
                      isMinimalist ? '' : 'rounded-md bg-white/95 p-1'
                    }`}
                  />
                )}
                <div className="min-w-0 flex-1">
                  <div
                    className={`flex flex-wrap items-center justify-between gap-2 text-xs ${
                      isMinimalist ? 'font-semibold text-slate-600' : 'text-teal-300'
                    }`}
                  >
                    <span className="inline-flex items-center gap-1.5">
                      {hasIcons && <Compass className="h-3.5 w-3.5 shrink-0 text-teal-300" />}
                      <span>
                        {options.eventLabel}
                        {cleanSchoolName ? ` · ${cleanSchoolName}` : ''}
                      </span>
                    </span>
                    <span>
                      {curriculumProcess.name}
                      {cleanActivityDate ? ` · ${cleanActivityDate}` : ''}
                    </span>
                  </div>
                  <h2
                    className={`mt-1 font-display font-bold tracking-tight ${typo.fontClass} ${typo.posterTitleClass} ${
                      isMinimalist ? 'text-slate-900' : 'text-white'
                    }`}
                  >
                    {challenge.title}
                  </h2>
                  <div
                    className={`mt-1 flex flex-wrap items-center gap-2 text-xs ${
                      isMinimalist ? 'text-slate-600' : 'text-slate-300'
                    }`}
                  >
                    <span>Estratègia recomanada: {strategy.name} ({strategy.verb})</span>
                    <span aria-hidden="true">·</span>
                    <span>Contingut: {topic.name}</span>
                    <span aria-hidden="true">·</span>
                    <span>{challenge.level}</span>
                  </div>
                </div>
              </div>
            </header>

            {cleanStudentInstructions && (
              <div
                className={`rounded-xl border px-4 py-2 text-slate-700 shrink-0 ${typo.fontClass} ${typo.bodyClass} ${
                  isMinimalist ? 'border-slate-300 bg-white' : 'border-slate-200 bg-slate-50'
                }`}
              >
                <span className="font-bold text-slate-900">Instruccions per a l’alumnat: </span>
                {cleanStudentInstructions}
              </div>
            )}

            {cleanConceptIntroText && (
              <section
                className={`rounded-xl border px-4 py-2.5 text-slate-700 shrink-0 ${typo.fontClass} ${typo.bodyClass} ${
                  isMinimalist ? 'border-slate-300 bg-white' : 'border-sky-200 bg-sky-50/55'
                }`}
              >
                <div className="flex items-center gap-1.5 font-bold text-slate-900">
                  {hasIcons && <BookOpen className="h-3.5 w-3.5 shrink-0 text-sky-700" />}
                  <span>{cleanConceptIntroTitle || 'Concepte clau abans de començar'}</span>
                </div>
                <p className="mt-1 whitespace-pre-line">{cleanConceptIntroText}</p>
              </section>
            )}

            <section
              className={`rounded-2xl p-4 shrink-0 ${
                isMinimalist
                  ? 'border border-slate-400 bg-white'
                  : 'border-2 border-teal-600/30 bg-teal-50/40'
              }`}
            >
              {hasIcons && (
                <div className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-teal-800">
                  <FileText className="h-4 w-4 shrink-0" />
                  <span>Enunciat del repte</span>
                </div>
              )}
              <p className={`font-medium text-slate-900 ${typo.fontClass} ${typo.posterStatementClass}`}>
                {renderEasyReadingStatement(
                  challenge.statement,
                  options.easyReadingHighlight,
                  isMinimalist ? 'minimalist' : 'light',
                )}
              </p>
            </section>

            {options.showDiagram && challenge.diagram.type !== 'none' && (
              <div className="shrink-0">
                <ChallengeDiagram diagram={challenge.diagram} compact={isExpandedWriting} />
              </div>
            )}

            <div className={`grid grid-cols-1 gap-3 sm:grid-cols-2 shrink-0 ${typo.fontClass}`}>
              {options.showHint && (challenge.hint || (options.showHintLevel2 && challenge.hintLevel2?.trim())) && (
                <div
                  className={`rounded-xl border p-3 ${
                    isMinimalist
                      ? 'border-slate-300 bg-white'
                      : 'border-orange-200 bg-orange-50/60'
                  }`}
                >
                  <div
                    className={`flex items-center gap-1.5 text-xs font-bold ${
                      isMinimalist ? 'text-slate-900' : 'text-orange-800'
                    }`}
                  >
                    {hasIcons && <Lightbulb className="h-3.5 w-3.5 shrink-0 text-orange-600" />}
                    <span>
                      {options.showHintLevel2 && challenge.hintLevel2?.trim()
                        ? `Pistes esglaonades · ${strategy.name}`
                        : `Pista d’estratègia · ${strategy.name}`}
                    </span>
                  </div>
                  {options.showHintLevel2 && challenge.hintLevel2?.trim() ? (
                    <div className={`mt-1 space-y-1.5 text-slate-800 ${typo.bodyClass}`}>
                      {challenge.hint && (
                        <p>
                          <strong className="font-bold">1a (orientació):</strong> {challenge.hint}
                        </p>
                      )}
                      <p>
                        <strong className="font-bold">2a (quasi resolutiva):</strong>{' '}
                        {challenge.hintLevel2}
                      </p>
                    </div>
                  ) : (
                    <p className={`mt-1 text-slate-800 ${typo.bodyClass}`}>{challenge.hint}</p>
                  )}
                </div>
              )}
              {options.showGuidingQuestions &&
                challenge.startingQuestions.some((q) => q.trim()) && (
                <div
                  className={`rounded-xl border p-3 ${
                    isMinimalist ? 'border-slate-300 bg-white' : 'border-slate-200 bg-slate-50'
                  }`}
                >
                  <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
                    {hasIcons && <Target className="h-3.5 w-3.5 shrink-0 text-teal-700" />}
                    <span>Preguntes per començar</span>
                  </div>
                  <ul className={`mt-1.5 list-disc space-y-1 pl-4 text-slate-700 ${typo.bodyClass}`}>
                    {challenge.startingQuestions
                      .filter((q) => q.trim())
                      .map((q, i) => (
                        <li key={i}>{q}</li>
                      ))}
                  </ul>
                </div>
              )}
            </div>

            {options.showManipulatives &&
              challenge.manipulatives &&
              challenge.manipulatives.length > 0 && (
                <div className={`rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-slate-700 shrink-0 ${typo.fontClass} ${typo.bodyClass}`}>
                  <span className="font-bold text-slate-900">Materials suggerits a l’estació: </span>
                  {challenge.manipulatives.join(' · ')}
                </div>
              )}

            {options.showHighCeiling && challenge.highCeilingExtension?.trim() && (
              <div className={`rounded-xl border border-amber-200 bg-amber-50/50 px-3.5 py-2 text-slate-800 shrink-0 ${typo.fontClass} ${typo.bodyClass}`}>
                <span className="font-bold text-amber-900">Sostre alt · Vols anar més enllà? </span>
                {challenge.highCeilingExtension}
              </div>
            )}

            {isExpandedWriting && (
              <div className="flex flex-1 min-h-[36mm] flex-col rounded-xl border border-slate-300 p-3">
                <div className="text-xs font-bold text-slate-900 shrink-0">
                  Espai d’anotacions i càlculs de l’estació
                </div>
                <div className={`mt-1.5 flex-1 rounded border border-slate-200 ${gridClass}`} />
              </div>
            )}
          </div>

          <section className="space-y-3 shrink-0">
            <div className="grid grid-cols-5 gap-2">
              {[
                {n: '1. Comprenem', d: 'Què ens demanen i quines dades tenim?'},
                {n: '2. Planifiquem', d: 'Quina estratègia podem utilitzar?'},
                {n: '3. Fem el pla', d: 'Dibuix, taula o operacions.'},
                {n: '4. Comprovem', d: 'El resultat té sentit?'},
                {n: '5. Reflexionem', d: 'Hi ha un altre camí?'},
              ].map((step) => (
                <div
                  key={step.n}
                  className={`rounded-lg border p-2.5 ${
                    isMinimalist
                      ? 'border-slate-300 bg-white'
                      : 'border-slate-200 bg-slate-50'
                  }`}
                >
                  <div className="text-[11px] font-bold text-slate-900">{step.n}</div>
                  <div className="mt-0.5 text-[10px] leading-snug text-slate-600">{step.d}</div>
                </div>
              ))}
            </div>
            <footer className="flex items-center justify-between border-t border-slate-200 pt-2 text-[11px] text-slate-500">
              <span>Targeta d’estació · Laboratori de Problemes · Primària</span>
              <span>L’important no és córrer: és raonar i explicar</span>
            </footer>
          </section>
        </article>
      );
    });
  };

  const renderTeacherSolutions = () => {
    if (!options.includeTeacherSolution && !options.teacherSolutionOnly) return null;

    const showConversationGuide = options.includeTeacherConversationGuide !== false;

    return (
      <>
        {/* Apartat 1 Docent: Solucionari modelat */}
        <article
          className={`a4-sheet-auto mx-auto flex flex-col justify-between rounded-xl border border-slate-200 p-[10mm] shadow-sm print:rounded-none print:border-0 print:p-0 print:shadow-none ${
            showConversationGuide ? 'print-page-break' : ''
          }`}
        >
          <div className="space-y-3">
            <header className="flex items-start gap-3 border-b border-slate-200 pb-2.5">
              {cleanSchoolLogo && (
                <img
                  src={cleanSchoolLogo}
                  alt={cleanSchoolName || 'Logo de l’escola'}
                  className="mt-0.5 h-9 max-w-[26mm] shrink-0 object-contain"
                />
              )}
              <div className="min-w-0 flex-1">
                <div
                  className={`flex flex-wrap items-center justify-between gap-2 text-xs font-semibold ${
                    isMinimalist ? 'text-slate-700' : 'text-orange-700'
                  }`}
                >
                  <span className="inline-flex items-center gap-1.5">
                    {hasIcons && <ClipboardCheck className="h-4 w-4 shrink-0 text-orange-600" />}
                    <span>
                      Document per al professorat · Apartat 1 · Solucionari modelat
                      {cleanSchoolName ? ` · ${cleanSchoolName}` : ''}
                    </span>
                  </span>
                  {cleanActivityDate && <span className="text-slate-600">{cleanActivityDate}</span>}
                </div>
                <h2 className="mt-0.5 font-display text-xl font-bold text-slate-900">
                  Solucions i camins de resolució ({challenges.length}{' '}
                  {challenges.length === 1 ? 'repte' : 'reptes'})
                </h2>
              </div>
            </header>

            <div className="divide-y divide-slate-200">
              {challenges.map((ch, idx) => {
                const strategy = getStrategy(ch.strategyId);
                const curriculumProcess = getProcessById(strategy.processId);
                const topic = getTopic(ch.topicId);

                return (
                  <section
                    key={ch.id}
                    className={`${
                      isExpandedWriting ? 'py-3.5 space-y-2' : 'py-3 space-y-2'
                    } print-avoid-break`}
                  >
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <h3 className="font-display text-base font-bold text-slate-900">
                        {idx + 1}. {ch.title}
                      </h3>
                      <span className="text-xs text-slate-500">
                        {curriculumProcess.code} · {strategy.name} · {topic.shortName} · {ch.level}
                      </span>
                    </div>
                    <ol className="list-decimal space-y-1 pl-5 text-xs leading-relaxed text-slate-700">
                      {ch.solutionSteps
                        .filter((step) => step.trim())
                        .map((step, sIdx) => (
                          <li key={sIdx}>{step}</li>
                        ))}
                    </ol>
                    <div
                      className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold ${
                        isMinimalist
                          ? 'border border-slate-300 bg-white text-slate-900'
                          : 'bg-teal-50/70 text-teal-900'
                      }`}
                    >
                      {hasIcons && <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-teal-700" />}
                      <span>Resposta final: {ch.finalAnswer}</span>
                    </div>

                    {isExpandedWriting && (
                      <div className="pt-1">
                        <div className="text-[10px] font-medium text-slate-500">
                          Observacions docents:
                        </div>
                        <div className="mt-0.5 h-8 worksheet-lined" />
                      </div>
                    )}
                  </section>
                );
              })}
            </div>
          </div>

          <footer className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-2 text-[10px] text-slate-500">
            <span>Laboratori de Problemes · Primària · Solucionari modelat</span>
            {showConversationGuide && (
              <span className="font-medium text-slate-600">
                Continua a la pàgina següent: Guia del docent (conversa i pautes) →
              </span>
            )}
          </footer>
        </article>

        {/* Apartat 2 Docent: Guia del docent (conversa i pautes) en nova pàgina automàtica */}
        {showConversationGuide && (
          <article className="a4-sheet-auto mx-auto flex flex-col justify-between rounded-xl border border-slate-200 p-[10mm] shadow-sm print:rounded-none print:border-0 print:p-0 print:shadow-none">
            <div className="space-y-3.5">
              <header className="flex items-start gap-3 border-b-2 border-teal-700/80 pb-3">
                {cleanSchoolLogo && (
                  <img
                    src={cleanSchoolLogo}
                    alt={cleanSchoolName || 'Logo de l’escola'}
                    className="mt-0.5 h-9 max-w-[26mm] shrink-0 object-contain"
                  />
                )}
                <div className="min-w-0 flex-1">
                  <div
                    className={`flex flex-wrap items-center justify-between gap-2 text-xs font-semibold ${
                      isMinimalist ? 'text-slate-700' : 'text-teal-800'
                    }`}
                  >
                    <span className="inline-flex items-center gap-1.5">
                      {hasIcons && <MessageSquare className="h-4 w-4 shrink-0 text-teal-700" />}
                      <span>
                        Document per al professorat · Apartat 2 · Guia del docent
                        {cleanSchoolName ? ` · ${cleanSchoolName}` : ''}
                      </span>
                    </span>
                    {cleanActivityDate && <span className="text-slate-600">{cleanActivityDate}</span>}
                  </div>
                  <h2 className="mt-0.5 font-display text-xl font-bold text-slate-900">
                    Guia del docent: conversa matemàtica i pautes d’aula
                  </h2>
                  <p className="mt-0.5 text-[11px] text-slate-600">
                    Orientacions didàctiques a continuació del solucionari per anticipar estratègies, gestionar errors habituals i dinamitzar la posada en comú.
                  </p>
                </div>
              </header>

              <div className="divide-y divide-slate-200">
                {challenges.map((ch, idx) => {
                  const strategy = getStrategy(ch.strategyId);
                  const curriculumProcess = getProcessById(strategy.processId);
                  const topic = getTopic(ch.topicId);
                  const expectedApproaches = (ch.teacherGuide?.expectedApproaches ?? []).filter(
                    (a) => a.trim(),
                  );
                  const commonErrors = (ch.teacherGuide?.commonErrors ?? []).filter((e) =>
                    e.trim(),
                  );
                  const unblockingQuestions = (ch.teacherGuide?.unblockingQuestions ?? []).filter(
                    (q) => q.trim(),
                  );
                  const convincingPrompt = (ch.teacherGuide?.convincingPrompt ?? '').trim();

                  return (
                    <section key={ch.id} className="py-3.5 space-y-2.5 print-avoid-break">
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <h3 className="font-display text-base font-bold text-slate-900">
                          {idx + 1}. {ch.title}
                        </h3>
                        <span className="text-xs text-slate-500">
                          {curriculumProcess.code} · {strategy.name} · {topic.shortName} · {ch.level}
                        </span>
                      </div>

                      {(expectedApproaches.length > 0 || commonErrors.length > 0) && (
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 text-[11.5px] leading-snug text-slate-700">
                          {expectedApproaches.length > 0 && (
                            <div
                              className={`rounded-lg border p-2.5 ${
                                isMinimalist
                                  ? 'border-slate-300 bg-white'
                                  : 'border-slate-200 bg-slate-50/70'
                              }`}
                            >
                              <div className="font-semibold text-slate-900">
                                Camins i estratègies possibles
                              </div>
                              <ul className="mt-1 list-disc pl-4 space-y-0.5">
                                {expectedApproaches.map((a, i) => (
                                  <li key={i}>{a}</li>
                                ))}
                              </ul>
                            </div>
                          )}
                          {commonErrors.length > 0 && (
                            <div
                              className={`rounded-lg border p-2.5 ${
                                isMinimalist
                                  ? 'border-slate-300 bg-white'
                                  : 'border-orange-200/80 bg-orange-50/35'
                              }`}
                            >
                              <div className="font-semibold text-slate-900">
                                Errors habituals a anticipar
                              </div>
                              <ul className="mt-1 list-disc pl-4 space-y-0.5">
                                {commonErrors.map((e, i) => (
                                  <li key={i}>{e}</li>
                                ))}
                              </ul>
                            </div>
                          )}
                        </div>
                      )}

                      <div className="space-y-1.5 text-[11.5px] leading-snug text-slate-700">
                        <div>
                          <span className="font-semibold text-slate-900">
                            Preguntes de desbloqueig (sense donar la resposta):{' '}
                          </span>
                          <span>
                            {unblockingQuestions.length > 0
                              ? unblockingQuestions.join(' · ')
                              : strategy.keyQuestion}
                          </span>
                        </div>

                        {convincingPrompt && (
                          <div>
                            <span className="font-semibold text-teal-900">
                              Consigna per convèncer i justificar:{' '}
                            </span>
                            <span>{convincingPrompt}</span>
                          </div>
                        )}

                        {(ch.numberlessStatement?.trim() ||
                          ch.lowThresholdEntry?.trim() ||
                          ch.highCeilingExtension?.trim()) && (
                          <div className="space-y-1 border-t border-slate-200/80 pt-1.5 text-[11px]">
                            {ch.numberlessStatement?.trim() && (
                              <div>
                                <span className="font-semibold text-slate-900">
                                  Obertura de conversa Notice &amp; Wonder (sense nombres):{' '}
                                </span>
                                <span className="italic">«{ch.numberlessStatement}»</span>
                              </div>
                            )}
                            {ch.lowThresholdEntry?.trim() && (
                              <div>
                                <span className="font-semibold text-slate-900">
                                  Pauta de suport (Porta baixa):{' '}
                                </span>
                                <span>{ch.lowThresholdEntry}</span>
                              </div>
                            )}
                            {ch.highCeilingExtension?.trim() && (
                              <div>
                                <span className="font-semibold text-amber-900">
                                  Pauta d’ampliació (Sostre alt · «I si...?»):{' '}
                                </span>
                                <span>{ch.highCeilingExtension}</span>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    </section>
                  );
                })}
              </div>

              {/* Compact 5 Practices Classroom Conversation Checklist */}
              <div
                className={`rounded-lg border p-3 text-[10.5px] leading-snug text-slate-700 print-avoid-break ${
                  isMinimalist
                    ? 'border-slate-300 bg-white'
                    : 'border-teal-200/80 bg-teal-50/40'
                }`}
              >
                <div className="font-semibold text-teal-950">
                  Pauta ràpida de posada en comú (Les 5 pràctiques de conversa matemàtica)
                </div>
                <p className="mt-1">
                  <strong>1. Anticipar</strong> camins i errors ·{' '}
                  <strong>2. Monitorar</strong> observant com pensen sense resoldre-ho ·{' '}
                  <strong>3. Seleccionar</strong> 2 o 3 produccions contrastades ·{' '}
                  <strong>4. Seqüenciar</strong> de la més visual a la més abstracta ·{' '}
                  <strong>5. Connectar</strong> preguntant en què s’assemblen els mètodes.
                </p>
              </div>
            </div>

            <footer className="mt-4 flex items-center justify-between border-t border-slate-200 pt-2 text-[10px] text-slate-500">
              <span>Laboratori de Problemes · Primària · Guia del docent (conversa i pautes)</span>
              <span>Ús exclusiu del professorat</span>
            </footer>
          </article>
        )}
      </>
    );
  };

  const renderScaffoldingCardPages = () => {
    if (!hasScaffoldingPages) return null;

    const pages: (ScaffoldingCardItem | null)[][] = [];
    for (let i = 0; i < scaffoldingCards.length; i += 4) {
      const slice: (ScaffoldingCardItem | null)[] = scaffoldingCards.slice(i, i + 4);
      while (slice.length < 4) {
        slice.push(null);
      }
      pages.push(slice);
    }

    return pages.map((slots, pageIdx) => {
      const hasNext = pageIdx < pages.length - 1 || options.includeTeacherSolution;

      return (
        <article
          key={`scaffolding-page-${pageIdx}`}
          className={`a4-sheet mx-auto flex flex-col justify-between gap-2.5 rounded-xl border border-slate-200 p-[9mm] shadow-sm print:rounded-none print:border-0 print:p-0 print:shadow-none ${
            hasNext ? 'print-page-break' : ''
          }`}
        >
          {/* Minimal cut-sheet header outside card borders */}
          <header className="flex items-center justify-between gap-3 text-[10.5px] text-slate-500 shrink-0">
            <span className="inline-flex items-center gap-1.5 font-semibold text-slate-700">
              <Scissors className="h-3.5 w-3.5 shrink-0 text-slate-500" />
              <span>
                Full retallable · Targetes bastida per a l’aula
                {cleanSchoolName ? ` · ${cleanSchoolName}` : ''}
              </span>
            </span>
            <span className="font-mono tabular-nums">
              Targetes · Full {pageIdx + 1}/{pages.length}
            </span>
          </header>

          {/* 2x2 Cut-Out Grid with crisp dashed cut lines */}
          <div className="relative grid flex-1 min-h-0 grid-cols-2 grid-rows-2 border border-dashed border-slate-400">
            {/* Subtle centered scissors icon at the cut intersection */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute left-1/2 top-1/2 z-10 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white p-1 text-slate-400"
            >
              <Scissors className="h-3.5 w-3.5" />
            </div>

            {slots.map((card, slotIdx) => {
              const isLeft = slotIdx % 2 === 0;
              const isTop = slotIdx < 2;
              const cutBorderClasses = [
                isLeft ? 'border-r border-dashed border-slate-400' : '',
                isTop ? 'border-b border-dashed border-slate-400' : '',
              ].join(' ');

              if (!card) {
                return (
                  <div
                    key={`empty-slot-${slotIdx}`}
                    className={`flex flex-col items-center justify-center p-5 text-center ${cutBorderClasses}`}
                  >
                    <p className="max-w-[46mm] text-[10.5px] leading-snug text-slate-300">
                      Espai lliure per a anotacions o targeta personalitzada
                    </p>
                  </div>
                );
              }

              const cardTypo = getEffectiveWorksheetTypography(
                card.level,
                options.fontFamily ?? 'auto',
                options.fontSize ?? 'auto',
                false,
              );

              const cardBodySizeClass =
                cardTypo.effectiveSize === 'gran'
                  ? cardTypo.effectiveFamily === 'lligada'
                    ? 'text-[14.5px] leading-[1.85]'
                    : 'text-[15.5px] leading-relaxed'
                  : cardTypo.effectiveSize === 'mitja'
                    ? cardTypo.effectiveFamily === 'lligada'
                      ? 'text-[13.5px] leading-[1.8]'
                      : 'text-[14px] leading-relaxed'
                    : cardTypo.effectiveFamily === 'lligada'
                      ? 'text-[12.5px] leading-[1.75]'
                      : 'text-[13px] leading-snug';

              const themeStyles = isMinimalist
                ? {
                    frame: 'border-slate-400 bg-white',
                    headerBg: 'border-b border-slate-300 bg-white text-slate-900',
                    iconColor: 'text-slate-700',
                  }
                : card.kind === 'low-threshold'
                  ? {
                      frame: 'border-teal-300/90 bg-white',
                      headerBg: 'border-b border-teal-200 bg-teal-50/75 text-teal-950',
                      iconColor: 'text-teal-700',
                    }
                  : card.kind === 'hint-1'
                    ? {
                        frame: 'border-amber-300/90 bg-white',
                        headerBg: 'border-b border-amber-200 bg-amber-50/80 text-amber-950',
                        iconColor: 'text-amber-700',
                      }
                    : card.kind === 'hint-2'
                      ? {
                          frame: 'border-orange-300/90 bg-white',
                          headerBg: 'border-b border-orange-200 bg-orange-50/80 text-orange-950',
                          iconColor: 'text-orange-700',
                        }
                      : {
                          frame: 'border-indigo-300/90 bg-white',
                          headerBg: 'border-b border-indigo-200 bg-indigo-50/75 text-indigo-950',
                          iconColor: 'text-indigo-700',
                        };

              const CardIcon =
                card.kind === 'low-threshold'
                  ? DoorOpen
                  : card.kind === 'high-ceiling'
                    ? Sparkles
                    : Lightbulb;

              return (
                <div
                  key={card.id}
                  className={`flex min-h-0 flex-col p-4 ${cutBorderClasses}`}
                >
                  <div
                    className={`flex flex-1 min-h-0 flex-col overflow-hidden rounded-xl border ${themeStyles.frame}`}
                  >
                    {/* Card Functional Header */}
                    <div
                      className={`flex items-center justify-between gap-2 px-3.5 py-2.5 shrink-0 ${themeStyles.headerBg}`}
                    >
                      <span className="inline-flex items-center gap-1.5 text-[11.5px] font-bold">
                        <CardIcon className={`h-3.5 w-3.5 shrink-0 ${themeStyles.iconColor}`} />
                        <span>{card.badgeTitle}</span>
                      </span>
                      <span className="shrink-0 font-mono text-[10px] font-semibold opacity-75 tabular-nums">
                        {card.challengeRef}
                      </span>
                    </div>

                    {/* Challenge Context Strip */}
                    <div className="flex items-center justify-between gap-2 border-b border-slate-100 bg-slate-50/50 px-3.5 py-1.5 text-[10.5px] text-slate-600 shrink-0">
                      <span className="truncate font-semibold text-slate-800">
                        {card.challengeTitle}
                      </span>
                      {cleanSchoolLogo && (
                        <img
                          src={cleanSchoolLogo}
                          alt=""
                          className="h-4 max-w-[14mm] shrink-0 object-contain opacity-80"
                        />
                      )}
                    </div>

                    {/* Student-Readable Card Body (inherits student font & size) */}
                    <div
                      className={`flex flex-1 min-h-0 flex-col justify-center gap-2 px-4 py-3 text-slate-900 ${cardTypo.fontClass} ${cardBodySizeClass}`}
                    >
                      <p>{card.bodyText}</p>
                      {card.bulletItems && card.bulletItems.length > 0 && (
                        <ul className="list-disc space-y-1 pl-4 text-[0.92em] text-slate-800">
                          {card.bulletItems.map((item, bIdx) => (
                            <li key={bIdx}>{item}</li>
                          ))}
                        </ul>
                      )}
                    </div>

                    {/* Subtle Footer Cue */}
                    <div className="flex items-center justify-between gap-2 border-t border-slate-100 px-3.5 py-1.5 text-[9.5px] text-slate-500 shrink-0">
                      <span className="truncate">{card.footerCue}</span>
                      <span className="shrink-0 font-medium text-slate-400">
                        {card.strategyName}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <footer className="flex items-center justify-between text-[9.5px] text-slate-400 shrink-0">
            <span>Retalla per les línies discontínues · Lliurar a demanda com a bastida d’aula</span>
            <span>Laboratori de Problemes · Primària</span>
          </footer>
        </article>
      );
    });
  };

  if (options.teacherSolutionOnly) {
    return (
      <div className="space-y-8 print:space-y-0">
        {renderTeacherSolutions()}
      </div>
    );
  }

  return (
    <div className="space-y-8 print:space-y-0">
      {options.format === 'guided' &&
        challenges.map((c, idx) => renderGuidedSheet(c, idx, challenges.length))}
      {options.format === 'compact-pair' && renderCompactPairs()}
      {options.format === 'station-poster' && renderStationPosters()}
      {renderScaffoldingCardPages()}
      {renderTeacherSolutions()}
    </div>
  );
};
