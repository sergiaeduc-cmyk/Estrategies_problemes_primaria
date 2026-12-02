import React, {useEffect, useState} from 'react';
import {Download, Eye, Loader2, Printer, Scissors, X} from 'lucide-react';
import type {
  Challenge,
  EarlyPrimaryMode,
  WorksheetFontFamily,
  WorksheetFontSize,
  WorksheetFormat,
  WorksheetOptions,
  WorksheetVisualStyle,
} from '../types/gimcamatica';
import {
  countScaffoldingPages,
  isScaffoldingCardsEffective,
  PrintableWorksheet,
} from './PrintableWorksheet';

interface BankPrintPreviewModalProps {
  isOpen: boolean;
  challenges: Challenge[];
  modeLabel: string;
  dossiers?: {id: string; name: string; count: number}[];
  activeDossierId?: string | null;
  onSelectDossier?: (dossierId: string) => void;
  worksheetOptions: WorksheetOptions;
  onChangeWorksheetOptions: (opts: WorksheetOptions) => void;
  isExportingPdf: boolean;
  onConfirmDownloadPdf: () => void;
  onNativePrint: () => void;
  onClose: () => void;
}

export const BankPrintPreviewModal: React.FC<BankPrintPreviewModalProps> = ({
  isOpen,
  challenges,
  modeLabel,
  dossiers,
  activeDossierId,
  onSelectDossier,
  worksheetOptions,
  onChangeWorksheetOptions,
  isExportingPdf,
  onConfirmDownloadPdf,
  onNativePrint,
  onClose,
}) => {
  const [previewScale, setPreviewScale] = useState<'fit' | 'full'>('fit');
  const [awaitingExportFinish, setAwaitingExportFinish] = useState(false);

  // Close automatically once triggered PDF export finishes
  useEffect(() => {
    if (!isOpen) {
      setAwaitingExportFinish(false);
      return;
    }
    if (awaitingExportFinish && !isExportingPdf) {
      setAwaitingExportFinish(false);
      onClose();
    }
  }, [isOpen, awaitingExportFinish, isExportingPdf, onClose]);

  // Escape key & body scroll lock
  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isExportingPdf) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, isExportingPdf, onClose]);

  if (!isOpen) return null;

  const studentSheetCount =
    worksheetOptions.format === 'compact-pair'
      ? Math.ceil(challenges.length / 2)
      : challenges.length;
  const scaffoldingEffective = isScaffoldingCardsEffective(challenges, worksheetOptions);
  const scaffoldingSheetCount = countScaffoldingPages(challenges, worksheetOptions);
  const teacherGuideIncluded =
    worksheetOptions.includeTeacherSolution &&
    worksheetOptions.includeTeacherConversationGuide !== false;
  const solutionSheetCount =
    worksheetOptions.includeTeacherSolution && challenges.length > 0
      ? teacherGuideIncluded
        ? 2
        : 1
      : 0;
  const totalEstimatedSheets = studentSheetCount + scaffoldingSheetCount + solutionSheetCount;

  const handleConfirmClick = () => {
    if (isExportingPdf || challenges.length === 0) return;
    setAwaitingExportFinish(true);
    onConfirmDownloadPdf();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/65 p-3 sm:p-6 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="bank-print-preview-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isExportingPdf) {
          onClose();
        }
      }}
    >
      <div className="flex max-h-[94vh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
        {/* Modal Header */}
        <header className="flex items-start justify-between gap-4 border-b border-slate-200 bg-white px-5 py-4 shrink-0">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs font-semibold text-teal-700">
              <Eye className="h-3.5 w-3.5 shrink-0" />
              <span>Previsualització exacta en format A4</span>
            </div>
            <h2
              id="bank-print-preview-title"
              className="mt-0.5 truncate font-display text-lg font-bold text-slate-900 sm:text-xl"
            >
              {modeLabel}
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 tabular-nums">
              {challenges.length} {challenges.length === 1 ? 'repte' : 'reptes'} ·{' '}
              {totalEstimatedSheets} {totalEstimatedSheets === 1 ? 'full A4' : 'fulls A4'}
              {scaffoldingSheetCount > 0
                ? ` · +${scaffoldingSheetCount} ${scaffoldingSheetCount === 1 ? 'full' : 'fulls'} targetes bastida (2×2)`
                : ''}
              {worksheetOptions.includeTeacherSolution
                ? teacherGuideIncluded
                  ? ' (solucionari + guia del docent en pàgina nova)'
                  : ' (solucionari inclòs)'
                : ''}
              {' · + clau de respostes ràpida al PDF'}
              {(worksheetOptions.schoolName || '').trim()
                ? ` · ${(worksheetOptions.schoolName || '').trim()}`
                : ''}
            </p>
          </div>

          <button
            type="button"
            disabled={isExportingPdf}
            onClick={onClose}
            aria-label="Tancar previsualització A4"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 transition-colors hover:bg-slate-50 hover:text-slate-800 focus-visible:outline-2 focus-visible:outline-teal-700 disabled:opacity-50"
          >
            <X className="h-4 w-4" />
          </button>
        </header>

        {/* Separate Dossier Switcher inside Preview Modal */}
        {dossiers && dossiers.length > 0 && onSelectDossier && activeDossierId && (
          <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 bg-teal-50/50 px-5 py-2 shrink-0">
            <span className="text-[11px] font-bold text-teal-900 shrink-0">
              Seleccionar dossier per separat:
            </span>
            <div className="flex flex-wrap items-center gap-1.5">
              {dossiers.map((d) => {
                const isSelected = d.id === activeDossierId;
                return (
                  <button
                    key={d.id}
                    type="button"
                    disabled={isExportingPdf || d.count === 0}
                    onClick={() => onSelectDossier(d.id)}
                    className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors disabled:opacity-45 ${
                      isSelected
                        ? 'border-teal-700 bg-teal-700 text-white shadow-2xs'
                        : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {d.name} ({d.count})
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Layout & Worksheet Options Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50 px-5 py-2.5 shrink-0">
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 rounded-lg border border-slate-200 bg-white p-0.5">
              {(
                [
                  {id: 'guided', label: '1 guiat / A4'},
                  {id: 'compact-pair', label: '2 per full A4'},
                  {id: 'station-poster', label: 'Cartell estació'},
                ] as {id: WorksheetFormat; label: string}[]
              ).map((fmt) => (
                <button
                  key={fmt.id}
                  type="button"
                  onClick={() =>
                    onChangeWorksheetOptions({...worksheetOptions, format: fmt.id})
                  }
                  className={`whitespace-nowrap rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-teal-700 ${
                    worksheetOptions.format === fmt.id
                      ? 'bg-slate-900 text-white'
                      : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {fmt.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1 rounded-lg border border-slate-200 bg-white p-0.5">
              {(
                [
                  {id: 'minimalist', label: 'Minimalista'},
                  {id: 'graphic-icons', label: 'Amb icones'},
                  {id: 'expanded-writing', label: 'Més espai'},
                ] as {id: WorksheetVisualStyle; label: string}[]
              ).map((vs) => (
                <button
                  key={vs.id}
                  type="button"
                  onClick={() =>
                    onChangeWorksheetOptions({...worksheetOptions, visualStyle: vs.id})
                  }
                  className={`whitespace-nowrap rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-teal-700 ${
                    (worksheetOptions.visualStyle ?? 'graphic-icons') === vs.id
                      ? 'bg-teal-700 text-white'
                      : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {vs.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div
                role="group"
                aria-label="Tipus de lletra per a tot el dossier"
                className="flex items-center gap-0.5 rounded-lg border border-indigo-200 bg-white p-0.5"
              >
                {(
                  [
                    {id: 'impremta', label: 'Impremta'},
                    {id: 'lligada', label: 'Lligada'},
                    {id: 'pal', label: 'De pal'},
                    {id: 'auto', label: 'Auto'},
                  ] as {id: WorksheetFontFamily; label: string}[]
                ).map((ff) => (
                  <button
                    key={ff.id}
                    type="button"
                    onClick={() =>
                      onChangeWorksheetOptions({...worksheetOptions, fontFamily: ff.id})
                    }
                    className={`whitespace-nowrap rounded-md px-2 py-1 text-xs font-semibold transition-colors ${
                      (worksheetOptions.fontFamily ?? 'auto') === ff.id
                        ? 'bg-indigo-700 text-white'
                        : 'text-slate-700 hover:bg-indigo-50'
                    }`}
                  >
                    {ff.label}
                  </button>
                ))}
              </div>

              <div
                role="group"
                aria-label="Mida de lletra per a tot el dossier"
                className="flex items-center gap-0.5 rounded-lg border border-indigo-200 bg-white p-0.5"
              >
                {(
                  [
                    {id: 'petit', label: 'Petit'},
                    {id: 'mitja', label: 'Mitjà'},
                    {id: 'gran', label: 'Gran'},
                    {id: 'auto', label: 'Auto'},
                  ] as {id: WorksheetFontSize; label: string}[]
                ).map((fs) => (
                  <button
                    key={fs.id}
                    type="button"
                    onClick={() =>
                      onChangeWorksheetOptions({...worksheetOptions, fontSize: fs.id})
                    }
                    className={`whitespace-nowrap rounded-md px-2 py-1 text-xs font-semibold transition-colors ${
                      (worksheetOptions.fontSize ?? 'auto') === fs.id
                        ? 'bg-indigo-700 text-white'
                        : 'text-slate-700 hover:bg-indigo-50'
                    }`}
                  >
                    {fs.label}
                  </button>
                ))}
              </div>
              <div
                role="group"
                aria-label="Mode Cicle Inicial (espai obert)"
                className="flex items-center gap-0.5 rounded-lg border border-teal-200 bg-white p-0.5"
              >
                <span className="px-1.5 text-[10.5px] font-semibold text-teal-800 whitespace-nowrap">
                  CI:
                </span>
                {(
                  [
                    {id: 'auto', label: 'Auto 1r–2n'},
                    {id: 'on', label: 'Espai obert'},
                    {id: 'off', label: 'Estàndard'},
                  ] as {id: EarlyPrimaryMode; label: string}[]
                ).map((em) => (
                  <button
                    key={em.id}
                    type="button"
                    onClick={() =>
                      onChangeWorksheetOptions({...worksheetOptions, earlyPrimaryMode: em.id})
                    }
                    className={`whitespace-nowrap rounded-md px-2 py-1 text-xs font-semibold transition-colors ${
                      (worksheetOptions.earlyPrimaryMode ?? 'auto') === em.id
                        ? 'bg-teal-700 text-white'
                        : 'text-slate-700 hover:bg-teal-50'
                    }`}
                  >
                    {em.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 pl-1 text-xs text-slate-700">
              <label className="flex cursor-pointer items-center gap-1.5 whitespace-nowrap font-semibold text-amber-900">
                <input
                  type="checkbox"
                  checked={scaffoldingEffective}
                  onChange={(e) =>
                    onChangeWorksheetOptions({
                      ...worksheetOptions,
                      includeScaffoldingCards: e.target.checked ? 'on' : 'off',
                    })
                  }
                  className="h-3.5 w-3.5 accent-amber-700"
                />
                <Scissors className="h-3 w-3 shrink-0 text-amber-700" />
                <span>Targetes bastida (2×2)</span>
              </label>

              {scaffoldingEffective && (
                <>
                  <label className="flex cursor-pointer items-center gap-1 whitespace-nowrap text-amber-900/85">
                    <input
                      type="checkbox"
                      checked={worksheetOptions.scaffoldingCardHints !== false}
                      onChange={(e) =>
                        onChangeWorksheetOptions({
                          ...worksheetOptions,
                          scaffoldingCardHints: e.target.checked,
                        })
                      }
                      className="h-3.5 w-3.5 accent-amber-700"
                    />
                    <span>Pistes</span>
                  </label>
                  <label className="flex cursor-pointer items-center gap-1 whitespace-nowrap text-amber-900/85">
                    <input
                      type="checkbox"
                      checked={worksheetOptions.scaffoldingCardLowHigh !== false}
                      onChange={(e) =>
                        onChangeWorksheetOptions({
                          ...worksheetOptions,
                          scaffoldingCardLowHigh: e.target.checked,
                        })
                      }
                      className="h-3.5 w-3.5 accent-amber-700"
                    />
                    <span>Porta baixa / Sostre alt</span>
                  </label>
                </>
              )}
              <label className="flex cursor-pointer items-center gap-1.5 whitespace-nowrap">
                <input
                  type="checkbox"
                  checked={worksheetOptions.includeTeacherSolution}
                  onChange={(e) =>
                    onChangeWorksheetOptions({
                      ...worksheetOptions,
                      includeTeacherSolution: e.target.checked,
                    })
                  }
                  className="h-3.5 w-3.5 accent-teal-700"
                />
                <span>Solucionari</span>
              </label>

              <label className="flex cursor-pointer items-center gap-1.5 whitespace-nowrap">
                <input
                  type="checkbox"
                  checked={worksheetOptions.showDiagram}
                  onChange={(e) =>
                    onChangeWorksheetOptions({
                      ...worksheetOptions,
                      showDiagram: e.target.checked,
                    })
                  }
                  className="h-3.5 w-3.5 accent-teal-700"
                />
                <span>Esquema</span>
              </label>

              <label className="flex cursor-pointer items-center gap-1.5 whitespace-nowrap">
                <input
                  type="checkbox"
                  checked={worksheetOptions.showHint}
                  onChange={(e) =>
                    onChangeWorksheetOptions({
                      ...worksheetOptions,
                      showHint: e.target.checked,
                    })
                  }
                  className="h-3.5 w-3.5 accent-teal-700"
                />
                <span>Pista</span>
              </label>

              <label className="flex cursor-pointer items-center gap-1.5 whitespace-nowrap">
                <input
                  type="checkbox"
                  checked={Boolean(worksheetOptions.showHintLevel2)}
                  onChange={(e) =>
                    onChangeWorksheetOptions({
                      ...worksheetOptions,
                      showHintLevel2: e.target.checked,
                    })
                  }
                  className="h-3.5 w-3.5 accent-orange-600"
                />
                <span>2a pista</span>
              </label>

              <label className="flex cursor-pointer items-center gap-1.5 whitespace-nowrap">
                <input
                  type="checkbox"
                  checked={Boolean(worksheetOptions.easyReadingHighlight)}
                  onChange={(e) =>
                    onChangeWorksheetOptions({
                      ...worksheetOptions,
                      easyReadingHighlight: e.target.checked,
                    })
                  }
                  className="h-3.5 w-3.5 accent-amber-600"
                />
                <span>Lectura fàcil</span>
              </label>

              {worksheetOptions.format === 'guided' && (
                <label className="flex cursor-pointer items-center gap-1.5 whitespace-nowrap">
                  <input
                    type="checkbox"
                    checked={worksheetOptions.showPolyaSteps}
                    onChange={(e) =>
                      onChangeWorksheetOptions({
                        ...worksheetOptions,
                        showPolyaSteps: e.target.checked,
                      })
                    }
                    className="h-3.5 w-3.5 accent-teal-700"
                  />
                  <span>Pauta Polya</span>
                </label>
              )}

              <label className="flex cursor-pointer items-center gap-1.5 whitespace-nowrap">
                <input
                  type="checkbox"
                  checked={Boolean(worksheetOptions.showManipulatives)}
                  onChange={(e) =>
                    onChangeWorksheetOptions({
                      ...worksheetOptions,
                      showManipulatives: e.target.checked,
                    })
                  }
                  className="h-3.5 w-3.5 accent-teal-700"
                />
                <span>Manipulatius</span>
              </label>

              <label className="flex cursor-pointer items-center gap-1.5 whitespace-nowrap">
                <input
                  type="checkbox"
                  checked={Boolean(worksheetOptions.showHighCeiling)}
                  onChange={(e) =>
                    onChangeWorksheetOptions({
                      ...worksheetOptions,
                      showHighCeiling: e.target.checked,
                    })
                  }
                  className="h-3.5 w-3.5 accent-amber-600"
                />
                <span>Sostre alt</span>
              </label>

              <label className="flex cursor-pointer items-center gap-1.5 whitespace-nowrap">
                <input
                  type="checkbox"
                  checked={Boolean(worksheetOptions.showMetacognition)}
                  onChange={(e) =>
                    onChangeWorksheetOptions({
                      ...worksheetOptions,
                      showMetacognition: e.target.checked,
                    })
                  }
                  className="h-3.5 w-3.5 accent-teal-700"
                />
                <span>Metacognició</span>
              </label>

              {worksheetOptions.includeTeacherSolution && (
                <label className="flex cursor-pointer items-center gap-1.5 whitespace-nowrap">
                  <input
                    type="checkbox"
                    checked={worksheetOptions.includeTeacherConversationGuide !== false}
                    onChange={(e) =>
                      onChangeWorksheetOptions({
                        ...worksheetOptions,
                        includeTeacherConversationGuide: e.target.checked,
                      })
                    }
                    className="h-3.5 w-3.5 accent-teal-700"
                  />
                  <span>Guia del docent (pàgina nova)</span>
                </label>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1 rounded-lg border border-slate-200 bg-white p-0.5">
            <button
              type="button"
              onClick={() => setPreviewScale('fit')}
              className={`whitespace-nowrap rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                previewScale === 'fit'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              Ajustar A4
            </button>
            <button
              type="button"
              onClick={() => setPreviewScale('full')}
              className={`whitespace-nowrap rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                previewScale === 'full'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              100%
            </button>
          </div>
        </div>

        {/* Scrollable A4 Worksheet Preview Stage */}
        <div className="flex-1 overflow-auto bg-slate-200/75 p-4 sm:p-8">
          <div
            className={
              previewScale === 'fit'
                ? 'mx-auto w-fit origin-top transition-transform sm:scale-[0.82] lg:scale-[0.88]'
                : 'mx-auto w-fit'
            }
          >
            <PrintableWorksheet challenges={challenges} options={worksheetOptions} />
          </div>
        </div>

        {/* Modal Footer */}
        <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-white px-5 py-3.5 shrink-0">
          <p className="text-xs text-slate-500">
            Format A4 vertical (210 × 297 mm) · El fitxer PDF inclourà automàticament al final una taula de solucions ràpida per al docent.
          </p>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={isExportingPdf}
              onClick={onClose}
              className="whitespace-nowrap rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-teal-700 disabled:opacity-50"
            >
              Cancel·lar
            </button>

            <button
              type="button"
              disabled={isExportingPdf || challenges.length === 0}
              onClick={onNativePrint}
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-teal-700 disabled:opacity-50"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>Imprimir</span>
            </button>

            <button
              type="button"
              disabled={isExportingPdf || challenges.length === 0}
              onClick={handleConfirmClick}
              className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg bg-teal-700 px-5 py-2 text-xs font-semibold text-white transition-colors hover:bg-teal-800 focus-visible:outline-2 focus-visible:outline-teal-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isExportingPdf ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Download className="h-3.5 w-3.5" />
              )}
              <span>
                {isExportingPdf ? 'Generant PDF...' : 'Confirmar i descarregar PDF'}
              </span>
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
};
