import React, {useMemo, useState} from 'react';
import {
  ArrowDown,
  ArrowUp,
  BarChart3,
  BookmarkPlus,
  Check,
  CheckSquare,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  Edit3,
  Eye,
  FileText,
  FolderOpen,
  FolderPlus,
  GripVertical,
  Layers,
  Link2,
  Loader2,
  Pencil,
  Plus,
  Presentation,
  Printer,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Square,
  Star,
  Tag,
  Trash2,
  Upload,
  Wrench,
  X,
} from 'lucide-react';
import {
  CURRICULUM_PROCESSES,
  getCycleForLevel,
  getProcessForStrategy,
  MATH_TOPICS,
  PRIMARY_CYCLES,
  PRIMARY_GRADES,
  STRATEGIES,
} from '../data/gimcamaticaData';
import type {
  Challenge,
  CurriculumProcessId,
  DifficultyLevel,
  GradeLevel,
  MathTopicId,
  PrimaryCycle,
  SavedDossier,
  StrategyId,
  WorksheetFormat,
  WorksheetOptions,
} from '../types/gimcamatica';
import {
  buildRandomBatchSlots,
  formatClientErrorMessage,
  generateChallengeBatch,
} from '../utils/batchGenerator';
import {buildShareDossierUrl, copyTextToClipboard} from '../utils/shareChallenge';
import {downloadChallengesAsWord} from '../utils/wordExporter';
import {BankPrintPreviewModal} from './BankPrintPreviewModal';
import {ChallengeDiagram} from './ChallengeDiagram';
import {StrategyDistributionChart} from './StrategyDistributionChart';
import {DossierAnalyticsDashboard} from './DossierAnalyticsDashboard';

const SUGGESTED_BANK_TAGS = [
  '1r Trimestre',
  '2n Trimestre',
  '3r Trimestre',
  'Avaluació',
  'Racó de mates',
  'Cooperatiu',
];

interface ChallengeBankViewProps {
  challenges: Challenge[];
  dossiers: SavedDossier[];
  selectedForPrintIds: string[];
  worksheetOptions: WorksheetOptions;
  onChangeWorksheetOptions: (opts: WorksheetOptions) => void;
  onToggleSelectForPrint: (id: string) => void;
  onSelectAllFiltered: (ids: string[]) => void;
  onClearPrintSelection: () => void;
  onSaveDossier: (name: string, challengeIds: string[], description?: string) => SavedDossier;
  onUpdateDossier: (updated: SavedDossier) => void;
  onDeleteDossier: (id: string) => void;
  onLoadDossier: (dossier: SavedDossier) => void;
  onProjectDossier?: (dossier: SavedDossier) => void;
  onCreateNewChallenge: () => void;
  onAddBatchToBank: (created: Challenge[]) => void;
  onEditChallenge: (challenge: Challenge) => void;
  onDuplicateChallenge: (challenge: Challenge) => void;
  onDeleteChallenge: (id: string) => void;
  onToggleFavorite?: (id: string) => void;
  onUpdateTags?: (id: string, tags: string[]) => void;
  isExportingPdf: boolean;
  onPrintSingle: (challenge: Challenge) => void;
  onNativePrintSingle: (challenge: Challenge) => void;
  onPrintSelected: () => void;
  onNativePrintSelected: () => void;
  onPrintChallengeList: (challenges: Challenge[], customName?: string) => void;
  onNativePrintChallengeList: (challenges: Challenge[]) => void;
  onExportJson: () => void;
  onImportJson: (file: File) => void;
  onResetOfficial: () => void;
  feedbackMessage?: string | null;
}

type BankSectionTab = 'catalog' | 'dossiers';
type OriginFilter = 'all' | 'favorites' | 'custom' | 'official' | 'selected';
type SortOption = 'recent' | 'difficulty-asc' | 'difficulty-desc' | 'strategy' | 'title';
type DossierGroupBy = 'strategy' | 'topic' | 'order';

function formatLabel(fmt?: WorksheetFormat) {
  if (fmt === 'compact-pair') return '2 per full A4';
  if (fmt === 'station-poster') return 'Cartell estació';
  return '1 guiat / A4';
}

function normalizeSearchText(text: string): string {
  return (text || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[-·_]+/g, ' ');
}

function matchesChallengeSearch(challenge: Challenge, tokens: string[]): boolean {
  if (tokens.length === 0) return true;
  const strategy = STRATEGIES.find((s) => s.id === challenge.strategyId);
  const topic = MATH_TOPICS.find((t) => t.id === challenge.topicId);
  const hay = normalizeSearchText(
    [
      challenge.title,
      challenge.topicId,
      challenge.statement,
      challenge.hint,
      challenge.finalAnswer,
      challenge.level,
      strategy?.name ?? '',
      strategy?.verb ?? '',
      topic?.name ?? '',
      topic?.shortName ?? '',
      ...(topic?.curriculumKeywords ?? []),
      ...(challenge.tags ?? []),
    ].join(' '),
  );
  return tokens.every((token) => hay.includes(token));
}

