import React, {useState} from 'react';
import {
  BookOpen,
  Check,
  Copy,
  FileCheck2,
  Loader2,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  CURRICULUM_PROCESSES,
  getProcessById,
  PRIMARY_CYCLES,
  PRIMARY_GRADES,
  STRATEGIES,
  STRATEGY_CONFUSIONS,
} from '../data/gimcamaticaData';
import type {
  CurriculumProcessId,
  GradeLevel,
  PrimaryCycle,
  StrategyId,
  StrategyPriority,
} from '../types/gimcamatica';
import {formatClientErrorMessage} from '../utils/batchGenerator';
import {callGeminiEndpoint} from '../utils/directGeminiClient';
import {generateLocalSimplifiedConcept} from '../utils/localProblemGenerator';

interface StrategyGuideViewProps {
  onCreateWithStrategy: (strategyId: StrategyId, level?: GradeLevel) => void;
  activeIntroTitle?: string;
  activeIntroText?: string;
  onApplyWorksheetIntro?: (title: string, text: string) => void;
  onClearWorksheetIntro?: () => void;
  onOpenWorksheetPreview?: () => void;
}

interface SimplifiedConceptResult {
  title: string;
  explanation: string;
  everydayExample: string;
  keyTakeaway: string;
  suggestedStrategyId: StrategyId;
}

const SAMPLE_COMPLEX_CONCEPTS = [
  'Valor posicional (desenes i unitats)',
  'Fraccions equivalents',
  'Perímetre i àrea',
  'Mínim comú múltiple (m.c.m.)',
  'Percentatges i descomptes',
];

const PRIORITY_META: Record<
  StrategyPriority,
  {label: string; order: number; className: string}
> = {
  prioritaria: {
    label: 'Prioritària al cicle',
    order: 0,
    className: 'text-teal-800 font-semibold',
  },
  recomanada: {
    label: 'Recomanada',
    order: 1,
    className: 'text-slate-700 font-medium',
  },
  exploratoria: {
    label: 'Exploratòria / iniciació',
    order: 2,
    className: 'text-slate-500 font-normal',
  },
};