export const ChallengeBankView: React.FC<ChallengeBankViewProps> = ({
  challenges,
  dossiers,
  selectedForPrintIds,
  worksheetOptions,
  onChangeWorksheetOptions,
  onToggleSelectForPrint,
  onSelectAllFiltered,
  onClearPrintSelection,
  onSaveDossier,
  onUpdateDossier,
  onDeleteDossier,
  onLoadDossier,
  onProjectDossier,
  onCreateNewChallenge,
  onAddBatchToBank,
  onEditChallenge,
  onDuplicateChallenge,
  onDeleteChallenge,
  onToggleFavorite,
  onUpdateTags,
  isExportingPdf,
  onPrintSingle,
  onNativePrintSingle,
  onPrintSelected,
  onNativePrintSelected,
  onPrintChallengeList,
  onNativePrintChallengeList,
  onExportJson,
  onImportJson,
  onResetOfficial,
  feedbackMessage,
}) => {
  const [sectionTab, setSectionTab] = useState<BankSectionTab>('catalog');
  const [copiedDossierLinkId, setCopiedDossierLinkId] = useState<string | null>(null);

  // Simplified Catalog filters
  const [searchQuery, setSearchQuery] = useState('');
  const [originFilter, setOriginFilter] = useState<OriginFilter>('all');
  const [tagFilter, setTagFilter] = useState<string>('all');
  const [editingTagsId, setEditingTagsId] = useState<string | null>(null);
  const [tagInputValue, setTagInputValue] = useState('');
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);
  const [processFilter, setProcessFilter] = useState<CurriculumProcessId | 'all'>('all');
  const [strategyFilter, setStrategyFilter] = useState<StrategyId | 'all'>('all');
  const [topicFilter, setTopicFilter] = useState<MathTopicId | 'all'>('all');
  const [cycleFilter, setCycleFilter] = useState<PrimaryCycle | 'all'>('all');
  const [levelFilter, setLevelFilter] = useState<GradeLevel | 'all'>('all');
  const [difficultyFilter, setDifficultyFilter] = useState<DifficultyLevel | 'all'>('all');
  const [sortBy, setSortBy] = useState<SortOption>('recent');

  // Secondary UI panels
  const [showToolsRow, setShowToolsRow] = useState(false);
  const [showBatchPanel, setShowBatchPanel] = useState(false);
  const [showStrategyChart, setShowStrategyChart] = useState(false);
  const [expandedCardIds, setExpandedCardIds] = useState<string[]>([]);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const handleFilterByStrategyFromChart = (strategyId: StrategyId) => {
    setSectionTab('catalog');
    setOriginFilter('all');
    setStrategyFilter(strategyId);
    setShowAdvancedFilters(true);
  };

  // Quick Save Selection -> Dossier inline popover
  const [showQuickSaveDossier, setShowQuickSaveDossier] = useState(false);
  const [quickDossierName, setQuickDossierName] = useState('');
  const [quickDossierNotes, setQuickDossierNotes] = useState('');

  // Dossiers Tab states
  const [showCreateDossierForm, setShowCreateDossierForm] = useState(false);
  const [showDossierAnalytics, setShowDossierAnalytics] = useState(false);
  const [newDossierName, setNewDossierName] = useState('');
  const [newDossierNotes, setNewDossierNotes] = useState('');
  const [editingDossierId, setEditingDossierId] = useState<string | null>(null);
  const [editDossierName, setEditDossierName] = useState('');
  const [editDossierNotes, setEditDossierNotes] = useState('');
  const [confirmDeleteDossierId, setConfirmDeleteDossierId] = useState<string | null>(null);
  const [expandedDossierIds, setExpandedDossierIds] = useState<string[]>([]);
  const [selectedDossierIdForFocus, setSelectedDossierIdForFocus] = useState<string | 'all'>('all');
  const [dossierGroupBy, setDossierGroupBy] = useState<DossierGroupBy>('strategy');
  const [dragDossierItem, setDragDossierItem] = useState<{
    dossierId: string;
    challengeId: string;
  } | null>(null);
  const [dragOverDossierItem, setDragOverDossierItem] = useState<{
    dossierId: string;
    challengeId: string;
  } | null>(null);

  // Print Preview Modal target
  const [previewModalTarget, setPreviewModalTarget] = useState<
    | {mode: 'batch'}
    | {mode: 'single'; challenge: Challenge}
    | {mode: 'dossier'; dossierId: string}
    | null
  >(null);

  // Batch generator state
  const [batchCount, setBatchCount] = useState<number>(5);
  const [batchLevel, setBatchLevel] = useState<GradeLevel>('4t Primària');
  const [batchProgressiveDifficulty, setBatchProgressiveDifficulty] = useState(true);
  const [batchFixedDifficulty, setBatchFixedDifficulty] = useState<DifficultyLevel>(3);
  const [isGeneratingBatch, setIsGeneratingBatch] = useState(false);
  const [batchProgress, setBatchProgress] = useState<string | null>(null);
  const [batchError, setBatchError] = useState<string | null>(null);

  const challengeById = useMemo(
    () => new Map(challenges.map((c) => [c.id, c])),
    [challenges],
  );

  const dossiersByChallengeId = useMemo(() => {
    const map = new Map<string, SavedDossier[]>();
    for (const d of dossiers) {
      for (const chId of d.challengeIds) {
        const list = map.get(chId);
        if (list) {
          list.push(d);
        } else {
          map.set(chId, [d]);
        }
      }
    }
    return map;
  }, [dossiers]);

  const selectedDossierChallenges = useMemo(
    () =>
      selectedForPrintIds
        .map((id) => challengeById.get(id))
        .filter((c): c is Challenge => Boolean(c)),
    [challengeById, selectedForPrintIds],
  );

  const bankStats = useMemo(() => {
    const officialCount = challenges.filter((c) => c.isOfficial).length;
    const customCount = challenges.length - officialCount;
    const favoriteCount = challenges.filter((c) => c.isFavorite).length;
    return {officialCount, customCount, favoriteCount};
  }, [challenges]);

  const allTags = useMemo(() => {
    const counts = new Map<string, number>();
    for (const c of challenges) {
      for (const t of c.tags ?? []) {
        const clean = t.trim();
        if (!clean) continue;
        counts.set(clean, (counts.get(clean) ?? 0) + 1);
      }
    }
    return Array.from(counts.entries()).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'ca'));
  }, [challenges]);

  const activeAdvancedFilterCount =
    (processFilter !== 'all' ? 1 : 0) +
    (strategyFilter !== 'all' ? 1 : 0) +
    (levelFilter !== 'all' ? 1 : 0) +
    (difficultyFilter !== 'all' ? 1 : 0) +
    (sortBy !== 'recent' ? 1 : 0);

  const hasAnyFilter =
    searchQuery.trim() !== '' ||
    topicFilter !== 'all' ||
    cycleFilter !== 'all' ||
    originFilter !== 'all' ||
    tagFilter !== 'all' ||
    activeAdvancedFilterCount > 0;

  const searchTokens = useMemo(
    () => normalizeSearchText(searchQuery).trim().split(/\s+/).filter(Boolean),
    [searchQuery],
  );

  const clearAllFilters = () => {
    setSearchQuery('');
    setOriginFilter('all');
    setTagFilter('all');
    setProcessFilter('all');
    setStrategyFilter('all');
    setTopicFilter('all');
    setCycleFilter('all');
    setLevelFilter('all');
    setDifficultyFilter('all');
    setSortBy('recent');
  };

  const filteredChallenges = useMemo(() => {
    const filtered = challenges.filter((c) => {
      if (processFilter !== 'all' && getProcessForStrategy(c.strategyId).id !== processFilter) {
        return false;
      }
      if (strategyFilter !== 'all' && c.strategyId !== strategyFilter) return false;
      if (topicFilter !== 'all' && c.topicId !== topicFilter) return false;
      if (cycleFilter !== 'all' && getCycleForLevel(c.level) !== cycleFilter) return false;
      if (levelFilter !== 'all' && c.level !== levelFilter) return false;
      if (difficultyFilter !== 'all' && (c.difficulty ?? 3) !== difficultyFilter) return false;
      if (originFilter === 'favorites' && !c.isFavorite) return false;
      if (originFilter === 'custom' && c.isOfficial) return false;
      if (originFilter === 'official' && !c.isOfficial) return false;
      if (originFilter === 'selected' && !selectedForPrintIds.includes(c.id)) return false;
      if (tagFilter !== 'all' && !(c.tags ?? []).includes(tagFilter)) return false;
      if (searchTokens.length > 0 && !matchesChallengeSearch(c, searchTokens)) return false;
      return true;
    });

    if (sortBy === 'recent') {
      return filtered;
    }

    return [...filtered].sort((a, b) => {
      if (sortBy === 'difficulty-asc') return (a.difficulty ?? 3) - (b.difficulty ?? 3);
      if (sortBy === 'difficulty-desc') return (b.difficulty ?? 3) - (a.difficulty ?? 3);
      if (sortBy === 'strategy') return a.strategyId - b.strategyId;
      return a.title.localeCompare(b.title, 'ca');
    });
  }, [
    challenges,
    processFilter,
    strategyFilter,
    topicFilter,
    cycleFilter,
    levelFilter,
    difficultyFilter,
    originFilter,
    tagFilter,
    searchTokens,
    sortBy,
    selectedForPrintIds,
  ]);

  const filteredDossiers = useMemo(() => {
    if (searchTokens.length === 0 && topicFilter === 'all') {
      return dossiers;
    }
    return dossiers.filter((dossier) => {
      const dossierChallenges = dossier.challengeIds
        .map((id) => challengeById.get(id))
        .filter((c): c is Challenge => Boolean(c));

      const matchesTopic =
        topicFilter === 'all' || dossierChallenges.some((c) => c.topicId === topicFilter);
      if (!matchesTopic) return false;

      if (searchTokens.length === 0) return true;

      const dossierText = normalizeSearchText(
        `${dossier.name} ${dossier.description ?? ''}`,
      );
      const matchesMeta = searchTokens.every((t) => dossierText.includes(t));
      if (matchesMeta) return true;

      return dossierChallenges.some((c) => matchesChallengeSearch(c, searchTokens));
    });
  }, [dossiers, challengeById, searchTokens, topicFilter]);

  const handleGenerateBankBatch = async () => {
    const safeCount = Math.max(1, Math.min(12, Math.round(batchCount || 5)));
    setBatchCount(safeCount);
    setIsGeneratingBatch(true);
    setBatchError(null);
    setBatchProgress(`Preparant lot aleatori de ${safeCount} reptes...`);

    try {
      const slots = buildRandomBatchSlots({
        count: safeCount,
        varyContent: true,
        progressiveDifficulty: batchProgressiveDifficulty,
        baseStrategyId: 1,
        baseTopicId: 'mult-div',
        baseDifficulty: batchFixedDifficulty,
        level: batchLevel,
        onlyPriorityStrategies: true,
      });

      const created = await generateChallengeBatch({
        slots,
        level: batchLevel,
        difficulty: batchFixedDifficulty,
        avoidTitles: challenges.map((c) => c.title),
        existingBankLength: challenges.length,
        onChunkProgress: (startNum, endNum, total) => {
          setBatchProgress(`Generant lot per al Banc (${startNum}–${endNum} de ${total})...`);
        },
      });

      if (created.length > 0) {
        onAddBatchToBank(created);
        setShowBatchPanel(false);
        setSectionTab('catalog');
      }
    } catch (err: unknown) {
      const fallback = 'Error connectant amb Gemini per generar el lot de reptes.';
      setBatchError(
        err instanceof Error ? formatClientErrorMessage(err.message, fallback) : fallback,
      );
    } finally {
      setIsGeneratingBatch(false);
      setBatchProgress(null);
    }
  };

  const toggleExpandCard = (id: string) => {
    setExpandedCardIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onImportJson(file);
      e.target.value = '';
    }
  };

  const handleQuickSaveDossier = (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedForPrintIds.length === 0) return;
    onSaveDossier(quickDossierName, selectedForPrintIds, quickDossierNotes);
    setQuickDossierName('');
    setQuickDossierNotes('');
    setShowQuickSaveDossier(false);
  };

  const handleCreateDossierFromTab = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDossierName.trim()) return;
    const idsToSave =
      selectedForPrintIds.length > 0 ? selectedForPrintIds : [];
    const created = onSaveDossier(newDossierName, idsToSave, newDossierNotes);
    setNewDossierName('');
    setNewDossierNotes('');
    setShowCreateDossierForm(false);
    setSelectedDossierIdForFocus(created.id);
  };

  const startEditingDossier = (dossier: SavedDossier) => {
    setEditingDossierId(dossier.id);
    setEditDossierName(dossier.name);
    setEditDossierNotes(dossier.description ?? '');
  };

  const saveEditedDossier = (dossier: SavedDossier) => {
    onUpdateDossier({
      ...dossier,
      name: editDossierName.trim() || dossier.name,
      description: editDossierNotes.trim() || undefined,
    });
    setEditingDossierId(null);
  };

  const reorderChallengeInDossier = (
    dossier: SavedDossier,
    fromId: string,
    toId: string,
  ) => {
    if (fromId === toId) return;
    const ids = [...dossier.challengeIds];
    const fromIdx = ids.indexOf(fromId);
    const toIdx = ids.indexOf(toId);
    if (fromIdx === -1 || toIdx === -1) return;
    const [moved] = ids.splice(fromIdx, 1);
    ids.splice(toIdx, 0, moved);
    onUpdateDossier({
      ...dossier,
      challengeIds: ids,
    });
  };

  const moveChallengeInDossier = (
    dossier: SavedDossier,
    challengeId: string,
    direction: 'up' | 'down',
  ) => {
    const ids = [...dossier.challengeIds];
    const idx = ids.indexOf(challengeId);
    if (idx === -1) return;
    const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
    if (targetIdx < 0 || targetIdx >= ids.length) return;
    const [moved] = ids.splice(idx, 1);
    ids.splice(targetIdx, 0, moved);
    onUpdateDossier({
      ...dossier,
      challengeIds: ids,
    });
  };

  const activePreviewDossier = useMemo(() => {
    if (previewModalTarget?.mode !== 'dossier') return null;
    return dossiers.find((d) => d.id === previewModalTarget.dossierId) ?? null;
  }, [previewModalTarget, dossiers]);

  const modalChallenges = useMemo(() => {
    if (!previewModalTarget) return [];
    if (previewModalTarget.mode === 'single') return [previewModalTarget.challenge];
    if (previewModalTarget.mode === 'dossier') {
      if (!activePreviewDossier) return [];
      return activePreviewDossier.challengeIds
        .map((id) => challengeById.get(id))
        .filter((c): c is Challenge => Boolean(c));
    }
    return selectedDossierChallenges;
  }, [previewModalTarget, activePreviewDossier, challengeById, selectedDossierChallenges]);

  const modalLabel = useMemo(() => {
    if (!previewModalTarget) return '';
    if (previewModalTarget.mode === 'single') return previewModalTarget.challenge.title;
    if (previewModalTarget.mode === 'dossier') {
      return activePreviewDossier
        ? `${activePreviewDossier.name} (${modalChallenges.length} reptes)`
        : 'Dossier seleccionat';
    }
    return `Selecció actual (${selectedDossierChallenges.length} reptes)`;
  }, [previewModalTarget, activePreviewDossier, modalChallenges.length, selectedDossierChallenges.length]);

  return (
    <div className="space-y-5">
      {/* Clear 2-Space Switcher: Individual Challenges vs Classroom Dossiers */}
      <div
        role="tablist"
        aria-label="Canviar entre reptes individuals i dossiers d’aula"
        className="grid grid-cols-1 gap-3 sm:grid-cols-2"
      >
        <button
          type="button"
          role="tab"
          aria-selected={sectionTab === 'catalog'}
          onClick={() => setSectionTab('catalog')}
          className={`flex items-center justify-between gap-4 rounded-3xl border px-4 py-3.5 text-left transition-all ${
            sectionTab === 'catalog'
              ? 'border-teal-600 bg-teal-50/75 shadow-xs ring-1 ring-teal-700/15'
              : 'border-[#E7E0D3] bg-[#FFFDF9] hover:border-stone-300 hover:bg-[#FAF6EE]'
          }`}
        >
          <div className="flex items-center gap-3 min-w-0">
            <div
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl transition-colors ${
                sectionTab === 'catalog'
                  ? 'bg-teal-700 text-white'
                  : 'bg-[#F3EDE2] text-stone-600'
              }`}
            >
              <FileText className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-baseline gap-2">
                <span className="font-display text-base font-bold text-[#1F2429] whitespace-nowrap">
                  Reptes individuals
                </span>
                <span
                  className={`font-mono text-xs font-semibold tabular-nums ${
                    sectionTab === 'catalog' ? 'text-teal-800' : 'text-stone-500'
                  }`}
                >
                  {challenges.length}
                </span>
              </div>
              <p className="mt-0.5 truncate text-xs text-stone-600">
                Problemes solts per cercar, editar o seleccionar
              </p>
            </div>
          </div>
          {sectionTab === 'catalog' && (
            <span className="shrink-0 rounded-full bg-teal-100 px-2.5 py-0.5 text-[11px] font-bold text-teal-900 whitespace-nowrap">
              Actiu
            </span>
          )}
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={sectionTab === 'dossiers'}
          onClick={() => setSectionTab('dossiers')}
          className={`flex items-center justify-between gap-4 rounded-3xl border px-4 py-3.5 text-left transition-all ${
            sectionTab === 'dossiers'
              ? 'border-amber-500 bg-amber-50/75 shadow-xs ring-1 ring-amber-600/15'
              : 'border-[#E7E0D3] bg-[#FFFDF9] hover:border-stone-300 hover:bg-[#FAF6EE]'
          }`}
        >
          <div className="flex items-center gap-3 min-w-0">
            <div
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl transition-colors ${
                sectionTab === 'dossiers'
                  ? 'bg-amber-600 text-white'
                  : 'bg-[#F3EDE2] text-stone-600'
              }`}
            >
              <FolderOpen className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-baseline gap-2">
                <span className="font-display text-base font-bold text-[#1F2429] whitespace-nowrap">
                  Dossiers d’aula
                </span>
                <span
                  className={`font-mono text-xs font-semibold tabular-nums ${
                    sectionTab === 'dossiers' ? 'text-amber-800' : 'text-stone-500'
                  }`}
                >
                  {dossiers.length}
                </span>
              </div>
              <p className="mt-0.5 truncate text-xs text-stone-600">
                Carpetes amb diversos reptes agrupats per imprimir en A4
              </p>
            </div>
          </div>
          {sectionTab === 'dossiers' && (
            <span className="shrink-0 rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-950 whitespace-nowrap">
              Actiu
            </span>
          )}
        </button>
      </div>

      {/* Contextual Section Toolbar */}
      <section
        className={`rounded-3xl border bg-[#FFFDF9] p-5 shadow-[0_4px_18px_-6px_rgba(42,33,24,0.08)] space-y-4 ${
          sectionTab === 'dossiers' ? 'border-amber-200/90' : 'border-[#E7E0D3]'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="min-w-0">
            <h1 className="font-display text-2xl sm:text-[1.75rem] font-bold tracking-tight text-[#1F2429]">
              {sectionTab === 'dossiers' ? 'Dossiers d’aula' : 'Banc de reptes'}
            </h1>
            <p className="mt-1 text-sm text-stone-600">
              {sectionTab === 'dossiers'
                ? 'Agrupa reptes per estratègia o tema, revisa’n la vista A4 i imprimeix-los en un sol PDF.'
                : 'Cerca problemes solts, obre’ls al Taller o selecciona’n diversos per muntar un dossier.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {sectionTab === 'dossiers' ? (
              <>
                <button
                  type="button"
                  onClick={() => setShowCreateDossierForm((v) => !v)}
                  className="flex items-center gap-1.5 whitespace-nowrap rounded-xl bg-orange-600 px-3.5 py-2 text-xs font-bold text-white shadow-2xs transition-colors hover:bg-orange-700"
                >
                  <FolderPlus className="h-3.5 w-3.5" />
                  <span>{showCreateDossierForm ? 'Tancar formulari' : 'Nou dossier'}</span>
                </button>
                {dossiers.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setShowDossierAnalytics((v) => !v)}
                    className={`flex items-center gap-1.5 whitespace-nowrap rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
                      showDossierAnalytics
                        ? 'border-amber-500 bg-amber-50 text-amber-900'
                        : 'border-[#E2D9C8] bg-white text-stone-600 hover:bg-[#FAF7F0] hover:text-[#1F2429]'
                    }`}
                  >
                    <BarChart3 className="h-3.5 w-3.5" />
                    <span>{showDossierAnalytics ? 'Amagar estadístiques' : 'Estadístiques'}</span>
                  </button>
                )}
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={onCreateNewChallenge}
                  className="flex items-center gap-1.5 whitespace-nowrap rounded-xl bg-orange-600 px-3.5 py-2 text-xs font-bold text-white shadow-2xs transition-colors hover:bg-orange-700"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Nou repte</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowBatchPanel((v) => !v)}
                  disabled={isGeneratingBatch}
                  className={`flex items-center gap-1.5 whitespace-nowrap rounded-xl border px-3 py-2 text-xs font-semibold transition-colors disabled:opacity-60 ${
                    showBatchPanel
                      ? 'border-teal-700 bg-teal-50 text-teal-900'
                      : 'border-[#DDD4C5] bg-white text-stone-700 hover:bg-[#FAF7F0]'
                  }`}
                >
                  <Layers className="h-3.5 w-3.5" />
                  <span>Generar lot</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowToolsRow((v) => !v)}
                  className={`flex items-center gap-1.5 whitespace-nowrap rounded-lg border px-3 py-2 text-xs font-medium transition-colors ${
                    showToolsRow || showStrategyChart
                      ? 'border-slate-400 bg-slate-100 text-slate-900'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                  }`}
                >
                  <Wrench className="h-3.5 w-3.5" />
                  <span>Més</span>
                </button>
              </>
            )}
          </div>
        </div>

        {/* Collapsible Utility Row (Strategy chart, JSON backup & reset) */}
        {showToolsRow && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3 text-xs">
            <span className="text-slate-500">
              Anàlisi i còpia de seguretat del banc:
            </span>
            <div className="flex flex-wrap items-center gap-2">
              {sectionTab === 'catalog' && (
                <button
                  type="button"
                  onClick={() => setShowStrategyChart((v) => !v)}
                  className={`flex items-center gap-1.5 whitespace-nowrap rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                    showStrategyChart
                      ? 'border-teal-700 bg-teal-50 text-teal-900'
                      : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <BarChart3 className="h-3.5 w-3.5" />
                  <span>{showStrategyChart ? 'Amagar balanç' : 'Balanç d’estratègies'}</span>
                </button>
              )}
              <button
                type="button"
                onClick={onExportJson}
                className="flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Exportar còpia</span>
              </button>
              <label className="flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50">
                <Upload className="h-3.5 w-3.5" />
                <span>Importar còpia</span>
                <input type="file" accept=".json" onChange={handleFileChange} className="hidden" />
              </label>
              {confirmReset ? (
                <div className="flex items-center gap-1.5 rounded-lg border border-orange-300 bg-orange-50 px-2.5 py-1">
                  <span className="text-[11px] font-medium text-orange-900">
                    Esborrar personalitzats?
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      onResetOfficial();
                      setConfirmReset(false);
                    }}
                    className="whitespace-nowrap rounded bg-orange-700 px-2 py-0.5 text-[11px] font-semibold text-white hover:bg-orange-800"
                  >
                    Confirmar
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="whitespace-nowrap rounded bg-white px-2 py-0.5 text-[11px] font-medium text-slate-700 hover:bg-slate-100"
                  >
                    Cancel·lar
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Restaurar base</span>
                </button>
              )}
            </div>
          </div>
        )}

        {/* Batch Generator Drawer */}
        {showBatchPanel && (
          <div className="space-y-3 border-t border-slate-100 pt-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-xs font-bold text-teal-950">
                  Generador per lots al Banc (estratègies prioritàries del curs × blocs curriculars)
                </h3>
                <p className="text-[11px] text-slate-600">
                  Crea automàticament una combinació variada de reptes calibrats al curs de Primària amb temàtiques actuals 2026 i els afegeix directament al Banc.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowBatchPanel(false)}
                disabled={isGeneratingBatch}
                className="text-xs font-medium text-slate-500 hover:text-slate-800"
              >
                Tancar
              </button>
            </div>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-12 items-end">
              <div className="md:col-span-4 space-y-1">
                <span className="block text-[11px] font-semibold text-slate-700">
                  Nombre de reptes (1–12)
                </span>
                <div className="flex items-center gap-1.5">
                  <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-0.5">
                    {[3, 5, 8, 10].map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setBatchCount(preset)}
                        className={`rounded-md px-2.5 py-1 font-mono text-xs font-semibold tabular-nums transition-colors ${
                          batchCount === preset
                            ? 'bg-teal-700 text-white'
                            : 'text-slate-700 hover:bg-white'
                        }`}
                      >
                        {preset}
                      </button>
                    ))}
                  </div>
                  <input
                    type="number"
                    min={1}
                    max={12}
                    aria-label="Nombre personalitzat de reptes al lot"
                    value={batchCount}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      if (Number.isFinite(val)) {
                        setBatchCount(Math.max(1, Math.min(12, Math.round(val))));
                      }
                    }}
                    className="w-16 rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-center font-mono text-xs font-semibold text-slate-900 tabular-nums focus:border-teal-600 focus:outline-none"
                  />
                </div>
              </div>

              <div className="md:col-span-3 space-y-1">
                <span className="block text-[11px] font-semibold text-slate-700">Curs</span>
                <select
                  value={batchLevel}
                  onChange={(e) => setBatchLevel(e.target.value as GradeLevel)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-900 focus:border-teal-600 focus:outline-none"
                >
                  {PRIMARY_GRADES.map((g) => (
                    <option key={g.level} value={g.level}>
                      {g.level} ({g.ageRange})
                    </option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-3 space-y-1">
                <label className="flex cursor-pointer items-center gap-1.5 text-[11px] font-semibold text-slate-700">
                  <input
                    type="checkbox"
                    checked={batchProgressiveDifficulty}
                    onChange={(e) => setBatchProgressiveDifficulty(e.target.checked)}
                    className="h-3.5 w-3.5 accent-teal-700"
                  />
                  <span>Dificultat progressiva (1→5)</span>
                </label>
                {!batchProgressiveDifficulty ? (
                  <div className="grid grid-cols-5 gap-0.5 rounded-lg bg-slate-100 p-0.5">
                    {([1, 2, 3, 4, 5] as DifficultyLevel[]).map((lvl) => (
                      <button
                        key={lvl}
                        type="button"
                        onClick={() => setBatchFixedDifficulty(lvl)}
                        className={`rounded-md py-1 font-mono text-[11px] font-semibold tabular-nums ${
                          batchFixedDifficulty === lvl
                            ? 'bg-teal-700 text-white'
                            : 'text-slate-700 hover:bg-white'
                        }`}
                      >
                        {lvl}
                      </button>
                    ))}
                  </div>
                ) : (
                  <p className="text-[11px] text-slate-500">Escala automàtica del nivell 1 al 5</p>
                )}
              </div>

              <div className="md:col-span-2">
                <button
                  type="button"
                  onClick={handleGenerateBankBatch}
                  disabled={isGeneratingBatch}
                  className="flex w-full items-center justify-center gap-1.5 whitespace-nowrap rounded-lg bg-teal-700 px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-teal-800 disabled:opacity-60"
                >
                  {isGeneratingBatch ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Layers className="h-3.5 w-3.5" />
                  )}
                  <span>{isGeneratingBatch ? 'Generant...' : `Generar ${batchCount}`}</span>
                </button>
              </div>
            </div>

            {batchProgress && (
              <div className="flex items-center gap-2 rounded-lg border border-teal-200 bg-teal-50/70 px-3 py-2 text-xs font-medium text-teal-900">
                <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-teal-700" />
                <span>{batchProgress}</span>
              </div>
            )}

            {batchError && (
              <div className="rounded-lg border border-orange-200 bg-orange-50 px-3 py-2 text-xs text-orange-900">
                {batchError}
              </div>
            )}
          </div>
        )}

        {/* Real-Time Search Bar & Streamlined Filtering */}
        <div className="space-y-3 border-t border-slate-100 pt-3.5">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="relative flex-1 min-w-0">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                aria-label="Cercar problemes en temps real per títol o contingut matemàtic"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape' && searchQuery) {
                    setSearchQuery('');
                  }
                }}
                placeholder={
                  sectionTab === 'catalog'
                    ? 'Cercar per títol, tema (ex: fraccions, àrees, àlgebra) o enunciat...'
                    : 'Cercar dossier per nom o contingut dels reptes...'
                }
                className="w-full rounded-xl border border-slate-300 bg-slate-50/50 py-2 pl-9 pr-24 text-xs text-slate-900 transition-colors focus:border-teal-600 focus:bg-white focus:outline-none"
              />
              <div className="absolute right-2.5 top-1/2 flex -translate-y-1/2 items-center gap-1.5">
                {(searchQuery.trim() !== '' || topicFilter !== 'all') && (
                  <span className="font-mono text-[11px] font-semibold text-teal-800 tabular-nums">
                    {sectionTab === 'catalog'
                      ? `${filteredChallenges.length}/${challenges.length}`
                      : `${filteredDossiers.length}/${dossiers.length}`}
                  </span>
                )}
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Esborrar cerca"
                    className="rounded-md p-0.5 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>

            {sectionTab === 'catalog' && (
              <select
                aria-label="Filtrar per tema matemàtic"
                value={topicFilter}
                onChange={(e) =>
                  setTopicFilter(
                    e.target.value === 'all' ? 'all' : (e.target.value as MathTopicId),
                  )
                }
                className={`w-full sm:w-60 rounded-xl border px-3 py-2 text-xs font-medium transition-colors focus:border-teal-600 focus:outline-none ${
                  topicFilter !== 'all'
                    ? 'border-teal-600 bg-teal-50/60 text-teal-950'
                    : 'border-slate-300 bg-white text-slate-800'
                }`}
              >
                <option value="all">Tots els temes matemàtics</option>
                {MATH_TOPICS.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            )}
          </div>

          {sectionTab === 'catalog' ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2.5">
                {/* Origin & Cycle Quick Tabs */}
                <div className="flex flex-wrap items-center gap-1.5">
                  {(
                    [
                      {id: 'all', label: `Tots (${challenges.length})`},
                      {id: 'favorites', label: `★ Favorits (${bankStats.favoriteCount})`},
                      {id: 'custom', label: `Propis i IA (${bankStats.customCount})`},
                      {id: 'official', label: `Base (${bankStats.officialCount})`},
                      {id: 'selected', label: `Seleccionats (${selectedForPrintIds.length})`},
                    ] as {id: OriginFilter; label: string}[]
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setOriginFilter(tab.id)}
                      className={`whitespace-nowrap rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
                        originFilter === tab.id
                          ? tab.id === 'favorites'
                            ? 'bg-amber-600 text-white'
                            : 'bg-teal-700 text-white'
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}

                  <span className="mx-1 h-4 w-px bg-slate-200" aria-hidden="true" />

                  <button
                    type="button"
                    onClick={() => {
                      setCycleFilter('all');
                      setLevelFilter('all');
                    }}
                    className={`whitespace-nowrap rounded-lg px-2 py-1.5 text-xs font-medium transition-colors ${
                      cycleFilter === 'all'
                        ? 'bg-slate-800 text-white'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    Tots els cicles
                  </button>
                  {PRIMARY_CYCLES.map((cycle) => (
                    <button
                      key={cycle.id}
                      type="button"
                      onClick={() => {
                        setCycleFilter(cycleFilter === cycle.id ? 'all' : cycle.id);
                        setLevelFilter('all');
                      }}
                      className={`whitespace-nowrap rounded-lg px-2 py-1.5 text-xs font-medium transition-colors ${
                        cycleFilter === cycle.id
                          ? 'bg-teal-700 text-white'
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                      }`}
                    >
                      {cycle.id} · {cycle.grades.map((g) => g.split(' ')[0]).join('–')}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowAdvancedFilters((v) => !v)}
                    className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                      showAdvancedFilters || activeAdvancedFilterCount > 0
                        ? 'border-teal-700 bg-teal-50 text-teal-900'
                        : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <SlidersHorizontal className="h-3.5 w-3.5" />
                    <span>
                      Més filtres
                      {activeAdvancedFilterCount > 0 ? ` (${activeAdvancedFilterCount})` : ''}
                    </span>
                  </button>
                  {hasAnyFilter && (
                    <button
                      type="button"
                      onClick={clearAllFilters}
                      className="whitespace-nowrap text-xs font-medium text-teal-700 hover:underline"
                    >
                      Reiniciar
                    </button>
                  )}
                </div>
              </div>

              {allTags.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500">
                    <Tag className="h-3 w-3 text-teal-700" />
                    <span>Etiquetes:</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => setTagFilter('all')}
                    className={`whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] font-medium transition-colors ${
                      tagFilter === 'all'
                        ? 'bg-slate-800 text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    Totes
                  </button>
                  {allTags.map(([tagName, count]) => (
                    <button
                      key={tagName}
                      type="button"
                      onClick={() => setTagFilter(tagFilter === tagName ? 'all' : tagName)}
                      className={`whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] font-medium transition-colors ${
                        tagFilter === tagName
                          ? 'bg-teal-700 text-white'
                          : 'bg-teal-50 text-teal-900 ring-1 ring-inset ring-teal-200 hover:bg-teal-100'
                      }`}
                    >
                      #{tagName} ({count})
                    </button>
                  ))}
                </div>
              )}

              {showAdvancedFilters && (
                <div className="grid grid-cols-1 gap-2 rounded-xl bg-slate-50 p-3 sm:grid-cols-2 lg:grid-cols-5">
                  <select
                    aria-label="Filtrar per procés curricular"
                    value={processFilter}
                    onChange={(e) =>
                      setProcessFilter(
                        e.target.value === 'all'
                          ? 'all'
                          : (e.target.value as CurriculumProcessId),
                      )
                    }
                    className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-teal-600 focus:outline-none"
                  >
                    <option value="all">Tots els 4 processos (D175)</option>
                    {CURRICULUM_PROCESSES.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.code} · {p.name}
                      </option>
                    ))}
                  </select>

                  <select
                    aria-label="Filtrar per estratègia"
                    value={strategyFilter}
                    onChange={(e) =>
                      setStrategyFilter(
                        e.target.value === 'all' ? 'all' : (Number(e.target.value) as StrategyId),
                      )
                    }
                    className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-teal-600 focus:outline-none"
                  >
                    <option value="all">Totes les 12 estratègies</option>
                    {STRATEGIES.map((s) => (
                      <option key={s.id} value={s.id}>
                        {String(s.id).padStart(2, '0')}. {s.name}
                      </option>
                    ))}
                  </select>

                  <select
                    aria-label="Filtrar per curs"
                    value={levelFilter}
                    onChange={(e) =>
                      setLevelFilter(
                        e.target.value === 'all' ? 'all' : (e.target.value as GradeLevel),
                      )
                    }
                    className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-teal-600 focus:outline-none"
                  >
                    <option value="all">Tots els cursos (1r–6è)</option>
                    {PRIMARY_GRADES.map((g) => (
                      <option key={g.level} value={g.level}>
                        {g.level} ({g.ageRange})
                      </option>
                    ))}
                  </select>

                  <select
                    aria-label="Filtrar per nivell de dificultat"
                    value={difficultyFilter}
                    onChange={(e) =>
                      setDifficultyFilter(
                        e.target.value === 'all'
                          ? 'all'
                          : (Number(e.target.value) as DifficultyLevel),
                      )
                    }
                    className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-teal-600 focus:outline-none"
                  >
                    <option value="all">Totes les dificultats</option>
                    <option value={1}>Nivell 1/5 · Molt accessible</option>
                    <option value={2}>Nivell 2/5 · Accessible</option>
                    <option value={3}>Nivell 3/5 · Equilibrat</option>
                    <option value={4}>Nivell 4/5 · Exigent</option>
                    <option value={5}>Nivell 5/5 · Avançat</option>
                  </select>

                  <select
                    aria-label="Ordenar reptes"
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as SortOption)}
                    className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-teal-600 focus:outline-none"
                  >
                    <option value="recent">Ordre: Més recents</option>
                    <option value="difficulty-asc">Dificultat: 1 → 5</option>
                    <option value="difficulty-desc">Dificultat: 5 → 1</option>
                    <option value="strategy">Estratègia: 01 → 12</option>
                    <option value="title">Títol: A → Z</option>
                  </select>
                </div>
              )}
            </>
          ) : (
            (searchQuery.trim() !== '' || topicFilter !== 'all') && (
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
                <span className="tabular-nums">
                  Mostrant {filteredDossiers.length} de {dossiers.length} dossiers coincidents
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setTopicFilter('all');
                  }}
                  className="font-medium text-teal-700 hover:underline"
                >
                  Netejar cerca
                </button>
              </div>
            )
          )}
        </div>

        {feedbackMessage && (
          <div className="rounded-lg border border-teal-200 bg-teal-50 px-3 py-2 text-xs font-medium text-teal-900">
            {feedbackMessage}
          </div>
        )}
      </section>

      {/* TAB 1: CATALOG */}
      {sectionTab === 'catalog' ? (
        <div className="space-y-4">
          {showStrategyChart && (
            <StrategyDistributionChart
              dossiers={dossiers}
              challenges={challenges}
              onFilterByStrategy={handleFilterByStrategyFromChart}
            />
          )}

          {/* Compact Contextual Selection Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs">
            <div className="flex flex-wrap items-center gap-3 text-slate-600">
              <span className="font-mono font-semibold text-slate-900 tabular-nums">
                {selectedForPrintIds.length > 0
                  ? `${selectedForPrintIds.length} reptes seleccionats`
                  : `Mostrant ${filteredChallenges.length} reptes`}
              </span>
              <button
                type="button"
                onClick={() => onSelectAllFiltered(filteredChallenges.map((c) => c.id))}
                disabled={filteredChallenges.length === 0}
                className="font-medium text-teal-700 hover:underline disabled:opacity-40"
              >
                Seleccionar filtrats ({filteredChallenges.length})
              </button>
              {selectedForPrintIds.length > 0 && (
                <button
                  type="button"
                  onClick={onClearPrintSelection}
                  className="font-medium text-slate-500 hover:underline"
                >
                  Buidar selecció
                </button>
              )}
            </div>

            {selectedForPrintIds.length > 0 && (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowQuickSaveDossier((v) => !v)}
                  className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-teal-600 bg-teal-50 px-3 py-1.5 text-xs font-semibold text-teal-900 transition-colors hover:bg-teal-100"
                >
                  <BookmarkPlus className="h-3.5 w-3.5" />
                  <span>Desar com a dossier</span>
                </button>
                <button
                  type="button"
                  disabled={isExportingPdf}
                  onClick={() => setPreviewModalTarget({mode: 'batch'})}
                  className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-teal-700 px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-teal-800 disabled:opacity-50"
                >
                  {isExportingPdf ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Eye className="h-3.5 w-3.5" />
                  )}
                  <span>Previsualitzar PDF ({selectedForPrintIds.length})</span>
                </button>
                <button
                  type="button"
                  onClick={onNativePrintSelected}
                  className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
                >
                  <Printer className="h-3.5 w-3.5" />
                  <span>Imprimir</span>
                </button>
              </div>
            )}
          </div>

          {/* Inline Form to Name & Save Selection as a Dossier */}
          {showQuickSaveDossier && selectedForPrintIds.length > 0 && (
            <form
              onSubmit={handleQuickSaveDossier}
              className="flex flex-wrap items-end gap-3 rounded-xl border border-teal-200 bg-teal-50/50 p-4"
            >
              <label className="flex-1 min-w-[200px] text-xs font-semibold text-slate-800">
                Nom del dossier
                <input
                  type="text"
                  required
                  value={quickDossierName}
                  onChange={(e) => setQuickDossierName(e.target.value)}
                  placeholder="Ex: Dossier 4t Primària · Tardor"
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-normal text-slate-900 focus:border-teal-600 focus:outline-none"
                />
              </label>
              <label className="flex-1 min-w-[200px] text-xs font-semibold text-slate-800">
                Descripció / grup classe (opcional)
                <input
                  type="text"
                  value={quickDossierNotes}
                  onChange={(e) => setQuickDossierNotes(e.target.value)}
                  placeholder="Ex: Estacions del pati per a 6è A i B"
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-normal text-slate-900 focus:border-teal-600 focus:outline-none"
                />
              </label>
              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-teal-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-teal-800"
                >
                  <Check className="h-3.5 w-3.5" />
                  <span>Desar dossier ({selectedForPrintIds.length})</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowQuickSaveDossier(false)}
                  className="whitespace-nowrap rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  Cancel·lar
                </button>
              </div>
            </form>
          )}

          {/* Challenges Grid */}
          {filteredChallenges.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center space-y-2">
              <p className="font-display text-base font-semibold text-slate-800">
                No s’ha trobat cap repte amb aquests filtres
              </p>
              <p className="text-xs text-slate-500">
                Prova de reiniciar els filtres o genera un nou lot de problemes directament aquí.
              </p>
              {hasAnyFilter && (
                <button
                  type="button"
                  onClick={clearAllFilters}
                  className="mt-2 inline-flex items-center rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Mostrar tots els reptes
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {filteredChallenges.map((ch) => {
                const strategy = STRATEGIES.find((s) => s.id === ch.strategyId) ?? STRATEGIES[0];
                const topic = MATH_TOPICS.find((t) => t.id === ch.topicId) ?? MATH_TOPICS[0];
                const isSelected = selectedForPrintIds.includes(ch.id);
                const isExpanded = expandedCardIds.includes(ch.id);
                const isConfirmingDelete = confirmDeleteId === ch.id;
                const difficultyValue = ch.difficulty ?? 3;
                const memberDossiers = dossiersByChallengeId.get(ch.id) ?? [];

                return (
                  <article
                    key={ch.id}
                    className={`flex flex-col justify-between rounded-2xl border bg-white p-5 transition-colors ${
                      isSelected ? 'border-teal-600 ring-1 ring-teal-600/20' : 'border-slate-200'
                    }`}
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-start justify-between gap-3">
                        <div className="text-xs text-slate-500">
                          <span className="font-semibold text-slate-800">
                            {String(strategy.id).padStart(2, '0')}. {strategy.name}
                          </span>
                          <span className="mx-1.5" aria-hidden="true">·</span>
                          <span title={topic.name}>{topic.shortName}</span>
                          <span className="mx-1.5" aria-hidden="true">·</span>
                          <span>{ch.level}</span>
                          <span className="mx-1.5" aria-hidden="true">·</span>
                          <span className="font-mono text-teal-800 tabular-nums">
                            {difficultyValue}/5
                          </span>
                          {memberDossiers.length > 0 && (
                            <>
                              <span className="mx-1.5" aria-hidden="true">·</span>
                              <button
                                type="button"
                                onClick={() => {
                                  setSectionTab('dossiers');
                                  setSelectedDossierIdForFocus(
                                    memberDossiers.length === 1 ? memberDossiers[0].id : 'all',
                                  );
                                }}
                                title={memberDossiers.map((d) => d.name).join(', ')}
                                className="font-medium text-amber-800 hover:underline"
                              >
                                {memberDossiers.length === 1
                                  ? `Dossier: ${memberDossiers[0].name}`
                                  : `En ${memberDossiers.length} dossiers`}
                              </button>
                            </>
                          )}
                        </div>

                        <div className="flex shrink-0 items-center gap-1">
                          {onToggleFavorite && (
                            <button
                              type="button"
                              onClick={() => onToggleFavorite(ch.id)}
                              aria-label={
                                ch.isFavorite
                                  ? `Treure ${ch.title} de favorits`
                                  : `Marcar ${ch.title} com a favorit`
                              }
                              title={ch.isFavorite ? 'Treure de favorits' : 'Marcar com a favorit'}
                              className={`inline-flex items-center justify-center rounded-md p-1 transition-colors ${
                                ch.isFavorite
                                  ? 'bg-amber-50 text-amber-500 hover:bg-amber-100'
                                  : 'text-slate-400 hover:bg-slate-100 hover:text-amber-500'
                              }`}
                            >
                              <Star
                                className={`h-4 w-4 ${ch.isFavorite ? 'fill-amber-400 text-amber-500' : ''}`}
                              />
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => onToggleSelectForPrint(ch.id)}
                            aria-label={`Seleccionar ${ch.title} per al dossier`}
                            className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-md px-2 py-1 text-[11px] font-semibold transition-colors ${
                              isSelected
                                ? 'bg-teal-50 text-teal-800'
                                : 'text-slate-500 hover:bg-slate-100 hover:text-slate-800'
                            }`}
                          >
                            {isSelected ? (
                              <CheckSquare className="h-4 w-4 text-teal-700" />
                            ) : (
                              <Square className="h-4 w-4" />
                            )}
                            <span>{isSelected ? 'Seleccionat' : 'Seleccionar'}</span>
                          </button>
                        </div>
                      </div>

                      <h3 className="font-display text-lg font-bold text-slate-900">{ch.title}</h3>
                      <p
                        className={`text-sm leading-relaxed text-slate-600 ${
                          isExpanded ? '' : 'line-clamp-3'
                        }`}
                      >
                        {ch.statement}
                      </p>

                      {/* Tags row & inline tag editor */}
                      {onUpdateTags && (
                        <div className="space-y-1.5 pt-0.5">
                          <div className="flex flex-wrap items-center gap-1.5">
                            {(ch.tags ?? []).map((tagName) => (
                              <span
                                key={tagName}
                                className="inline-flex items-center gap-1 rounded-full bg-teal-50 px-2 py-0.5 text-[10.5px] font-medium text-teal-900 ring-1 ring-inset ring-teal-200"
                              >
                                <button
                                  type="button"
                                  onClick={() =>
                                    setTagFilter(tagFilter === tagName ? 'all' : tagName)
                                  }
                                  className="hover:underline"
                                  title={`Filtrar per #${tagName}`}
                                >
                                  #{tagName}
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    onUpdateTags(
                                      ch.id,
                                      (ch.tags ?? []).filter((t) => t !== tagName),
                                    )
                                  }
                                  aria-label={`Eliminar etiqueta ${tagName}`}
                                  className="rounded-full text-teal-700/70 hover:text-teal-950"
                                >
                                  <X className="h-2.5 w-2.5" />
                                </button>
                              </span>
                            ))}
                            <button
                              type="button"
                              onClick={() => {
                                if (editingTagsId === ch.id) {
                                  setEditingTagsId(null);
                                  setTagInputValue('');
                                } else {
                                  setEditingTagsId(ch.id);
                                  setTagInputValue('');
                                }
                              }}
                              className="inline-flex items-center gap-1 rounded-full border border-dashed border-slate-300 px-2 py-0.5 text-[10.5px] font-medium text-slate-500 transition-colors hover:border-teal-500 hover:bg-teal-50/50 hover:text-teal-800"
                            >
                              <Tag className="h-2.5 w-2.5" />
                              <span>{editingTagsId === ch.id ? 'Tancar' : '+ Etiqueta'}</span>
                            </button>
                          </div>

                          {editingTagsId === ch.id && (
                            <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-2.5 space-y-2">
                              <form
                                onSubmit={(e) => {
                                  e.preventDefault();
                                  const nextTag = tagInputValue.trim();
                                  if (!nextTag) return;
                                  onUpdateTags(ch.id, [...(ch.tags ?? []), nextTag]);
                                  setTagInputValue('');
                                }}
                                className="flex items-center gap-1.5"
                              >
                                <input
                                  type="text"
                                  value={tagInputValue}
                                  onChange={(e) => setTagInputValue(e.target.value)}
                                  placeholder="Ex. 1r Trimestre, Avaluació..."
                                  className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none"
                                  autoFocus
                                />
                                <button
                                  type="submit"
                                  className="shrink-0 rounded-lg bg-teal-700 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-teal-800"
                                >
                                  Afegir
                                </button>
                              </form>
                              <div className="flex flex-wrap gap-1">
                                {SUGGESTED_BANK_TAGS.filter(
                                  (s) => !(ch.tags ?? []).includes(s),
                                ).map((suggestion) => (
                                  <button
                                    key={suggestion}
                                    type="button"
                                    onClick={() =>
                                      onUpdateTags(ch.id, [...(ch.tags ?? []), suggestion])
                                    }
                                    className="rounded-full border border-slate-200 bg-white px-2 py-0.5 text-[10px] font-medium text-slate-600 hover:border-teal-400 hover:bg-teal-50 hover:text-teal-900"
                                  >
                                    + {suggestion}
                                  </button>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      )}

                      {isExpanded && (
                        <div className="space-y-3 border-t border-slate-100 pt-3">
                          {ch.diagram.type !== 'none' && (
                            <ChallengeDiagram diagram={ch.diagram} compact />
                          )}

                          {ch.manipulatives && ch.manipulatives.length > 0 && (
                            <div className="rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs text-slate-700">
                              <span className="font-semibold text-slate-900">Materials manipulatius: </span>
                              {ch.manipulatives.join(' · ')}
                            </div>
                          )}

                          {ch.hint && (
                            <div className="rounded-lg border border-orange-200 bg-orange-50/50 px-3 py-2 text-xs text-slate-700">
                              <span className="font-semibold text-orange-800">Pista: </span>
                              {ch.hint}
                            </div>
                          )}

                          {ch.highCeilingExtension?.trim() && (
                            <div className="rounded-lg border border-amber-200 bg-amber-50/50 px-3 py-2 text-xs text-slate-700">
                              <span className="font-semibold text-amber-900">Sostre alt · I si...? </span>
                              {ch.highCeilingExtension}
                            </div>
                          )}

                          {(ch.solutionSteps.length > 0 || ch.finalAnswer || ch.teacherGuide) && (
                            <div className="rounded-lg border border-teal-200 bg-teal-50/40 px-3 py-2.5 text-xs text-slate-700 space-y-2">
                              <div className="space-y-1.5">
                                <div className="font-semibold text-teal-900">Solucionari docent</div>
                                {ch.solutionSteps.filter((s) => s.trim()).length > 0 && (
                                  <ol className="list-decimal space-y-0.5 pl-4 leading-relaxed">
                                    {ch.solutionSteps
                                      .filter((s) => s.trim())
                                      .map((step, i) => (
                                        <li key={i}>{step}</li>
                                      ))}
                                  </ol>
                                )}
                                {ch.finalAnswer && (
                                  <p className="font-semibold text-slate-900 pt-0.5">
                                    Resposta: {ch.finalAnswer}
                                  </p>
                                )}
                              </div>

                              {ch.teacherGuide && (
                                <div className="space-y-1.5 border-t border-teal-200/80 pt-2 text-[11.5px] leading-snug text-slate-700">
                                  <div className="font-semibold text-slate-900">
                                    Guia docent · Conversa matemàtica i gestió d’aula
                                  </div>
                                  {ch.teacherGuide.expectedApproaches.filter((a) => a.trim()).length >
                                    0 && (
                                    <div>
                                      <span className="font-semibold text-slate-800">
                                        Camins possibles:{' '}
                                      </span>
                                      <span>
                                        {ch.teacherGuide.expectedApproaches
                                          .filter((a) => a.trim())
                                          .join(' · ')}
                                      </span>
                                    </div>
                                  )}
                                  {ch.teacherGuide.commonErrors.filter((e) => e.trim()).length >
                                    0 && (
                                    <div>
                                      <span className="font-semibold text-slate-800">
                                        Errors habituals:{' '}
                                      </span>
                                      <span>
                                        {ch.teacherGuide.commonErrors
                                          .filter((e) => e.trim())
                                          .join(' · ')}
                                      </span>
                                    </div>
                                  )}
                                  {ch.teacherGuide.unblockingQuestions.filter((q) => q.trim())
                                    .length > 0 && (
                                    <div>
                                      <span className="font-semibold text-slate-800">
                                        Preguntes de desbloqueig:{' '}
                                      </span>
                                      <span>
                                        {ch.teacherGuide.unblockingQuestions
                                          .filter((q) => q.trim())
                                          .join(' · ')}
                                      </span>
                                    </div>
                                  )}
                                  {ch.teacherGuide.convincingPrompt?.trim() && (
                                    <div>
                                      <span className="font-semibold text-teal-900">
                                        Per convèncer i justificar:{' '}
                                      </span>
                                      <span>{ch.teacherGuide.convincingPrompt}</span>
                                    </div>
                                  )}
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Dossier Distribution Badges / Toggles */}
                    <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-slate-100 pt-2.5 text-[11px]">
                      <span className="font-semibold text-slate-700 flex items-center gap-1">
                        <FolderOpen className="h-3.5 w-3.5 text-teal-700" />
                        <span>Dossiers:</span>
                      </span>
                      {dossiers.length === 0 ? (
                        <span className="text-slate-400 italic">Cap dossier desat</span>
                      ) : (
                        dossiers.map((d) => {
                          const isInDossier = d.challengeIds.includes(ch.id);
                          return (
                            <button
                              key={d.id}
                              type="button"
                              onClick={() => {
                                const nextIds = isInDossier
                                  ? d.challengeIds.filter((id) => id !== ch.id)
                                  : [...d.challengeIds, ch.id];
                                onUpdateDossier({
                                  ...d,
                                  challengeIds: nextIds,
                                  updatedAt: new Date().toISOString().slice(0, 10),
                                });
                              }}
                              className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 font-medium transition-colors ${
                                isInDossier
                                  ? 'bg-teal-100 text-teal-900 border border-teal-300 shadow-2xs'
                                  : 'bg-slate-100 text-slate-600 border border-slate-200 hover:bg-slate-200'
                              }`}
                              title={isInDossier ? `Treure de "${d.name}"` : `Afegir a "${d.name}"`}
                            >
                              <span>{d.name}</span>
                              <span className="font-bold">{isInDossier ? '✓' : '+'}</span>
                            </button>
                          );
                        })
                      )}
                    </div>

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onEditChallenge(ch)}
                          className="flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                          <span>Obrir al taller</span>
                        </button>
                        <button
                          type="button"
                          disabled={isExportingPdf}
                          onClick={() => setPreviewModalTarget({mode: 'single', challenge: ch})}
                          title="Previsualitzar en A4 abans d’exportar a PDF"
                          className="flex items-center gap-1 whitespace-nowrap rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          <span>Vista A4</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleExpandCard(ch.id)}
                          className="flex items-center gap-1 whitespace-nowrap rounded-lg px-2 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                        >
                          {isExpanded ? (
                            <ChevronUp className="h-3.5 w-3.5" />
                          ) : (
                            <ChevronDown className="h-3.5 w-3.5" />
                          )}
                          <span>{isExpanded ? 'Menys' : 'Detalls'}</span>
                        </button>
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onDuplicateChallenge(ch)}
                          title="Duplicar repte"
                          className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg px-2 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                        >
                          <Copy className="h-3.5 w-3.5" />
                          <span className="hidden sm:inline">Duplicar</span>
                        </button>

                        {!ch.isOfficial &&
                          (isConfirmingDelete ? (
                            <div className="flex items-center gap-1 rounded-lg border border-orange-200 bg-orange-50 px-2 py-1">
                              <button
                                type="button"
                                onClick={() => {
                                  onDeleteChallenge(ch.id);
                                  setConfirmDeleteId(null);
                                }}
                                className="whitespace-nowrap rounded bg-orange-700 px-2 py-0.5 text-[11px] font-semibold text-white hover:bg-orange-800"
                              >
                                Eliminar
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="whitespace-nowrap rounded bg-white px-2 py-0.5 text-[11px] font-medium text-slate-700 hover:bg-slate-100"
                              >
                                No
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(ch.id)}
                              title="Eliminar repte"
                              className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg px-2 py-1.5 text-xs font-medium text-orange-700 hover:bg-orange-50"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          ))}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        /* TAB 2: STREAMLINED DOSSIERS MENU */
        <div className="space-y-4">
          {/* Collapsible Create Named Dossier Form (triggered from top "Nou dossier" button) */}
          {showCreateDossierForm && (
            <form
              onSubmit={handleCreateDossierFromTab}
              className="rounded-2xl border border-amber-200 bg-white p-4 shadow-xs space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <FolderPlus className="h-4 w-4 text-amber-700" />
                  <h3 className="font-display text-sm font-bold text-slate-900">
                    Nou dossier d’aula
                  </h3>
                </div>
                <span className="text-xs text-slate-500">
                  {selectedForPrintIds.length > 0
                    ? `Inclourà els ${selectedForPrintIds.length} reptes seleccionats`
                    : 'Hi podràs afegir reptes en qualsevol moment'}
                </span>
              </div>

              <div className="grid grid-cols-1 gap-2.5 md:grid-cols-12 items-end">
                <label className="md:col-span-5 text-xs font-semibold text-slate-700">
                  Nom del dossier
                  <input
                    type="text"
                    required
                    value={newDossierName}
                    onChange={(e) => setNewDossierName(e.target.value)}
                    placeholder="Ex: Gimcana 6è · Geometria"
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-normal text-slate-900 focus:border-amber-600 focus:outline-none"
                  />
                </label>

                <label className="md:col-span-5 text-xs font-semibold text-slate-700">
                  Descripció o grup (opcional)
                  <input
                    type="text"
                    value={newDossierNotes}
                    onChange={(e) => setNewDossierNotes(e.target.value)}
                    placeholder="Ex: 3r A · 4 estacions de geometria"
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-normal text-slate-900 focus:border-amber-600 focus:outline-none"
                  />
                </label>

                <div className="md:col-span-2 flex items-center gap-1.5">
                  <button
                    type="submit"
                    className="flex flex-1 items-center justify-center gap-1 whitespace-nowrap rounded-lg bg-amber-700 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-amber-800"
                  >
                    <Check className="h-3.5 w-3.5" />
                    <span>Crear</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowCreateDossierForm(false)}
                    aria-label="Cancel·lar"
                    className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-500 hover:bg-slate-50 hover:text-slate-800"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </form>
          )}

          {/* Clean Single-Row Quick Dossier Selector & Grouping Switch at the Top */}
          {dossiers.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200/80 bg-white px-3.5 py-2.5">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="mr-1 text-xs font-semibold text-slate-500 whitespace-nowrap">
                  Dossier:
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedDossierIdForFocus('all')}
                  className={`whitespace-nowrap rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors ${
                    selectedDossierIdForFocus === 'all'
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  Tots ({dossiers.length})
                </button>
                {dossiers.map((d) => {
                  const count = d.challengeIds.filter((id) => challengeById.has(id)).length;
                  const isActive = selectedDossierIdForFocus === d.id;
                  return (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() =>
                        setSelectedDossierIdForFocus(isActive ? 'all' : d.id)
                      }
                      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors ${
                        isActive
                          ? 'bg-amber-700 text-white'
                          : 'bg-slate-100 text-slate-700 hover:bg-amber-50 hover:text-amber-950'
                      }`}
                    >
                      <span className="max-w-[180px] truncate">{d.name}</span>
                      <span
                        className={`font-mono text-[11px] tabular-nums ${
                          isActive ? 'text-amber-100' : 'text-slate-500'
                        }`}
                      >
                        {count}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <span className="text-xs font-semibold text-slate-500 whitespace-nowrap">
                  Agrupar:
                </span>
                <div
                  role="group"
                  aria-label="Agrupar problemes dins dels dossiers"
                  className="flex items-center gap-0.5 rounded-lg bg-slate-100 p-0.5"
                >
                  {(
                    [
                      {id: 'strategy', label: 'Per estratègia'},
                      {id: 'topic', label: 'Per contingut'},
                      {id: 'order', label: 'Ordre'},
                    ] as {id: DossierGroupBy; label: string}[]
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setDossierGroupBy(opt.id)}
                      className={`whitespace-nowrap rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
                        dossierGroupBy === opt.id
                          ? 'bg-white text-slate-900 shadow-2xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Saved Dossiers List */}
          {dossiers.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center space-y-3">
              <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
                <FolderOpen className="h-5 w-5" />
              </div>
              <h3 className="font-display text-base font-bold text-slate-900">
                Encara no tens cap dossier
              </h3>
              <p className="mx-auto max-w-md text-xs leading-relaxed text-slate-500">
                Crea un dossier nou aquí o selecciona reptes a la pestanya «Reptes» per agrupar-los i imprimir-los junts en A4.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setShowCreateDossierForm(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-teal-800"
                >
                  <FolderPlus className="h-3.5 w-3.5" />
                  <span>Crear el primer dossier</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSectionTab('catalog')}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <span>Seleccionar reptes</span>
                </button>
              </div>
            </div>
          ) : filteredDossiers.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center space-y-2">
              <p className="font-display text-base font-semibold text-slate-800">
                Cap dossier coincideix amb la cerca
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setTopicFilter('all');
                }}
                className="mt-2 inline-flex items-center rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Mostrar tots els dossiers ({dossiers.length})
              </button>
            </div>
          ) : (
            (() => {
              const hasActiveFocus =
                selectedDossierIdForFocus !== 'all' &&
                filteredDossiers.some((d) => d.id === selectedDossierIdForFocus);
              const displayedDossiers = hasActiveFocus
                ? filteredDossiers.filter((d) => d.id === selectedDossierIdForFocus)
                : filteredDossiers;

              return (
                <div
                  className={
                    hasActiveFocus
                      ? 'grid grid-cols-1 gap-4'
                      : 'grid grid-cols-1 gap-4 md:grid-cols-2'
                  }
                >
                  {displayedDossiers.map((dossier) => {
                    const dossierChallenges = dossier.challengeIds
                      .map((id) => challengeById.get(id))
                      .filter((c): c is Challenge => Boolean(c));
                    const isSearchFilteringDossier =
                      searchTokens.length > 0 || topicFilter !== 'all';
                    const matchingDossierChallenges = isSearchFilteringDossier
                      ? dossierChallenges.filter((c) => {
                          if (topicFilter !== 'all' && c.topicId !== topicFilter) return false;
                          return matchesChallengeSearch(c, searchTokens);
                        })
                      : dossierChallenges;
                    const defaultVisibleLimit = hasActiveFocus ? matchingDossierChallenges.length : 4;
                    const isDossierListExpanded = expandedDossierIds.includes(dossier.id);
                    const visibleDossierChallenges =
                      isSearchFilteringDossier || isDossierListExpanded
                        ? matchingDossierChallenges
                        : matchingDossierChallenges.slice(0, defaultVisibleLimit);
                    const hiddenCount =
                      !isSearchFilteringDossier && !isDossierListExpanded
                        ? Math.max(0, matchingDossierChallenges.length - defaultVisibleLimit)
                        : 0;

                    const isEditing = editingDossierId === dossier.id;
                    const isConfirmingDel = confirmDeleteDossierId === dossier.id;
                    const strategyCount = new Set(dossierChallenges.map((c) => c.strategyId)).size;
                    const topicCount = new Set(dossierChallenges.map((c) => c.topicId)).size;
                    const diffs = dossierChallenges.map((c) => c.difficulty ?? 3);
                    const diffSummary =
                      diffs.length === 0
                        ? null
                        : Math.min(...diffs) === Math.max(...diffs)
                          ? `Nivell ${diffs[0]}/5`
                          : `Nivells ${Math.min(...diffs)}–${Math.max(...diffs)}/5`;

                    const groupedDossierChallenges =
                      dossierGroupBy === 'strategy'
                        ? STRATEGIES.map((strategy) => ({
                            key: `strategy-${strategy.id}`,
                            label: `${String(strategy.id).padStart(2, '0')} · ${strategy.name}`,
                            items: matchingDossierChallenges.filter(
                              (c) => c.strategyId === strategy.id,
                            ),
                          })).filter((g) => g.items.length > 0)
                        : dossierGroupBy === 'topic'
                          ? MATH_TOPICS.map((topic) => ({
                              key: `topic-${topic.id}`,
                              label: topic.name,
                              items: matchingDossierChallenges.filter(
                                (c) => c.topicId === topic.id,
                              ),
                            })).filter((g) => g.items.length > 0)
                          : [];

                    const defaultVisibleGroupsLimit = hasActiveFocus
                      ? groupedDossierChallenges.length
                      : 3;
                    const visibleDossierGroups =
                      isSearchFilteringDossier || isDossierListExpanded
                        ? groupedDossierChallenges
                        : groupedDossierChallenges.slice(0, defaultVisibleGroupsLimit);
                    const hiddenGroupsCount =
                      !isSearchFilteringDossier && !isDossierListExpanded
                        ? Math.max(0, groupedDossierChallenges.length - defaultVisibleGroupsLimit)
                        : 0;
                    const groupedOrderedIds = groupedDossierChallenges.flatMap((g) =>
                      g.items.map((c) => c.id),
                    );
                    const currentExistingIds = dossierChallenges.map((c) => c.id);
                    const canApplyGroupedOrder =
                      dossierGroupBy !== 'order' &&
                      !isSearchFilteringDossier &&
                      groupedOrderedIds.length > 1 &&
                      groupedOrderedIds.length === currentExistingIds.length &&
                      groupedOrderedIds.some((id, i) => id !== currentExistingIds[i]);

                    return (
                      <article
                        key={dossier.id}
                        className="flex flex-col overflow-hidden rounded-2xl border border-amber-200/90 bg-white shadow-xs"
                      >
                        {/* Distinct Folder Header Band */}
                        <div className="border-b border-amber-100 bg-amber-50/55 px-5 py-3.5">
                          {isEditing ? (
                            <div className="space-y-2">
                              <input
                                type="text"
                                value={editDossierName}
                                onChange={(e) => setEditDossierName(e.target.value)}
                                placeholder="Nom del dossier"
                                className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm font-semibold text-slate-900 focus:border-amber-600 focus:outline-none"
                              />
                              <input
                                type="text"
                                value={editDossierNotes}
                                onChange={(e) => setEditDossierNotes(e.target.value)}
                                placeholder="Descripció o curs (opcional)"
                                className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-700 focus:border-amber-600 focus:outline-none"
                              />
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => saveEditedDossier(dossier)}
                                  className="inline-flex items-center gap-1 rounded-md bg-amber-700 px-2.5 py-1 text-xs font-semibold text-white hover:bg-amber-800"
                                >
                                  <Check className="h-3.5 w-3.5" />
                                  <span>Guardar</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setEditingDossierId(null)}
                                  className="rounded-md bg-white px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100"
                                >
                                  Cancel·lar
                                </button>
                              </div>
                            </div>
                          ) : (
                            <div className="flex items-start justify-between gap-3">
                              <div className="flex items-start gap-2.5 min-w-0">
                                <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-100/90 text-amber-800">
                                  <FolderOpen className="h-4 w-4" />
                                </div>
                                <div className="min-w-0">
                                  <div className="flex items-center gap-1.5">
                                    <h3 className="font-display text-base font-bold text-slate-900 truncate">
                                      {dossier.name}
                                    </h3>
                                    <button
                                      type="button"
                                      onClick={() => startEditingDossier(dossier)}
                                      title="Canviar el nom o descripció"
                                      className="shrink-0 rounded p-1 text-slate-400 hover:bg-white/80 hover:text-slate-700"
                                    >
                                      <Pencil className="h-3.5 w-3.5" />
                                    </button>
                                  </div>
                                  {dossier.description && (
                                    <p className="mt-0.5 text-xs text-slate-600">{dossier.description}</p>
                                  )}
                                  <p className="mt-0.5 text-xs text-slate-600 tabular-nums">
                                    <span className="font-semibold text-amber-900">
                                      {dossierChallenges.length}{' '}
                                      {dossierChallenges.length === 1 ? 'repte' : 'reptes'}
                                    </span>
                                    {' · '}
                                    {formatLabel(dossier.worksheetFormat)}
                                    {strategyCount > 0 && ` · ${strategyCount} estratègies`}
                                    {topicCount > 0 && ` · ${topicCount} ${topicCount === 1 ? 'tema' : 'temes'}`}
                                    {diffSummary && ` · ${diffSummary}`}
                                  </p>
                                </div>
                              </div>

                              {isConfirmingDel ? (
                                <div className="flex shrink-0 items-center gap-1 rounded-lg border border-orange-200 bg-white px-2 py-1">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      onDeleteDossier(dossier.id);
                                      if (selectedDossierIdForFocus === dossier.id) {
                                        setSelectedDossierIdForFocus('all');
                                      }
                                      setConfirmDeleteDossierId(null);
                                    }}
                                    className="whitespace-nowrap rounded bg-orange-700 px-2 py-0.5 text-[11px] font-semibold text-white hover:bg-orange-800"
                                  >
                                    Eliminar
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteDossierId(null)}
                                    className="whitespace-nowrap rounded bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700 hover:bg-slate-200"
                                  >
                                    No
                                  </button>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteDossierId(dossier.id)}
                                  title="Eliminar dossier"
                                  className="shrink-0 rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-white/80 hover:text-orange-700"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              )}
                            </div>
                          )}
                        </div>

                        <div className="flex flex-1 flex-col justify-between p-5 space-y-3.5">
                          <div className="space-y-3">
                          {/* Included Challenges (grouped by strategy/content or reorderable order) */}
                          {dossierChallenges.length > 0 ? (
                            <div className="space-y-1.5">
                              {isSearchFilteringDossier && (
                                <p className="text-[11px] font-medium text-teal-800 tabular-nums">
                                  {matchingDossierChallenges.length > 0
                                    ? `${matchingDossierChallenges.length} de ${dossierChallenges.length} reptes coincideixen`
                                    : 'Coincidència pel nom del dossier'}
                                </p>
                              )}

                              {dossierGroupBy !== 'order' ? (
                                <>
                                  {visibleDossierGroups.length > 0 && (
                                    <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white overflow-hidden">
                                      {visibleDossierGroups.map((group) => (
                                        <div key={group.key}>
                                          <div className="flex items-center justify-between gap-2 bg-slate-50/90 px-3 py-1.5">
                                            <span className="truncate text-[11px] font-semibold text-teal-900">
                                              {group.label}
                                            </span>
                                            <span className="shrink-0 font-mono text-[11px] text-slate-500 tabular-nums">
                                              {group.items.length}{' '}
                                              {group.items.length === 1 ? 'repte' : 'reptes'}
                                            </span>
                                          </div>
                                          <ul className="divide-y divide-slate-100">
                                            {group.items.map((ch) => {
                                              const topic =
                                                MATH_TOPICS.find((t) => t.id === ch.topicId) ??
                                                MATH_TOPICS[0];
                                              const strategy =
                                                STRATEGIES.find((s) => s.id === ch.strategyId) ??
                                                STRATEGIES[0];
                                              const actualIndex = dossier.challengeIds.indexOf(ch.id);

                                              return (
                                                <li
                                                  key={ch.id}
                                                  className="flex items-center justify-between gap-2 px-3 py-1.5 text-xs transition-colors hover:bg-slate-50/70"
                                                >
                                                  <div className="min-w-0 truncate">
                                                    <span className="font-mono text-[11px] text-slate-400 mr-1.5 tabular-nums">
                                                      {actualIndex + 1}.
                                                    </span>
                                                    <span className="font-medium text-slate-800">
                                                      {ch.title}
                                                    </span>
                                                    {dossierGroupBy === 'strategy' ? (
                                                      <span
                                                        title={topic.name}
                                                        className="ml-1.5 text-[11px] text-slate-500"
                                                      >
                                                        · {topic.shortName} · {ch.difficulty ?? 3}/5
                                                      </span>
                                                    ) : (
                                                      <span
                                                        title={`Estratègia ${String(strategy.id).padStart(2, '0')}: ${strategy.name}`}
                                                        className="ml-1.5 text-[11px] text-slate-500"
                                                      >
                                                        · {String(strategy.id).padStart(2, '0')}{' '}
                                                        {strategy.name} · {ch.difficulty ?? 3}/5
                                                      </span>
                                                    )}
                                                  </div>

                                                  <button
                                                    type="button"
                                                    onClick={() =>
                                                      onUpdateDossier({
                                                        ...dossier,
                                                        challengeIds: dossier.challengeIds.filter(
                                                          (id) => id !== ch.id,
                                                        ),
                                                      })
                                                    }
                                                    title="Treure del dossier"
                                                    className="shrink-0 rounded p-1 text-slate-400 hover:bg-orange-50 hover:text-orange-700"
                                                  >
                                                    <X className="h-3.5 w-3.5" />
                                                  </button>
                                                </li>
                                              );
                                            })}
                                          </ul>
                                        </div>
                                      ))}
                                    </div>
                                  )}

                                  <div className="flex flex-wrap items-center justify-between gap-2">
                                    {!isSearchFilteringDossier &&
                                      !hasActiveFocus &&
                                      groupedDossierChallenges.length > defaultVisibleGroupsLimit && (
                                        <button
                                          type="button"
                                          onClick={() =>
                                            setExpandedDossierIds((prev) =>
                                              prev.includes(dossier.id)
                                                ? prev.filter((id) => id !== dossier.id)
                                                : [...prev, dossier.id],
                                            )
                                          }
                                          className="text-[11px] font-semibold text-teal-700 hover:underline tabular-nums"
                                        >
                                          {hiddenGroupsCount > 0
                                            ? `Veure els ${groupedDossierChallenges.length} grups (+${hiddenGroupsCount})`
                                            : 'Mostrar menys'}
                                        </button>
                                      )}

                                    {canApplyGroupedOrder && (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          onUpdateDossier({
                                            ...dossier,
                                            challengeIds: groupedOrderedIds,
                                          })
                                        }
                                        className="ml-auto text-[11px] font-medium text-slate-500 hover:text-teal-800 hover:underline"
                                      >
                                        Aplicar aquest ordre a l’A4
                                      </button>
                                    )}
                                  </div>
                                </>
                              ) : (
                                <>
                                  {visibleDossierChallenges.length > 0 && (
                                    <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-slate-50/40 overflow-hidden">
                                      {visibleDossierChallenges.map((ch, idx) => {
                                        const topic =
                                          MATH_TOPICS.find((t) => t.id === ch.topicId) ?? MATH_TOPICS[0];
                                        const actualIndex = dossier.challengeIds.indexOf(ch.id);
                                        const canReorder =
                                          dossierChallenges.length > 1 && !isSearchFilteringDossier;
                                        const isDragging =
                                          dragDossierItem?.dossierId === dossier.id &&
                                          dragDossierItem?.challengeId === ch.id;
                                        const isDragOver =
                                          dragOverDossierItem?.dossierId === dossier.id &&
                                          dragOverDossierItem?.challengeId === ch.id &&
                                          dragDossierItem?.challengeId !== ch.id;

                                        return (
                                          <li
                                            key={ch.id}
                                            draggable={canReorder}
                                            onDragStart={(e) => {
                                              if (!canReorder) return;
                                              setDragDossierItem({dossierId: dossier.id, challengeId: ch.id});
                                              e.dataTransfer.effectAllowed = 'move';
                                              e.dataTransfer.setData('text/plain', ch.id);
                                            }}
                                            onDragOver={(e) => {
                                              if (
                                                !canReorder ||
                                                !dragDossierItem ||
                                                dragDossierItem.dossierId !== dossier.id
                                              ) {
                                                return;
                                              }
                                              e.preventDefault();
                                              e.dataTransfer.dropEffect = 'move';
                                              if (
                                                dragOverDossierItem?.dossierId !== dossier.id ||
                                                dragOverDossierItem?.challengeId !== ch.id
                                              ) {
                                                setDragOverDossierItem({
                                                  dossierId: dossier.id,
                                                  challengeId: ch.id,
                                                });
                                              }
                                            }}
                                            onDragLeave={() => {
                                              if (
                                                dragOverDossierItem?.dossierId === dossier.id &&
                                                dragOverDossierItem?.challengeId === ch.id
                                              ) {
                                                setDragOverDossierItem(null);
                                              }
                                            }}
                                            onDrop={(e) => {
                                              e.preventDefault();
                                              if (
                                                dragDossierItem &&
                                                dragDossierItem.dossierId === dossier.id
                                              ) {
                                                reorderChallengeInDossier(
                                                  dossier,
                                                  dragDossierItem.challengeId,
                                                  ch.id,
                                                );
                                              }
                                              setDragDossierItem(null);
                                              setDragOverDossierItem(null);
                                            }}
                                            onDragEnd={() => {
                                              setDragDossierItem(null);
                                              setDragOverDossierItem(null);
                                            }}
                                            className={`flex items-center justify-between gap-2 px-3 py-1.5 text-xs transition-colors ${
                                              canReorder ? 'cursor-grab active:cursor-grabbing' : ''
                                            } ${
                                              isDragging
                                                ? 'opacity-50 bg-teal-50'
                                                : isDragOver
                                                  ? 'bg-teal-50/90 ring-2 ring-inset ring-teal-500'
                                                  : 'hover:bg-white'
                                            }`}
                                          >
                                            <div className="flex items-center gap-1.5 min-w-0">
                                              {canReorder && (
                                                <GripVertical
                                                  className="h-3.5 w-3.5 shrink-0 text-slate-300"
                                                  aria-hidden="true"
                                                />
                                              )}
                                              <div className="min-w-0 truncate">
                                                <span className="font-mono text-[11px] text-slate-400 mr-1.5 tabular-nums">
                                                  {(actualIndex >= 0 ? actualIndex : idx) + 1}.
                                                </span>
                                                <span className="font-medium text-slate-800">{ch.title}</span>
                                                <span
                                                  title={topic.name}
                                                  className="ml-1.5 text-[11px] text-slate-500"
                                                >
                                                  · {topic.shortName} · {ch.difficulty ?? 3}/5
                                                </span>
                                              </div>
                                            </div>

                                            <div className="flex items-center gap-0.5 shrink-0">
                                              {canReorder && (
                                                <>
                                                  <button
                                                    type="button"
                                                    disabled={actualIndex <= 0}
                                                    onClick={() =>
                                                      moveChallengeInDossier(dossier, ch.id, 'up')
                                                    }
                                                    title="Pujar"
                                                    className="rounded p-1 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700 disabled:opacity-30"
                                                  >
                                                    <ArrowUp className="h-3 w-3" />
                                                  </button>
                                                  <button
                                                    type="button"
                                                    disabled={
                                                      actualIndex === -1 ||
                                                      actualIndex >= dossier.challengeIds.length - 1
                                                    }
                                                    onClick={() =>
                                                      moveChallengeInDossier(dossier, ch.id, 'down')
                                                    }
                                                    title="Baixar"
                                                    className="rounded p-1 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700 disabled:opacity-30"
                                                  >
                                                    <ArrowDown className="h-3 w-3" />
                                                  </button>
                                                </>
                                              )}
                                              <button
                                                type="button"
                                                onClick={() =>
                                                  onUpdateDossier({
                                                    ...dossier,
                                                    challengeIds: dossier.challengeIds.filter(
                                                      (id) => id !== ch.id,
                                                    ),
                                                  })
                                                }
                                                title="Treure del dossier"
                                                className="rounded p-1 text-slate-400 hover:bg-orange-50 hover:text-orange-700"
                                              >
                                                <X className="h-3.5 w-3.5" />
                                              </button>
                                            </div>
                                          </li>
                                        );
                                      })}
                                    </ul>
                                  )}
                                  {!isSearchFilteringDossier &&
                                    !hasActiveFocus &&
                                    dossierChallenges.length > defaultVisibleLimit && (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setExpandedDossierIds((prev) =>
                                            prev.includes(dossier.id)
                                              ? prev.filter((id) => id !== dossier.id)
                                              : [...prev, dossier.id],
                                          )
                                        }
                                        className="text-[11px] font-semibold text-teal-700 hover:underline tabular-nums"
                                      >
                                        {hiddenCount > 0
                                          ? `Veure els ${dossierChallenges.length} reptes (+${hiddenCount})`
                                          : 'Mostrar menys'}
                                      </button>
                                    )}
                                </>
                              )}
                            </div>
                          ) : (
                            <p className="rounded-xl border border-dashed border-slate-200 bg-slate-50/40 px-3 py-3 text-center text-xs text-slate-500">
                              Encara no té cap repte.
                            </p>
                          )}

                          {selectedForPrintIds.length > 0 && (
                            <button
                              type="button"
                              onClick={() =>
                                onUpdateDossier({
                                  ...dossier,
                                  challengeIds: Array.from(
                                    new Set([...dossier.challengeIds, ...selectedForPrintIds]),
                                  ),
                                })
                              }
                              className="text-xs font-semibold text-teal-700 hover:underline"
                            >
                              + Afegir {selectedForPrintIds.length} reptes seleccionats
                            </button>
                          )}
                        </div>

                        {/* Single Clean Action Bar (Zero Duplication) */}
                        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <button
                              type="button"
                              disabled={dossierChallenges.length === 0 || isExportingPdf}
                              onClick={() =>
                                setPreviewModalTarget({
                                  mode: 'dossier',
                                  dossierId: dossier.id,
                                })
                              }
                              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-teal-700 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-teal-800 disabled:opacity-45"
                            >
                              <Eye className="h-3.5 w-3.5" />
                              <span>Previsualitzar A4</span>
                            </button>

                            <button
                              type="button"
                              disabled={dossierChallenges.length === 0 || isExportingPdf}
                              onClick={() =>
                                onPrintChallengeList(dossierChallenges, dossier.name)
                              }
                              className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-45"
                            >
                              <Download className="h-3.5 w-3.5" />
                              <span>PDF</span>
                            </button>

                            <button
                              type="button"
                              disabled={dossierChallenges.length === 0}
                              onClick={() =>
                                downloadChallengesAsWord(
                                  dossierChallenges,
                                  worksheetOptions,
                                  dossier.name,
                                )
                              }
                              title="Descarregar dossier editable en format Word (.doc)"
                              className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:border-teal-400 hover:bg-teal-50/70 hover:text-teal-900 disabled:opacity-45"
                            >
                              <FileText className="h-3.5 w-3.5 text-teal-700" />
                              <span>Word</span>
                            </button>

                            <button
                              type="button"
                              disabled={dossierChallenges.length === 0}
                              onClick={async () => {
                                const url = buildShareDossierUrl(
                                  dossier.name,
                                  dossierChallenges,
                                  dossier.description,
                                );
                                const ok = await copyTextToClipboard(url);
                                if (ok) {
                                  setCopiedDossierLinkId(dossier.id);
                                  window.setTimeout(
                                    () =>
                                      setCopiedDossierLinkId((prev) =>
                                        prev === dossier.id ? null : prev,
                                      ),
                                    2600,
                                  );
                                }
                              }}
                              title="Copia un enllaç directe per compartir aquest dossier sencer amb el claustre"
                              className={`inline-flex items-center gap-1 whitespace-nowrap rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors disabled:opacity-45 ${
                                copiedDossierLinkId === dossier.id
                                  ? 'border-teal-600 bg-teal-50 text-teal-900'
                                  : 'border-slate-300 bg-white text-slate-700 hover:border-teal-400 hover:bg-teal-50/70 hover:text-teal-900'
                              }`}
                            >
                              <Link2 className="h-3.5 w-3.5 text-teal-700" />
                              <span>
                                {copiedDossierLinkId === dossier.id
                                  ? 'Enllaç copiat!'
                                  : 'Compartir enllaç'}
                              </span>
                            </button>

                            {onProjectDossier && (
                              <button
                                type="button"
                                disabled={dossierChallenges.length === 0}
                                onClick={() => onProjectDossier(dossier)}
                                title="Obre aquest dossier a la Pissarra (PDI) per passar els reptes com a diapositives"
                                className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg border border-indigo-200 bg-indigo-50/70 px-2.5 py-1.5 text-xs font-semibold text-indigo-900 hover:bg-indigo-100 disabled:opacity-45"
                              >
                                <Presentation className="h-3.5 w-3.5 text-indigo-700" />
                                <span>Projectar PDI</span>
                              </button>
                            )}

                            <button
                              type="button"
                              disabled={dossierChallenges.length === 0}
                              onClick={() => onNativePrintChallengeList(dossierChallenges)}
                              className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-45"
                            >
                              <Printer className="h-3.5 w-3.5" />
                              <span>Imprimir</span>
                            </button>
                          </div>

                          <button
                            type="button"
                            disabled={dossierChallenges.length === 0}
                            onClick={() => {
                              onLoadDossier(dossier);
                              setSectionTab('catalog');
                              setOriginFilter('selected');
                            }}
                            className="whitespace-nowrap text-xs font-medium text-slate-500 hover:text-amber-800 hover:underline disabled:opacity-40"
                          >
                            Veure als reptes
                          </button>
                        </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              );
            })()
          )}

          {/* Optional Analytics (hidden by default; toggled via "Estadístiques" button) */}
          {showDossierAnalytics && dossiers.length > 0 && (
            <div className="space-y-4 border-t border-slate-200 pt-4">
              <DossierAnalyticsDashboard
                dossiers={dossiers}
                challenges={challenges}
                onSelectDossier={(id) => setSelectedDossierIdForFocus(id)}
              />
              <StrategyDistributionChart
                dossiers={dossiers}
                challenges={challenges}
                onFilterByStrategy={handleFilterByStrategyFromChart}
              />
            </div>
          )}
        </div>
      )}

      <BankPrintPreviewModal
        isOpen={previewModalTarget !== null}
        challenges={modalChallenges}
        modeLabel={modalLabel}
        dossiers={
          previewModalTarget?.mode === 'dossier'
            ? dossiers.map((d) => ({
                id: d.id,
                name: d.name,
                count: d.challengeIds.filter((id) => challengeById.has(id)).length,
              }))
            : undefined
        }
        activeDossierId={activePreviewDossier?.id ?? null}
        onSelectDossier={(dossierId) => {
          setPreviewModalTarget({mode: 'dossier', dossierId});
          setSelectedDossierIdForFocus(dossierId);
        }}
        worksheetOptions={worksheetOptions}
        onChangeWorksheetOptions={onChangeWorksheetOptions}
        isExportingPdf={isExportingPdf}
        onConfirmDownloadPdf={() => {
          if (previewModalTarget?.mode === 'single') {
            onPrintSingle(previewModalTarget.challenge);
          } else if (previewModalTarget?.mode === 'dossier' && activePreviewDossier) {
            onPrintChallengeList(modalChallenges, activePreviewDossier.name);
          } else {
            onPrintSelected();
          }
        }}
        onNativePrint={() => {
          if (previewModalTarget?.mode === 'single') {
            onNativePrintSingle(previewModalTarget.challenge);
          } else if (previewModalTarget?.mode === 'dossier') {
            onNativePrintChallengeList(modalChallenges);
          } else {
            onNativePrintSelected();
          }
        }}
        onClose={() => setPreviewModalTarget(null)}
      />
    </div>
  );
};