export const StrategyGuideView: React.FC<StrategyGuideViewProps> = ({
  onCreateWithStrategy,
  activeIntroTitle = '',
  activeIntroText = '',
  onApplyWorksheetIntro,
  onClearWorksheetIntro,
  onOpenWorksheetPreview,
}) => {
  const [selectedCycle, setSelectedCycle] = useState<PrimaryCycle | 'all'>('all');
  const [selectedProcessId, setSelectedProcessId] = useState<CurriculumProcessId | 'all'>('all');

  // Concept simplifier state
  const [conceptInput, setConceptInput] = useState('');
  const [targetLevel, setTargetLevel] = useState<GradeLevel>('4t Primària');
  const [linkedStrategyId, setLinkedStrategyId] = useState<StrategyId | 'auto'>('auto');
  const [isSimplifying, setIsSimplifying] = useState(false);
  const [simplifyError, setSimplifyError] = useState<string | null>(null);
  const [generatedResult, setGeneratedResult] = useState<SimplifiedConceptResult | null>(null);
  const [editableIntroTitle, setEditableIntroTitle] = useState('');
  const [editableIntroText, setEditableIntroText] = useState('');
  const [copiedIntro, setCopiedIntro] = useState(false);

  const filteredStrategies = STRATEGIES.filter(
    (s) => selectedProcessId === 'all' || s.processId === selectedProcessId,
  ).sort((a, b) => {
    if (selectedCycle === 'all') return a.id - b.id;
    const pa = PRIORITY_META[a.cyclePriority[selectedCycle]].order;
    const pb = PRIORITY_META[b.cyclePriority[selectedCycle]].order;
    return pa !== pb ? pa - pb : a.id - b.id;
  });

  const defaultLevelForCycle: GradeLevel | undefined =
    selectedCycle === 'CI'
      ? '2n Primària'
      : selectedCycle === 'CM'
        ? '4t Primària'
        : selectedCycle === 'CS'
          ? '6è Primària'
          : undefined;

  const handleSimplifyConcept = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const clean = conceptInput.trim();
    if (!clean) {
      setSimplifyError('Escriu un concepte matemàtic abans de generar l’explicació.');
      return;
    }

    setIsSimplifying(true);
    setSimplifyError(null);
    setCopiedIntro(false);

    const applyResult = (result: SimplifiedConceptResult) => {
      const composedText = [
        result.explanation,
        result.everydayExample ? `Exemple: ${result.everydayExample}` : '',
        result.keyTakeaway ? `Recorda: ${result.keyTakeaway}` : '',
      ]
        .filter(Boolean)
        .join('\n');

      setGeneratedResult(result);
      setEditableIntroTitle(result.title);
      setEditableIntroText(composedText);
    };

    try {
      const selectedStrategy =
        linkedStrategyId === 'auto'
          ? null
          : STRATEGIES.find((s) => s.id === linkedStrategyId) ?? null;

      const res = await callGeminiEndpoint<{
        title?: string;
        explanation?: string;
        everydayExample?: string;
        keyTakeaway?: string;
        suggestedStrategyId?: number;
      }>('simplify-concept', {
        concept: clean,
        targetLevel,
        strategyId: selectedStrategy?.id,
        strategyName: selectedStrategy?.name,
      });

      if (!res.ok || !res.data) {
        applyResult(
          generateLocalSimplifiedConcept(clean, targetLevel, selectedStrategy?.id),
        );
        return;
      }

      const payload = res.data;
      const rawId = Number(payload.suggestedStrategyId);
      const safeStrategyId: StrategyId =
        Number.isFinite(rawId) && rawId >= 1 && rawId <= 12
          ? (Math.round(rawId) as StrategyId)
          : linkedStrategyId === 'auto'
            ? 1
            : linkedStrategyId;

      applyResult({
        title: String(payload.title || `Abans de començar: ${clean}`).trim(),
        explanation: String(payload.explanation || '').trim(),
        everydayExample: String(payload.everydayExample || '').trim(),
        keyTakeaway: String(payload.keyTakeaway || '').trim(),
        suggestedStrategyId: safeStrategyId,
      });
    } catch {
      const selectedStrategy =
        linkedStrategyId === 'auto'
          ? null
          : STRATEGIES.find((s) => s.id === linkedStrategyId) ?? null;
      applyResult(
        generateLocalSimplifiedConcept(clean, targetLevel, selectedStrategy?.id),
      );
    } finally {
      setIsSimplifying(false);
    }
  };

  const handleCopyIntro = async () => {
    const fullText = `${editableIntroTitle ? `${editableIntroTitle}\n` : ''}${editableIntroText}`.trim();
    if (!fullText) return;
    try {
      await navigator.clipboard.writeText(fullText);
      setCopiedIntro(true);
      window.setTimeout(() => setCopiedIntro(false), 2000);
    } catch {
      // Clipboard API fallback ignored cleanly
    }
  };

  const suggestedStrategy = generatedResult
    ? STRATEGIES.find((s) => s.id === generatedResult.suggestedStrategyId) ?? STRATEGIES[0]
    : null;

  const isAppliedToWorksheet =
    Boolean(activeIntroText.trim()) &&
    activeIntroText.trim() === editableIntroText.trim() &&
    activeIntroTitle.trim() === editableIntroTitle.trim();

  return (
    <div className="space-y-8">
      {/* Intro, Cycle Priority Filter & 6 Zones */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-2xl space-y-1.5">
            <h2 className="font-display text-2xl font-bold text-slate-900">
              Les 12 estratègies de resolució a Educació Primària
            </h2>
            <p className="text-sm leading-relaxed text-slate-600">
              Inspirades en el CESIRE-CREAMAT, NRICH Maths, YouCubed, Pólya i l’NCTM. Cada cicle de Primària prioritza les estratègies més adequades a l’edat, avançant del manipulatiu i visual (1r–2n) a l’organització i la generalització (5è–6è).
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-700 max-w-xs">
            <div className="font-semibold text-slate-900">Les 4 fases de resolució</div>
            <div className="mt-1">
              1. Entenc · 2. Trio l’estratègia · 3. Resolc · 4. Comprovo i explico
            </div>
          </div>
        </div>

        {/* Cycle Filter Buttons */}
        <div className="flex flex-wrap items-center gap-1.5 border-t border-slate-100 pt-3">
          <span className="mr-1 text-xs font-semibold text-slate-600">Prioritat per cicle:</span>
          <button
            type="button"
            onClick={() => setSelectedCycle('all')}
            className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
              selectedCycle === 'all'
                ? 'bg-slate-900 text-white'
                : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            Tots els cicles (1r–6è)
          </button>
          {PRIMARY_CYCLES.map((cycle) => (
            <button
              key={cycle.id}
              type="button"
              onClick={() => setSelectedCycle(cycle.id)}
              className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                selectedCycle === cycle.id
                  ? 'bg-teal-700 text-white'
                  : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              {cycle.name}
            </button>
          ))}
        </div>

        {/* Curriculum Process Filter Buttons (Decret 175/2022) */}
        <div className="space-y-2 border-t border-slate-100 pt-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 text-xs font-semibold text-slate-600">
              Procés curricular (Decret 175/2022):
            </span>
            <button
              type="button"
              onClick={() => setSelectedProcessId('all')}
              className={`whitespace-nowrap rounded-lg px-2.5 py-1 text-xs font-medium transition-colors ${
                selectedProcessId === 'all'
                  ? 'bg-slate-800 text-white'
                  : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              Tots els 4 processos
            </button>
            {CURRICULUM_PROCESSES.map((proc) => (
              <button
                key={proc.id}
                type="button"
                onClick={() => setSelectedProcessId(proc.id)}
                className={`whitespace-nowrap rounded-lg px-2.5 py-1 text-xs font-medium transition-colors ${
                  selectedProcessId === proc.id
                    ? 'bg-teal-700 text-white'
                    : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                {proc.code} · {proc.name}
              </button>
            ))}
          </div>
          {selectedProcessId !== 'all' ? (
            <p className="text-xs text-slate-600">
              <span className="font-semibold text-teal-900">
                {getProcessById(selectedProcessId).curriculumRef}:{' '}
              </span>
              {getProcessById(selectedProcessId).subtitle}. A la pràctica d’aula, les estratègies es combinen transversalment entre processos.
            </p>
          ) : (
            <p className="text-[11px] text-slate-500">
              Les 12 estratègies s’organitzen en els 4 processos matemàtics del currículum català (3 estratègies per procés) i es combinen lliurement en cada repte.
            </p>
          )}
        </div>
      </section>

      {/* AI Concept Simplifier for Worksheet Introductions */}
      <section className="rounded-2xl border border-teal-200/80 bg-white p-6 shadow-xs space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1 max-w-2xl">
            <div className="flex items-center gap-2 text-teal-800">
              <BookOpen className="h-4 w-4 shrink-0" />
              <h3 className="font-display text-lg font-bold text-slate-900">
                Simplificador de conceptes per a la introducció de fitxes (IA)
              </h3>
            </div>
            <p className="text-xs leading-relaxed text-slate-600">
              Introdueix un concepte matemàtic i l’IA en redactarà una explicació intuïtiva i manipulativa adaptada al curs de Primària (1r a 6è), llesta per inserir com a quadre introductori a les fitxes A4.
            </p>
          </div>

          {activeIntroText.trim() && (
            <div className="flex items-center gap-2 rounded-xl border border-sky-200 bg-sky-50/70 px-3 py-2 text-xs text-sky-950">
              <FileCheck2 className="h-4 w-4 shrink-0 text-sky-700" />
              <span className="font-medium">
                Introducció activa: «{activeIntroTitle || 'Concepte clau'}»
              </span>
              {onOpenWorksheetPreview && (
                <button
                  type="button"
                  onClick={onOpenWorksheetPreview}
                  className="font-semibold text-teal-700 hover:underline whitespace-nowrap"
                >
                  Veure fitxa
                </button>
              )}
              {onClearWorksheetIntro && (
                <button
                  type="button"
                  onClick={onClearWorksheetIntro}
                  title="Treure introducció de les fitxes"
                  className="rounded p-0.5 text-slate-500 hover:bg-white hover:text-orange-700"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          )}
        </div>

        <form onSubmit={handleSimplifyConcept} className="space-y-3">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-12 items-end">
            <label className="md:col-span-5 block text-xs font-semibold text-slate-700">
              Concepte matemàtic complex
              <input
                type="text"
                value={conceptInput}
                onChange={(e) => setConceptInput(e.target.value)}
                placeholder="Ex: Proporcionalitat inversa, Teorema de Pitàgores, m.c.m..."
                className="mt-1 w-full rounded-xl border border-slate-300 bg-slate-50/50 px-3 py-2 text-xs font-normal text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
              />
            </label>

            <label className="md:col-span-2 block text-xs font-semibold text-slate-700">
              Curs
              <select
                value={targetLevel}
                onChange={(e) => setTargetLevel(e.target.value as GradeLevel)}
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-2.5 py-2 text-xs font-normal text-slate-900 focus:border-teal-600 focus:outline-none"
              >
                {PRIMARY_GRADES.map((g) => (
                  <option key={g.level} value={g.level}>
                    {g.level} ({g.ageRange})
                  </option>
                ))}
              </select>
            </label>

            <label className="md:col-span-3 block text-xs font-semibold text-slate-700">
              Estratègia vinculada (opcional)
              <select
                value={linkedStrategyId}
                onChange={(e) =>
                  setLinkedStrategyId(
                    e.target.value === 'auto' ? 'auto' : (Number(e.target.value) as StrategyId),
                  )
                }
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-2.5 py-2 text-xs font-normal text-slate-900 focus:border-teal-600 focus:outline-none"
              >
                <option value="auto">Automàtica (recomana l’IA)</option>
                {STRATEGIES.map((s) => (
                  <option key={s.id} value={s.id}>
                    {String(s.id).padStart(2, '0')}. {s.name}
                  </option>
                ))}
              </select>
            </label>

            <div className="md:col-span-2">
              <button
                type="submit"
                disabled={isSimplifying}
                className="flex w-full items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-teal-700 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-teal-800 disabled:opacity-60"
              >
                {isSimplifying ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Sparkles className="h-3.5 w-3.5" />
                )}
                <span>{isSimplifying ? 'Simplificant...' : 'Simplificar'}</span>
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500">
            <span>Exemples ràpids:</span>
            {SAMPLE_COMPLEX_CONCEPTS.map((sample) => (
              <button
                key={sample}
                type="button"
                onClick={() => setConceptInput(sample)}
                className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-700 hover:border-teal-400 hover:bg-teal-50/60 hover:text-teal-900"
              >
                {sample}
              </button>
            ))}
          </div>
        </form>

        {simplifyError && (
          <div className="rounded-xl border border-orange-200 bg-orange-50 px-3.5 py-2.5 text-xs text-orange-900">
            {simplifyError}
          </div>
        )}

        {generatedResult && (
          <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-slate-900">
                Proposta d’introducció per a la fitxa ({targetLevel})
              </span>
              {suggestedStrategy && (
                <div className="flex items-center gap-2 text-xs">
                  <span className="text-slate-600">
                    Estratègia afí:{' '}
                    <strong className="text-teal-800">
                      {String(suggestedStrategy.id).padStart(2, '0')}. {suggestedStrategy.name}
                    </strong>
                  </span>
                  <button
                    type="button"
                    onClick={() => onCreateWithStrategy(suggestedStrategy.id, targetLevel)}
                    className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
                  >
                    <Plus className="h-3 w-3" />
                    <span>Crear repte</span>
                  </button>
                </div>
              )}
            </div>

            <div className="space-y-2">
              <input
                type="text"
                aria-label="Títol de la introducció conceptual"
                value={editableIntroTitle}
                onChange={(e) => setEditableIntroTitle(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-900 focus:border-teal-600 focus:outline-none"
              />
              <textarea
                rows={4}
                aria-label="Text de la introducció conceptual per a la fitxa"
                value={editableIntroText}
                onChange={(e) => setEditableIntroText(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs leading-relaxed text-slate-800 focus:border-teal-600 focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <div className="flex flex-wrap items-center gap-2">
                {onApplyWorksheetIntro && (
                  <button
                    type="button"
                    onClick={() =>
                      onApplyWorksheetIntro(editableIntroTitle.trim(), editableIntroText.trim())
                    }
                    disabled={!editableIntroText.trim()}
                    className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors disabled:opacity-50 ${
                      isAppliedToWorksheet
                        ? 'bg-sky-700 text-white'
                        : 'bg-slate-900 text-white hover:bg-slate-800'
                    }`}
                  >
                    {isAppliedToWorksheet ? (
                      <Check className="h-3.5 w-3.5" />
                    ) : (
                      <FileCheck2 className="h-3.5 w-3.5" />
                    )}
                    <span>
                      {isAppliedToWorksheet
                        ? 'Inclosa a les fitxes actuals'
                        : 'Incloure com a introducció a les fitxes'}
                    </span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleCopyIntro}
                  className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  {copiedIntro ? (
                    <Check className="h-3.5 w-3.5 text-teal-700" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                  <span>{copiedIntro ? 'Copiat' : 'Copiar text'}</span>
                </button>
              </div>

              {onOpenWorksheetPreview && isAppliedToWorksheet && (
                <button
                  type="button"
                  onClick={onOpenWorksheetPreview}
                  className="text-xs font-semibold text-teal-700 hover:underline whitespace-nowrap"
                >
                  Obrir Taller i veure fitxa A4 →
                </button>
              )}
            </div>
          </div>
        )}
      </section>

      {/* 12 Strategy Cards */}
      <section className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {filteredStrategies.map((s) => {
          const process = getProcessById(s.processId);
          const activePriority =
            selectedCycle === 'all' ? null : s.cyclePriority[selectedCycle];
          const activeExample =
            selectedCycle === 'all' ? s.shortExample : s.cycleExamples[selectedCycle];

          return (
            <article
              key={s.id}
              className={`flex flex-col justify-between rounded-2xl border p-5 ${
                activePriority === 'prioritaria'
                  ? 'border-teal-300 bg-white'
                  : 'border-slate-200/90 bg-white'
              }`}
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5 text-xs font-medium text-teal-800">
                      <span>{process.code} · {process.name}</span>
                      <span aria-hidden="true">·</span>
                      <span>Verb clau: {s.verb}</span>
                      {activePriority && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className={PRIORITY_META[activePriority].className}>
                            {PRIORITY_META[activePriority].label}
                          </span>
                        </>
                      )}
                    </div>
                    <h3 className="mt-0.5 font-display text-xl font-bold text-slate-900">
                      {String(s.id).padStart(2, '0')}. {s.name}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => onCreateWithStrategy(s.id, defaultLevelForCycle)}
                    className="flex items-center gap-1 whitespace-nowrap rounded-lg bg-teal-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-teal-800"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Crear repte</span>
                  </button>
                </div>

                <p className="text-sm font-medium text-slate-800">{s.tagline}</p>

                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500 border-y border-slate-100 py-1.5">
                  {PRIMARY_CYCLES.map((c) => (
                    <span key={c.id}>
                      <strong className="text-slate-700">{c.id}:</strong>{' '}
                      <span className={PRIORITY_META[s.cyclePriority[c.id]].className}>
                        {s.cyclePriority[c.id] === 'prioritaria'
                          ? 'Prioritària'
                          : s.cyclePriority[c.id] === 'recomanada'
                            ? 'Recomanada'
                            : 'Exploratòria'}
                      </span>
                    </span>
                  ))}
                </div>

                <div className="space-y-2 text-xs leading-relaxed text-slate-600">
                  <div>
                    <span className="font-semibold text-slate-900">Què és? </span>
                    {s.whatIDo}
                  </div>
                  <div>
                    <span className="font-semibold text-slate-900">Quan em va bé? </span>
                    {s.whenHelpful}
                  </div>
                  <div className="rounded-lg bg-slate-50 p-3">
                    <div className="font-semibold text-slate-900">
                      Pregunta clau: «{s.keyQuestion}»
                    </div>
                    <ul className="mt-1.5 list-disc space-y-0.5 pl-4 text-slate-600">
                      {s.helpingQuestions.map((hq, idx) => (
                        <li key={idx}>{hq}</li>
                      ))}
                    </ul>
                  </div>
                  <div className="rounded-lg border border-teal-100 bg-teal-50/40 p-3 text-slate-700">
                    <span className="font-semibold text-teal-900">
                      {selectedCycle === 'all'
                        ? 'Exemple breu: '
                        : `Exemple per a ${PRIMARY_CYCLES.find((c) => c.id === selectedCycle)?.name}: `}
                    </span>
                    {activeExample}
                  </div>
                </div>
              </div>
            </article>
          );
        })}
      </section>

      {/* Confusions & Cycle Progression Summary */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="lg:col-span-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-3">
          <h3 className="font-display text-lg font-bold text-slate-900">
            Estratègies que es poden confondre
          </h3>
          <div className="divide-y divide-slate-100">
            {STRATEGY_CONFUSIONS.map((item) => (
              <div key={item.pairTitle} className="py-3 first:pt-1 last:pb-1">
                <div className="text-xs font-bold text-orange-800">{item.pairTitle}</div>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  {item.explanation}
                </p>
              </div>
            ))}
          </div>
        </section>

        <section className="lg:col-span-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-3">
          <h3 className="font-display text-lg font-bold text-slate-900">
            Progressió evolutiva d’estratègies (1r a 6è)
          </h3>
          <p className="text-xs text-slate-500">
            Recomanació orientada per etapes d’Educació Primària basada en CESIRE-CREAMAT i el Decret 175/2022.
          </p>
          <div className="space-y-3">
            {PRIMARY_CYCLES.map((cycle) => {
              const priorityList = STRATEGIES.filter(
                (st) => st.cyclePriority[cycle.id] === 'prioritaria',
              );
              const consolidatedList = STRATEGIES.filter(
                (st) => st.cyclePriority[cycle.id] === 'recomanada',
              );
              return (
                <div
                  key={cycle.id}
                  className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-1.5"
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="font-display text-sm font-bold text-slate-900">
                      {cycle.name}
                    </span>
                    <span className="font-mono text-[11px] text-teal-800 tabular-nums">
                      {cycle.ageRange}
                    </span>
                  </div>
                  <p className="text-xs leading-relaxed text-slate-600">{cycle.pedagogicalFocus}</p>
                  <div className="text-[11px] text-slate-700">
                    <span className="font-semibold text-teal-800">Focus prioritari ({priorityList.length}): </span>
                    {priorityList.map((st) => st.name).join(' · ')}
                  </div>
                  {consolidatedList.length > 0 && (
                    <div className="text-[11px] text-slate-600">
                      <span className="font-semibold text-slate-700">Consolidades / recomanades: </span>
                      {consolidatedList.map((st) => st.name).join(' · ')}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
};
