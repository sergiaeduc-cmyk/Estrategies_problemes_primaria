import React, {useEffect, useRef, useState} from 'react';
import {
  AlertTriangle,
  Blocks,
  BookOpen,
  CheckCircle2,
  CheckSquare,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ClipboardCopy,
  CopyPlus,
  Download,
  FilePlus2,
  FileText,
  Focus,
  FolderPlus,
  Highlighter,
  ImagePlus,
  Layers,
  LayoutTemplate,
  Lightbulb,
  Link2,
  Loader2,
  MessageSquare,
  Printer,
  RotateCcw,
  Scissors,
  Shapes,
  Shuffle,
  SlidersHorizontal,
  Sparkles,
  Square,
  Trash2,
  Undo2,
  Upload,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import {
  COMMON_MANIPULATIVES,
  CURRICULUM_PROCESSES,
  getCycleForLevel,
  getCycleInfo,
  getGradeInfo,
  getPriorityStrategiesForLevel,
  getProcessById,
  getStrategyPriorityForLevel,
  getThemesForLevel,
  getTopicsForLevel,
  INTEREST_THEMES_2026,
  loadCustomStrategyPriorities,
  MATH_TOPICS,
  normalizeLegacyLevel,
  PRIMARY_CYCLES,
  PRIMARY_GRADES,
  saveCustomStrategyPriorities,
  STRATEGIES,
  type CustomStrategyPrioritiesMap,
} from '../data/gimcamaticaData';
import type {
  Challenge,
  DifficultyLevel,
  EarlyPrimaryMode,
  GradeLevel,
  GridStyle,
  MathTopicId,
  SavedDossier,
  StrategyId,
  TeacherConversationGuide,
  WorksheetFontFamily,
  WorksheetFontSize,
  WorksheetFormat,
  WorksheetOptions,
  WorksheetVisualStyle,
} from '../types/gimcamatica';
import {DiagramEditor} from './DiagramEditor';
import {
  countScaffoldingPages,
  getEffectiveWorksheetTypography,
  isEarlyPrimaryCleanModeActive,
  isScaffoldingCardsEffective,
  PrintableWorksheet,
} from './PrintableWorksheet';
import {
  analyzeStatementQuality,
  buildRandomBatchSlots,
  fisherYatesShuffle,
  formatClientErrorMessage,
  generateChallengeBatch,
  parseApiJson,
  type BatchSlotInput,
} from '../utils/batchGenerator';
import {renderEasyReadingStatement} from '../utils/easyReading';
import {callGeminiEndpoint} from '../utils/directGeminiClient';
import {
  generateLocalDiagram,
  generateLocalDifficultyAdjustment,
  generateLocalDuaVersions,
  generateLocalProblem,
  generateLocalTieredHints,
  generateLocalVariants,
} from '../utils/localProblemGenerator';
import {
  buildShareChallengeUrl,
  copyChallengeForDocs,
  copyTextToClipboard,
} from '../utils/shareChallenge';
import {
  applyComprehensionModeToChallenge,
  COMPREHENSION_MODES,
  type ComprehensionModeId,
} from '../utils/comprehensionModes';
import {isSpeechSupported, speakCatalanText, stopSpeaking} from '../utils/speechReader';
import {downloadChallengesAsWord} from '../utils/wordExporter';
import {exportSchoolProfileJson, parseSchoolProfileJson} from '../utils/schoolProfile';

export type GeneratorTab = 'challenge' | 'worksheet';

type StatementToneId = 'equilibrat' | 'narratiu' | 'directe' | 'misteri' | 'desafiament';

const STORAGE_GENERATOR_CONFIG_KEY = 'lab_problemes_primaria_v2_gen_cfg';

interface SavedGeneratorConfig {
  draftTopicId?: MathTopicId;
  draftStrategyId?: StrategyId;
  draftLevel?: GradeLevel;
  draftDifficulty?: DifficultyLevel;
  customSetting?: string;
  themeChoice?: string;
  customTheme?: string;
  preferredDiagramType?: string;
  statementTone?: StatementToneId;
  comprehensionMode?: ComprehensionModeId;
  customConditions?: string;
  showHeaderStyleDrawer?: boolean;
  batchCount?: number;
  batchVaryContent?: boolean;
  batchProgressiveDifficulty?: boolean;
  previewScale?: 'fit' | 'full';
  focusMode?: boolean;
  advancedMode?: boolean;
}

function loadSavedGeneratorConfig(): SavedGeneratorConfig {
  try {
    const raw = localStorage.getItem(STORAGE_GENERATOR_CONFIG_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        return parsed as SavedGeneratorConfig;
      }
    }
  } catch {
    // Ignore storage read errors
  }
  return {};
}

interface ProblemGeneratorViewProps {
  challenge: Challenge | null;
  allChallenges: Challenge[];
  batchChallenges: Challenge[];
  dossiers: SavedDossier[];
  selectedPreviewDossierId: string | null;
  onSelectPreviewDossierId: (id: string | null) => void;
  activeTab: GeneratorTab;
  onChangeActiveTab: (tab: GeneratorTab) => void;
  previewScope: 'current' | 'batch';
  onChangePreviewScope: (scope: 'current' | 'batch') => void;
  isCurrentInPrintBatch: boolean;
  onToggleCurrentInPrintBatch: () => void;
  onChangeChallenge: (updated: Challenge) => void;
  onClearChallenge: () => void;
  onOpenBank: () => void;
  onSaveToBank: (challenge: Challenge) => void;
  onSaveAsNew: (challenge: Challenge) => void;
  onSaveChallengeToDossier: (
    challenge: Challenge,
    target: {dossierId?: string; newDossierName?: string},
  ) => void;
  onAddBatchChallenges: (
    created: Challenge[],
    dossierTarget?: {newDossierName?: string; dossierId?: string},
  ) => void;
  onCreateBlank: (
    strategyId?: StrategyId,
    topicId?: MathTopicId,
    level?: GradeLevel,
    preferredDiagramType?: string,
    difficulty?: DifficultyLevel,
  ) => void;
  worksheetOptions: WorksheetOptions;
  onChangeWorksheetOptions: (opts: WorksheetOptions) => void;
  isExportingPdf: boolean;
  onDownloadPdfCurrent: () => void;
  onDownloadPdfBatch: () => void;
  onDownloadPdfList: (challenges: Challenge[], customName?: string) => void;
  onPrintCurrent: () => void;
  onPrintBatch: () => void;
  onPrintList: (challenges: Challenge[]) => void;
  saveFeedback: string | null;
  autosaveEnabled: boolean;
  onToggleAutosave: (enabled: boolean) => void;
  lastAutosaveAt: string | null;
  onRecordAutosave: () => void;
}

const QUICK_CONDITIONS = [
  'Sense decimals',
  'Amb material manipulatiu',
  'Dues solucions possibles',
  'Múltiples passos',
  'Treball cooperatiu',
];

const DIFFICULTY_LEVELS: {
  value: DifficultyLevel;
  label: string;
  dataSummary: string;
  wordingSummary: string;
}[] = [
  {
    value: 1,
    label: 'Porta molt accessible',
    dataSummary: 'Valors còmodes de càlcul mental dins del curs',
    wordingSummary: '1–2 passos directes sense distractors',
  },
  {
    value: 2,
    label: 'Accessible',
    dataSummary: 'Dades amigables i unitats homogènies del curs',
    wordingSummary: '2 passos ordenats i clars',
  },
  {
    value: 3,
    label: 'Estàndard de curs',
    dataSummary: 'Valors representatius que activen l’estratègia',
    wordingSummary: '2–3 passos amb relacions comparatives',
  },
  {
    value: 4,
    label: 'Exigent',
    dataSummary: 'Restriccions combinades o relacions indirectes',
    wordingSummary: '3 passos amb condicions simultànies',
  },
  {
    value: 5,
    label: 'Sostre alt',
    dataSummary: 'Deducció profunda, pitjor cas o generalització',
    wordingSummary: 'Repte obert que convida a conjecturar i justificar',
  },
];

const STATEMENT_TONES: {
  id: 'equilibrat' | 'narratiu' | 'directe' | 'misteri' | 'desafiament';
  label: string;
  description: string;
}[] = [
  {
    id: 'equilibrat',
    label: 'Equilibrat',
    description: 'To didàctic clar i natural, equilibrat entre context i dades.',
  },
  {
    id: 'narratiu',
    label: 'Narratiu',
    description: 'Petita història immersiva amb personatges i escena propera a l’edat.',
  },
  {
    id: 'directe',
    label: 'Directe',
    description: 'Redacció breu i concisa: dades nítides i pregunta al gra.',
  },
  {
    id: 'misteri',
    label: 'Misteri',
    description: 'Plantejament d’enigma o investigació amb pistes per deduir.',
  },
  {
    id: 'desafiament',
    label: 'Desafiament',
    description: 'To de repte engrescador o missió superable amb rigor.',
  },
];

interface PreDiagramOption {
  id: string;
  shortLabel: string;
  label: string;
  aiHint: string;
  tier: 'core' | 'more';
}

const PRE_DIAGRAM_OPTIONS: PreDiagramOption[] = [
  {
    id: '__AUTO__',
    shortLabel: 'Automàtic',
    label: 'Automàtic (adaptat al problema)',
    aiHint: 'L’IA triarà l’esquema més adient al tema i adaptarà les dades.',
    tier: 'core',
  },
  {
    id: 'number-line',
    shortLabel: 'Recta numèrica',
    label: 'Recta numèrica',
    aiHint: 'L’IA crearà un enunciat de salts, enters, decimals o fraccions sobre una recta.',
    tier: 'core',
  },
  {
    id: 'bars',
    shortLabel: 'Barres',
    label: 'Gràfic de barres',
    aiHint: 'L’IA adaptarà l’enunciat per comparar quantitats o % en barres.',
    tier: 'core',
  },
  {
    id: 'double-entry-table',
    shortLabel: 'Taula doble',
    label: 'Taula de doble entrada',
    aiHint: 'L’IA creuarà dues variables a l’enunciat amb caselles i incògnites «?» a la taula.',
    tier: 'core',
  },
  {
    id: 'polya-scheme',
    shortLabel: 'Esquema Pólya',
    label: 'Esquema de Pólya (4 fases)',
    aiHint: 'L’IA generarà un repte multi-pas guiat amb Comprendre, Planificar, Executar i Comprovar.',
    tier: 'core',
  },
  {
    id: 'grid-coords',
    shortLabel: 'Coordenades',
    label: 'Eix de coordenades',
    aiHint: 'L’IA situarà el repte en un plànol cartesià amb recorreguts i desplaçaments.',
    tier: 'core',
  },
  {
    id: 'l-shape',
    shortLabel: 'Figura en L',
    label: 'Figura en L (geometria/àrees)',
    aiHint: 'L’IA redactarà un repte d’àrees o perímetres d’una superfície en forma de L.',
    tier: 'core',
  },
  {
    id: 'none',
    shortLabel: 'Només text',
    label: 'Sense esquema visual (només text)',
    aiHint: 'L’IA redactarà un enunciat completament autosuficient sense diagrama.',
    tier: 'core',
  },
  {
    id: 'flow-inverse',
    shortLabel: 'Flux invers',
    label: 'Flux invers (% / passos enrere)',
    aiHint: 'L’IA partirà d’un resultat final perquè l’alumnat desfaci el camí fins al valor inicial.',
    tier: 'more',
  },
  {
    id: 'score-rules',
    shortLabel: 'Puntuacions',
    label: 'Regles i puntuacions',
    aiHint: 'L’IA plantejarà un sistema d’encerts, bonificacions o tarifes combinades.',
    tier: 'more',
  },
  {
    id: 'number-boxes',
    shortLabel: 'Targetes',
    label: 'Targetes de dades',
    aiHint: 'L’IA resumirà les magnituds numèriques clau de l’enunciat en targetes clares.',
    tier: 'more',
  },
  {
    id: 'led-frames',
    shortLabel: 'Marcs LED',
    label: 'Marcs de píxels LED (patrons)',
    aiHint: 'L’IA construirà un repte de regularitats i patrons geomètrics creixents per fases.',
    tier: 'more',
  },
  {
    id: 'color-items',
    shortLabel: 'Colors',
    label: 'Elements de colors (lògica)',
    aiHint: 'L’IA crearà un problema de combinatòria o pitjor cas amb peces de colors.',
    tier: 'more',
  },
  {
    id: 'step-target',
    shortLabel: 'Estimació',
    label: 'Estimació i opcions',
    aiHint: 'L’IA redactarà un repte d’ordre de magnitud i aproximació amb opcions plausibles.',
    tier: 'more',
  },
  {
    id: 'venn',
    shortLabel: 'Venn',
    label: 'Diagrama de Venn',
    aiHint: 'L’IA construirà un repte sobre dos conjunts que se solapen amb intersecció per deduir.',
    tier: 'more',
  },
  {
    id: 'tree-diagram',
    shortLabel: 'Arbre',
    label: 'Diagrama d’arbre',
    aiHint: 'L’IA crearà un problema de combinacions o decisions ramificades pas a pas.',
    tier: 'more',
  },
  {
    id: 'balance-scale',
    shortLabel: 'Balança',
    label: 'Balança d’equilibri',
    aiHint: 'L’IA plantejarà un repte d’equivalències, pesos o equació visual en equilibri.',
    tier: 'more',
  },
];

function renderDiagramMiniPreview(id: string, active: boolean) {
  const accent = active ? '#0F766E' : '#0284C7';
  const warm = '#EA580C';
  const ink = active ? '#0F172A' : '#475569';
  const muted = active ? '#99F6E4' : '#CBD5E1';

  switch (id) {
    case '__AUTO__':
      return (
        <svg viewBox="0 0 64 32" className="h-7 w-full" aria-hidden="true">
          <rect x="6" y="5" width="22" height="10" rx="2" fill={muted} />
          <rect x="34" y="5" width="24" height="22" rx="2" fill="none" stroke={accent} strokeWidth="1.6" strokeDasharray="3 2" />
          <rect x="6" y="19" width="22" height="8" rx="2" fill={accent} opacity="0.85" />
          <path d="M46 10v12M40 16h12" stroke={warm} strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    case 'number-line':
      return (
        <svg viewBox="0 0 64 32" className="h-7 w-full" aria-hidden="true">
          <line x1="6" y1="19" x2="56" y2="19" stroke={ink} strokeWidth="1.8" strokeLinecap="round" />
          <polygon points="59,19 54,16.5 54,21.5" fill={ink} />
          {[12, 24, 36, 48].map((x) => (
            <line key={x} x1={x} y1="15.5" x2={x} y2="22.5" stroke={ink} strokeWidth="1.4" />
          ))}
          <circle cx="24" cy="19" r="3.2" fill={warm} />
          <circle cx="48" cy="19" r="3.2" fill={accent} />
          <path d="M24 13 C31 7, 41 7, 48 13" fill="none" stroke={warm} strokeWidth="1.4" strokeDasharray="2.5 2" />
        </svg>
      );
    case 'bars':
      return (
        <svg viewBox="0 0 64 32" className="h-7 w-full" aria-hidden="true">
          <rect x="8" y="6" width="38" height="5" rx="1.5" fill={accent} />
          <rect x="8" y="13.5" width="26" height="5" rx="1.5" fill="#0D9488" />
          <rect x="8" y="21" width="46" height="5" rx="1.5" fill={warm} />
        </svg>
      );
    case 'double-entry-table':
      return (
        <svg viewBox="0 0 64 32" className="h-7 w-full" aria-hidden="true">
          <rect x="7" y="4" width="50" height="24" rx="2" fill="#FFFFFF" stroke={ink} strokeWidth="1.3" />
          <rect x="7" y="4" width="50" height="7" fill={muted} />
          <rect x="7" y="4" width="16" height="24" fill={muted} opacity="0.7" />
          <line x1="23" y1="4" x2="23" y2="28" stroke={ink} strokeWidth="1" />
          <line x1="40" y1="4" x2="40" y2="28" stroke={ink} strokeWidth="1" />
          <line x1="7" y1="11" x2="57" y2="11" stroke={ink} strokeWidth="1" />
          <line x1="7" y1="19.5" x2="57" y2="19.5" stroke={ink} strokeWidth="1" />
          <rect x="41" y="12" width="15" height="6.5" fill="#FFEDD5" />
          <text x="48.5" y="17.2" textAnchor="middle" fontSize="6.5" fontWeight="700" fill={warm}>?</text>
        </svg>
      );
    case 'polya-scheme':
      return (
        <svg viewBox="0 0 64 32" className="h-7 w-full" aria-hidden="true">
          <rect x="7" y="4" width="23" height="11" rx="2" fill="#CCFBF1" stroke={accent} strokeWidth="1.1" />
          <rect x="34" y="4" width="23" height="11" rx="2" fill="#E0F2FE" stroke="#0284C7" strokeWidth="1.1" />
          <rect x="7" y="17" width="23" height="11" rx="2" fill="#FFFFFF" stroke={ink} strokeWidth="1.1" />
          <rect x="34" y="17" width="23" height="11" rx="2" fill="#FFEDD5" stroke={warm} strokeWidth="1.1" />
          <text x="11" y="11.5" fontSize="6.5" fontWeight="700" fill={accent}>1</text>
          <text x="38" y="11.5" fontSize="6.5" fontWeight="700" fill="#0284C7">2</text>
          <text x="11" y="24.5" fontSize="6.5" fontWeight="700" fill={ink}>3</text>
          <text x="38" y="24.5" fontSize="6.5" fontWeight="700" fill={warm}>4</text>
        </svg>
      );
    case 'grid-coords':
      return (
        <svg viewBox="0 0 64 32" className="h-7 w-full" aria-hidden="true">
          <rect x="16" y="3" width="32" height="26" rx="2" fill="#FFFFFF" stroke={muted} strokeWidth="1" />
          <line x1="32" y1="4" x2="32" y2="28" stroke={ink} strokeWidth="1.2" />
          <line x1="17" y1="16" x2="47" y2="16" stroke={ink} strokeWidth="1.2" />
          <circle cx="25" cy="21" r="2.5" fill={warm} />
          <circle cx="40" cy="10" r="2.5" fill={accent} />
          <path d="M25 21 L40 21 L40 10" fill="none" stroke={warm} strokeWidth="1.2" strokeDasharray="2 1.5" />
        </svg>
      );
    case 'l-shape':
      return (
        <svg viewBox="0 0 64 32" className="h-7 w-full" aria-hidden="true">
          <path d="M13 5 H34 V15 H51 V27 H13 Z" fill="#CCFBF1" stroke={accent} strokeWidth="1.6" />
          <rect x="34" y="5" width="17" height="10" fill="none" stroke={warm} strokeWidth="1.3" strokeDasharray="2.5 1.8" />
        </svg>
      );
    case 'flow-inverse':
      return (
        <svg viewBox="0 0 64 32" className="h-7 w-full" aria-hidden="true">
          <rect x="5" y="10" width="16" height="12" rx="2" fill="#CCFBF1" stroke={accent} strokeWidth="1.2" />
          <text x="13" y="18.5" textAnchor="middle" fontSize="8" fontWeight="700" fill={accent}>?</text>
          <path d="M23 16 H39" stroke={warm} strokeWidth="1.8" />
          <polygon points="41,16 37,13.5 37,18.5" fill={warm} />
          <rect x="43" y="10" width="16" height="12" rx="2" fill={ink} />
        </svg>
      );
    case 'score-rules':
      return (
        <svg viewBox="0 0 64 32" className="h-7 w-full" aria-hidden="true">
          <rect x="6" y="7" width="15" height="18" rx="2" fill="#FFFFFF" stroke={accent} strokeWidth="1.2" />
          <rect x="24.5" y="7" width="15" height="18" rx="2" fill="#FFFFFF" stroke={ink} strokeWidth="1.2" />
          <rect x="43" y="7" width="15" height="18" rx="2" fill="#FFFFFF" stroke={warm} strokeWidth="1.2" />
          <text x="13.5" y="18" textAnchor="middle" fontSize="7" fontWeight="700" fill={accent}>+4</text>
          <text x="32" y="18" textAnchor="middle" fontSize="7" fontWeight="700" fill={ink}>+1</text>
          <text x="50.5" y="18" textAnchor="middle" fontSize="7" fontWeight="700" fill={warm}>−2</text>
        </svg>
      );
    case 'number-boxes':
      return (
        <svg viewBox="0 0 64 32" className="h-7 w-full" aria-hidden="true">
          <rect x="6" y="7" width="15" height="18" rx="2" fill="#FFFFFF" stroke={ink} strokeWidth="1.2" />
          <rect x="24.5" y="7" width="15" height="18" rx="2" fill="#FFFFFF" stroke={ink} strokeWidth="1.2" />
          <rect x="43" y="7" width="15" height="18" rx="2" fill="#CCFBF1" stroke={accent} strokeWidth="1.2" />
          <line x1="9" y1="13" x2="18" y2="13" stroke={muted} strokeWidth="2" />
          <line x1="27.5" y1="13" x2="36.5" y2="13" stroke={muted} strokeWidth="2" />
          <text x="50.5" y="19" textAnchor="middle" fontSize="7.5" fontWeight="700" fill={accent}>?</text>
        </svg>
      );
    case 'led-frames':
      return (
        <svg viewBox="0 0 64 32" className="h-7 w-full" aria-hidden="true">
          <rect x="8" y="14" width="10" height="10" fill="none" stroke={accent} strokeWidth="2.4" />
          <rect x="24" y="10" width="14" height="14" fill="none" stroke={accent} strokeWidth="2.4" />
          <rect x="44" y="6" width="16" height="18" fill="none" stroke={warm} strokeWidth="2.4" />
        </svg>
      );
    case 'color-items':
      return (
        <svg viewBox="0 0 64 32" className="h-7 w-full" aria-hidden="true">
          <rect x="7" y="9" width="14" height="14" rx="3" fill="#0284C7" />
          <rect x="25" y="9" width="14" height="14" rx="3" fill="#DB2777" />
          <rect x="43" y="9" width="14" height="14" rx="3" fill="#EAB308" />
        </svg>
      );
    case 'step-target':
      return (
        <svg viewBox="0 0 64 32" className="h-7 w-full" aria-hidden="true">
          <rect x="14" y="5" width="36" height="10" rx="2" fill={ink} />
          <rect x="8" y="20" width="14" height="7" rx="1.5" fill="#FFFFFF" stroke={accent} strokeWidth="1.2" />
          <rect x="25" y="20" width="14" height="7" rx="1.5" fill="#FFFFFF" stroke={ink} strokeWidth="1.2" />
          <rect x="42" y="20" width="14" height="7" rx="1.5" fill="#FFFFFF" stroke={ink} strokeWidth="1.2" />
        </svg>
      );
    case 'venn':
      return (
        <svg viewBox="0 0 64 32" className="h-7 w-full" aria-hidden="true">
          <circle cx="25" cy="16" r="10.5" fill="#CCFBF1" fillOpacity="0.7" stroke={accent} strokeWidth="1.4" />
          <circle cx="39" cy="16" r="10.5" fill="#E0F2FE" fillOpacity="0.65" stroke="#0284C7" strokeWidth="1.4" />
          <text x="32" y="18" textAnchor="middle" fontSize="7" fontWeight="700" fill={warm}>?</text>
        </svg>
      );
    case 'tree-diagram':
      return (
        <svg viewBox="0 0 64 32" className="h-7 w-full" aria-hidden="true">
          <rect x="6" y="12.5" width="10" height="7" rx="1.5" fill={accent} />
          <path d="M16 16 L28 9 M16 16 L28 23" stroke={ink} strokeWidth="1.3" />
          <rect x="28" y="5.5" width="11" height="6.5" rx="1.5" fill="#E0F2FE" stroke="#0284C7" strokeWidth="1" />
          <rect x="28" y="20" width="11" height="6.5" rx="1.5" fill="#E0F2FE" stroke="#0284C7" strokeWidth="1" />
          <path d="M39 8.7 L49 6 M39 8.7 L49 12 M39 23.2 L49 20 M39 23.2 L49 26" stroke={muted} strokeWidth="1.2" />
          <circle cx="51" cy="6" r="2" fill={warm} />
          <circle cx="51" cy="12" r="2" fill={accent} />
          <circle cx="51" cy="20" r="2" fill={accent} />
          <circle cx="51" cy="26" r="2" fill={warm} />
        </svg>
      );
    case 'balance-scale':
      return (
        <svg viewBox="0 0 64 32" className="h-7 w-full" aria-hidden="true">
          <polygon points="27,28 37,28 32,16" fill={muted} stroke={ink} strokeWidth="1.1" />
          <line x1="12" y1="12" x2="52" y2="12" stroke={ink} strokeWidth="2" strokeLinecap="round" />
          <rect x="7" y="17" width="15" height="6" rx="1.5" fill="#CCFBF1" stroke={accent} strokeWidth="1.1" />
          <rect x="42" y="17" width="15" height="6" rx="1.5" fill="#FFEDD5" stroke={warm} strokeWidth="1.1" />
        </svg>
      );
    default: // 'none'
      return (
        <svg viewBox="0 0 64 32" className="h-7 w-full" aria-hidden="true">
          <line x1="12" y1="9" x2="52" y2="9" stroke={ink} strokeWidth="1.8" strokeLinecap="round" />
          <line x1="12" y1="16" x2="48" y2="16" stroke={muted} strokeWidth="1.8" strokeLinecap="round" />
          <line x1="12" y1="23" x2="36" y2="23" stroke={muted} strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
  }
}

type LastAiAction = 'statement' | 'full' | 'diagram' | 'batch' | 'quick5' | 'variants' | 'dua' | 'hints' | null;

type EditorAccordionId = 'statement' | 'hints' | 'pedagogy' | 'diagram' | 'solution';

interface StatementVariant {
  themeLabel: string;
  title: string;
  statement: string;
  hint: string;
}

interface DuaVersionItem {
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

export const ProblemGeneratorView: React.FC<ProblemGeneratorViewProps> = ({
  challenge,
  allChallenges,
  batchChallenges,
  dossiers,
  selectedPreviewDossierId,
  onSelectPreviewDossierId,
  activeTab,
  onChangeActiveTab,
  previewScope,
  onChangePreviewScope,
  isCurrentInPrintBatch,
  onToggleCurrentInPrintBatch,
  onChangeChallenge,
  onClearChallenge,
  onOpenBank,
  onSaveToBank,
  onSaveAsNew,
  onSaveChallengeToDossier,
  onAddBatchChallenges,
  onCreateBlank,
  worksheetOptions,
  onChangeWorksheetOptions,
  isExportingPdf,
  onDownloadPdfCurrent,
  onDownloadPdfBatch,
  onDownloadPdfList,
  onPrintCurrent,
  onPrintBatch,
  onPrintList,
  saveFeedback,
  autosaveEnabled,
  onToggleAutosave,
  lastAutosaveAt,
  onRecordAutosave,
}) => {
  const [savedConfig] = useState<SavedGeneratorConfig>(() => loadSavedGeneratorConfig());

  // Draft generator settings used when no challenge is loaded (synced with active challenge & autosaved)
  const [draftTopicId, setDraftTopicId] = useState<MathTopicId>(
    challenge?.topicId ?? savedConfig.draftTopicId ?? 'mult-div',
  );
  const [draftStrategyId, setDraftStrategyId] = useState<StrategyId>(
    challenge?.strategyId ?? savedConfig.draftStrategyId ?? 1,
  );
  const [draftLevel, setDraftLevel] = useState<GradeLevel>(() =>
    normalizeLegacyLevel(challenge?.level ?? savedConfig.draftLevel ?? '4t Primària'),
  );
  const [draftDifficulty, setDraftDifficulty] = useState<DifficultyLevel>(
    challenge?.difficulty ?? savedConfig.draftDifficulty ?? 3,
  );

  // Shared Context & 2026 Interest Theme options (hydrated from localStorage)
  const [customSetting, setCustomSetting] = useState<string>(
    savedConfig.customSetting ?? '',
  );
  const [themeChoice, setThemeChoice] = useState<string>(
    savedConfig.themeChoice ?? '__AUTO__',
  );
  const [customTheme, setCustomTheme] = useState<string>(savedConfig.customTheme ?? '');
  const [preferredDiagramType, setPreferredDiagramType] = useState<string>(
    savedConfig.preferredDiagramType ?? '__AUTO__',
  );
  const [showAllDiagrams, setShowAllDiagrams] = useState(false);
  const [statementTone, setStatementTone] = useState<StatementToneId>(
    savedConfig.statementTone ?? 'equilibrat',
  );
  const [comprehensionMode, setComprehensionMode] = useState<ComprehensionModeId>(
    savedConfig.comprehensionMode ?? 'normal',
  );
  const [customConditions, setCustomConditions] = useState<string>(
    savedConfig.customConditions ?? '',
  );
  const [showCustomizeDrawer, setShowCustomizeDrawer] = useState<boolean>(false);
  const [focusMode, setFocusMode] = useState<boolean>(Boolean(savedConfig.focusMode));
  const [showFocusSolution, setShowFocusSolution] = useState<boolean>(false);
  const [showHeaderStyleDrawer, setShowHeaderStyleDrawer] = useState<boolean>(
    Boolean(savedConfig.showHeaderStyleDrawer),
  );
  const [advancedMode, setAdvancedMode] = useState<boolean>(
    Boolean(savedConfig.advancedMode),
  );
  const [showDuaPanel, setShowDuaPanel] = useState<boolean>(false);
  const [showMoreQuickActions, setShowMoreQuickActions] = useState<boolean>(false);
  const [showWorksheetDetailsDrawer, setShowWorksheetDetailsDrawer] = useState<boolean>(false);

  const [showBatchOptions, setShowBatchOptions] = useState(false);
  const [batchCount, setBatchCount] = useState<number>(
    typeof savedConfig.batchCount === 'number' ? savedConfig.batchCount : 5,
  );
  const [batchVaryContent, setBatchVaryContent] = useState<boolean>(
    savedConfig.batchVaryContent ?? true,
  );
  const [batchProgressiveDifficulty, setBatchProgressiveDifficulty] = useState<boolean>(
    savedConfig.batchProgressiveDifficulty ?? true,
  );
  const [batchSaveAsDossier, setBatchSaveAsDossier] = useState(false);
  const [batchDossierName, setBatchDossierName] = useState('');
  const [quickBatteryDossierName, setQuickBatteryDossierName] = useState('');
  const [targetDossierSelection, setTargetDossierSelection] = useState<string>(
    () => dossiers[0]?.id ?? '__NEW__',
  );
  const [inlineNewDossierName, setInlineNewDossierName] = useState('');

  // Generation & UI state
  const [isGenerating, setIsGenerating] = useState(false);
  const [isGeneratingStatement, setIsGeneratingStatement] = useState(false);
  const [isRegeneratingDiagram, setIsRegeneratingDiagram] = useState(false);
  const [isGeneratingBatch, setIsGeneratingBatch] = useState(false);
  const [isQuickGeneratingBattery, setIsQuickGeneratingBattery] = useState(false);
  const [isSuggestingVariants, setIsSuggestingVariants] = useState(false);
  const [isAdjustingDifficulty, setIsAdjustingDifficulty] = useState(false);
  const [isGeneratingDua, setIsGeneratingDua] = useState(false);
  const [isGeneratingTieredHints, setIsGeneratingTieredHints] = useState(false);
  const [showManualEditor, setShowManualEditor] = useState(false);
  const [showPriorityEditor, setShowPriorityEditor] = useState(false);
  const [customStrategyPriorities, setCustomStrategyPriorities] =
    useState<CustomStrategyPrioritiesMap>(() => loadCustomStrategyPriorities());
  const [openEditorSections, setOpenEditorSections] = useState<
    Record<EditorAccordionId, boolean>
  >({
    statement: true,
    hints: false,
    pedagogy: false,
    diagram: false,
    solution: false,
  });
  const toggleEditorSection = (section: EditorAccordionId) => {
    setOpenEditorSections((prev) => ({...prev, [section]: !prev[section]}));
  };
  const [suggestedVariants, setSuggestedVariants] = useState<StatementVariant[]>([]);
  const [variantBackup, setVariantBackup] = useState<{
    title: string;
    statement: string;
    hint: string;
  } | null>(null);
  const [duaVersions, setDuaVersions] = useState<DuaVersionItem[]>([]);
  const [duaBackup, setDuaBackup] = useState<{
    difficulty: DifficultyLevel;
    title: string;
    statement: string;
    hint: string;
    startingQuestions: string[];
    solutionSteps: string[];
    finalAnswer: string;
  } | null>(null);
  const [generationProgress, setGenerationProgress] = useState<string | null>(null);
  const [isAutoSyncingDiagram, setIsAutoSyncingDiagram] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 4000);
  };
  const [lastAiAction, setLastAiAction] = useState<LastAiAction>(null);
  const [previewScale, setPreviewScale] = useState<'fit' | 'full'>(
    savedConfig.previewScale === 'full' ? 'full' : 'fit',
  );

  const latestChallengeRef = useRef<Challenge | null>(challenge);
  latestChallengeRef.current = challenge;
  const syncedKeyRef = useRef(
    challenge ? `${challenge.id}::${challenge.statement}` : 'none',
  );
  const MAX_GENERATION_HISTORY = 12;
  const [historyState, setHistoryState] = useState<{
    items: Challenge[];
    index: number;
  }>(() => ({
    items: challenge ? [challenge] : [],
    index: challenge ? 0 : -1,
  }));

  const pushToGenerationHistory = (nextChallenge: Challenge) => {
    setHistoryState((prev) => {
      const current = latestChallengeRef.current;
      let base: Challenge[];
      if (prev.items.length === 0 && current && current.id !== nextChallenge.id) {
        base = [current];
      } else if (prev.index >= 0 && prev.index < prev.items.length - 1) {
        base = prev.items.slice(0, prev.index + 1);
      } else {
        base = prev.items;
      }
      const last = base[base.length - 1];
      if (
        last &&
        last.title === nextChallenge.title &&
        last.statement === nextChallenge.statement &&
        last.difficulty === nextChallenge.difficulty
      ) {
        return prev;
      }
      const items = [...base, nextChallenge].slice(-MAX_GENERATION_HISTORY);
      return {items, index: items.length - 1};
    });
  };

  const canGoBackHistory = historyState.index > 0;
  const canGoForwardHistory =
    historyState.index >= 0 && historyState.index < historyState.items.length - 1;

  const handleNavigateHistory = (delta: -1 | 1) => {
    const targetIdx = historyState.index + delta;
    if (targetIdx < 0 || targetIdx >= historyState.items.length) return;
    const target = historyState.items[targetIdx];
    if (!target) return;
    setHistoryState((prev) => ({...prev, index: targetIdx}));
    syncedKeyRef.current = `${target.id}::${target.statement}`;
    setDuaVersions([]);
    setDuaBackup(null);
    setSuggestedVariants([]);
    setVariantBackup(null);
    onSelectPreviewDossierId(null);
    onChangeChallenge(target);
    onChangePreviewScope('current');
    showToast(
      `Historial (${targetIdx + 1}/${historyState.items.length}): «${target.title}»`,
    );
  };

  const handleShareChallengeLink = async () => {
    if (!challenge) return;
    const url = buildShareChallengeUrl(challenge);
    const copied = await copyTextToClipboard(url);
    if (copied) {
      showToast('Enllaç del repte copiat! Qualsevol docent pot obrir-lo directament.');
    } else {
      showToast('No s’ha pogut copiar l’enllaç al porta-retalls.');
    }
  };

  const handleCopyChallengeForDocs = async () => {
    if (!challenge) return;
    const copied = await copyChallengeForDocs(challenge);
    if (copied) {
      showToast('Repte copiat amb format llest per enganxar a Google Docs o Word.');
    } else {
      showToast('No s’ha pogut copiar el repte al porta-retalls.');
    }
  };

  const [isSpeaking, setIsSpeaking] = useState(false);
  const speechAvailable = isSpeechSupported();

  useEffect(() => {
    return () => stopSpeaking();
  }, []);

  useEffect(() => {
    stopSpeaking();
    setIsSpeaking(false);
  }, [challenge?.id]);

  const handleToggleReadAloud = () => {
    if (!challenge) return;
    if (isSpeaking) {
      stopSpeaking();
      setIsSpeaking(false);
      return;
    }
    const text = `${challenge.title}. ${challenge.statement}`;
    speakCatalanText(text, {
      onStart: () => setIsSpeaking(true),
      onEnd: () => setIsSpeaking(false),
    });
  };

  const applyWorksheetPreset = (
    presetId: 'clean-exam' | 'guided-polya' | 'station-corner' | 'early-primary',
  ) => {
    if (presetId === 'clean-exam') {
      onChangeWorksheetOptions({
        ...worksheetOptions,
        format: 'guided',
        earlyPrimaryMode: 'off',
        includeScaffoldingCards: 'off',
        showHeaderFields: true,
        showDiagram: true,
        showHint: false,
        showHintLevel2: false,
        showGuidingQuestions: false,
        showPolyaSteps: false,
        showDifficultyBadge: false,
        showManipulatives: false,
        showHighCeiling: false,
        showMetacognition: false,
        teacherSolutionOnly: false,
      });
      showToast('Preset aplicat: «Fitxa neta / Examen» (només enunciat, esquema i espai de càlcul).');
      return;
    }
    if (presetId === 'guided-polya') {
      onChangeWorksheetOptions({
        ...worksheetOptions,
        format: 'guided',
        earlyPrimaryMode: 'off',
        includeScaffoldingCards: 'off',
        showHeaderFields: true,
        showDiagram: true,
        showHint: true,
        showHintLevel2: false,
        showGuidingQuestions: true,
        showPolyaSteps: true,
        showDifficultyBadge: true,
        showManipulatives: false,
        showHighCeiling: false,
        showMetacognition: true,
        teacherSolutionOnly: false,
      });
      showToast('Preset aplicat: «Fitxa guiada (Pólya)» amb ampli espai de resolució, passos i autoavaluació.');
      return;
    }
    if (presetId === 'station-corner') {
      onChangeWorksheetOptions({
        ...worksheetOptions,
        format: 'station-poster',
        earlyPrimaryMode: 'off',
        includeScaffoldingCards: 'on',
        scaffoldingCardHints: true,
        scaffoldingCardLowHigh: true,
        showHeaderFields: false,
        showDiagram: true,
        showHint: true,
        showGuidingQuestions: true,
        showManipulatives: false,
        showHighCeiling: true,
        teacherSolutionOnly: false,
      });
      showToast('Preset aplicat: «Racó autònom» (cartell d’estació + targetes bastida retallables).');
      return;
    }
    onChangeWorksheetOptions({
      ...worksheetOptions,
      format: 'guided',
      earlyPrimaryMode: 'on',
      fontFamily: 'pal',
      fontSize: 'gran',
      includeScaffoldingCards: 'off',
      showHeaderFields: true,
      showDiagram: true,
      showHint: false,
      showHintLevel2: false,
      showGuidingQuestions: false,
      showPolyaSteps: false,
      showManipulatives: false,
      showMetacognition: false,
      teacherSolutionOnly: false,
    });
    showToast('Preset aplicat: «Cicle Inicial (1r–2n)» amb lletra de pal gran i espai obert.');
  };

  const hasMountedConfigRef = useRef(false);
  const onRecordAutosaveRef = useRef(onRecordAutosave);
  onRecordAutosaveRef.current = onRecordAutosave;

  const latestGeneratorConfigRef = useRef<SavedGeneratorConfig>({});
  latestGeneratorConfigRef.current = {
    draftTopicId,
    draftStrategyId,
    draftLevel,
    draftDifficulty,
    customSetting,
    themeChoice,
    customTheme,
    preferredDiagramType,
    statementTone,
    comprehensionMode,
    customConditions,
    showHeaderStyleDrawer,
    batchCount,
    batchVaryContent,
    batchProgressiveDifficulty,
    previewScale,
    focusMode,
    advancedMode,
  };

  useEffect(() => {
    if (!autosaveEnabled) return;
    const timer = window.setTimeout(() => {
      try {
        localStorage.setItem(
          STORAGE_GENERATOR_CONFIG_KEY,
          JSON.stringify(latestGeneratorConfigRef.current),
        );
        if (hasMountedConfigRef.current) {
          onRecordAutosaveRef.current();
        }
        hasMountedConfigRef.current = true;
      } catch {
        // Ignore storage quota errors
      }
    }, 150);
    return () => window.clearTimeout(timer);
  }, [
    autosaveEnabled,
    draftTopicId,
    draftStrategyId,
    draftLevel,
    draftDifficulty,
    customSetting,
    themeChoice,
    customTheme,
    preferredDiagramType,
    statementTone,
    comprehensionMode,
    customConditions,
    showHeaderStyleDrawer,
    batchCount,
    batchVaryContent,
    batchProgressiveDifficulty,
    previewScale,
    focusMode,
    advancedMode,
  ]);

  useEffect(() => {
    const flushConfig = () => {
      if (!autosaveEnabled) return;
      try {
        localStorage.setItem(
          STORAGE_GENERATOR_CONFIG_KEY,
          JSON.stringify(latestGeneratorConfigRef.current),
        );
      } catch {
        // Ignore storage quota errors
      }
    };
    window.addEventListener('beforeunload', flushConfig);
    return () => window.removeEventListener('beforeunload', flushConfig);
  }, [autosaveEnabled]);

  const isAnyGenerating =
    isGenerating ||
    isGeneratingStatement ||
    isRegeneratingDiagram ||
    isGeneratingBatch ||
    isSuggestingVariants ||
    isAdjustingDifficulty ||
    isGeneratingDua ||
    isGeneratingTieredHints;

  useEffect(() => {
    if (challenge) {
      setDraftTopicId(challenge.topicId);
      setDraftStrategyId(challenge.strategyId);
      setDraftLevel(challenge.level);
      setDraftDifficulty(challenge.difficulty ?? 3);
    }
  }, [
    challenge?.id,
    challenge?.topicId,
    challenge?.strategyId,
    challenge?.level,
    challenge?.difficulty,
  ]);

  useEffect(() => {
    syncedKeyRef.current = challenge
      ? `${challenge.id}::${challenge.statement}`
      : 'none';
    setSuggestedVariants([]);
    setVariantBackup(null);
    setDuaVersions([]);
    setDuaBackup(null);
    setOpenEditorSections({
      statement: true,
      hints: false,
      pedagogy: false,
      diagram: false,
      solution: false,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [challenge?.id]);

  useEffect(() => {
    if (!challenge) return;
    const currentKey = `${challenge.id}::${challenge.statement}`;
    const trimmed = challenge.statement.trim();
    if (
      currentKey === syncedKeyRef.current ||
      trimmed.length < 30 ||
      trimmed.startsWith('Escriu aquí l’enunciat') ||
      isAnyGenerating
    ) {
      return;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setIsAutoSyncingDiagram(true);
      try {
        const snap = latestChallengeRef.current;
        if (!snap) return;
        const topic = MATH_TOPICS.find((t) => t.id === snap.topicId) ?? MATH_TOPICS[0];
        const strategy = STRATEGIES.find((s) => s.id === snap.strategyId) ?? STRATEGIES[0];
        const res = await callGeminiEndpoint<{diagram?: Challenge['diagram']}>(
          'regenerate-diagram',
          {
            topicId: topic.id,
            topicName: topic.name,
            strategyId: strategy.id,
            strategyName: strategy.name,
            level: snap.level,
            difficulty: snap.difficulty ?? 3,
            title: snap.title,
            statement: snap.statement,
            preferredDiagramType,
          },
          controller.signal,
        );
        if (!res.ok || !res.data?.diagram || controller.signal.aborted) return;
        const current = latestChallengeRef.current;
        if (current && current.id === snap.id && current.statement === snap.statement) {
          syncedKeyRef.current = `${current.id}::${current.statement}`;
          onChangeChallenge({
            ...current,
            diagram: res.data.diagram,
            updatedAt: new Date().toISOString().slice(0, 10),
          });
        }
      } catch {
        // Silent background sync cancellation or transient failure; manual regenerate remains available
      } finally {
        if (!controller.signal.aborted) {
          setIsAutoSyncingDiagram(false);
        }
      }
    }, 1500);

    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [
    challenge?.id,
    challenge?.statement,
    challenge?.topicId,
    isAnyGenerating,
    onChangeChallenge,
    preferredDiagramType,
  ]);

  const activePreviewDossier = selectedPreviewDossierId
    ? dossiers.find((d) => d.id === selectedPreviewDossierId) ?? null
    : null;

  const selectedDossierChallenges: Challenge[] = activePreviewDossier
    ? activePreviewDossier.challengeIds
        .map((id) =>
          challenge && id === challenge.id
            ? challenge
            : allChallenges.find((c) => c.id === id),
        )
        .filter((c): c is Challenge => Boolean(c))
    : [];

  const effectivePreviewScope: 'current' | 'batch' | 'dossier' = activePreviewDossier
    ? 'dossier'
    : previewScope === 'batch' && batchChallenges.length > 0
      ? 'batch'
      : 'current';

  const lastAutoGeneratedStatementRef = useRef<string | null>(null);

  const activeTopicId = challenge?.topicId ?? draftTopicId;
  const activeStrategyId = challenge?.strategyId ?? draftStrategyId;
  const activeLevel = challenge?.level ?? draftLevel;
  const activeDifficulty: DifficultyLevel = challenge?.difficulty ?? draftDifficulty;

  const isUneditedLocalChallenge = (ch: Challenge | null): boolean =>
    Boolean(
      ch &&
        ch.id.startsWith('local-') &&
        lastAutoGeneratedStatementRef.current &&
        ch.statement === lastAutoGeneratedStatementRef.current,
    );

  const regenerateLocalForSelection = (
    nextLevel: GradeLevel,
    nextTopicId: MathTopicId,
    nextStrategyId: StrategyId,
    nextDiff: DifficultyLevel,
    toastLabel: string,
  ) => {
    const localChallenge = applyComprehensionModeToChallenge(
      generateLocalProblem({
        strategyId: nextStrategyId,
        topicId: nextTopicId,
        level: nextLevel,
        difficulty: nextDiff,
        customSetting: customSetting.trim(),
        preferredDiagramType,
        avoidTitles: allChallenges.map((c) => c.title),
        previousStatement: challenge?.statement,
        codeNumber: allChallenges.length + 1,
      }),
      comprehensionMode,
    );
    lastAutoGeneratedStatementRef.current = localChallenge.statement;
    syncedKeyRef.current = `${localChallenge.id}::${localChallenge.statement}`;
    setDuaVersions([]);
    setDuaBackup(null);
    setSuggestedVariants([]);
    setVariantBackup(null);
    onSelectPreviewDossierId(null);
    pushToGenerationHistory(localChallenge);
    onChangeChallenge(localChallenge);
    onChangePreviewScope('current');
    showToast(toastLabel);
  };

  const updateTopic = (nextTopicId: MathTopicId) => {
    setDraftTopicId(nextTopicId);
    if (isUneditedLocalChallenge(challenge)) {
      const t = MATH_TOPICS.find((m) => m.id === nextTopicId) ?? MATH_TOPICS[0];
      regenerateLocalForSelection(
        activeLevel,
        nextTopicId,
        activeStrategyId,
        activeDifficulty,
        `Nou problema de «${t.shortName}» adaptat a ${activeLevel}.`,
      );
      return;
    }
    if (challenge) {
      onChangeChallenge({...challenge, topicId: nextTopicId});
    }
  };

  const updateStrategy = (nextStrategyId: StrategyId) => {
    setDraftStrategyId(nextStrategyId);
    if (isUneditedLocalChallenge(challenge)) {
      const s = STRATEGIES.find((st) => st.id === nextStrategyId) ?? STRATEGIES[0];
      regenerateLocalForSelection(
        activeLevel,
        activeTopicId,
        nextStrategyId,
        activeDifficulty,
        `Nou problema amb l’estratègia «${s.name}» per a ${activeLevel}.`,
      );
      return;
    }
    if (challenge) {
      onChangeChallenge({...challenge, strategyId: nextStrategyId});
    }
  };

  const updateLevel = (nextLevel: GradeLevel) => {
    setDraftLevel(nextLevel);
    const validTopics = getTopicsForLevel(nextLevel).filter(
      (t) => !(nextLevel === '1r Primària' && t.id === 'mult-div'),
    );
    const alignedTopicId = validTopics.some((t) => t.id === activeTopicId)
      ? activeTopicId
      : (validTopics[0]?.id ?? 'sumes-restes');
    if (alignedTopicId !== activeTopicId) {
      setDraftTopicId(alignedTopicId);
    }
    if (isUneditedLocalChallenge(challenge)) {
      const s = STRATEGIES.find((st) => st.id === activeStrategyId) ?? STRATEGIES[0];
      regenerateLocalForSelection(
        nextLevel,
        alignedTopicId,
        activeStrategyId,
        activeDifficulty,
        `Nou problema adaptat a ${nextLevel} (${s.name}).`,
      );
      return;
    }
    if (challenge) {
      onChangeChallenge({...challenge, level: nextLevel, topicId: alignedTopicId});
    }
  };

  const updateDifficulty = (nextDiff: DifficultyLevel) => {
    setDraftDifficulty(nextDiff);
    if (challenge) {
      onChangeChallenge({...challenge, difficulty: nextDiff});
    }
  };

  const selectedStrategy =
    STRATEGIES.find((s) => s.id === activeStrategyId) ?? STRATEGIES[0];
  const selectedProcess = getProcessById(selectedStrategy.processId);
  const selectedTopic =
    MATH_TOPICS.find((t) => t.id === activeTopicId) ?? MATH_TOPICS[0];
  const selectedDifficultyMeta =
    DIFFICULTY_LEVELS.find((d) => d.value === activeDifficulty) ?? DIFFICULTY_LEVELS[2];
  const statementQuality = analyzeStatementQuality(challenge?.statement ?? '');

  const isExistingInBank = challenge
    ? allChallenges.some((c) => c.id === challenge.id)
    : false;
  const latestCustomChallenge = allChallenges.find((c) => !c.isOfficial) ?? null;
  const avoidTitles = allChallenges.map((c) => c.title);

  const activeCycle = getCycleForLevel(activeLevel);
  const activeCycleInfo = getCycleInfo(activeCycle);
  const activeGradeInfo = getGradeInfo(activeLevel);
  const cycleTopics = getTopicsForLevel(activeLevel);
  const otherTopics = MATH_TOPICS.filter((t) => !cycleTopics.some((ct) => ct.id === t.id));
  const priorityStrategies = getPriorityStrategiesForLevel(activeLevel, customStrategyPriorities);
  const otherStrategies = STRATEGIES.filter(
    (s) => !priorityStrategies.some((ps) => ps.id === s.id),
  );
  const hasCustomPrioritiesForActiveLevel = Boolean(customStrategyPriorities[activeLevel]);
  const toggleGradeStrategyPriority = (strategyId: StrategyId) => {
    const currentIds = priorityStrategies.map((s) => s.id);
    const exists = currentIds.includes(strategyId);
    if (exists && currentIds.length <= 1) {
      showToast('Cal mantenir com a mínim 1 estratègia prioritària per al curs.');
      return;
    }
    const nextIds: StrategyId[] = exists
      ? currentIds.filter((id) => id !== strategyId)
      : [...currentIds, strategyId].sort((a, b) => a - b);
    const nextMap: CustomStrategyPrioritiesMap = {
      ...customStrategyPriorities,
      [activeLevel]: nextIds,
    };
    setCustomStrategyPriorities(nextMap);
    saveCustomStrategyPriorities(nextMap);
  };
  const resetGradeStrategyPriorities = () => {
    const nextMap: CustomStrategyPrioritiesMap = {...customStrategyPriorities};
    delete nextMap[activeLevel];
    setCustomStrategyPriorities(nextMap);
    saveCustomStrategyPriorities(nextMap);
    showToast(`Prioritats d’estratègies de ${activeLevel} restablertes per defecte.`);
  };
  const cycleThemes2026 = getThemesForLevel(activeLevel);
  const activeStrategyPriority = getStrategyPriorityForLevel(
    activeStrategyId,
    activeLevel,
    customStrategyPriorities,
  );

  const resolvedCustomSetting = customSetting.trim();
  const matchedPresetTheme = INTEREST_THEMES_2026.find((t) => t.id === themeChoice);
  const resolvedTheme2026 =
    themeChoice === '__CUSTOM__'
      ? customTheme.trim() || '__AUTO__'
      : matchedPresetTheme
        ? `${matchedPresetTheme.label}: ${matchedPresetTheme.promptDescription}`
        : themeChoice;

  const activeComprehensionMeta =
    COMPREHENSION_MODES.find((m) => m.id === comprehensionMode) ?? COMPREHENSION_MODES[0];
  const resolvedCustomConditions = [
    customConditions.trim(),
    activeComprehensionMeta.aiInstruction,
  ]
    .filter(Boolean)
    .join(' · ');

  const handleGenerateSingleProblem = async () => {
    setLastAiAction('full');
    setIsGenerating(true);
    setGenerationProgress(
      `Elaborant repte per a ${activeLevel} (${selectedDifficultyMeta.label.toLowerCase()})...`,
    );
    setAiError(null);
    onSelectPreviewDossierId(null);

    const applyLocalSingle = (fallbackReason?: string) => {
      const localChallenge = applyComprehensionModeToChallenge(
        generateLocalProblem({
          strategyId: selectedStrategy.id,
          topicId: selectedTopic.id,
          level: activeLevel,
          difficulty: activeDifficulty,
          customSetting: resolvedCustomSetting,
          themeLabel: matchedPresetTheme?.label,
          preferredDiagramType,
          avoidTitles,
          previousStatement: challenge?.statement,
          codeNumber: allChallenges.length + 1,
        }),
        comprehensionMode,
      );
      lastAutoGeneratedStatementRef.current = localChallenge.statement;
      syncedKeyRef.current = `${localChallenge.id}::${localChallenge.statement}`;
      setDuaVersions([]);
      setDuaBackup(null);
      setSuggestedVariants([]);
      setVariantBackup(null);
      pushToGenerationHistory(localChallenge);
      onChangeChallenge(localChallenge);
      onChangePreviewScope('current');
      showToast(
        fallbackReason ||
          `Nou repte generat per a ${activeLevel} («${selectedStrategy.name}»${comprehensionMode !== 'normal' ? ` · ${activeComprehensionMeta.shortLabel}` : ''}).`,
      );
    };

    try {
      const res = await callGeminiEndpoint<{
        title?: string;
        statement?: string;
        hint?: string;
        hintLevel2?: string;
        startingQuestions?: string[];
        solutionSteps?: string[];
        finalAnswer?: string;
        lowThresholdEntry?: string;
        highCeilingExtension?: string;
        manipulatives?: string[];
        numberlessStatement?: string;
        teacherGuide?: TeacherConversationGuide;
        diagram?: Challenge['diagram'];
      }>('suggest-problem', {
        strategyId: selectedStrategy.id,
        strategyName: selectedStrategy.name,
        topicId: selectedTopic.id,
        topicName: selectedTopic.name,
        level: activeLevel,
        difficulty: activeDifficulty,
        customSetting: resolvedCustomSetting,
        theme2026: resolvedTheme2026,
        customConditions: resolvedCustomConditions,
        preferredDiagramType,
        statementTone,
        avoidTitles,
        previousStatement: challenge?.statement,
      });

      if (!res.ok || !res.data) {
        applyLocalSingle(
          res.error === 'LOCAL_MODE' || res.error === 'AI_UNAVAILABLE'
            ? undefined
            : `IA no disponible puntualment; repte generat amb el motor instantani (${selectedStrategy.name}).`,
        );
        return;
      }

      const data = res.data;

      const freshId = `custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const freshCode = `REPTE ${String(allChallenges.length + 1).padStart(2, '0')}`;
      const nextStatement = data.statement || challenge?.statement || '';
      const quality = analyzeStatementQuality(nextStatement);

      const generatedChallenge: Challenge = {
        id: freshId,
        code: freshCode,
        isOfficial: false,
        strategyId: selectedStrategy.id,
        secondaryStrategyIds: challenge?.secondaryStrategyIds ?? [],
        topicId: selectedTopic.id,
        level: activeLevel,
        difficulty: activeDifficulty,
        title: data.title || `Nou repte de ${selectedTopic.shortName}`,
        statement: nextStatement,
        hint: data.hint || selectedStrategy.keyQuestion,
        hintLevel2: data.hintLevel2?.trim() || undefined,
        startingQuestions:
          Array.isArray(data.startingQuestions) && data.startingQuestions.length > 0
            ? data.startingQuestions
            : selectedStrategy.helpingQuestions.slice(0, 2),
        solutionSteps: Array.isArray(data.solutionSteps) ? data.solutionSteps : [],
        finalAnswer: data.finalAnswer || '',
        lowThresholdEntry: data.lowThresholdEntry?.trim() || undefined,
        highCeilingExtension: data.highCeilingExtension?.trim() || undefined,
        manipulatives:
          Array.isArray(data.manipulatives) && data.manipulatives.length > 0
            ? data.manipulatives
            : activeGradeInfo.defaultManipulatives.slice(0, 3),
        numberlessStatement: data.numberlessStatement?.trim() || undefined,
        teacherGuide: data.teacherGuide,
        diagram: data.diagram || {type: 'none'},
        qualityChecks: {
          clearQuestion: quality.hasClearQuestion,
          allDataPresent: quality.hasNumericElement,
          invitesThinking: true,
          verifiable: true,
        },
        updatedAt: new Date().toISOString().slice(0, 10),
      };
      pushToGenerationHistory(generatedChallenge);
      onChangeChallenge(generatedChallenge);
      onChangePreviewScope('current');
    } catch {
      applyLocalSingle(
        `Connexió d’IA no disponible; repte generat amb el motor instantani (${selectedStrategy.name}).`,
      );
    } finally {
      setIsGenerating(false);
      setGenerationProgress(null);
    }
  };

  const runBatchSlots = async (
    allSlots: BatchSlotInput[],
    progressLabel: string,
    action: 'batch' | 'quick5',
    dossierTarget?: {newDossierName?: string; dossierId?: string},
  ) => {
    setLastAiAction(action);
    setIsGeneratingBatch(true);
    if (action === 'quick5') {
      setIsQuickGeneratingBattery(true);
    }
    setAiError(null);

    try {
      const created = await generateChallengeBatch({
        slots: allSlots,
        level: activeLevel,
        difficulty: activeDifficulty,
        customSetting: resolvedCustomSetting,
        theme2026: resolvedTheme2026,
        customConditions,
        preferredDiagramType,
        statementTone,
        avoidTitles,
        existingBankLength: allChallenges.length,
        onChunkProgress: (startNum, endNum, total) => {
          setGenerationProgress(`${progressLabel} (${startNum}–${endNum} de ${total})...`);
        },
      });

      if (created.length > 0) {
        onAddBatchChallenges(created, dossierTarget);
        if (worksheetOptions.format === 'station-poster') {
          onChangeWorksheetOptions({...worksheetOptions, format: 'compact-pair'});
        }
        onChangePreviewScope('batch');
        setShowBatchOptions(false);
        if (dossierTarget?.newDossierName) {
          setBatchDossierName('');
          setQuickBatteryDossierName('');
        }
      }
    } catch (err: unknown) {
      const fallback = 'Error connectant amb Gemini per crear el lot de reptes.';
      setAiError(err instanceof Error ? formatClientErrorMessage(err.message, fallback) : fallback);
    } finally {
      setIsGeneratingBatch(false);
      setIsQuickGeneratingBattery(false);
      setGenerationProgress(null);
    }
  };

  const handleGenerateBatch = async () => {
    const safeCount = Math.max(1, Math.min(12, Math.round(batchCount || 5)));
    setBatchCount(safeCount);
    const allSlots = buildRandomBatchSlots({
      count: safeCount,
      varyContent: batchVaryContent,
      progressiveDifficulty: batchProgressiveDifficulty,
      baseStrategyId: selectedStrategy.id,
      baseTopicId: selectedTopic.id,
      baseDifficulty: activeDifficulty,
      level: activeLevel,
      onlyPriorityStrategies: true,
    });

    const dossierTarget = batchSaveAsDossier
      ? {
          newDossierName:
            batchDossierName.trim() ||
            `Lot ${safeCount} reptes · ${activeLevel} · ${batchVaryContent ? 'Mixt' : selectedTopic.shortName}`,
        }
      : undefined;

    await runBatchSlots(allSlots, 'Generant lot de reptes per al Banc', 'batch', dossierTarget);
  };

  const handleQuickProgressiveBattery = async (saveDirectlyToDossier = false) => {
    const pool = priorityStrategies.length > 0 ? priorityStrategies : STRATEGIES;
    const pickedStrategies: typeof STRATEGIES = [];
    const processOrder = fisherYatesShuffle(CURRICULUM_PROCESSES);

    for (const proc of processOrder) {
      const candidates = pool.filter((s) => s.processId === proc.id);
      if (candidates.length > 0) {
        const chosen = candidates[Math.floor(Math.random() * candidates.length)];
        pickedStrategies.push(chosen);
      }
    }

    const remaining = fisherYatesShuffle(
      pool.filter((s) => !pickedStrategies.some((p) => p.id === s.id)),
    );

    while (pickedStrategies.length < 5 && remaining.length > 0) {
      const next = remaining.shift();
      if (next) pickedStrategies.push(next);
    }

    const progressiveLevels: DifficultyLevel[] = [1, 2, 3, 4, 5];
    const slots = progressiveLevels.map((diff, idx) => {
      const strat = pickedStrategies[idx % pickedStrategies.length] ?? selectedStrategy;
      return {
        strategyId: strat.id,
        strategyName: strat.name,
        topicId: selectedTopic.id,
        topicName: selectedTopic.name,
        difficulty: diff,
      };
    });

    const dossierTarget = saveDirectlyToDossier
      ? {
          newDossierName:
            quickBatteryDossierName.trim() ||
            `Bateria ${selectedTopic.shortName} (1→5) · ${activeLevel}`,
        }
      : undefined;

    await runBatchSlots(
      slots,
      `Generació ràpida · ${selectedTopic.shortName}`,
      'quick5',
      dossierTarget,
    );
  };

  const regenerateStatement = async () => {
    if (!challenge) {
      await handleGenerateSingleProblem();
      return;
    }

    setLastAiAction('statement');
    setIsGeneratingStatement(true);
    setGenerationProgress(
      `Elaborant enunciat per a ${challenge.level} (nivell ${activeDifficulty}/5) i esquema visual...`,
    );
    setAiError(null);

    const applyLocalStatement = () => {
      const fresh = applyComprehensionModeToChallenge(
        generateLocalProblem({
          strategyId: selectedStrategy.id,
          topicId: selectedTopic.id,
          level: challenge.level,
          difficulty: activeDifficulty,
          customSetting: resolvedCustomSetting,
          themeLabel: matchedPresetTheme?.label,
          preferredDiagramType,
          avoidTitles,
          previousStatement: challenge.statement,
        }),
        comprehensionMode,
      );
      syncedKeyRef.current = `${challenge.id}::${fresh.statement}`;
      const updatedChallenge: Challenge = {
        ...challenge,
        title: fresh.title,
        statement: fresh.statement,
        numberlessStatement: fresh.numberlessStatement,
        hint: fresh.hint,
        hintLevel2: fresh.hintLevel2,
        startingQuestions: fresh.startingQuestions,
        solutionSteps: fresh.solutionSteps,
        finalAnswer: fresh.finalAnswer,
        lowThresholdEntry: fresh.lowThresholdEntry,
        highCeilingExtension: fresh.highCeilingExtension,
        teacherGuide: fresh.teacherGuide,
        diagram: fresh.diagram,
        qualityChecks: fresh.qualityChecks,
        updatedAt: new Date().toISOString().slice(0, 10),
      };
      pushToGenerationHistory(updatedChallenge);
      onChangeChallenge(updatedChallenge);
      showToast('Nou enunciat i solucionari verificat generats.');
    };

    try {
      const res = await callGeminiEndpoint<{
        statement?: string;
        numberlessStatement?: string;
        diagram?: Challenge['diagram'];
      }>('generate-statement', {
        strategyId: selectedStrategy.id,
        strategyName: selectedStrategy.name,
        topicId: selectedTopic.id,
        topicName: selectedTopic.name,
        level: challenge.level,
        difficulty: activeDifficulty,
        customSetting: resolvedCustomSetting,
        theme2026: resolvedTheme2026,
        customConditions: resolvedCustomConditions,
        preferredDiagramType,
        statementTone,
        avoidTitles,
        previousStatement: challenge.statement,
      });

      if (!res.ok || !res.data?.statement) {
        applyLocalStatement();
        return;
      }

      const data = res.data;
      if (data.statement) {
        syncedKeyRef.current = `${challenge.id}::${data.statement}`;
        const regenQuality = analyzeStatementQuality(data.statement);
        const updatedChallenge: Challenge = {
          ...challenge,
          statement: data.statement,
          numberlessStatement: data.numberlessStatement?.trim() || challenge.numberlessStatement,
          diagram: data.diagram || challenge.diagram,
          qualityChecks: {
            ...challenge.qualityChecks,
            clearQuestion: regenQuality.hasClearQuestion,
            allDataPresent: regenQuality.hasNumericElement,
          },
          updatedAt: new Date().toISOString().slice(0, 10),
        };
        pushToGenerationHistory(updatedChallenge);
        onChangeChallenge(updatedChallenge);
      }
    } catch {
      applyLocalStatement();
    } finally {
      setIsGeneratingStatement(false);
      setGenerationProgress(null);
    }
  };

  const regenerateDiagram = async () => {
    if (!challenge) return;
    setLastAiAction('diagram');
    setIsRegeneratingDiagram(true);
    setGenerationProgress('Adaptant l’esquema visual al contingut matemàtic...');
    setAiError(null);

    const applyLocalDiagram = () => {
      const localDiagram = generateLocalDiagram(challenge, preferredDiagramType);
      syncedKeyRef.current = `${challenge.id}::${challenge.statement}`;
      onChangeChallenge({
        ...challenge,
        diagram: localDiagram,
        updatedAt: new Date().toISOString().slice(0, 10),
      });
      showToast('Esquema visual actualitzat per a aquesta estratègia.');
    };

    try {
      const res = await callGeminiEndpoint<{diagram?: Challenge['diagram']}>(
        'regenerate-diagram',
        {
          topicId: selectedTopic.id,
          topicName: selectedTopic.name,
          strategyId: selectedStrategy.id,
          strategyName: selectedStrategy.name,
          level: challenge.level,
          difficulty: activeDifficulty,
          title: challenge.title,
          statement: challenge.statement,
          preferredDiagramType,
        },
      );

      if (!res.ok || !res.data?.diagram) {
        applyLocalDiagram();
        return;
      }

      syncedKeyRef.current = `${challenge.id}::${challenge.statement}`;
      onChangeChallenge({
        ...challenge,
        diagram: res.data.diagram,
        updatedAt: new Date().toISOString().slice(0, 10),
      });
    } catch {
      applyLocalDiagram();
    } finally {
      setIsRegeneratingDiagram(false);
      setGenerationProgress(null);
    }
  };

  const handleSuggestVariants = async () => {
    if (!challenge) return;
    if (!challenge.statement.trim()) {
      setAiError('Cal tenir un enunciat escrit per poder generar variants temàtiques.');
      return;
    }

    setLastAiAction('variants');
    setIsSuggestingVariants(true);
    setAiError(null);
    setGenerationProgress(
      'Creant variants temàtiques (esports, medi ambient, tecnologia) amb les mateixes dades...',
    );

    const applyLocalVariants = () => {
      setSuggestedVariants(generateLocalVariants(challenge));
      showToast('3 variants temàtiques generades instantàniament.');
    };

    try {
      const res = await callGeminiEndpoint<{variants?: StatementVariant[]}>(
        'suggest-variants',
        {
          title: challenge.title,
          statement: challenge.statement,
          strategyId: selectedStrategy.id,
          strategyName: selectedStrategy.name,
          topicId: selectedTopic.id,
          topicName: selectedTopic.name,
          level: challenge.level,
          difficulty: activeDifficulty,
          hint: challenge.hint,
          finalAnswer: challenge.finalAnswer,
          customSetting: resolvedCustomSetting,
        },
      );

      if (!res.ok || !Array.isArray(res.data?.variants) || res.data.variants.length === 0) {
        applyLocalVariants();
        return;
      }

      setSuggestedVariants(res.data.variants);
    } catch {
      applyLocalVariants();
    } finally {
      setIsSuggestingVariants(false);
      setGenerationProgress(null);
    }
  };

  const applyVariant = (variant: StatementVariant) => {
    if (!challenge) return;
    if (!variantBackup) {
      setVariantBackup({
        title: challenge.title,
        statement: challenge.statement,
        hint: challenge.hint,
      });
    }
    const nextQuality = analyzeStatementQuality(variant.statement);
    onChangeChallenge({
      ...challenge,
      title: variant.title || challenge.title,
      statement: variant.statement,
      hint: variant.hint || challenge.hint,
      qualityChecks: {
        ...challenge.qualityChecks,
        clearQuestion: nextQuality.hasClearQuestion,
        allDataPresent: nextQuality.hasNumericElement,
      },
      updatedAt: new Date().toISOString().slice(0, 10),
    });
  };

  const restoreVariantBackup = () => {
    if (!challenge || !variantBackup) return;
    const nextQuality = analyzeStatementQuality(variantBackup.statement);
    onChangeChallenge({
      ...challenge,
      title: variantBackup.title,
      statement: variantBackup.statement,
      hint: variantBackup.hint,
      qualityChecks: {
        ...challenge.qualityChecks,
        clearQuestion: nextQuality.hasClearQuestion,
        allDataPresent: nextQuality.hasNumericElement,
      },
      updatedAt: new Date().toISOString().slice(0, 10),
    });
    setVariantBackup(null);
  };

  const handleAdjustDifficulty = async (targetDiff: DifficultyLevel) => {
    if (!challenge) {
      updateDifficulty(targetDiff);
      return;
    }
    const currentDiff = challenge.difficulty ?? activeDifficulty;
    if (targetDiff === currentDiff) {
      updateDifficulty(targetDiff);
      return;
    }

    const mode = targetDiff < currentDiff ? 'simplify' : 'complexify';
    const targetMeta = DIFFICULTY_LEVELS.find((d) => d.value === targetDiff) ?? DIFFICULTY_LEVELS[2];

    setLastAiAction('statement');
    setIsAdjustingDifficulty(true);
    setAiError(null);
    setGenerationProgress(
      mode === 'simplify'
        ? `Simplificant l’enunciat i valors numèrics al nivell ${targetDiff}/5 (${targetMeta.label})...`
        : `Complexificant l’enunciat i valors numèrics al nivell ${targetDiff}/5 (${targetMeta.label})...`,
    );

    const applyLocalAdjustment = () => {
      const data = generateLocalDifficultyAdjustment(challenge, targetDiff);
      updateDifficulty(data.difficulty);
      const adjQuality = analyzeStatementQuality(data.statement);
      if (challenge.id.startsWith('local-')) {
        lastAutoGeneratedStatementRef.current = data.statement;
      }
      syncedKeyRef.current = `${challenge.id}::${data.statement}`;
      const adjustedChallenge: Challenge = {
        ...challenge,
        difficulty: data.difficulty,
        title: data.title,
        statement: data.statement,
        hint: data.hint,
        hintLevel2: data.hintLevel2,
        startingQuestions: data.startingQuestions,
        solutionSteps: data.solutionSteps,
        finalAnswer: data.finalAnswer,
        lowThresholdEntry: data.lowThresholdEntry,
        highCeilingExtension: data.highCeilingExtension,
        numberlessStatement: data.numberlessStatement,
        diagram: data.diagram,
        qualityChecks: {
          ...challenge.qualityChecks,
          clearQuestion: adjQuality.hasClearQuestion,
          allDataPresent: adjQuality.hasNumericElement,
        },
        updatedAt: new Date().toISOString().slice(0, 10),
      };
      pushToGenerationHistory(adjustedChallenge);
      onChangeChallenge(adjustedChallenge);
      showToast(
        mode === 'simplify'
          ? `Repte simplificat al nivell ${data.difficulty}/5.`
          : `Repte complexificat al nivell ${data.difficulty}/5.`,
      );
    };

    try {
      const res = await callGeminiEndpoint<{
        difficulty: DifficultyLevel;
        title: string;
        statement: string;
        hint: string;
        hintLevel2?: string;
        startingQuestions: string[];
        solutionSteps: string[];
        finalAnswer: string;
        lowThresholdEntry?: string;
        highCeilingExtension?: string;
        numberlessStatement?: string;
      }>('adjust-difficulty', {
        challenge: {
          title: challenge.title,
          statement: challenge.statement,
          strategyId: selectedStrategy.id,
          strategyName: selectedStrategy.name,
          topicId: selectedTopic.id,
          topicName: selectedTopic.name,
          level: challenge.level,
          difficulty: currentDiff,
          hint: challenge.hint,
          startingQuestions: challenge.startingQuestions,
          solutionSteps: challenge.solutionSteps,
          finalAnswer: challenge.finalAnswer,
        },
        targetDifficulty: targetDiff,
        mode,
      });

      if (!res.ok || !res.data?.statement) {
        applyLocalAdjustment();
        return;
      }

      const data = res.data;
      if (data.statement) {
        updateDifficulty(data.difficulty);
        const adjQuality = analyzeStatementQuality(data.statement);
        const adjustedChallenge: Challenge = {
          ...challenge,
          difficulty: data.difficulty,
          title: data.title || challenge.title,
          statement: data.statement,
          hint: data.hint || challenge.hint,
          hintLevel2: data.hintLevel2?.trim() || challenge.hintLevel2,
          startingQuestions: data.startingQuestions || challenge.startingQuestions,
          solutionSteps: data.solutionSteps || challenge.solutionSteps,
          finalAnswer: data.finalAnswer || challenge.finalAnswer,
          lowThresholdEntry: data.lowThresholdEntry?.trim() || challenge.lowThresholdEntry,
          highCeilingExtension: data.highCeilingExtension?.trim() || challenge.highCeilingExtension,
          numberlessStatement: data.numberlessStatement?.trim() || challenge.numberlessStatement,
          qualityChecks: {
            ...challenge.qualityChecks,
            clearQuestion: adjQuality.hasClearQuestion,
            allDataPresent: adjQuality.hasNumericElement,
          },
          updatedAt: new Date().toISOString().slice(0, 10),
        };
        pushToGenerationHistory(adjustedChallenge);
        onChangeChallenge(adjustedChallenge);
        showToast(
          mode === 'simplify'
            ? `Repte simplificat al nivell ${data.difficulty}/5.`
            : `Repte complexificat al nivell ${data.difficulty}/5.`,
        );
      }
    } catch {
      applyLocalAdjustment();
    } finally {
      setIsAdjustingDifficulty(false);
      setGenerationProgress(null);
    }
  };

  const [showShortcutsModal, setShowShortcutsModal] = useState(false);
  const shortcutActionsRef = useRef({
    generate: () => {},
    navBack: () => {},
    navForward: () => {},
    save: () => {},
    canBack: false,
    canForward: false,
    busy: false,
  });
  shortcutActionsRef.current = {
    generate: () => {
      void handleGenerateSingleProblem();
    },
    navBack: () => handleNavigateHistory(-1),
    navForward: () => handleNavigateHistory(1),
    save: () => {
      if (challenge) onSaveToBank(challenge);
    },
    canBack: canGoBackHistory,
    canForward: canGoForwardHistory,
    busy: isAnyGenerating,
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isEditable = Boolean(
        target &&
          (target.tagName === 'INPUT' ||
            target.tagName === 'TEXTAREA' ||
            target.tagName === 'SELECT' ||
            target.isContentEditable),
      );

      // Ctrl/Cmd + S saves active challenge to Bank even while editing
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        if (latestChallengeRef.current) {
          e.preventDefault();
          shortcutActionsRef.current.save();
        }
        return;
      }

      if (e.key === 'Escape' && showShortcutsModal) {
        setShowShortcutsModal(false);
        return;
      }

      if (isEditable) return;

      // Alt + Left / Right navigates generation history
      if (e.altKey && e.key === 'ArrowLeft') {
        if (shortcutActionsRef.current.canBack && !shortcutActionsRef.current.busy) {
          e.preventDefault();
          shortcutActionsRef.current.navBack();
        }
        return;
      }
      if (e.altKey && e.key === 'ArrowRight') {
        if (shortcutActionsRef.current.canForward && !shortcutActionsRef.current.busy) {
          e.preventDefault();
          shortcutActionsRef.current.navForward();
        }
        return;
      }

      if (e.ctrlKey || e.metaKey || e.altKey) return;

      if (e.key === '?') {
        e.preventDefault();
        setShowShortcutsModal((v) => !v);
        return;
      }

      if (e.key.toLowerCase() === 'g' && !shortcutActionsRef.current.busy) {
        e.preventDefault();
        shortcutActionsRef.current.generate();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showShortcutsModal]);

  const handleGenerateDuaVersions = async () => {
    if (!challenge) return;
    if (!challenge.statement.trim()) {
      setAiError('Cal tenir un enunciat escrit per poder generar les 3 versions multinivell.');
      return;
    }

    setLastAiAction('dua');
    setIsGeneratingDua(true);
    setAiError(null);
    setGenerationProgress(
      'Creant 3 versions multinivell (Porta baixa · Estàndard · Sostre alt) amb la mateixa història...',
    );

    const applyLocalDua = () => {
      setDuaVersions(generateLocalDuaVersions(challenge));
      setDuaBackup(null);
      showToast('3 versions DUA (Suport, Base i Ampliació) generades.');
    };

    try {
      const res = await callGeminiEndpoint<{versions?: DuaVersionItem[]}>('dua-versions', {
        challenge: {
          title: challenge.title,
          statement: challenge.statement,
          strategyId: selectedStrategy.id,
          strategyName: selectedStrategy.name,
          topicId: selectedTopic.id,
          topicName: selectedTopic.name,
          level: challenge.level,
          difficulty: activeDifficulty,
          hint: challenge.hint,
          startingQuestions: challenge.startingQuestions,
          solutionSteps: challenge.solutionSteps,
          finalAnswer: challenge.finalAnswer,
        },
      });

      if (!res.ok || !Array.isArray(res.data?.versions) || res.data.versions.length === 0) {
        applyLocalDua();
        return;
      }

      setDuaVersions(res.data.versions);
      setDuaBackup(null);
    } catch {
      applyLocalDua();
    } finally {
      setIsGeneratingDua(false);
      setGenerationProgress(null);
    }
  };

  const applyDuaVersion = (version: DuaVersionItem) => {
    if (!challenge) return;
    if (!duaBackup) {
      setDuaBackup({
        difficulty: challenge.difficulty ?? activeDifficulty,
        title: challenge.title,
        statement: challenge.statement,
        hint: challenge.hint,
        startingQuestions: challenge.startingQuestions,
        solutionSteps: challenge.solutionSteps,
        finalAnswer: challenge.finalAnswer,
      });
    }
    const nextQuality = analyzeStatementQuality(version.statement);
    setDraftDifficulty(version.difficulty);
    onChangeChallenge({
      ...challenge,
      difficulty: version.difficulty,
      title: version.title || challenge.title,
      statement: version.statement,
      hint: version.hint || challenge.hint,
      hintLevel2: version.hintLevel2?.trim() || challenge.hintLevel2,
      startingQuestions:
        version.startingQuestions.length > 0
          ? version.startingQuestions
          : challenge.startingQuestions,
      solutionSteps:
        version.solutionSteps.length > 0 ? version.solutionSteps : challenge.solutionSteps,
      finalAnswer: version.finalAnswer || challenge.finalAnswer,
      lowThresholdEntry: version.lowThresholdEntry?.trim() || challenge.lowThresholdEntry,
      highCeilingExtension: version.highCeilingExtension?.trim() || challenge.highCeilingExtension,
      manipulatives:
        Array.isArray(version.manipulatives) && version.manipulatives.length > 0
          ? version.manipulatives
          : challenge.manipulatives,
      numberlessStatement: version.numberlessStatement?.trim() || challenge.numberlessStatement,
      qualityChecks: {
        ...challenge.qualityChecks,
        clearQuestion: nextQuality.hasClearQuestion,
        allDataPresent: nextQuality.hasNumericElement,
      },
      updatedAt: new Date().toISOString().slice(0, 10),
    });
    showToast(`Versió «${version.tierLabel}» aplicada al taller (Nivell ${version.difficulty}/5).`);
  };

  const restoreDuaBackup = () => {
    if (!challenge || !duaBackup) return;
    const nextQuality = analyzeStatementQuality(duaBackup.statement);
    setDraftDifficulty(duaBackup.difficulty);
    onChangeChallenge({
      ...challenge,
      difficulty: duaBackup.difficulty,
      title: duaBackup.title,
      statement: duaBackup.statement,
      hint: duaBackup.hint,
      startingQuestions: duaBackup.startingQuestions,
      solutionSteps: duaBackup.solutionSteps,
      finalAnswer: duaBackup.finalAnswer,
      qualityChecks: {
        ...challenge.qualityChecks,
        clearQuestion: nextQuality.hasClearQuestion,
        allDataPresent: nextQuality.hasNumericElement,
      },
      updatedAt: new Date().toISOString().slice(0, 10),
    });
    setDuaBackup(null);
    showToast('S’ha recuperat el repte original al taller.');
  };

  const handleSaveAllDuaVersions = (asNamedDossier = false) => {
    if (!challenge || duaVersions.length === 0) return;
    const today = new Date().toISOString().slice(0, 10);
    const tierPrefixMap: Record<DuaVersionItem['tier'], string> = {
      suport: '[Porta baixa]',
      base: '[Estàndard]',
      ampliacio: '[Sostre alt]',
    };
    const stamp = Date.now();
    const created: Challenge[] = duaVersions.map((ver, idx) => {
      const cleanBaseTitle = ver.title
        .replace(/^\[(Suport|Base|Ampliació|Porta baixa|Estàndard|Sostre alt)\]\s*/i, '')
        .trim();
      const quality = analyzeStatementQuality(ver.statement);
      return {
        id: `custom-multi-${stamp}-${ver.tier}-${idx}`,
        code: `REPTE ${String(allChallenges.length + idx + 1).padStart(2, '0')}`,
        isOfficial: false,
        strategyId: challenge.strategyId,
        secondaryStrategyIds: challenge.secondaryStrategyIds ?? [],
        topicId: challenge.topicId,
        level: challenge.level,
        difficulty: ver.difficulty,
        title: `${tierPrefixMap[ver.tier]} ${cleanBaseTitle}`,
        statement: ver.statement,
        hint: ver.hint,
        hintLevel2: ver.hintLevel2?.trim() || undefined,
        startingQuestions: ver.startingQuestions,
        solutionSteps: ver.solutionSteps,
        finalAnswer: ver.finalAnswer,
        lowThresholdEntry: ver.lowThresholdEntry?.trim() || challenge.lowThresholdEntry,
        highCeilingExtension: ver.highCeilingExtension?.trim() || challenge.highCeilingExtension,
        manipulatives:
          Array.isArray(ver.manipulatives) && ver.manipulatives.length > 0
            ? ver.manipulatives
            : challenge.manipulatives,
        numberlessStatement: ver.numberlessStatement?.trim() || challenge.numberlessStatement,
        teacherGuide: challenge.teacherGuide,
        diagram: challenge.diagram,
        qualityChecks: {
          clearQuestion: quality.hasClearQuestion,
          allDataPresent: quality.hasNumericElement,
          invitesThinking: true,
          verifiable: true,
        },
        updatedAt: today,
      };
    });

    const dossierTarget = asNamedDossier
      ? {newDossierName: `Multinivell · ${challenge.title} (${challenge.level})`}
      : undefined;

    onAddBatchChallenges(created, dossierTarget);
    if (worksheetOptions.format === 'station-poster') {
      onChangeWorksheetOptions({...worksheetOptions, format: 'compact-pair'});
    }
    onChangePreviewScope('batch');
    showToast(
      asNamedDossier
        ? 'S’ha creat el Dossier Multinivell amb les 3 versions coordinades.'
        : 'S’han desat les 3 versions multinivell al Banc i al lot A4.',
    );
  };

  const handleGenerateTieredHints = async () => {
    if (!challenge) return;
    if (!challenge.statement.trim()) {
      setAiError('Cal tenir un enunciat escrit abans de generar les pistes esglaonades.');
      return;
    }

    setLastAiAction('hints');
    setIsGeneratingTieredHints(true);
    setAiError(null);
    setGenerationProgress(
      'Elaborant 2 nivells de pista (orientació estratègica + quasi resolutiva)...',
    );

    const applyHints = (hintLevel1: string, hintLevel2: string) => {
      onChangeChallenge({
        ...challenge,
        hint: hintLevel1 || challenge.hint,
        hintLevel2: hintLevel2 || challenge.hintLevel2,
        updatedAt: new Date().toISOString().slice(0, 10),
      });
      onChangeWorksheetOptions({
        ...worksheetOptions,
        showHint: true,
        showHintLevel2: true,
      });
      setOpenEditorSections((prev) => ({...prev, hints: true}));
      showToast('Pistes esglaonades (1a + 2a) generades i activades a la fitxa.');
    };

    try {
      const res = await callGeminiEndpoint<{hintLevel1?: string; hintLevel2?: string}>(
        'tiered-hints',
        {
          challenge: {
            title: challenge.title,
            statement: challenge.statement,
            strategyId: selectedStrategy.id,
            strategyName: selectedStrategy.name,
            topicId: selectedTopic.id,
            topicName: selectedTopic.name,
            level: challenge.level,
            difficulty: activeDifficulty,
            hint: challenge.hint,
            solutionSteps: challenge.solutionSteps,
            finalAnswer: challenge.finalAnswer,
          },
        },
      );

      if (!res.ok || !res.data?.hintLevel2) {
        const localHints = generateLocalTieredHints(challenge);
        applyHints(localHints.hintLevel1, localHints.hintLevel2);
        return;
      }

      applyHints(res.data.hintLevel1 || challenge.hint, res.data.hintLevel2);
    } catch {
      const localHints = generateLocalTieredHints(challenge);
      applyHints(localHints.hintLevel1, localHints.hintLevel2);
    } finally {
      setIsGeneratingTieredHints(false);
      setGenerationProgress(null);
    }
  };

  const retryLastAiAction = () => {
    if (lastAiAction === 'statement') {
      regenerateStatement();
    } else if (lastAiAction === 'diagram') {
      regenerateDiagram();
    } else if (lastAiAction === 'quick5') {
      handleQuickProgressiveBattery();
    } else if (lastAiAction === 'batch') {
      handleGenerateBatch();
    } else if (lastAiAction === 'variants') {
      handleSuggestVariants();
    } else if (lastAiAction === 'dua') {
      handleGenerateDuaVersions();
    } else if (lastAiAction === 'hints') {
      handleGenerateTieredHints();
    } else {
      handleGenerateSingleProblem();
    }
  };

  const applyStrategyHelpingQuestions = () => {
    if (!challenge) return;
    onChangeChallenge({
      ...challenge,
      startingQuestions: selectedStrategy.helpingQuestions.slice(0, 2),
      hint: selectedStrategy.keyQuestion,
    });
  };

  const toggleQualityCheck = (key: keyof Challenge['qualityChecks']) => {
    if (!challenge) return;
    onChangeChallenge({
      ...challenge,
      qualityChecks: {
        ...challenge.qualityChecks,
        [key]: !challenge.qualityChecks[key],
      },
    });
  };

  return (
    <div className="space-y-6">
      {/* Global Taller Header + Clear 2-Step Navigation */}
      <header className="flex flex-col gap-4 border-b border-slate-200/90 pb-5 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0 space-y-1">
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#1F2429] sm:text-[1.75rem]">
            {focusMode
              ? 'Taller · Mode Focus'
              : activeTab === 'challenge'
                ? 'Taller de Problemes'
                : 'Fitxa imprimible A4'}
          </h1>
          <p className="max-w-2xl text-sm leading-relaxed text-stone-600">
            {focusMode
              ? `${selectedTopic.name} · ${activeLevel} · Nivell ${activeDifficulty}/5`
              : activeTab === 'challenge'
                ? 'Tria el curs, el tema i l’estratègia per crear un problema llest per a l’aula.'
                : 'Tria una plantilla ràpida, ajusta la lletra i descarrega la fitxa en PDF o Word.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {!focusMode && (
            <div
              role="tablist"
              aria-label="Passos del Taller del Docent"
              className="inline-grid grid-cols-2 gap-1 rounded-2xl border border-[#E7E0D3] bg-[#F3EDE2] p-1"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'challenge'}
                onClick={() => onChangeActiveTab('challenge')}
                className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl px-3.5 py-2 text-xs font-semibold transition-all ${
                  activeTab === 'challenge'
                    ? 'bg-white text-teal-900 shadow-xs'
                    : 'text-stone-600 hover:bg-white/60 hover:text-[#1F2429]'
                }`}
              >
                <SlidersHorizontal className="h-3.5 w-3.5 shrink-0 text-teal-700" />
                <span>1. Crear repte</span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'worksheet'}
                onClick={() => onChangeActiveTab('worksheet')}
                className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl px-3.5 py-2 text-xs font-semibold transition-all ${
                  activeTab === 'worksheet'
                    ? 'bg-white text-orange-900 shadow-xs'
                    : 'text-stone-600 hover:bg-white/60 hover:text-[#1F2429]'
                }`}
              >
                <LayoutTemplate className="h-3.5 w-3.5 shrink-0 text-orange-600" />
                <span>2. Fitxa A4</span>
              </button>
            </div>
          )}

          {!focusMode && (
            <div
              role="group"
              aria-label="Nivell de detall de la interfície"
              className="inline-flex items-center rounded-2xl border border-[#E7E0D3] bg-[#F3EDE2] p-1 text-xs font-semibold"
            >
              <button
                type="button"
                aria-pressed={!advancedMode}
                onClick={() => setAdvancedMode(false)}
                className={`whitespace-nowrap rounded-xl px-3 py-1.5 transition-all ${
                  !advancedMode
                    ? 'bg-white text-teal-900 shadow-2xs'
                    : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                Essencial
              </button>
              <button
                type="button"
                aria-pressed={advancedMode}
                onClick={() => setAdvancedMode(true)}
                className={`whitespace-nowrap rounded-xl px-3 py-1.5 transition-all ${
                  advancedMode
                    ? 'bg-white text-orange-900 shadow-2xs'
                    : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                Avançat
              </button>
            </div>
          )}

          {(advancedMode || focusMode) && (
            <button
              type="button"
              onClick={() => setFocusMode((v) => !v)}
              aria-pressed={focusMode}
              title={
                focusMode
                  ? 'Mostrar totes les opcions de configuració, DUA i fitxa A4'
                  : 'Amagar configuració avançada per centrar-se només en l’enunciat i la solució'
              }
              className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
                focusMode
                  ? 'border-teal-600 bg-teal-50 text-teal-900 hover:bg-teal-100'
                  : 'border-[#E2D9C8] bg-[#FFFDF9] text-stone-700 hover:border-stone-300'
              }`}
            >
              <Focus className="h-3.5 w-3.5 shrink-0" />
              <span>{focusMode ? 'Sortir de Focus' : 'Focus'}</span>
            </button>
          )}

          {!focusMode && challenge && advancedMode && (
            <button
              type="button"
              onClick={onClearChallenge}
              title="Treure la fitxa activa i deixar el taller net"
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl border border-[#E2D9C8] bg-[#FFFDF9] px-3 py-2 text-xs font-medium text-stone-600 transition-colors hover:bg-white hover:text-stone-950"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Netejar</span>
            </button>
          )}
        </div>
      </header>

      {/* FULL-WIDTH VISUAL PROBLEM CREATION DECK (Step 1) */}
      {!focusMode && activeTab === 'challenge' && (
        <section
          aria-label="Panell de creació de problemes"
          className="rounded-3xl border border-[#E7E0D3] bg-[#FFFDF9] p-5 sm:p-6 shadow-[0_4px_18px_-6px_rgba(42,33,24,0.08)] space-y-4"
        >
          {advancedMode && (
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EFE8DC] pb-3">
              <div>
                <h2 className="font-display text-base font-bold tracking-tight text-[#1F2429]">
                  Configura i crea el problema
                </h2>
                <p className="mt-0.5 text-xs text-stone-600">
                  Tria el curs, el bloc matemàtic, l’estratègia i la dificultat per generar un repte llest per a l’aula.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="font-medium text-stone-600 tabular-nums">
                  {activeCycleInfo.shortName} · <strong className="font-semibold text-[#1F2429]">{activeLevel}</strong> · {selectedTopic.shortName} · Nivell {activeDifficulty}/5
                </span>
                <button
                  type="button"
                  onClick={() => {
                    onCreateBlank(
                      activeStrategyId,
                      activeTopicId,
                      activeLevel,
                      preferredDiagramType,
                      activeDifficulty,
                    );
                    setShowManualEditor(true);
                  }}
                  disabled={isAnyGenerating}
                  title="Començar un repte manual en blanc"
                  className="inline-flex items-center gap-1 whitespace-nowrap rounded-xl border border-[#E2D9C8] bg-[#FAF7F0] px-2.5 py-1.5 text-xs font-medium text-stone-700 transition-colors hover:bg-white disabled:opacity-60"
                >
                  <RotateCcw className="h-3.5 w-3.5 text-stone-400" />
                  <span>En blanc</span>
                </button>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 items-center">
            {/* Col 1: Cicle i Curs with Primary Cycle Color Coding (4 cols) */}
            {(() => {
              const cycleTheme =
                activeCycle === 'CI'
                  ? {
                      box: 'border-amber-200/90 bg-amber-50/70',
                      badge: 'bg-amber-200/80 text-amber-950',
                      gradeActive: 'border-amber-600 bg-amber-500 text-white shadow-xs',
                      gradeHover: 'hover:border-amber-400 hover:bg-amber-50/70',
                    }
                  : activeCycle === 'CM'
                    ? {
                        box: 'border-teal-200/90 bg-teal-50/65',
                        badge: 'bg-teal-200/80 text-teal-950',
                        gradeActive: 'border-teal-700 bg-teal-600 text-white shadow-xs',
                        gradeHover: 'hover:border-teal-400 hover:bg-teal-50/70',
                      }
                    : {
                        box: 'border-sky-200/90 bg-sky-50/75',
                        badge: 'bg-sky-200/80 text-sky-950',
                        gradeActive: 'border-sky-700 bg-sky-600 text-white shadow-xs',
                        gradeHover: 'hover:border-sky-400 hover:bg-sky-50/70',
                      };
              return (
                <div className={`lg:col-span-4 space-y-2.5 rounded-2xl border p-3.5 transition-colors ${cycleTheme.box}`}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#1F2429]">
                      1. Curs de Primària
                    </span>
                    <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${cycleTheme.badge}`}>
                      {activeCycleInfo.shortName} · {activeGradeInfo.ageRange}
                    </span>
                  </div>

                  {/* Exact Grade 1r–6è color-coded by cycle */}
                  <div className="grid grid-cols-6 gap-1.5">
                    {PRIMARY_GRADES.map((g) => {
                      const isSelected = activeLevel === g.level;
                      const gCycle = getCycleForLevel(g.level);
                      const gActiveClass =
                        gCycle === 'CI'
                          ? 'border-amber-600 bg-amber-500 text-white shadow-xs'
                          : gCycle === 'CM'
                            ? 'border-teal-700 bg-teal-600 text-white shadow-xs'
                            : 'border-sky-700 bg-sky-600 text-white shadow-xs';
                      return (
                        <button
                          key={g.level}
                          type="button"
                          onClick={() => updateLevel(g.level)}
                          className={`rounded-xl border py-2 text-center font-display text-xs font-bold transition-all ${
                            isSelected
                              ? gActiveClass
                              : `border-white/90 bg-white/90 text-stone-700 ${cycleTheme.gradeHover}`
                          }`}
                        >
                          {g.shortLabel}
                        </button>
                      );
                    })}
                  </div>

                  {advancedMode && (
                    <p className="text-[11px] leading-snug text-stone-600">
                      <span className="font-semibold text-stone-800">Rang de {activeLevel}:</span>{' '}
                      {activeGradeInfo.numberRange}
                    </p>
                  )}
                </div>
              );
            })()}

            {/* Col 2: Tema, Estratègia (+ Dificultat in Avançat) (5 cols) */}
            <div className="lg:col-span-5 space-y-3">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="block text-xs font-bold text-[#1F2429]">
                  2. Tema matemàtic
                  <select
                    value={activeTopicId}
                    onChange={(e) => updateTopic(e.target.value as MathTopicId)}
                    className="mt-1.5 w-full rounded-xl border border-[#DDD4C5] bg-white px-3 py-2.5 text-xs font-semibold text-[#1F2429] shadow-2xs focus:border-teal-600 focus:outline-none"
                  >
                    <optgroup label={`Recomanats per a ${activeCycleInfo.shortName}`}>
                      {cycleTopics.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.name}
                        </option>
                      ))}
                    </optgroup>
                    {otherTopics.length > 0 && (
                      <optgroup label="Altres blocs de Primària">
                        {otherTopics.map((t) => (
                          <option key={t.id} value={t.id}>
                            {t.name}
                          </option>
                        ))}
                      </optgroup>
                    )}
                  </select>
                </label>

                <div className="block text-xs font-bold text-[#1F2429]">
                  <div className="flex items-center justify-between gap-1.5">
                    <label htmlFor="taller-strategy-select" className="cursor-pointer">
                      3. Estratègia
                    </label>
                    {advancedMode && (
                      <div className="flex items-center gap-2">
                        <span
                          className={`text-[11px] font-semibold ${
                            activeStrategyPriority === 'prioritaria'
                              ? 'text-teal-700'
                              : 'text-stone-500'
                          }`}
                        >
                          {activeStrategyPriority === 'prioritaria'
                            ? '★ Prioritària'
                            : activeStrategyPriority === 'recomanada'
                              ? 'Consolidada'
                              : 'Exploratòria'}
                        </span>
                        <button
                          type="button"
                          onClick={() => setShowPriorityEditor((v) => !v)}
                          className="text-[11px] font-medium text-teal-700 hover:underline whitespace-nowrap"
                          title={`Ajustar quines estratègies es prioritzen a ${activeLevel}`}
                        >
                          {showPriorityEditor ? 'Tancar' : 'Ajustar'}
                        </button>
                      </div>
                    )}
                  </div>
                  <select
                    id="taller-strategy-select"
                    value={activeStrategyId}
                    onChange={(e) => updateStrategy(Number(e.target.value) as StrategyId)}
                    className="mt-1.5 w-full rounded-xl border border-[#DDD4C5] bg-white px-3 py-2.5 text-xs font-semibold text-[#1F2429] shadow-2xs focus:border-teal-600 focus:outline-none"
                  >
                    <optgroup
                      label={`★ Prioritàries per a ${activeLevel} (${priorityStrategies.length})${hasCustomPrioritiesForActiveLevel ? ' · personalitzat' : ''}`}
                    >
                      {priorityStrategies.map((s) => (
                        <option key={s.id} value={s.id}>
                          ★ {String(s.id).padStart(2, '0')}. {s.name}
                        </option>
                      ))}
                    </optgroup>
                    {otherStrategies.length > 0 && (
                      <optgroup label="Consolidades i exploratòries">
                        {otherStrategies.map((s) => (
                          <option key={s.id} value={s.id}>
                            {String(s.id).padStart(2, '0')}. {s.name}
                          </option>
                        ))}
                      </optgroup>
                    )}
                  </select>
                </div>
              </div>

              {/* Dificultat 1-5: shown directly in Avançat or when Customize Drawer is open */}
              {(advancedMode || showCustomizeDrawer) && (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-stone-800">Dificultat dins de {activeLevel}</span>
                    <span className="font-semibold text-teal-800">
                      {activeDifficulty}/5 · {selectedDifficultyMeta.label}
                    </span>
                  </div>
                  <div
                    className="grid grid-cols-5 gap-1.5 rounded-xl bg-[#F3EDE2] p-1"
                    role="group"
                    aria-label="Selector de dificultat d'1 a 5"
                  >
                    {DIFFICULTY_LEVELS.map((lvl) => {
                      const isCurrent = activeDifficulty === lvl.value;
                      const isEasier =
                        challenge && challenge.statement?.trim() && lvl.value < activeDifficulty;
                      const isHarder =
                        challenge && challenge.statement?.trim() && lvl.value > activeDifficulty;
                      const titleText = isEasier
                        ? `Clicar per simplificar al nivell ${lvl.value}/5 amb IA`
                        : isHarder
                          ? `Clicar per complexificar al nivell ${lvl.value}/5 amb IA`
                          : `${lvl.value}/5 — ${lvl.label}: ${lvl.dataSummary}`;

                      return (
                        <button
                          key={lvl.value}
                          type="button"
                          aria-pressed={isCurrent}
                          disabled={isAnyGenerating}
                          title={titleText}
                          onClick={() => handleAdjustDifficulty(lvl.value)}
                          className={`relative rounded-lg py-1.5 font-mono text-xs font-semibold tabular-nums transition-colors disabled:opacity-60 ${
                            isCurrent
                              ? 'bg-teal-700 text-white shadow-xs'
                              : isEasier || isHarder
                                ? 'bg-white/80 text-teal-900 hover:bg-white'
                                : 'text-stone-700 hover:bg-white'
                          }`}
                        >
                          {isAdjustingDifficulty && activeDifficulty !== lvl.value && isCurrent ? (
                            <Loader2 className="mx-auto h-3.5 w-3.5 animate-spin" />
                          ) : (
                            lvl.value
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Col 3: Warm Coral-Orange Primary CTA + Compact Progressive Disclosure (3 cols) */}
            <div className="lg:col-span-3 flex flex-col gap-2 lg:border-l lg:border-[#EFE8DC] lg:pl-5">
              <button
                type="button"
                onClick={handleGenerateSingleProblem}
                disabled={isAnyGenerating}
                className="flex w-full items-center justify-center gap-2 whitespace-nowrap rounded-2xl bg-orange-600 px-4 py-3.5 text-sm font-bold text-white shadow-sm transition-all hover:bg-orange-700 active:scale-[0.99] disabled:opacity-60"
              >
                {isGenerating ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Sparkles className="h-4 w-4" />
                )}
                <span>
                  {isGenerating
                    ? 'Creant problema...'
                    : challenge
                      ? 'Generar nou problema'
                      : 'Crear problema'}
                </span>
              </button>

              {historyState.items.length > 1 && (
                <div
                  className="flex items-center justify-between gap-1 rounded-xl border border-[#E7E0D3] bg-[#FAF7F0] px-1.5 py-1"
                  aria-label="Historial de problemes generats"
                >
                  <button
                    type="button"
                    onClick={() => handleNavigateHistory(-1)}
                    disabled={!canGoBackHistory || isAnyGenerating}
                    title="Tornar al problema anterior generat"
                    className="inline-flex items-center gap-0.5 rounded-lg px-2 py-1 text-[11px] font-semibold text-stone-700 transition-colors hover:bg-white hover:text-stone-950 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                    <span>Anterior</span>
                  </button>
                  <span className="text-[11px] font-semibold tabular-nums text-stone-500">
                    {historyState.index + 1}/{historyState.items.length}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleNavigateHistory(1)}
                    disabled={!canGoForwardHistory || isAnyGenerating}
                    title="Avançar al següent problema generat"
                    className="inline-flex items-center gap-0.5 rounded-lg px-2 py-1 text-[11px] font-semibold text-stone-700 transition-colors hover:bg-white hover:text-stone-950 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <span>Següent</span>
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}

              {(() => {
                const hasCustomOverrides =
                  customSetting.trim() !== '' ||
                  themeChoice !== '__AUTO__' ||
                  statementTone !== 'equilibrat' ||
                  comprehensionMode !== 'normal' ||
                  preferredDiagramType !== '__AUTO__' ||
                  customConditions.trim() !== '';
                return (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setShowCustomizeDrawer((v) => !v)}
                      className={`flex flex-1 items-center justify-between gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
                        showCustomizeDrawer || hasCustomOverrides
                          ? 'border-teal-400 bg-teal-50/70 text-teal-950'
                          : 'border-[#E2D9C8] bg-[#FAF7F0] text-stone-700 hover:border-stone-300 hover:bg-white'
                      }`}
                    >
                      <span className="inline-flex items-center gap-1.5 truncate">
                        <SlidersHorizontal className="h-3.5 w-3.5 shrink-0 text-teal-700" />
                        <span className="truncate">
                          {hasCustomOverrides ? 'Personalitzat (actiu)' : 'Més opcions'}
                        </span>
                      </span>
                      {showCustomizeDrawer ? (
                        <ChevronUp className="h-3.5 w-3.5 shrink-0 text-stone-500" />
                      ) : (
                        <ChevronDown className="h-3.5 w-3.5 shrink-0 text-stone-500" />
                      )}
                    </button>

                    {(advancedMode || showBatchOptions) && (
                      <button
                        type="button"
                        onClick={() => setShowBatchOptions((v) => !v)}
                        disabled={isAnyGenerating}
                        title="Generar una bateria o lot de diversos problemes"
                        className={`inline-flex items-center gap-1 whitespace-nowrap rounded-xl border px-2.5 py-2 text-xs font-semibold transition-colors disabled:opacity-60 ${
                          showBatchOptions
                            ? 'border-teal-700 bg-teal-50 text-teal-900'
                            : 'border-[#E2D9C8] bg-white text-stone-700 hover:bg-[#FAF7F0]'
                        }`}
                      >
                        <Layers className="h-3.5 w-3.5 text-teal-700" />
                        <span>Lots</span>
                      </button>
                    )}
                  </div>
                );
              })()}
            </div>
          </div>

          {/* Adjustable Priority Strategies Editor per Grade */}
          {showPriorityEditor && (
            <div className="space-y-3 rounded-xl border border-teal-200 bg-teal-50/35 p-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="text-xs font-bold text-slate-950">
                    Prioritat d’estratègies per a {activeLevel} ({priorityStrategies.length}/12 prioritàries)
                  </div>
                  <p className="mt-0.5 text-[11px] text-slate-600">
                    Per defecte cada curs destaca 4–6 estratègies focus i deixa la resta com a consolidades o exploratòries. Marca o desmarca les que vulguis prioritzar al teu centre (es desa automàticament).
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {hasCustomPrioritiesForActiveLevel && (
                    <button
                      type="button"
                      onClick={resetGradeStrategyPriorities}
                      className="inline-flex items-center gap-1 whitespace-nowrap rounded-md border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      <RotateCcw className="h-3 w-3" />
                      <span>Restablir per defecte</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setShowPriorityEditor(false)}
                    className="text-xs font-medium text-slate-600 hover:text-slate-900"
                  >
                    Tancar
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3 lg:grid-cols-4">
                {STRATEGIES.map((s) => {
                  const isStarred = priorityStrategies.some((ps) => ps.id === s.id);
                  return (
                    <button
                      key={s.id}
                      type="button"
                      aria-pressed={isStarred}
                      onClick={() => toggleGradeStrategyPriority(s.id)}
                      className={`flex items-center justify-between gap-2 rounded-lg border px-2.5 py-2 text-left text-xs transition-colors ${
                        isStarred
                          ? 'border-teal-700 bg-teal-700 text-white shadow-2xs'
                          : 'border-slate-200 bg-white text-slate-700 hover:border-teal-400 hover:text-slate-950'
                      }`}
                    >
                      <span className="truncate font-medium">
                        <span className="font-mono text-[11px] opacity-80">
                          {String(s.id).padStart(2, '0')}.
                        </span>{' '}
                        {s.name}
                      </span>
                      <span className="shrink-0 text-xs" aria-hidden="true">
                        {isStarred ? '★' : '☆'}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Unified Progressive Disclosure Drawer: Bateria ràpida + Lot personalitzat */}
          {showBatchOptions && (
            <div className="space-y-3.5 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-slate-900">
                  Crear diversos reptes d’un cop
                </span>
                <button
                  type="button"
                  onClick={() => setShowBatchOptions(false)}
                  className="text-xs font-medium text-slate-500 hover:text-slate-800"
                >
                  Tancar
                </button>
              </div>

              <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-2">
                {/* Quick 5-level progressive battery */}
                <div className="space-y-2.5 rounded-lg border border-slate-200 bg-white p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-900">
                      <Zap className="h-3.5 w-3.5 text-amber-600" />
                      <span>Bateria progressiva (5 nivells · 1→5)</span>
                    </span>
                    <span className="text-[11px] text-slate-500">{selectedTopic.shortName}</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="text"
                      value={quickBatteryDossierName}
                      onChange={(e) => setQuickBatteryDossierName(e.target.value)}
                      placeholder={`Nom del dossier (opcional · ex: Bateria ${selectedTopic.shortName})`}
                      className="min-w-[160px] flex-1 rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        handleQuickProgressiveBattery(Boolean(quickBatteryDossierName.trim()))
                      }
                      disabled={isAnyGenerating}
                      className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md bg-teal-700 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-teal-800 disabled:opacity-60"
                    >
                      {isQuickGeneratingBattery ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : quickBatteryDossierName.trim() ? (
                        <FolderPlus className="h-3.5 w-3.5" />
                      ) : (
                        <Zap className="h-3.5 w-3.5" />
                      )}
                      <span>
                        {isQuickGeneratingBattery
                          ? 'Generant...'
                          : quickBatteryDossierName.trim()
                            ? 'Crear i desar dossier'
                            : 'Crear 5 reptes'}
                      </span>
                    </button>
                  </div>
                </div>

                {/* Custom Batch */}
                <div className="space-y-2.5 rounded-lg border border-slate-200 bg-white p-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-900">
                      Lot a mida
                    </span>
                    <div className="flex items-center gap-1.5">
                      <div className="flex items-center gap-1">
                        {[3, 5, 8, 10].map((count) => (
                          <button
                            key={count}
                            type="button"
                            onClick={() => setBatchCount(count)}
                            className={`rounded-md px-2 py-0.5 font-mono text-xs font-semibold tabular-nums transition-colors ${
                              batchCount === count
                                ? 'bg-teal-700 text-white'
                                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                            }`}
                          >
                            {count}
                          </button>
                        ))}
                      </div>
                      <input
                        type="number"
                        min={1}
                        max={12}
                        aria-label="Nombre exacte de reptes del lot"
                        value={batchCount}
                        onChange={(e) => {
                          const val = Number(e.target.value);
                          if (Number.isFinite(val)) {
                            setBatchCount(Math.max(1, Math.min(12, Math.round(val))));
                          }
                        }}
                        className="w-12 rounded-md border border-slate-300 bg-white px-1.5 py-0.5 text-center font-mono text-xs font-semibold text-slate-900 tabular-nums focus:border-teal-600 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-700">
                    <label className="flex cursor-pointer items-center gap-1.5">
                      <input
                        type="checkbox"
                        checked={batchVaryContent}
                        onChange={(e) => setBatchVaryContent(e.target.checked)}
                        className="h-3.5 w-3.5 accent-teal-700"
                      />
                      <span>Barrejar temes i estratègies</span>
                    </label>
                    <label className="flex cursor-pointer items-center gap-1.5">
                      <input
                        type="checkbox"
                        checked={batchProgressiveDifficulty}
                        onChange={(e) => setBatchProgressiveDifficulty(e.target.checked)}
                        className="h-3.5 w-3.5 accent-teal-700"
                      />
                      <span>Dificultat progressiva (1→5)</span>
                    </label>
                    <label className="flex cursor-pointer items-center gap-1.5">
                      <input
                        type="checkbox"
                        checked={batchSaveAsDossier}
                        onChange={(e) => setBatchSaveAsDossier(e.target.checked)}
                        className="h-3.5 w-3.5 accent-teal-700"
                      />
                      <span>Crear dossier nou</span>
                    </label>
                  </div>

                  {batchSaveAsDossier && (
                    <input
                      type="text"
                      value={batchDossierName}
                      onChange={(e) => setBatchDossierName(e.target.value)}
                      placeholder={`Nom del dossier (ex: Lot ${batchCount} reptes · ${batchVaryContent ? 'Mixt' : selectedTopic.shortName})`}
                      className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none"
                    />
                  )}

                  <button
                    type="button"
                    onClick={handleGenerateBatch}
                    disabled={isAnyGenerating}
                    className="flex w-full items-center justify-center gap-1.5 whitespace-nowrap rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-slate-800 disabled:opacity-60"
                  >
                    {isGeneratingBatch ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : batchSaveAsDossier ? (
                      <FolderPlus className="h-3.5 w-3.5" />
                    ) : (
                      <Layers className="h-3.5 w-3.5" />
                    )}
                    <span>
                      {isGeneratingBatch
                        ? 'Generant lot...'
                        : batchSaveAsDossier
                          ? `Generar ${batchCount} reptes i crear dossier`
                          : `Generar lot de ${batchCount} reptes`}
                    </span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Collapsible Optional Customization Drawer */}
          {showCustomizeDrawer && (() => {
            const activeToneMeta =
              STATEMENT_TONES.find((t) => t.id === statementTone) ?? STATEMENT_TONES[0];
            const selectedDiagramMeta =
              PRE_DIAGRAM_OPTIONS.find((opt) => opt.id === preferredDiagramType) ??
              PRE_DIAGRAM_OPTIONS[0];
            const isMoreSelected = selectedDiagramMeta.tier === 'more';
            const moreCount = PRE_DIAGRAM_OPTIONS.filter(
              (opt) => opt.tier === 'more',
            ).length;
            const visibleOptions =
              showAllDiagrams || isMoreSelected
                ? PRE_DIAGRAM_OPTIONS
                : PRE_DIAGRAM_OPTIONS.filter((opt) => opt.tier === 'core');

            return (
              <div className="space-y-4 rounded-xl border border-slate-200 bg-slate-50/60 p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-900">
                    Personalització opcional · Temàtica 2026, entorn, to i esquema
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowCustomizeDrawer(false)}
                    className="text-xs font-medium text-slate-500 hover:text-slate-800"
                  >
                    Tancar
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                  {/* Left half: Temàtica, Entorn, To, Condicions */}
                  <div className="space-y-3.5">
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div className="space-y-1.5">
                        <label className="block text-[11px] font-semibold text-slate-700">
                          Interessos 2026 ({activeCycleInfo.shortName})
                          <select
                            value={themeChoice}
                            onChange={(e) => setThemeChoice(e.target.value)}
                            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-800 focus:border-teal-600 focus:outline-none"
                          >
                            <option value="__AUTO__">Variat automàtic (2026)</option>
                            {cycleThemes2026.map((theme) => (
                              <option key={theme.id} value={theme.id}>
                                {theme.label}
                              </option>
                            ))}
                            <option value="__CUSTOM__">Un altre tema...</option>
                          </select>
                        </label>
                        {themeChoice === '__CUSTOM__' && (
                          <input
                            type="text"
                            value={customTheme}
                            onChange={(e) => setCustomTheme(e.target.value)}
                            placeholder="Ex: escacs, astronomia, natació..."
                            className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-800 focus:border-teal-600 focus:outline-none"
                          />
                        )}
                      </div>

                      <div className="space-y-1.5">
                        <label className="block text-[11px] font-semibold text-slate-700">
                          Escola, barri o municipi (opcional)
                          <input
                            type="text"
                            value={customSetting}
                            onChange={(e) => setCustomSetting(e.target.value)}
                            placeholder="Opcional · Ex: Escola Els Til·lers"
                            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-800 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none"
                          />
                        </label>
                        <p className="text-[10px] leading-snug text-slate-500">
                          Si ho deixes buit, el problema serà universal.
                        </p>
                      </div>
                    </div>

                    {/* To de l'enunciat */}
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span className="font-semibold text-slate-700">To de l’enunciat</span>
                        <span className="font-medium text-teal-700">{activeToneMeta.label}</span>
                      </div>
                      <div
                        className="grid grid-cols-2 gap-1 rounded-lg bg-slate-200/60 p-1 sm:grid-cols-5"
                        role="radiogroup"
                        aria-label="Selector del to de l’enunciat"
                      >
                        {STATEMENT_TONES.map((tone) => {
                          const active = statementTone === tone.id;
                          return (
                            <button
                              key={tone.id}
                              type="button"
                              role="radio"
                              aria-checked={active}
                              onClick={() => setStatementTone(tone.id)}
                              className={`whitespace-nowrap rounded-md px-2 py-1 text-center text-[11px] font-medium transition-colors ${
                                active
                                  ? 'bg-teal-700 text-white shadow-xs'
                                  : 'text-slate-600 hover:bg-white/80 hover:text-slate-900'
                              }`}
                            >
                              {tone.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Modalitat de comprensió lectora matemàtica (#9) */}
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span className="font-semibold text-slate-700">
                          Modalitat d’enunciat (comprensió lectora)
                        </span>
                        <span className="font-medium text-teal-700">
                          {activeComprehensionMeta.shortLabel}
                        </span>
                      </div>
                      <div
                        className="grid grid-cols-2 gap-1 rounded-lg bg-slate-200/60 p-1 sm:grid-cols-4"
                        role="radiogroup"
                        aria-label="Modalitat d’enunciat"
                      >
                        {COMPREHENSION_MODES.map((mode) => {
                          const active = comprehensionMode === mode.id;
                          return (
                            <button
                              key={mode.id}
                              type="button"
                              role="radio"
                              aria-checked={active}
                              onClick={() => setComprehensionMode(mode.id)}
                              title={mode.description}
                              className={`whitespace-nowrap rounded-md px-2 py-1 text-center text-[11px] font-medium transition-colors ${
                                active
                                  ? 'bg-teal-700 text-white shadow-xs'
                                  : 'text-slate-600 hover:bg-white/80 hover:text-slate-900'
                              }`}
                            >
                              {mode.shortLabel}
                            </button>
                          );
                        })}
                      </div>
                      {comprehensionMode !== 'normal' && (
                        <p className="text-[11px] leading-snug text-teal-800">
                          {activeComprehensionMeta.description}
                        </p>
                      )}
                    </div>

                    {/* Condicions extra */}
                    <div className="space-y-1.5">
                      <label className="block text-[11px] font-semibold text-slate-700">
                        Condicions extra (opcional)
                        <input
                          type="text"
                          value={customConditions}
                          onChange={(e) => setCustomConditions(e.target.value)}
                          placeholder="Ex: sense decimals, descompte del 20%, nombre parell..."
                          className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-normal text-slate-800 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none"
                        />
                      </label>
                      <div className="flex flex-wrap items-center gap-1.5">
                        {QUICK_CONDITIONS.map((cond) => {
                          const active = customConditions
                            .toLowerCase()
                            .includes(cond.toLowerCase());
                          return (
                            <button
                              key={cond}
                              type="button"
                              aria-pressed={active}
                              onClick={() => {
                                const parts = customConditions
                                  .split(',')
                                  .map((s) => s.trim())
                                  .filter(Boolean);
                                const idx = parts.findIndex(
                                  (p) => p.toLowerCase() === cond.toLowerCase(),
                                );
                                const next =
                                  idx >= 0
                                    ? parts.filter((_, i) => i !== idx)
                                    : [...parts, cond];
                                setCustomConditions(next.join(', '));
                              }}
                              className={`whitespace-nowrap rounded-md border px-2 py-0.5 text-[10.5px] font-medium transition-colors ${
                                active
                                  ? 'border-teal-700 bg-teal-700 text-white'
                                  : 'border-slate-200 bg-white text-slate-600 hover:border-teal-300 hover:text-teal-900'
                              }`}
                            >
                              {active ? `✓ ${cond}` : `+ ${cond}`}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  {/* Right half: Esquema visual */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span className="font-semibold text-slate-700">
                        Esquema visual ({selectedDiagramMeta.shortLabel})
                      </span>
                      <button
                        type="button"
                        onClick={() => setShowAllDiagrams((v) => !v)}
                        className="font-medium text-teal-700 hover:underline whitespace-nowrap"
                      >
                        {showAllDiagrams || isMoreSelected
                          ? 'Menys tipus'
                          : `+${moreCount} tipus més`}
                      </button>
                    </div>
                    <div
                      className="grid grid-cols-2 gap-1.5 sm:grid-cols-4"
                      role="radiogroup"
                      aria-label="Selector visual del tipus d’esquema"
                    >
                      {visibleOptions.map((opt) => {
                        const isSelected = preferredDiagramType === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            role="radio"
                            aria-checked={isSelected}
                            title={opt.label}
                            onClick={() => setPreferredDiagramType(opt.id)}
                            className={`flex flex-col items-center justify-between gap-1 rounded-lg border px-1.5 py-1.5 text-center transition-colors ${
                              isSelected
                                ? 'border-teal-700 bg-teal-50/80 text-teal-950'
                                : 'border-slate-200 bg-white text-slate-700 hover:border-teal-300'
                            }`}
                          >
                            {renderDiagramMiniPreview(opt.id, isSelected)}
                            <span className="w-full truncate text-[10.5px] font-semibold leading-tight">
                              {opt.shortLabel}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            );
          })()}

          {generationProgress && (
            <div className="flex items-center gap-2 rounded-lg border border-teal-200 bg-teal-50/70 px-3.5 py-2.5 text-xs font-medium text-teal-900">
              <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-teal-700" />
              <span>{generationProgress}</span>
            </div>
          )}

          {toastMessage && (
            <div className="flex items-center gap-2 rounded-lg border border-teal-300 bg-teal-50 px-3.5 py-2.5 text-xs font-semibold text-teal-900 shadow-xs">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-teal-700" />
              <span>{toastMessage}</span>
            </div>
          )}

          {aiError && (
            <div className="rounded-lg border border-orange-200 bg-orange-50 px-3.5 py-2.5 text-xs text-orange-900 space-y-1.5">
              <p className="leading-relaxed">{aiError}</p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={retryLastAiAction}
                  disabled={isAnyGenerating}
                  className="rounded-md border border-orange-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-orange-900 hover:bg-orange-100 disabled:opacity-50"
                >
                  Tornar a provar
                </button>
                <button
                  type="button"
                  onClick={() => setAiError(null)}
                  className="text-[11px] font-medium text-orange-800 hover:underline"
                >
                  Tancar
                </button>
              </div>
            </div>
          )}
        </section>
      )}

      {/* Main 2-Column Workspace: Fitxa de problemes (Flexible Left) + Narrow Right Column (DUA & Save) */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-[minmax(0,1fr)_270px] lg:grid-cols-[minmax(0,1fr)_295px] xl:grid-cols-[minmax(0,1fr)_315px] items-start">
        {/* Primary Live A4 Preview Stage (Fitxa de problemes) */}
        <section className="min-w-0 space-y-3">
          <div className="space-y-2 rounded-2xl border border-[#E7E0D3] bg-[#FFFDF9] px-3.5 py-2.5 sm:px-4 text-xs text-stone-600 shadow-[0_2px_10px_-4px_rgba(42,33,24,0.06)]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                {(advancedMode || batchChallenges.length > 0) && (
                  <div className="flex items-center gap-1 rounded-xl bg-[#F3EDE2] p-0.5">
                    <button
                      type="button"
                      onClick={() => {
                        onSelectPreviewDossierId(null);
                        onChangePreviewScope('current');
                      }}
                      className={`whitespace-nowrap rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors ${
                        effectivePreviewScope === 'current'
                          ? 'bg-white text-[#1F2429] shadow-2xs'
                          : 'text-stone-600 hover:text-[#1F2429]'
                      }`}
                    >
                      Fitxa actual
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onSelectPreviewDossierId(null);
                        onChangePreviewScope('batch');
                      }}
                      disabled={batchChallenges.length === 0}
                      className={`whitespace-nowrap rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors disabled:opacity-45 ${
                        effectivePreviewScope === 'batch'
                          ? 'bg-white text-[#1F2429] shadow-2xs'
                          : 'text-stone-600 hover:text-[#1F2429]'
                      }`}
                    >
                      Selecció ({batchChallenges.length})
                    </button>
                  </div>
                )}

                {dossiers.length > 0 && (
                  <select
                    aria-label="Seleccionar dossier desat per previsualitzar"
                    value={activePreviewDossier?.id ?? ''}
                    onChange={(e) => {
                      const nextId = e.target.value || null;
                      onSelectPreviewDossierId(nextId);
                    }}
                    className={`rounded-xl border px-2.5 py-1 text-xs font-medium transition-colors focus:border-teal-600 focus:outline-none ${
                      effectivePreviewScope === 'dossier'
                        ? 'border-teal-700 bg-teal-50 text-teal-950 font-semibold'
                        : 'border-[#E2D9C8] bg-white text-stone-700 hover:border-stone-300'
                    }`}
                  >
                    <option value="">Veure dossier...</option>
                    {dossiers.map((d) => {
                      const count = d.challengeIds.filter((id) =>
                        allChallenges.some((c) => c.id === id),
                      ).length;
                      return (
                        <option key={d.id} value={d.id}>
                          {d.name} ({count})
                        </option>
                      );
                    })}
                  </select>
                )}

                <div className="flex items-center gap-1 rounded-xl bg-[#F3EDE2] p-0.5">
                  {(
                    [
                      {id: 'guided', label: '1 per full'},
                      {id: 'compact-pair', label: '2 per full'},
                      ...(advancedMode || worksheetOptions.format === 'station-poster'
                        ? [{id: 'station-poster' as WorksheetFormat, label: 'Cartell'}]
                        : []),
                    ] as {id: WorksheetFormat; label: string}[]
                  ).map((fmt) => (
                    <button
                      key={fmt.id}
                      type="button"
                      onClick={() =>
                        onChangeWorksheetOptions({...worksheetOptions, format: fmt.id})
                      }
                      className={`whitespace-nowrap rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors ${
                        worksheetOptions.format === fmt.id
                          ? 'bg-white text-teal-900 shadow-2xs'
                          : 'text-stone-600 hover:text-[#1F2429]'
                      }`}
                    >
                      {fmt.label}
                    </button>
                  ))}
                </div>

                <label className="flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#E2D9C8] bg-[#FAF7F0] px-2.5 py-1 text-xs font-medium text-stone-700 transition-colors hover:bg-white">
                  <input
                    type="checkbox"
                    checked={Boolean(
                      worksheetOptions.includeTeacherSolution || worksheetOptions.teacherSolutionOnly,
                    )}
                    onChange={(e) =>
                      onChangeWorksheetOptions({
                        ...worksheetOptions,
                        includeTeacherSolution: e.target.checked,
                        teacherSolutionOnly: e.target.checked
                          ? worksheetOptions.teacherSolutionOnly
                          : false,
                      })
                    }
                    className="h-3.5 w-3.5 accent-teal-700"
                  />
                  <span className="whitespace-nowrap">Solucionari</span>
                </label>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setPreviewScale((s) => (s === 'fit' ? 'full' : 'fit'))}
                  className="hidden sm:inline-block whitespace-nowrap px-1.5 text-[11px] font-medium text-stone-500 hover:text-[#1F2429]"
                >
                  {previewScale === 'fit' ? 'Zoom 100%' : 'Ajustar A4'}
                </button>

                <button
                  type="button"
                  disabled={
                    (effectivePreviewScope === 'current' && !challenge) ||
                    (effectivePreviewScope === 'batch' && batchChallenges.length === 0) ||
                    (effectivePreviewScope === 'dossier' && selectedDossierChallenges.length === 0)
                  }
                  onClick={() => {
                    if (effectivePreviewScope === 'dossier') {
                      onPrintList(selectedDossierChallenges);
                    } else if (effectivePreviewScope === 'batch') {
                      onPrintBatch();
                    } else {
                      onPrintCurrent();
                    }
                  }}
                  title="Imprimir directament"
                  className="inline-flex items-center gap-1 whitespace-nowrap rounded-xl border border-[#DDD4C5] bg-white px-2.5 py-1.5 text-xs font-semibold text-stone-700 transition-colors hover:bg-[#FAF7F0] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Printer className="h-3.5 w-3.5" />
                  <span>Imprimir</span>
                </button>

                <button
                  type="button"
                  disabled={
                    isExportingPdf ||
                    (effectivePreviewScope === 'current' && !challenge) ||
                    (effectivePreviewScope === 'batch' && batchChallenges.length === 0) ||
                    (effectivePreviewScope === 'dossier' && selectedDossierChallenges.length === 0)
                  }
                  onClick={() => {
                    if (effectivePreviewScope === 'dossier' && activePreviewDossier) {
                      onDownloadPdfList(selectedDossierChallenges, activePreviewDossier.name);
                    } else if (effectivePreviewScope === 'batch') {
                      onDownloadPdfBatch();
                    } else {
                      onDownloadPdfCurrent();
                    }
                  }}
                  className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl bg-teal-700 px-3 py-1.5 text-xs font-semibold text-white shadow-2xs transition-colors hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {isExportingPdf ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Download className="h-3.5 w-3.5" />
                  )}
                  <span>
                    {isExportingPdf
                      ? 'Generant PDF...'
                      : effectivePreviewScope === 'dossier'
                        ? `PDF (${selectedDossierChallenges.length})`
                        : effectivePreviewScope === 'batch'
                          ? `PDF (${batchChallenges.length})`
                          : 'PDF A4'}
                  </span>
                </button>
              </div>
            </div>

            {(advancedMode ||
              Boolean(worksheetOptions.teacherSolutionOnly) ||
              Boolean(worksheetOptions.easyReadingHighlight)) && (
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#EFE8DC] pt-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <label
                    title="Mostra i imprimeix únicament el solucionari i la guia del professorat, sense les fitxes de l’alumnat"
                    className={`flex cursor-pointer items-center gap-1.5 rounded-xl border px-2.5 py-1 text-xs transition-colors ${
                      worksheetOptions.teacherSolutionOnly
                        ? 'border-orange-400 bg-orange-50 font-semibold text-orange-950'
                        : 'border-[#E2D9C8] bg-[#FAF7F0] text-stone-700 hover:bg-white'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={Boolean(worksheetOptions.teacherSolutionOnly)}
                      onChange={(e) => {
                        const checked = e.target.checked;
                        onChangeWorksheetOptions({
                          ...worksheetOptions,
                          teacherSolutionOnly: checked,
                          includeTeacherSolution: checked
                            ? true
                            : worksheetOptions.includeTeacherSolution,
                        });
                      }}
                      className="h-3.5 w-3.5 accent-orange-600"
                    />
                    <span className="whitespace-nowrap">Només docent</span>
                  </label>

                  <label className="flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#E2D9C8] bg-[#FAF7F0] px-2.5 py-1 text-xs text-stone-700 hover:bg-white">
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
                    <span className="whitespace-nowrap">Lectura fàcil</span>
                  </label>
                </div>

                <div className="flex items-center gap-2">
                  {challenge && (
                    <button
                      type="button"
                      onClick={onToggleCurrentInPrintBatch}
                      className={`whitespace-nowrap rounded-xl border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                        isCurrentInPrintBatch
                          ? 'border-teal-600 bg-teal-50 text-teal-800'
                          : 'border-[#E2D9C8] bg-white text-stone-600 hover:bg-[#FAF7F0]'
                      }`}
                    >
                      {isCurrentInPrintBatch ? '✓ A la selecció' : '+ Selecció'}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setShowShortcutsModal(true)}
                    title="Veure dreceres de teclat (?)"
                    aria-label="Dreceres de teclat"
                    className="hidden sm:inline-flex items-center justify-center rounded-lg border border-[#E2D9C8] bg-white px-2 py-0.5 font-mono text-[11px] font-semibold text-stone-500 hover:border-teal-400 hover:text-teal-800"
                  >
                    ?
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="overflow-x-auto rounded-3xl border border-[#E7E0D3] bg-[#EFE8DC]/75 p-4 sm:p-6">
            {effectivePreviewScope === 'dossier' ? (
              selectedDossierChallenges.length > 0 ? (
                <div
                  className={
                    previewScale === 'fit'
                      ? 'mx-auto w-fit origin-top transition-transform md:scale-[0.68] lg:scale-[0.84] xl:scale-[0.98]'
                      : 'mx-auto w-fit'
                  }
                >
                  <PrintableWorksheet challenges={selectedDossierChallenges} options={worksheetOptions} />
                </div>
              ) : (
                <div className="mx-auto flex min-h-[320px] max-w-[660px] flex-col items-center justify-center rounded-2xl border border-dashed border-[#D6CCBC] bg-[#FFFDF9] px-6 py-12 text-center shadow-xs">
                  <p className="font-display text-base font-bold text-[#1F2429]">
                    El dossier seleccionat («{activePreviewDossier?.name}») encara no té reptes
                  </p>
                  <p className="mt-1.5 text-xs text-stone-500">
                    Afegeix reptes des del Banc de Reptes per previsualitzar-ne les fitxes A4.
                  </p>
                </div>
              )
            ) : effectivePreviewScope === 'batch' ? (
              <div
                className={
                  previewScale === 'fit'
                    ? 'mx-auto w-fit origin-top transition-transform md:scale-[0.68] lg:scale-[0.84] xl:scale-[0.98]'
                    : 'mx-auto w-fit'
                }
              >
                <PrintableWorksheet challenges={batchChallenges} options={worksheetOptions} />
              </div>
            ) : challenge ? (
              <div
                className={
                  previewScale === 'fit'
                    ? 'mx-auto w-fit origin-top transition-transform md:scale-[0.68] lg:scale-[0.84] xl:scale-[0.98]'
                    : 'mx-auto w-fit'
                }
              >
                <PrintableWorksheet challenges={[challenge]} options={worksheetOptions} />
              </div>
            ) : (
              <div className="mx-auto flex min-h-[460px] max-w-[640px] flex-col items-center justify-center rounded-3xl border border-dashed border-[#D6CCBC] bg-[#FFFDF9] px-6 py-12 text-center shadow-xs sm:px-10">
                <div className="mb-4 flex h-13 w-13 items-center justify-center rounded-2xl bg-amber-100/80 text-orange-600">
                  <Sparkles className="h-6 w-6" />
                </div>
                <h3 className="font-display text-lg font-bold text-[#1F2429]">
                  La teva fitxa A4 apareixerà aquí
                </h3>
                <p className="mt-2 max-w-md text-xs leading-relaxed text-stone-600">
                  Tria el curs (1r–6è), el tema i l’estratègia a dalt i prem{' '}
                  <strong className="font-semibold text-[#1F2429]">Crear problema</strong>, o bé obre un repte ja fet del Banc.
                </p>

                <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
                  <button
                    type="button"
                    onClick={handleGenerateSingleProblem}
                    disabled={isAnyGenerating}
                    className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl bg-orange-600 px-4 py-2.5 text-xs font-bold text-white shadow-xs transition-colors hover:bg-orange-700 disabled:opacity-60"
                  >
                    {isGenerating ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Sparkles className="h-3.5 w-3.5" />
                    )}
                    <span>{isGenerating ? 'Creant...' : 'Crear problema'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={onOpenBank}
                    className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl border border-[#DDD4C5] bg-white px-3.5 py-2.5 text-xs font-semibold text-stone-700 transition-colors hover:bg-[#FAF7F0]"
                  >
                    <BookOpen className="h-3.5 w-3.5 text-teal-700" />
                    <span>Explorar Banc de Reptes</span>
                  </button>

                  {advancedMode && (
                    <button
                      type="button"
                      onClick={() =>
                        onCreateBlank(
                          activeStrategyId,
                          activeTopicId,
                          activeLevel,
                          preferredDiagramType,
                          activeDifficulty,
                        )
                      }
                      disabled={isAnyGenerating}
                      className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl border border-[#DDD4C5] bg-white px-3.5 py-2.5 text-xs font-semibold text-stone-700 transition-colors hover:bg-[#FAF7F0] disabled:opacity-60"
                    >
                      <RotateCcw className="h-3.5 w-3.5 text-stone-500" />
                      <span>Fitxa en blanc</span>
                    </button>
                  )}
                </div>

                {latestCustomChallenge && (
                  <button
                    type="button"
                    onClick={() => onChangeChallenge(latestCustomChallenge)}
                    className="mt-5 text-xs font-semibold text-teal-800 hover:underline"
                  >
                    Obrir l’última fitxa desada: «{latestCustomChallenge.title}»
                  </button>
                )}
              </div>
            )}
          </div>
        </section>

        {/* Narrow Right Column: Quick Actions, DUA / Step 2 Config */}
        <aside className="min-w-0 space-y-3">
          {focusMode ? (
            /* SIMPLIFIED FOCUS MODE: Only statement, generate button & toggleable solution editor */
            <div className="space-y-4 rounded-3xl border border-[#E7E0D3] bg-[#FFFDF9] p-5 sm:p-6 shadow-xs">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleGenerateSingleProblem}
                  disabled={isAnyGenerating}
                  className="flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-orange-600 px-4 py-2.5 text-xs font-bold text-white transition-colors hover:bg-orange-700 disabled:opacity-60"
                >
                  {isGenerating ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="h-3.5 w-3.5" />
                  )}
                  <span>{isGenerating ? 'Generant problema...' : 'Generar problema nou'}</span>
                </button>

                {challenge && (
                  <button
                    type="button"
                    onClick={() => setShowFocusSolution((v) => !v)}
                    className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border px-3.5 py-2.5 text-xs font-semibold transition-colors ${
                      showFocusSolution
                        ? 'border-teal-700 bg-teal-50 text-teal-900'
                        : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>{showFocusSolution ? 'Amagar solució' : 'Editar solució'}</span>
                  </button>
                )}
              </div>

              {generationProgress && (
                <div className="flex items-center gap-2 rounded-lg border border-teal-200 bg-teal-50/70 px-3 py-2 text-xs font-medium text-teal-900">
                  <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-teal-700" />
                  <span>{generationProgress}</span>
                </div>
              )}

              {toastMessage && (
                <div className="flex items-center gap-2 rounded-lg border border-teal-300 bg-teal-50 px-3 py-2 text-xs font-semibold text-teal-900 shadow-xs">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-teal-700" />
                  <span>{toastMessage}</span>
                </div>
              )}

              {aiError && (
                <div className="rounded-lg border border-orange-200 bg-orange-50 px-3 py-2 text-xs text-orange-900 space-y-1.5">
                  <p className="leading-relaxed">{aiError}</p>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={retryLastAiAction}
                      disabled={isAnyGenerating}
                      className="rounded-md border border-orange-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-orange-900 hover:bg-orange-100 disabled:opacity-50"
                    >
                      Tornar a provar
                    </button>
                    <button
                      type="button"
                      onClick={() => setAiError(null)}
                      className="text-[11px] font-medium text-orange-800 hover:underline"
                    >
                      Tancar
                    </button>
                  </div>
                </div>
              )}

              {challenge ? (
                <div className="space-y-4 border-t border-slate-100 pt-4">
                  <label className="block text-xs font-semibold text-slate-700">
                    Títol
                    <input
                      type="text"
                      value={challenge.title}
                      onChange={(e) => onChangeChallenge({...challenge, title: e.target.value})}
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-900 focus:border-teal-600 focus:outline-none"
                    />
                  </label>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <label className="text-xs font-semibold text-slate-700">
                        Enunciat del problema
                      </label>
                      <button
                        type="button"
                        onClick={regenerateStatement}
                        disabled={isAnyGenerating}
                        className="inline-flex items-center gap-1 whitespace-nowrap text-xs font-medium text-teal-700 hover:underline disabled:opacity-50"
                      >
                        {isGeneratingStatement && <Loader2 className="h-3 w-3 animate-spin" />}
                        <span>{isGeneratingStatement ? 'Regenerant...' : 'Regenerar enunciat'}</span>
                      </button>
                    </div>
                    <textarea
                      rows={6}
                      value={challenge.statement}
                      onChange={(e) => {
                        const nextText = e.target.value;
                        const nextQuality = analyzeStatementQuality(nextText);
                        onChangeChallenge({
                          ...challenge,
                          statement: nextText,
                          qualityChecks: {
                            ...challenge.qualityChecks,
                            clearQuestion: nextQuality.hasClearQuestion,
                            allDataPresent: nextQuality.hasNumericElement,
                          },
                        });
                      }}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm leading-relaxed text-slate-900 focus:border-teal-600 focus:outline-none"
                    />
                  </div>

                  {showFocusSolution ? (
                    <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-slate-900">
                          Solució docent
                        </span>
                        <button
                          type="button"
                          onClick={() => setShowFocusSolution(false)}
                          className="text-[11px] font-medium text-slate-500 hover:text-slate-800"
                        >
                          Amagar
                        </button>
                      </div>
                      <label className="block text-xs font-semibold text-slate-700">
                        Passos de resolució (un pas per línia)
                        <textarea
                          rows={4}
                          value={challenge.solutionSteps.join('\n')}
                          onChange={(e) =>
                            onChangeChallenge({
                              ...challenge,
                              solutionSteps: e.target.value.split('\n'),
                            })
                          }
                          className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs leading-relaxed text-slate-900 focus:border-teal-600 focus:outline-none"
                        />
                      </label>
                      <label className="block text-xs font-semibold text-slate-700">
                        Resposta final
                        <input
                          type="text"
                          value={challenge.finalAnswer}
                          onChange={(e) =>
                            onChangeChallenge({...challenge, finalAnswer: e.target.value})
                          }
                          className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-900 focus:border-teal-600 focus:outline-none"
                        />
                      </label>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2.5 text-xs">
                      <div className="min-w-0 truncate text-slate-600">
                        <span className="font-semibold text-slate-800">Resposta:</span>{' '}
                        {challenge.finalAnswer.trim() || 'Sense definir'}
                      </div>
                      <button
                        type="button"
                        onClick={() => setShowFocusSolution(true)}
                        className="shrink-0 whitespace-nowrap font-semibold text-teal-700 hover:underline"
                      >
                        Editar solució
                      </button>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
                    <button
                      type="button"
                      onClick={() => setFocusMode(false)}
                      className="text-xs font-medium text-slate-500 hover:text-slate-900 hover:underline"
                    >
                      Veure configuració i DUA
                    </button>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={handleCopyChallengeForDocs}
                        title="Copia el repte amb format llest per enganxar a Google Docs o Word"
                        className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:border-teal-300 hover:bg-teal-50/70 hover:text-teal-900"
                      >
                        <ClipboardCopy className="h-3.5 w-3.5 text-teal-700" />
                        <span>Copiar Docs</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleShareChallengeLink}
                        title="Copia un enllaç directe per compartir aquest repte amb altres docents"
                        className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:border-teal-300 hover:bg-teal-50/70 hover:text-teal-900"
                      >
                        <Link2 className="h-3.5 w-3.5 text-teal-700" />
                        <span>Compartir</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onSaveToBank(challenge)}
                        className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-slate-800"
                      >
                        <CopyPlus className="h-3.5 w-3.5" />
                        <span>{isExistingInBank ? 'Actualitzar al Banc' : 'Desar al Banc'}</span>
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/50 p-6 text-center space-y-3">
                  <p className="text-xs leading-relaxed text-slate-600">
                    Estàs en Mode Focus. Genera un problema nou amb un clic o escriu un enunciat des de zero sense distraccions.
                  </p>
                  <div className="flex flex-wrap items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        onCreateBlank(
                          activeStrategyId,
                          activeTopicId,
                          activeLevel,
                          preferredDiagramType,
                          activeDifficulty,
                        )
                      }
                      disabled={isAnyGenerating}
                      className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
                    >
                      <RotateCcw className="h-3.5 w-3.5 text-slate-500" />
                      <span>Escriure des de zero</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setFocusMode(false)}
                      className="text-xs font-medium text-teal-700 hover:underline"
                    >
                      Canviar tema o opcions
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : activeTab === 'challenge' ? (
            <div className="space-y-3">
              {challenge ? (() => {
                const allSectionsOpen =
                  openEditorSections.statement &&
                  openEditorSections.hints &&
                  openEditorSections.pedagogy &&
                  openEditorSections.diagram &&
                  openEditorSections.solution;
                const diagramSummary =
                  challenge.diagram.type === 'none'
                    ? 'Sense diagrama'
                    : PRE_DIAGRAM_OPTIONS.find((opt) => opt.id === challenge.diagram.type)
                        ?.shortLabel ?? challenge.diagram.type;
                const questionCount = challenge.startingQuestions.filter((q) => q.trim()).length;
                const solutionStepCount = challenge.solutionSteps.filter((s) => s.trim()).length;

                return (
                <>
                  {/* CARD 1: Primary Challenge Actions (Clean in Essencial, full in Avançat) */}
                  <section className="rounded-3xl border border-[#E7E0D3] bg-[#FFFDF9] p-4 shadow-[0_3px_14px_-6px_rgba(42,33,24,0.07)] space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="min-w-0">
                        <h2 className="font-display text-sm font-bold tracking-tight text-[#1F2429]">
                          Què vols fer amb aquest repte?
                        </h2>
                        <p className="text-[11px] text-stone-500">
                          {challenge.code} · {isExistingInBank ? 'Desat al Banc' : 'Esborrany actiu'}
                        </p>
                      </div>
                      {speechAvailable && (
                        <button
                          type="button"
                          onClick={handleToggleReadAloud}
                          title={
                            isSpeaking
                              ? 'Aturar lectura en veu alta'
                              : 'Escolta l’enunciat llegit en veu alta en català (DUA)'
                          }
                          className={`inline-flex items-center gap-1 whitespace-nowrap rounded-xl border px-2.5 py-1.5 text-[11px] font-semibold transition-colors ${
                            isSpeaking
                              ? 'border-teal-700 bg-teal-700 text-white'
                              : 'border-[#E2D9C8] bg-[#FAF7F0] text-stone-700 hover:border-teal-400 hover:bg-teal-50/70'
                          }`}
                        >
                          {isSpeaking ? (
                            <VolumeX className="h-3.5 w-3.5" />
                          ) : (
                            <Volume2 className="h-3.5 w-3.5 text-teal-700" />
                          )}
                          <span>{isSpeaking ? 'Aturar' : 'Llegir'}</span>
                        </button>
                      )}
                    </div>

                    {/* Primary Save & Worksheet CTA buttons */}
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onSaveToBank(challenge)}
                          className="flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-teal-700 px-3.5 py-2.5 text-xs font-bold text-white shadow-2xs transition-colors hover:bg-teal-800"
                        >
                          <CopyPlus className="h-3.5 w-3.5" />
                          <span>{isExistingInBank ? 'Actualitzar al Banc' : 'Desar al Banc'}</span>
                        </button>
                        {isExistingInBank && (
                          <button
                            type="button"
                            onClick={() => onSaveAsNew(challenge)}
                            className="flex items-center justify-center gap-1 whitespace-nowrap rounded-xl border border-[#DDD4C5] bg-white px-2.5 py-2.5 text-xs font-semibold text-stone-800 transition-colors hover:bg-[#FAF7F0]"
                          >
                            <span>Desar com a nou</span>
                          </button>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => onChangeActiveTab('worksheet')}
                        className="flex w-full items-center justify-between gap-2 rounded-xl border border-orange-200/90 bg-orange-50/80 px-3.5 py-2.5 text-xs font-bold text-orange-950 transition-colors hover:bg-orange-100/80"
                      >
                        <span className="inline-flex items-center gap-1.5">
                          <LayoutTemplate className="h-3.5 w-3.5 text-orange-600" />
                          <span>Personalitzar Fitxa A4 i PDF</span>
                        </span>
                        <span aria-hidden="true">→</span>
                      </button>
                    </div>

                    {/* Essential quick row: Regenerar + Compartir */}
                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        onClick={regenerateStatement}
                        disabled={isAnyGenerating}
                        className="inline-flex items-center justify-center gap-1 whitespace-nowrap rounded-xl border border-[#E2D9C8] bg-[#FAF7F0] px-2.5 py-1.5 text-[11px] font-semibold text-stone-700 transition-colors hover:bg-white disabled:opacity-50"
                      >
                        {isGeneratingStatement ? (
                          <Loader2 className="h-3 w-3 animate-spin" />
                        ) : (
                          <Sparkles className="h-3 w-3 text-orange-600" />
                        )}
                        <span>{isGeneratingStatement ? 'Regenerant...' : 'Regenerar'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={handleShareChallengeLink}
                        title="Genera i copia una URL directa per obrir aquest repte des de qualsevol dispositiu"
                        className="inline-flex items-center justify-center gap-1 whitespace-nowrap rounded-xl border border-[#E2D9C8] bg-[#FAF7F0] px-2.5 py-1.5 text-[11px] font-semibold text-stone-700 transition-colors hover:bg-white"
                      >
                        <Link2 className="h-3 w-3 text-teal-700" />
                        <span>Compartir enllaç</span>
                      </button>
                    </div>

                    {/* Thematic Variants Selector (shown whenever variants exist) */}
                    {(suggestedVariants.length > 0 || variantBackup) && (
                      <div className="rounded-2xl border border-teal-200 bg-teal-50/40 p-2.5 space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <div className="text-[11px] font-bold text-teal-950">
                              Variants temàtiques suggerides
                            </div>
                            <p className="text-[10.5px] text-stone-600">
                              Mateixes dades i estratègia «{selectedStrategy.name}»
                            </p>
                          </div>
                          <div className="flex items-center gap-2">
                            {variantBackup && (
                              <button
                                type="button"
                                onClick={restoreVariantBackup}
                                className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg border border-[#DDD4C5] bg-white px-2 py-1 text-[10.5px] font-medium text-stone-700 hover:bg-[#FAF7F0]"
                              >
                                <Undo2 className="h-3 w-3" />
                                <span>Original</span>
                              </button>
                            )}
                            {suggestedVariants.length > 0 && (
                              <button
                                type="button"
                                onClick={() => setSuggestedVariants([])}
                                className="text-[10.5px] font-medium text-stone-500 hover:text-stone-800"
                              >
                                Tancar
                              </button>
                            )}
                          </div>
                        </div>

                        {suggestedVariants.length > 0 && (
                          <div className="space-y-1.5">
                            {suggestedVariants.map((variant, vIdx) => {
                              const isApplied =
                                challenge.statement.trim() === variant.statement.trim();
                              return (
                                <div
                                  key={`${variant.themeLabel}-${vIdx}`}
                                  className={`rounded-xl border bg-white p-2 space-y-1 transition-colors ${
                                    isApplied
                                      ? 'border-teal-600 ring-1 ring-teal-600/20'
                                      : 'border-[#E7E0D3]'
                                  }`}
                                >
                                  <div className="flex items-center justify-between gap-2">
                                    <div className="min-w-0">
                                      <span className="text-[10.5px] font-semibold text-teal-700">
                                        {variant.themeLabel}
                                      </span>
                                      <h4 className="truncate font-display text-xs font-bold text-[#1F2429]">
                                        {variant.title}
                                      </h4>
                                    </div>
                                    <button
                                      type="button"
                                      onClick={() => applyVariant(variant)}
                                      className={`shrink-0 whitespace-nowrap rounded-lg px-2 py-1 text-[10.5px] font-semibold transition-colors ${
                                        isApplied
                                          ? 'bg-teal-700 text-white'
                                          : 'border border-[#DDD4C5] bg-white text-stone-800 hover:border-teal-600 hover:bg-teal-50'
                                      }`}
                                    >
                                      {isApplied ? 'Aplicada' : 'Aplicar'}
                                    </button>
                                  </div>
                                  <p className="text-[11px] leading-snug text-stone-700">
                                    {variant.statement}
                                  </p>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    )}

                    {/* Progressive Disclosure Fold: Més accions */}
                    {!advancedMode && (
                      <button
                        type="button"
                        onClick={() => setShowMoreQuickActions((v) => !v)}
                        aria-expanded={showMoreQuickActions}
                        className="flex w-full items-center justify-between rounded-xl border border-[#ECE4D6] bg-[#FAF6EE] px-3 py-1.5 text-[11px] font-semibold text-stone-600 transition-colors hover:bg-[#F3EDE2] hover:text-[#1F2429]"
                      >
                        <span>Més accions (Word, Docs, variants, dossiers...)</span>
                        {showMoreQuickActions ? (
                          <ChevronUp className="h-3.5 w-3.5 text-stone-400" />
                        ) : (
                          <ChevronDown className="h-3.5 w-3.5 text-stone-400" />
                        )}
                      </button>
                    )}

                    {(advancedMode || showMoreQuickActions) && (
                      <div className="space-y-2 border-t border-[#EFE8DC] pt-2.5">
                        <div className="grid grid-cols-2 gap-1.5">
                          <button
                            type="button"
                            onClick={handleSuggestVariants}
                            disabled={isAnyGenerating || !challenge.statement.trim()}
                            title="Reescriu el problema amb temàtiques alternatives mantenint dades i estratègia"
                            className="inline-flex items-center justify-center gap-1 whitespace-nowrap rounded-xl border border-[#E2D9C8] bg-white px-2.5 py-1.5 text-[11px] font-medium text-stone-700 transition-colors hover:border-teal-400 hover:bg-teal-50/60 disabled:opacity-50"
                          >
                            {isSuggestingVariants ? (
                              <Loader2 className="h-3 w-3 animate-spin" />
                            ) : (
                              <Shuffle className="h-3 w-3 text-teal-700" />
                            )}
                            <span>{isSuggestingVariants ? 'Variants...' : 'Variants temàtiques'}</span>
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              onChangeWorksheetOptions({
                                ...worksheetOptions,
                                easyReadingHighlight: !worksheetOptions.easyReadingHighlight,
                              })
                            }
                            title="Ressalta automàticament les dades numèriques clau i la pregunta dins de l’enunciat"
                            className={`inline-flex items-center justify-center gap-1 whitespace-nowrap rounded-xl border px-2.5 py-1.5 text-[11px] font-semibold transition-colors ${
                              worksheetOptions.easyReadingHighlight
                                ? 'border-amber-500 bg-amber-100 text-amber-950'
                                : 'border-[#E2D9C8] bg-white text-stone-700 hover:border-amber-400 hover:bg-amber-50/60'
                            }`}
                          >
                            <Highlighter className="h-3 w-3" />
                            <span>Lectura fàcil</span>
                          </button>
                        </div>

                        <div className="grid grid-cols-2 gap-1.5">
                          <button
                            type="button"
                            onClick={handleCopyChallengeForDocs}
                            title="Copia el repte amb format net llest per enganxar a Google Docs o Word"
                            className="inline-flex items-center justify-center gap-1 whitespace-nowrap rounded-xl border border-[#E2D9C8] bg-white px-2.5 py-1.5 text-[11px] font-medium text-stone-700 transition-colors hover:border-teal-400 hover:bg-teal-50/60"
                          >
                            <ClipboardCopy className="h-3 w-3 text-teal-700" />
                            <span>Copiar Docs</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              downloadChallengesAsWord([challenge], worksheetOptions, challenge.title);
                              showToast('Fitxa editable descarregada en format Word (.doc).');
                            }}
                            title="Descarrega la fitxa editable en format Microsoft Word / LibreOffice (.doc)"
                            className="inline-flex items-center justify-center gap-1 whitespace-nowrap rounded-xl border border-[#E2D9C8] bg-white px-2.5 py-1.5 text-[11px] font-medium text-stone-700 transition-colors hover:border-teal-400 hover:bg-teal-50/60"
                          >
                            <FileText className="h-3 w-3 text-teal-700" />
                            <span>Word (.doc)</span>
                          </button>
                        </div>

                        {/* Direct Save & Add to Dossier */}
                        {(() => {
                          const effectiveSelection =
                            targetDossierSelection === '__NEW__' ||
                            dossiers.some((d) => d.id === targetDossierSelection)
                              ? targetDossierSelection
                              : dossiers[0]?.id ?? '__NEW__';
                          const challengeDossiers = dossiers.filter((d) =>
                            d.challengeIds.includes(challenge.id),
                          );
                          return (
                            <div className="rounded-2xl border border-teal-200/80 bg-teal-50/45 p-2.5 space-y-1.5">
                              <div className="flex flex-wrap items-center justify-between gap-1.5">
                                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-teal-950">
                                  <FolderPlus className="h-3.5 w-3.5 text-teal-700" />
                                  <span>Afegir a un dossier</span>
                                </span>
                                {challengeDossiers.length > 0 && (
                                  <span className="truncate text-[10.5px] font-medium text-teal-800">
                                    A {challengeDossiers.map((d) => `«${d.name}»`).join(', ')}
                                  </span>
                                )}
                              </div>

                              <div className="flex flex-wrap items-center gap-1.5">
                                <select
                                  aria-label="Seleccionar dossier destí"
                                  value={effectiveSelection}
                                  onChange={(e) => setTargetDossierSelection(e.target.value)}
                                  className="min-w-0 w-full flex-1 rounded-xl border border-[#DDD4C5] bg-white px-2.5 py-1.5 text-xs font-medium text-[#1F2429] focus:border-teal-600 focus:outline-none"
                                >
                                  {dossiers.map((d) => (
                                    <option key={d.id} value={d.id}>
                                      {d.name} ({d.challengeIds.length}{' '}
                                      {d.challengeIds.length === 1 ? 'repte' : 'reptes'})
                                    </option>
                                  ))}
                                  <option value="__NEW__">+ Crear un dossier nou...</option>
                                </select>

                                <button
                                  type="button"
                                  onClick={() => {
                                    if (effectiveSelection === '__NEW__') {
                                      const resolvedName =
                                        inlineNewDossierName.trim() ||
                                        `Dossier · ${challenge.title || selectedTopic.shortName}`;
                                      onSaveChallengeToDossier(challenge, {newDossierName: resolvedName});
                                      setInlineNewDossierName('');
                                      setTargetDossierSelection('__NEW__');
                                    } else {
                                      onSaveChallengeToDossier(challenge, {
                                        dossierId: effectiveSelection,
                                      });
                                    }
                                  }}
                                  className="inline-flex items-center gap-1 whitespace-nowrap rounded-xl bg-teal-700 px-2.5 py-1.5 text-[11px] font-semibold text-white transition-colors hover:bg-teal-800"
                                >
                                  <FolderPlus className="h-3.5 w-3.5" />
                                  <span>
                                    {effectiveSelection === '__NEW__'
                                      ? 'Crear dossier'
                                      : 'Afegir'}
                                  </span>
                                </button>
                              </div>

                              {effectiveSelection === '__NEW__' && (
                                <input
                                  type="text"
                                  value={inlineNewDossierName}
                                  onChange={(e) => setInlineNewDossierName(e.target.value)}
                                  placeholder={`Nom del nou dossier (ex: Dossier · ${selectedTopic.shortName})`}
                                  className="w-full rounded-xl border border-[#DDD4C5] bg-white px-2.5 py-1.5 text-xs text-[#1F2429] placeholder:text-stone-400 focus:border-teal-600 focus:outline-none"
                                />
                              )}
                            </div>
                          );
                        })()}
                      </div>
                    )}
                  </section>

                  {/* CARD 2: Adaptació DUA de 3 nivells (Compact button in Essencial, expanded on click or Avançat) */}
                  {!advancedMode && !showDuaPanel && duaVersions.length === 0 && !duaBackup ? (
                    <button
                      type="button"
                      onClick={() => setShowDuaPanel(true)}
                      className="flex w-full items-center justify-between gap-3 rounded-2xl border border-[#E7E0D3] bg-[#FFFDF9] px-4 py-3 text-left transition-all hover:border-amber-300 hover:bg-amber-50/35"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-800">
                          <Layers className="h-4 w-4" />
                        </span>
                        <div className="min-w-0">
                          <div className="font-display text-xs font-bold text-[#1F2429]">
                            Adaptar a 3 nivells DUA
                          </div>
                          <p className="truncate text-[10.5px] text-stone-500">
                            Suport, Base i Ampliació amb la mateixa història
                          </p>
                        </div>
                      </div>
                      <span className="inline-flex shrink-0 items-center gap-1 text-[11px] font-semibold text-amber-900">
                        <span>Obrir</span>
                        <ChevronDown className="h-3.5 w-3.5 text-stone-400" />
                      </span>
                    </button>
                  ) : (
                    <section className="rounded-3xl border border-[#E7E0D3] bg-[#FFFDF9] p-4 shadow-2xs space-y-2.5">
                      <div className="space-y-0.5">
                        <div className="flex items-center justify-between gap-2">
                          <h2 className="inline-flex items-center gap-1.5 font-display text-sm font-bold tracking-tight text-[#1F2429]">
                            <Layers className="h-4 w-4 text-amber-700 shrink-0" />
                            <span>Proposta DUA · 3 nivells</span>
                          </h2>
                          <div className="flex items-center gap-2">
                            <span className="rounded-full bg-amber-100 px-2 py-0.5 font-mono text-[10.5px] font-bold text-amber-900">
                              {challenge.level}
                            </span>
                            {!advancedMode && duaVersions.length === 0 && !duaBackup && (
                              <button
                                type="button"
                                onClick={() => setShowDuaPanel(false)}
                                className="text-[11px] font-medium text-stone-500 hover:text-[#1F2429]"
                              >
                                Plegar
                              </button>
                            )}
                          </div>
                        </div>
                        <p className="text-[11px] leading-snug text-stone-600">
                          3 portes d’entrada amb la mateixa història i estratègia («{selectedStrategy.name}»).
                        </p>
                      </div>

                      {duaVersions.length === 0 ? (
                        <div className="space-y-2.5">
                          <div className="space-y-1">
                            <div className="flex items-center justify-between gap-2 rounded-xl border border-emerald-200/80 bg-emerald-50/55 px-2.5 py-1.5">
                              <span className="text-[11px] font-bold text-emerald-900">
                                1. Suport
                              </span>
                              <span className="text-[10px] text-emerald-900/80">
                                Porta baixa i bastides
                              </span>
                            </div>
                            <div className="flex items-center justify-between gap-2 rounded-xl border border-sky-200/80 bg-sky-50/55 px-2.5 py-1.5">
                              <span className="text-[11px] font-bold text-sky-900">
                                2. Base
                              </span>
                              <span className="text-[10px] text-sky-900/80">
                                Repte nuclear del curs
                              </span>
                            </div>
                            <div className="flex items-center justify-between gap-2 rounded-xl border border-amber-200/80 bg-amber-50/55 px-2.5 py-1.5">
                              <span className="text-[11px] font-bold text-amber-950">
                                3. Ampliació
                              </span>
                              <span className="text-[10px] text-amber-950/80">
                                Sostre alt i extensió
                              </span>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5">
                            <button
                              type="button"
                              onClick={handleGenerateDuaVersions}
                              disabled={isAnyGenerating || !challenge.statement.trim()}
                              className="flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-teal-700 px-3 py-2 text-xs font-bold text-white shadow-2xs transition-colors hover:bg-teal-800 disabled:opacity-60"
                            >
                              {isGeneratingDua ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <Layers className="h-3.5 w-3.5" />
                              )}
                              <span>
                                {isGeneratingDua
                                  ? 'Generant DUA...'
                                  : 'Generar DUA (3 nivells)'}
                              </span>
                            </button>

                            {duaBackup && (
                              <button
                                type="button"
                                onClick={restoreDuaBackup}
                                className="inline-flex items-center gap-1 whitespace-nowrap rounded-xl border border-[#DDD4C5] bg-white px-2.5 py-2 text-xs font-semibold text-stone-700 hover:bg-[#FAF7F0]"
                              >
                                <Undo2 className="h-3.5 w-3.5" />
                                <span>Original</span>
                              </button>
                            )}
                          </div>
                        </div>
                      ) : (
                        <div className="space-y-2.5">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleSaveAllDuaVersions(true)}
                              className="inline-flex items-center gap-1 whitespace-nowrap rounded-xl bg-teal-700 px-2.5 py-1.5 text-[11px] font-semibold text-white transition-colors hover:bg-teal-800"
                            >
                              <FolderPlus className="h-3.5 w-3.5" />
                              <span>Crear dossier</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleSaveAllDuaVersions(false)}
                              className="inline-flex items-center gap-1 whitespace-nowrap rounded-xl border border-teal-200 bg-teal-50/80 px-2.5 py-1.5 text-[11px] font-semibold text-teal-900 transition-colors hover:bg-teal-100"
                            >
                              <CopyPlus className="h-3.5 w-3.5" />
                              <span>Desar els 3</span>
                            </button>
                            {duaBackup && (
                              <button
                                type="button"
                                onClick={restoreDuaBackup}
                                className="inline-flex items-center gap-1 whitespace-nowrap rounded-xl border border-[#DDD4C5] bg-white px-2 py-1.5 text-[11px] font-medium text-stone-700 hover:bg-[#FAF7F0]"
                              >
                                <Undo2 className="h-3 w-3" />
                                <span>Original</span>
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={handleGenerateDuaVersions}
                              disabled={isAnyGenerating}
                              className="ml-auto inline-flex items-center gap-1 whitespace-nowrap text-[11px] font-semibold text-teal-800 hover:underline disabled:opacity-50"
                            >
                              {isGeneratingDua ? (
                                <Loader2 className="h-3 w-3 animate-spin" />
                              ) : (
                                <Sparkles className="h-3 w-3" />
                              )}
                              <span>Regenerar</span>
                            </button>
                          </div>

                          <div className="space-y-2">
                            {duaVersions.map((ver) => {
                              const isApplied =
                                challenge.statement.trim() === ver.statement.trim() &&
                                (challenge.difficulty ?? activeDifficulty) === ver.difficulty;
                              const badgeClasses =
                                ver.tier === 'suport'
                                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                                  : ver.tier === 'base'
                                    ? 'border-sky-200 bg-sky-50 text-sky-800'
                                    : 'border-amber-200 bg-amber-50 text-amber-900';
                              return (
                                <div
                                  key={ver.tier}
                                  className={`rounded-2xl border bg-[#FAF7F0]/70 p-2.5 space-y-1.5 transition-colors ${
                                    isApplied
                                      ? 'border-teal-600 bg-teal-50/35 ring-1 ring-teal-600/20'
                                      : 'border-[#E7E0D3] hover:border-stone-300'
                                  }`}
                                >
                                  <div className="flex items-start justify-between gap-2">
                                    <div className="min-w-0 space-y-0.5">
                                      <div className="flex flex-wrap items-center gap-1.5">
                                        <span
                                          className={`inline-flex items-center rounded-md border px-1.5 py-0.5 text-[10px] font-bold ${badgeClasses}`}
                                        >
                                          {ver.tierLabel}
                                        </span>
                                        <span className="text-[10.5px] font-semibold text-stone-500 tabular-nums">
                                          Nivell {ver.difficulty}/5
                                        </span>
                                      </div>
                                      <h3 className="truncate font-display text-xs font-bold text-[#1F2429]">
                                        {ver.title}
                                      </h3>
                                    </div>
                                    <button
                                      type="button"
                                      onClick={() => applyDuaVersion(ver)}
                                      className={`shrink-0 whitespace-nowrap rounded-xl px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                                        isApplied
                                          ? 'bg-teal-700 text-white'
                                          : 'border border-[#DDD4C5] bg-white text-stone-800 hover:border-teal-600 hover:bg-teal-50'
                                      }`}
                                    >
                                      {isApplied ? 'Aplicada' : 'Aplicar'}
                                    </button>
                                  </div>
                                  <p className="text-[10.5px] italic leading-snug text-stone-600">
                                    {ver.duaScaffolding}
                                  </p>
                                  <p className="text-[11px] leading-snug text-[#1F2429]">
                                    {ver.statement}
                                  </p>
                                  <div className="flex flex-wrap items-center justify-between gap-1.5 border-t border-[#E7E0D3] pt-1.5 text-[10.5px] text-stone-600">
                                    <span className="truncate">
                                      <strong className="font-semibold text-stone-700">Pista:</strong>{' '}
                                      {ver.hint}
                                    </span>
                                    <span className="shrink-0 font-semibold text-teal-900">
                                      Resp.: {ver.finalAnswer}
                                    </span>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </section>
                  )}

                  {/* CARD 3: Optional Manual Content Editor (Collapsed by default) */}
                  <div className="rounded-2xl border border-[#E7E0D3] bg-[#FFFDF9] overflow-hidden">
                    <button
                      type="button"
                      onClick={() => setShowManualEditor((v) => !v)}
                      aria-expanded={showManualEditor}
                      className="flex w-full items-center justify-between gap-2 px-4 py-3 text-left transition-colors hover:bg-[#FAF6EE]"
                    >
                      <div className="min-w-0">
                        <div className="font-display text-xs font-bold text-[#1F2429]">
                          Editar enunciat, pistes o esquema
                        </div>
                        <p className="truncate text-[10.5px] text-stone-500">
                          Retoca el text, la guia, el diagrama o la solució
                        </p>
                      </div>
                      <span className="inline-flex items-center gap-1 shrink-0 text-[11px] font-semibold text-stone-600">
                        <span>{showManualEditor ? 'Amagar' : 'Obrir'}</span>
                        {showManualEditor ? (
                          <ChevronUp className="h-3.5 w-3.5 text-stone-400" />
                        ) : (
                          <ChevronDown className="h-3.5 w-3.5 text-stone-400" />
                        )}
                      </span>
                    </button>

                    {showManualEditor && (
                      <div className="space-y-3 border-t border-slate-200 bg-slate-50/40 p-4 sm:p-5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-xs font-bold uppercase tracking-wider text-slate-700">
                            Apartats editables ({challenge.code})
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              setOpenEditorSections({
                                statement: !allSectionsOpen,
                                hints: !allSectionsOpen,
                                pedagogy: !allSectionsOpen,
                                diagram: !allSectionsOpen,
                                solution: !allSectionsOpen,
                              })
                            }
                            className="text-[11px] font-semibold text-teal-700 hover:underline whitespace-nowrap"
                          >
                            {allSectionsOpen ? 'Plegar tot' : 'Desplegar tot'}
                          </button>
                        </div>

                {/* Accordion 1: Enunciat i Lectura Fàcil */}
                <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
                  <button
                    type="button"
                    onClick={() => toggleEditorSection('statement')}
                    className="flex w-full items-center justify-between gap-2 bg-slate-50/70 px-3.5 py-2.5 text-left transition-colors hover:bg-slate-100/70"
                  >
                    <div className="min-w-0 flex items-center gap-2">
                      <FileText className="h-3.5 w-3.5 shrink-0 text-teal-700" />
                      <span className="text-xs font-bold text-slate-900">
                        1. Enunciat i Lectura Fàcil
                      </span>
                      {worksheetOptions.easyReadingHighlight && (
                        <span className="rounded border border-amber-300 bg-amber-50 px-1.5 py-0.5 text-[10px] font-semibold text-amber-900">
                          Lectura fàcil
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="hidden sm:inline max-w-[140px] truncate text-[11px] text-slate-500">
                        {challenge.title || 'Sense títol'}
                      </span>
                      {openEditorSections.statement ? (
                        <ChevronUp className="h-4 w-4 text-slate-500" />
                      ) : (
                        <ChevronDown className="h-4 w-4 text-slate-500" />
                      )}
                    </div>
                  </button>

                  {openEditorSections.statement && (
                  <div className="space-y-3 border-t border-slate-200 p-3.5">
                {/* Title & Statement */}
                <label className="block text-xs font-semibold text-slate-700">
                  Títol del repte
                  <input
                    type="text"
                    value={challenge.title}
                    onChange={(e) => onChangeChallenge({...challenge, title: e.target.value})}
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-900 focus:border-teal-600 focus:outline-none"
                  />
                </label>

                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <label className="text-xs font-semibold text-slate-700">
                        Enunciat del problema
                      </label>
                      {isAutoSyncingDiagram && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-teal-700">
                          <Loader2 className="h-3 w-3 animate-spin" />
                          Sincronitzant esquema...
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        onChangeWorksheetOptions({
                          ...worksheetOptions,
                          easyReadingHighlight: !worksheetOptions.easyReadingHighlight,
                        })
                      }
                      title="Ressalta automàticament les dades numèriques clau i la pregunta dins de l’enunciat"
                      className={`inline-flex items-center gap-1 whitespace-nowrap rounded-md border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                        worksheetOptions.easyReadingHighlight
                          ? 'border-amber-500 bg-amber-100 text-amber-950'
                          : 'border-slate-300 bg-white text-slate-700 hover:border-amber-400 hover:bg-amber-50/70'
                      }`}
                    >
                      <Highlighter className="h-3 w-3" />
                      <span>Lectura fàcil</span>
                    </button>
                  </div>
                  <textarea
                    rows={4}
                    value={challenge.statement}
                    onChange={(e) => {
                      const nextText = e.target.value;
                      const nextQuality = analyzeStatementQuality(nextText);
                      onChangeChallenge({
                        ...challenge,
                        statement: nextText,
                        qualityChecks: {
                          ...challenge.qualityChecks,
                          clearQuestion: nextQuality.hasClearQuestion,
                          allDataPresent: nextQuality.hasNumericElement,
                        },
                      });
                    }}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm leading-relaxed text-slate-900 focus:border-teal-600 focus:outline-none"
                  />

                  {worksheetOptions.easyReadingHighlight && challenge.statement.trim() && (
                    <div className="rounded-lg border border-amber-200 bg-amber-50/40 p-2.5 space-y-1">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[10.5px] text-slate-600">
                        <span className="font-semibold text-amber-950">
                          Vista Lectura Fàcil (activa a la fitxa A4 i PDF):
                        </span>
                        <span>Groc = dades clau · Turquesa = pregunta</span>
                      </div>
                      <p className="text-xs leading-relaxed text-slate-900">
                        {renderEasyReadingStatement(challenge.statement, true, 'light')}
                      </p>
                    </div>
                  )}

                  {/* Automatic Quality Analysis Banner */}
                  {statementQuality.warnings.length > 0 ? (
                    <div
                      role="status"
                      className="rounded-lg border border-amber-300 bg-amber-50/80 px-3 py-2 text-[11px] text-amber-950 space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 font-semibold text-amber-900">
                          <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-700" />
                          <span>Avís d’anàlisi automàtica</span>
                        </span>
                        <button
                          type="button"
                          onClick={regenerateStatement}
                          disabled={isAnyGenerating}
                          className="font-semibold text-amber-900 underline hover:text-amber-700 disabled:opacity-50 whitespace-nowrap"
                        >
                          Refinar amb Gemini
                        </button>
                      </div>
                      <ul className="list-disc space-y-0.5 pl-4 text-amber-900">
                        {statementQuality.warnings.map((warn, wIdx) => (
                          <li key={wIdx}>{warn}</li>
                        ))}
                      </ul>
                    </div>
                  ) : (
                    <div
                      role="status"
                      className="flex items-center justify-between gap-2 rounded-lg border border-teal-200 bg-teal-50/50 px-2.5 py-1.5 text-[11px] text-teal-900"
                    >
                      <span className="inline-flex items-center gap-1.5 font-medium">
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-teal-700" />
                        <span>
                          Anàlisi automàtica correcta: {statementQuality.numericCount} elements numèrics i pregunta clara.
                        </span>
                      </span>
                    </div>
                  )}
                  </div>
                  </div>
                  )}
                </div>

                {/* Accordion 2: Ajudes i Pistes (2 nivells) */}
                <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
                  <button
                    type="button"
                    onClick={() => toggleEditorSection('hints')}
                    className="flex w-full items-center justify-between gap-2 bg-slate-50/70 px-3.5 py-2.5 text-left transition-colors hover:bg-slate-100/70"
                  >
                    <div className="min-w-0 flex items-center gap-2">
                      <Lightbulb className="h-3.5 w-3.5 shrink-0 text-orange-600" />
                      <span className="text-xs font-bold text-slate-900">
                        2. Ajudes i Pistes (2 nivells)
                      </span>
                      {challenge.hintLevel2?.trim() && (
                        <span className="rounded border border-orange-200 bg-orange-50 px-1.5 py-0.5 text-[10px] font-semibold text-orange-800">
                          2 nivells
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-[11px] text-slate-500">
                        {questionCount} {questionCount === 1 ? 'pregunta' : 'preguntes'}
                      </span>
                      {openEditorSections.hints ? (
                        <ChevronUp className="h-4 w-4 text-slate-500" />
                      ) : (
                        <ChevronDown className="h-4 w-4 text-slate-500" />
                      )}
                    </div>
                  </button>

                  {openEditorSections.hints && (
                  <div className="space-y-3 border-t border-slate-200 p-3.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={handleGenerateTieredHints}
                        disabled={isAnyGenerating || !challenge.statement.trim()}
                        className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border border-orange-200 bg-orange-50/80 px-2.5 py-1 text-[11px] font-semibold text-orange-900 transition-colors hover:bg-orange-100 disabled:opacity-50"
                      >
                        {isGeneratingTieredHints ? (
                          <Loader2 className="h-3 w-3 animate-spin" />
                        ) : (
                          <Sparkles className="h-3 w-3" />
                        )}
                        <span>
                          {isGeneratingTieredHints
                            ? 'Generant pistes...'
                            : 'Generar pistes esglaonades (1a + 2a)'}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={applyStrategyHelpingQuestions}
                        className="text-xs font-medium text-teal-700 hover:underline whitespace-nowrap"
                      >
                        Omplir de l’estratègia
                      </button>
                    </div>

                    <label className="block text-xs font-semibold text-slate-700">
                      1a pista · Orientació estratègica
                      <input
                        type="text"
                        value={challenge.hint}
                        onChange={(e) => onChangeChallenge({...challenge, hint: e.target.value})}
                        placeholder="Pista inicial per orientar l’estratègia sense revelar càlculs..."
                        className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-teal-600 focus:outline-none"
                      />
                    </label>

                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <label className="text-xs font-semibold text-slate-700">
                          2a pista · Quasi resolutiva (per a alumnat encallat)
                        </label>
                        <label className="inline-flex cursor-pointer items-center gap-1.5 text-[11px] font-medium text-slate-700">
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
                          <span>Mostrar 2a pista a l’A4</span>
                        </label>
                      </div>
                      <textarea
                        rows={2}
                        value={challenge.hintLevel2 ?? ''}
                        onChange={(e) =>
                          onChangeChallenge({...challenge, hintLevel2: e.target.value})
                        }
                        placeholder="Opcional: orientació concreta del primer pas numèric sense donar la resposta final..."
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none"
                      />
                    </div>

                    <label className="block text-xs font-semibold text-slate-700">
                      Preguntes per començar (una per línia)
                      <textarea
                        rows={2}
                        value={challenge.startingQuestions.join('\n')}
                        onChange={(e) =>
                          onChangeChallenge({
                            ...challenge,
                            startingQuestions: e.target.value.split('\n'),
                          })
                        }
                        className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-teal-600 focus:outline-none"
                      />
                    </label>
                  </div>
                  )}
                </div>

                {/* Accordion 3: Pedagogia CESIRE · NRICH (LTHC, Manipulatius, Notice & Wonder, Guia docent) */}
                <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
                  <button
                    type="button"
                    onClick={() => toggleEditorSection('pedagogy')}
                    className="flex w-full items-center justify-between gap-2 bg-slate-50/70 px-3.5 py-2.5 text-left transition-colors hover:bg-slate-100/70"
                  >
                    <div className="min-w-0 flex items-center gap-2">
                      <Blocks className="h-3.5 w-3.5 shrink-0 text-teal-700" />
                      <span className="text-xs font-bold text-slate-900">
                        3. Porta baixa, Sostre alt, Manipulatius i Notice &amp; Wonder
                      </span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-[11px] text-slate-500">
                        {(challenge.manipulatives?.length ?? 0)} mat.
                        {challenge.highCeilingExtension?.trim() ? ' · Sostre alt' : ''}
                      </span>
                      {openEditorSections.pedagogy ? (
                        <ChevronUp className="h-4 w-4 text-slate-500" />
                      ) : (
                        <ChevronDown className="h-4 w-4 text-slate-500" />
                      )}
                    </div>
                  </button>

                  {openEditorSections.pedagogy && (
                    <div className="space-y-3 border-t border-slate-200 p-3.5">
                      <label className="block text-xs font-semibold text-slate-700">
                        Porta baixa (com començar fàcilment · NRICH / CESIRE)
                        <textarea
                          rows={2}
                          value={challenge.lowThresholdEntry ?? ''}
                          onChange={(e) =>
                            onChangeChallenge({
                              ...challenge,
                              lowThresholdEntry: e.target.value,
                            })
                          }
                          placeholder="Primera passa senzilla o cas petit per desbloquejar qualsevol alumne..."
                          className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none"
                        />
                      </label>

                      <label className="block text-xs font-semibold text-slate-700">
                        Sostre alt · «Vols anar més enllà? / I si...?»
                        <textarea
                          rows={2}
                          value={challenge.highCeilingExtension ?? ''}
                          onChange={(e) =>
                            onChangeChallenge({
                              ...challenge,
                              highCeilingExtension: e.target.value,
                            })
                          }
                          placeholder="Pregunta d’extensió o generalització per a qui acabi abans..."
                          className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none"
                        />
                      </label>

                      {/* Concrete Manipulatives quick picker */}
                      <div className="space-y-1.5">
                        <span className="block text-xs font-semibold text-slate-700">
                          Materials manipulatius suggerits (CPA)
                        </span>
                        <div className="flex flex-wrap gap-1">
                          {COMMON_MANIPULATIVES.map((mat) => {
                            const currentList = challenge.manipulatives ?? [];
                            const active = currentList.includes(mat);
                            return (
                              <button
                                key={mat}
                                type="button"
                                onClick={() => {
                                  const next = active
                                    ? currentList.filter((item) => item !== mat)
                                    : [...currentList, mat];
                                  onChangeChallenge({...challenge, manipulatives: next});
                                }}
                                className={`rounded-md border px-2 py-0.5 text-[11px] font-medium transition-colors ${
                                  active
                                    ? 'border-teal-700 bg-teal-700 text-white'
                                    : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-teal-300'
                                }`}
                              >
                                {active ? `✓ ${mat}` : `+ ${mat}`}
                              </button>
                            );
                          })}
                        </div>
                        <input
                          type="text"
                          value={(challenge.manipulatives ?? []).join(', ')}
                          onChange={(e) =>
                            onChangeChallenge({
                              ...challenge,
                              manipulatives: e.target.value
                                .split(',')
                                .map((s) => s.trim())
                                .filter(Boolean),
                            })
                          }
                          placeholder="Separa materials amb comes..."
                          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 focus:border-teal-600 focus:outline-none"
                        />
                      </div>

                      <label className="block text-xs font-semibold text-slate-700">
                        Versió Notice &amp; Wonder (Fase 1 sense nombres ni pregunta · Pissarra)
                        <textarea
                          rows={2}
                          value={challenge.numberlessStatement ?? ''}
                          onChange={(e) =>
                            onChangeChallenge({
                              ...challenge,
                              numberlessStatement: e.target.value,
                            })
                          }
                          placeholder="Si es deixa buit, la vista Pissarra en genera automàticament una versió sense nombres."
                          className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none"
                        />
                      </label>
                    </div>
                  )}
                </div>

                {/* Accordion 4: Diagrama visual */}
                <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
                  <button
                    type="button"
                    onClick={() => toggleEditorSection('diagram')}
                    className="flex w-full items-center justify-between gap-2 bg-slate-50/70 px-3.5 py-2.5 text-left transition-colors hover:bg-slate-100/70"
                  >
                    <div className="min-w-0 flex items-center gap-2">
                      <Shapes className="h-3.5 w-3.5 shrink-0 text-teal-700" />
                      <span className="text-xs font-bold text-slate-900">
                        4. Diagrama visual
                      </span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-[11px] font-medium text-slate-500">
                        {diagramSummary}
                      </span>
                      {openEditorSections.diagram ? (
                        <ChevronUp className="h-4 w-4 text-slate-500" />
                      ) : (
                        <ChevronDown className="h-4 w-4 text-slate-500" />
                      )}
                    </div>
                  </button>

                  {openEditorSections.diagram && (
                  <div className="border-t border-slate-200 p-3.5">
                    <DiagramEditor
                      diagram={challenge.diagram}
                      onChange={(diagram) => onChangeChallenge({...challenge, diagram})}
                      onRegenerateDiagram={regenerateDiagram}
                      isRegeneratingDiagram={isRegeneratingDiagram}
                    />
                  </div>
                  )}
                </div>

                {/* Accordion 5: Solucionari, Qualitat i Valoració */}
                <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
                  <button
                    type="button"
                    onClick={() => toggleEditorSection('solution')}
                    className="flex w-full items-center justify-between gap-2 bg-slate-50/70 px-3.5 py-2.5 text-left transition-colors hover:bg-slate-100/70"
                  >
                    <div className="min-w-0 flex items-center gap-2">
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-teal-700" />
                      <span className="text-xs font-bold text-slate-900">
                        5. Solucionari, Guia docent i Qualitat
                      </span>
                      {challenge.feedback && (
                        <span className="text-xs" aria-hidden="true">
                          {challenge.feedback === 'up' ? '👍' : '👎'}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-[11px] text-slate-500">
                        {solutionStepCount} {solutionStepCount === 1 ? 'pas' : 'passos'}
                        {challenge.finalAnswer.trim() ? ' · Resposta OK' : ''}
                      </span>
                      {openEditorSections.solution ? (
                        <ChevronUp className="h-4 w-4 text-slate-500" />
                      ) : (
                        <ChevronDown className="h-4 w-4 text-slate-500" />
                      )}
                    </div>
                  </button>

                  {openEditorSections.solution && (
                  <div className="space-y-3.5 border-t border-slate-200 p-3.5">
                {/* Teacher Solution */}
                <div className="space-y-2">
                  <label className="block text-xs font-semibold text-slate-700">
                    Passos de resolució per al solucionari (un pas per línia)
                    <textarea
                      rows={3}
                      value={challenge.solutionSteps.join('\n')}
                      onChange={(e) =>
                        onChangeChallenge({
                          ...challenge,
                          solutionSteps: e.target.value.split('\n'),
                        })
                      }
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-teal-600 focus:outline-none"
                    />
                  </label>
                  <label className="block text-xs font-semibold text-slate-700">
                    Resposta final comprovable
                    <input
                      type="text"
                      value={challenge.finalAnswer}
                      onChange={(e) =>
                        onChangeChallenge({...challenge, finalAnswer: e.target.value})
                      }
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-900 focus:border-teal-600 focus:outline-none"
                    />
                  </label>
                </div>

                {/* Teacher Conversation Guide as continuation of Solucionari */}
                <div className="space-y-2 rounded-lg border border-slate-200 bg-slate-50/70 p-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
                      <MessageSquare className="h-3.5 w-3.5 text-teal-700" />
                      <span>Guia docent de conversa matemàtica</span>
                    </div>
                    <span className="text-[10.5px] text-slate-500">
                      S’imprimeix a continuació del solucionari
                    </span>
                  </div>
                  <label className="block text-[11px] font-semibold text-slate-700">
                    Camins o estratègies previstes (una per línia)
                    <textarea
                      rows={2}
                      value={(challenge.teacherGuide?.expectedApproaches ?? []).join('\n')}
                      onChange={(e) =>
                        onChangeChallenge({
                          ...challenge,
                          teacherGuide: {
                            expectedApproaches: e.target.value.split('\n'),
                            commonErrors: challenge.teacherGuide?.commonErrors ?? [],
                            unblockingQuestions:
                              challenge.teacherGuide?.unblockingQuestions ?? [],
                            convincingPrompt: challenge.teacherGuide?.convincingPrompt ?? '',
                          },
                        })
                      }
                      className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-teal-600 focus:outline-none"
                    />
                  </label>
                  <label className="block text-[11px] font-semibold text-slate-700">
                    Errors habituals a anticipar (un per línia)
                    <textarea
                      rows={2}
                      value={(challenge.teacherGuide?.commonErrors ?? []).join('\n')}
                      onChange={(e) =>
                        onChangeChallenge({
                          ...challenge,
                          teacherGuide: {
                            expectedApproaches:
                              challenge.teacherGuide?.expectedApproaches ?? [],
                            commonErrors: e.target.value.split('\n'),
                            unblockingQuestions:
                              challenge.teacherGuide?.unblockingQuestions ?? [],
                            convincingPrompt: challenge.teacherGuide?.convincingPrompt ?? '',
                          },
                        })
                      }
                      className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-teal-600 focus:outline-none"
                    />
                  </label>
                  <label className="block text-[11px] font-semibold text-slate-700">
                    Preguntes de desbloqueig (sense donar la resposta · una per línia)
                    <textarea
                      rows={2}
                      value={(challenge.teacherGuide?.unblockingQuestions ?? []).join('\n')}
                      onChange={(e) =>
                        onChangeChallenge({
                          ...challenge,
                          teacherGuide: {
                            expectedApproaches:
                              challenge.teacherGuide?.expectedApproaches ?? [],
                            commonErrors: challenge.teacherGuide?.commonErrors ?? [],
                            unblockingQuestions: e.target.value.split('\n'),
                            convincingPrompt: challenge.teacherGuide?.convincingPrompt ?? '',
                          },
                        })
                      }
                      className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-teal-600 focus:outline-none"
                    />
                  </label>
                  <label className="block text-[11px] font-semibold text-slate-700">
                    Consigna de justificació («Convèncer un company escèptic»)
                    <input
                      type="text"
                      value={challenge.teacherGuide?.convincingPrompt ?? ''}
                      onChange={(e) =>
                        onChangeChallenge({
                          ...challenge,
                          teacherGuide: {
                            expectedApproaches:
                              challenge.teacherGuide?.expectedApproaches ?? [],
                            commonErrors: challenge.teacherGuide?.commonErrors ?? [],
                            unblockingQuestions:
                              challenge.teacherGuide?.unblockingQuestions ?? [],
                            convincingPrompt: e.target.value,
                          },
                        })
                      }
                      className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-teal-600 focus:outline-none"
                    />
                  </label>
                </div>

                {/* Quality Checklist */}
                <div className="space-y-2.5 border-t border-slate-100 pt-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-800">Control de qualitat</span>
                    <span
                      className={`text-[11px] font-medium ${
                        statementQuality.hasNumericElement && statementQuality.hasClearQuestion
                          ? 'text-teal-700'
                          : 'text-amber-700'
                      }`}
                    >
                      {statementQuality.hasNumericElement && statementQuality.hasClearQuestion
                        ? 'Dades i pregunta verificades'
                        : 'Revisa els avisos de l’enunciat'}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2 border-b border-slate-100 pb-2 text-[11px]">
                    <div className="flex items-center gap-1.5">
                      {statementQuality.hasNumericElement ? (
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-teal-700" />
                      ) : (
                        <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-600" />
                      )}
                      <span
                        className={
                          statementQuality.hasNumericElement
                            ? 'text-slate-700'
                            : 'font-semibold text-amber-800'
                        }
                      >
                        {statementQuality.hasNumericElement
                          ? `Element numèric (${statementQuality.numericCount})`
                          : 'Sense element numèric'}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      {statementQuality.hasClearQuestion ? (
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-teal-700" />
                      ) : (
                        <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-600" />
                      )}
                      <span
                        className={
                          statementQuality.hasClearQuestion
                            ? 'text-slate-700'
                            : 'font-semibold text-amber-800'
                        }
                      >
                        {statementQuality.hasClearQuestion
                          ? 'Pregunta clara amb «?»'
                          : 'Sense pregunta clara («?»)'}
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                    {[
                      {key: 'clearQuestion' as const, label: 'S’entén la pregunta?'},
                      {key: 'allDataPresent' as const, label: 'Hi ha totes les dades?'},
                      {key: 'invitesThinking' as const, label: 'L’estratègia ajuda?'},
                      {key: 'verifiable' as const, label: 'Es pot comprovar?'},
                    ].map((item) => {
                      const checked = challenge.qualityChecks[item.key];
                      return (
                        <button
                          key={item.key}
                          type="button"
                          onClick={() => toggleQualityCheck(item.key)}
                          className="flex items-center gap-2 rounded-lg border border-slate-200 px-2.5 py-1.5 text-left text-xs text-slate-700 hover:bg-slate-50"
                        >
                          {checked ? (
                            <CheckSquare className="h-4 w-4 shrink-0 text-teal-700" />
                          ) : (
                            <Square className="h-4 w-4 shrink-0 text-slate-400" />
                          )}
                          <span>{item.label}</span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Teacher Generation Rating */}
                  <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50/80 p-3">
                    <div className="flex items-center justify-between gap-3">
                      <div className="text-xs font-semibold text-slate-700">Valorar generació:</div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            const updated = {
                              ...challenge,
                              feedback: challenge.feedback === 'up' ? null : ('up' as const),
                              updatedAt: new Date().toISOString().slice(0, 10),
                            };
                            onChangeChallenge(updated);
                            showToast(
                              updated.feedback === 'up'
                                ? 'Valoració positiva guardada (Útil).'
                                : 'Valoració retirada.',
                            );
                          }}
                          className={`flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors ${
                            challenge.feedback === 'up'
                              ? 'border-emerald-300 bg-emerald-100 text-emerald-900 shadow-xs'
                              : 'border-slate-200 bg-white text-slate-700 hover:bg-emerald-50 hover:border-emerald-200'
                          }`}
                          title="El repte generat ha estat útil (Polze amunt)"
                        >
                          <span>👍</span>
                          <span>Útil</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const updated = {
                              ...challenge,
                              feedback: challenge.feedback === 'down' ? null : ('down' as const),
                              updatedAt: new Date().toISOString().slice(0, 10),
                            };
                            onChangeChallenge(updated);
                            showToast(
                              updated.feedback === 'down'
                                ? 'Valoració negativa guardada (No útil).'
                                : 'Valoració retirada.',
                            );
                          }}
                          className={`flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors ${
                            challenge.feedback === 'down'
                              ? 'border-orange-300 bg-orange-100 text-orange-900 shadow-xs'
                              : 'border-slate-200 bg-white text-slate-700 hover:bg-orange-50 hover:border-orange-200'
                          }`}
                          title="El repte necessita millora (Polze avall)"
                        >
                          <span>👎</span>
                          <span>Millorable</span>
                        </button>
                      </div>
                    </div>
                    {challenge.feedback && (
                      <div className="mt-1.5 text-[11px] text-slate-500">
                        {challenge.feedback === 'up'
                          ? '✓ Feedback positiu registrat al banc de reptes.'
                          : '⚠ Feedback de millora registrat. Es tindrà en compte en futures generacions.'}
                      </div>
                    )}
                  </div>
                </div>
                  </div>
                  )}
                </div>

                      </div>
                    )}
                  </div>
                </>
                );
              })() : (
                <section className="rounded-3xl border border-[#E7E0D3] bg-[#FFFDF9] p-4 sm:p-5 shadow-2xs space-y-3">
                  <div className="space-y-1">
                    <h2 className="font-display text-sm font-bold tracking-tight text-[#1F2429]">
                      Com començar en 3 passos
                    </h2>
                    <p className="text-[11.5px] leading-snug text-stone-600">
                      Tot el taller està pensat per anar de pressa i sense embolics:
                    </p>
                  </div>
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2.5 rounded-xl border border-amber-200/80 bg-amber-50/55 px-3 py-2">
                      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-amber-200 text-[11px] font-bold text-amber-950">
                        1
                      </span>
                      <span className="text-[11.5px] font-medium text-amber-950">
                        Tria el curs (1r–6è), el tema i l’estratègia.
                      </span>
                    </div>
                    <div className="flex items-center gap-2.5 rounded-xl border border-orange-200/80 bg-orange-50/55 px-3 py-2">
                      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-orange-200 text-[11px] font-bold text-orange-950">
                        2
                      </span>
                      <span className="text-[11.5px] font-medium text-orange-950">
                        Prem <strong>Crear problema</strong>.
                      </span>
                    </div>
                    <div className="flex items-center gap-2.5 rounded-xl border border-teal-200/80 bg-teal-50/55 px-3 py-2">
                      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-teal-200 text-[11px] font-bold text-teal-950">
                        3
                      </span>
                      <span className="text-[11.5px] font-medium text-teal-950">
                        Desa’l al Banc o descarrega el PDF A4!
                      </span>
                    </div>
                  </div>
                  <div className="pt-1">
                    <button
                      type="button"
                      onClick={onOpenBank}
                      className="flex w-full items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-[#DDD4C5] bg-[#FAF7F0] px-3 py-2 text-xs font-semibold text-stone-700 transition-colors hover:bg-white hover:text-[#1F2429]"
                    >
                      <BookOpen className="h-3.5 w-3.5 text-teal-700" />
                      <span>O tria un repte fet del Banc</span>
                    </button>
                  </div>
                </section>
              )}
            </div>
          ) : (
            /* PAS 2: FITXA A4 I IMPRESSIÓ (Warm notebook aesthetic + Mode Essencial progressive disclosure) */
            <div className="space-y-4 rounded-3xl border border-[#E7E0D3] bg-[#FFFDF9] p-4 sm:p-5 shadow-[0_4px_18px_-6px_rgba(42,33,24,0.08)]">
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-amber-200/85 bg-amber-50/65 px-3.5 py-3 text-xs">
                <div className="min-w-0">
                  <h2 className="font-display text-sm font-bold text-[#1F2429]">
                    Maquetació de la fitxa A4
                  </h2>
                  <p className="mt-0.5 truncate text-[11.5px] text-stone-600">
                    {challenge
                      ? `${challenge.title} · ${challenge.level}`
                      : batchChallenges.length > 0
                        ? `Selecció de ${batchChallenges.length} reptes`
                        : 'Tria plantilla, lletra i descarrega el PDF.'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onChangeActiveTab('challenge')}
                  className="shrink-0 whitespace-nowrap rounded-xl border border-amber-300/80 bg-white px-2.5 py-1.5 text-xs font-semibold text-stone-800 transition-colors hover:bg-amber-50"
                >
                  ← Tornar al repte
                </button>
              </div>

              {/* ESSENTIAL BLOCK 1: 1-Click A4 Worksheet Presets */}
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display text-xs font-bold text-[#1F2429]">
                    1. Plantilles ràpides (1 clic)
                  </span>
                  <span className="text-[10.5px] text-stone-500">
                    Configura la fitxa de cop
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {(
                    [
                      {
                        id: 'clean-exam',
                        label: 'Fitxa neta / Examen',
                        sub: 'Enunciat + esquema + càlcul',
                        dot: 'bg-sky-500',
                        hover: 'hover:border-sky-400 hover:bg-sky-50/45',
                      },
                      {
                        id: 'guided-polya',
                        label: 'Fitxa guiada (Pólya)',
                        sub: 'Passos, pista i autoavaluació',
                        dot: 'bg-teal-500',
                        hover: 'hover:border-teal-400 hover:bg-teal-50/45',
                      },
                      {
                        id: 'station-corner',
                        label: 'Racó autònom',
                        sub: 'Cartell + targetes bastida',
                        dot: 'bg-orange-500',
                        hover: 'hover:border-orange-400 hover:bg-orange-50/45',
                      },
                      {
                        id: 'early-primary',
                        label: 'Cicle Inicial (1r–2n)',
                        sub: 'Lletra de pal gran i obert',
                        dot: 'bg-amber-500',
                        hover: 'hover:border-amber-400 hover:bg-amber-50/50',
                      },
                    ] as const
                  ).map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => applyWorksheetPreset(preset.id)}
                      className={`rounded-2xl border border-[#E2D9C8] bg-[#FAF7F0]/70 p-3 text-left transition-all ${preset.hover}`}
                    >
                      <div className="flex items-center gap-1.5">
                        <span className={`h-2 w-2 shrink-0 rounded-full ${preset.dot}`} />
                        <span className="font-display text-xs font-bold text-[#1F2429]">
                          {preset.label}
                        </span>
                      </div>
                      <div className="mt-1 text-[10.5px] leading-snug text-stone-600">
                        {preset.sub}
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* ESSENTIAL BLOCK 2: Typography & Paper Grid */}
              {(() => {
                const previewLevel =
                  effectivePreviewScope === 'dossier' && selectedDossierChallenges[0]
                    ? selectedDossierChallenges[0].level
                    : effectivePreviewScope === 'batch' && batchChallenges[0]
                      ? batchChallenges[0].level
                      : challenge?.level ?? draftLevel;
                const resolvedTypo = getEffectiveWorksheetTypography(
                  previewLevel,
                  worksheetOptions.fontFamily ?? 'auto',
                  worksheetOptions.fontSize ?? 'auto',
                );
                return (
                  <div className="space-y-3 rounded-2xl border border-[#E7E0D3] bg-[#FAF6EE] p-3.5">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <span className="font-display text-xs font-bold text-[#1F2429]">
                        2. Lletra i pauta del full
                      </span>
                      <span className="text-[11px] font-semibold text-teal-800">
                        {resolvedTypo.familyLabel} · {resolvedTypo.sizeLabel}
                      </span>
                    </div>

                    <div>
                      <span className="block text-[11px] font-semibold text-stone-700">
                        Tipus de lletra
                      </span>
                      <div className="mt-1 grid grid-cols-2 gap-1 rounded-xl border border-[#E2D9C8] bg-white p-1">
                        {(
                          [
                            {id: 'impremta', label: 'Impremta', sampleClass: 'worksheet-font-impremta'},
                            {id: 'lligada', label: 'Lligada', sampleClass: 'worksheet-font-lligada'},
                            {id: 'pal', label: 'De pal', sampleClass: 'worksheet-font-pal'},
                            {id: 'auto', label: 'Auto (edat)', sampleClass: ''},
                          ] as {id: WorksheetFontFamily; label: string; sampleClass: string}[]
                        ).map((ff) => (
                          <button
                            key={ff.id}
                            type="button"
                            onClick={() =>
                              onChangeWorksheetOptions({...worksheetOptions, fontFamily: ff.id})
                            }
                            className={`whitespace-nowrap rounded-lg px-2 py-1.5 text-xs font-semibold transition-colors ${ff.sampleClass} ${
                              (worksheetOptions.fontFamily ?? 'auto') === ff.id
                                ? 'bg-teal-700 text-white shadow-2xs'
                                : 'text-stone-700 hover:bg-[#FAF7F0] hover:text-[#1F2429]'
                            }`}
                          >
                            {ff.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <span className="block text-[11px] font-semibold text-stone-700">
                        Mida de lletra
                      </span>
                      <div className="mt-1 grid grid-cols-4 gap-1 rounded-xl border border-[#E2D9C8] bg-white p-1">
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
                            className={`whitespace-nowrap rounded-lg px-1.5 py-1.5 text-[11.5px] font-semibold transition-colors ${
                              (worksheetOptions.fontSize ?? 'auto') === fs.id
                                ? 'bg-teal-700 text-white shadow-2xs'
                                : 'text-stone-700 hover:bg-[#FAF7F0] hover:text-[#1F2429]'
                            }`}
                          >
                            {fs.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <span className="block text-[11px] font-semibold text-stone-700">
                        Fons de l’espai de resolució
                      </span>
                      <div className="mt-1 grid grid-cols-3 gap-1 rounded-xl border border-[#E2D9C8] bg-white p-1">
                        {(
                          [
                            {id: 'square-grid', label: 'Quadrícula'},
                            {id: 'lined', label: 'Pautat'},
                            {id: 'blank', label: 'En blanc'},
                          ] as {id: GridStyle; label: string}[]
                        ).map((gs) => (
                          <button
                            key={gs.id}
                            type="button"
                            onClick={() =>
                              onChangeWorksheetOptions({...worksheetOptions, gridStyle: gs.id})
                            }
                            className={`whitespace-nowrap rounded-lg px-1.5 py-1.5 text-[11px] font-semibold transition-colors ${
                              worksheetOptions.gridStyle === gs.id
                                ? 'bg-teal-700 text-white shadow-2xs'
                                : 'text-stone-600 hover:bg-[#FAF7F0] hover:text-[#1F2429]'
                            }`}
                          >
                            {gs.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* ESSENTIAL BLOCK 3: Teacher Solution Key */}
              <div className="space-y-2 rounded-2xl border border-teal-200/80 bg-teal-50/40 p-3.5">
                <span className="block font-display text-xs font-bold text-teal-950">
                  3. Solucionari per al docent
                </span>
                <label className="flex cursor-pointer items-center justify-between rounded-xl border border-teal-200/75 bg-white px-3 py-2 text-xs text-stone-800 hover:bg-teal-50/40">
                  <span>Inclou solucionari al final del PDF</span>
                  <input
                    type="checkbox"
                    checked={Boolean(
                      worksheetOptions.includeTeacherSolution || worksheetOptions.teacherSolutionOnly,
                    )}
                    onChange={(e) =>
                      onChangeWorksheetOptions({
                        ...worksheetOptions,
                        includeTeacherSolution: e.target.checked,
                        teacherSolutionOnly: e.target.checked
                          ? worksheetOptions.teacherSolutionOnly
                          : false,
                      })
                    }
                    className="h-4 w-4 accent-teal-700"
                  />
                </label>
                <label className="flex cursor-pointer items-center justify-between gap-2 rounded-xl border border-orange-200/90 bg-orange-50/60 px-3 py-2 text-xs font-medium text-orange-950 hover:bg-orange-50">
                  <span>Imprimir només el document docent</span>
                  <input
                    type="checkbox"
                    checked={Boolean(worksheetOptions.teacherSolutionOnly)}
                    onChange={(e) => {
                      const checked = e.target.checked;
                      onChangeWorksheetOptions({
                        ...worksheetOptions,
                        teacherSolutionOnly: checked,
                        includeTeacherSolution: checked
                          ? true
                          : worksheetOptions.includeTeacherSolution,
                      });
                    }}
                    className="h-4 w-4 shrink-0 accent-orange-600"
                  />
                </label>
              </div>

              {/* PROGRESSIVE DISCLOSURE FOLD 1: Capçalera, escola, logo i perfil del centre */}
              <div className="rounded-2xl border border-[#E7E0D3] bg-[#FAF7F0]/70 overflow-hidden">
                <button
                  type="button"
                  onClick={() => setShowHeaderStyleDrawer((v) => !v)}
                  aria-expanded={advancedMode || showHeaderStyleDrawer}
                  className="flex w-full items-center justify-between gap-2 px-3.5 py-2.5 text-left transition-colors hover:bg-[#F3EDE2]/70"
                >
                  <div className="min-w-0">
                    <div className="font-display text-xs font-bold text-[#1F2429]">
                      Capçalera, dades de l’escola i logo
                    </div>
                    <p className="truncate text-[10.5px] text-stone-500">
                      {worksheetOptions.schoolName?.trim()
                        ? `${worksheetOptions.schoolName}${worksheetOptions.schoolLogoDataUrl ? ' · amb logo' : ''}`
                        : 'Nom del centre, logo, data, instruccions i perfil .json'}
                    </p>
                  </div>
                  {!advancedMode && (
                    <span className="inline-flex shrink-0 items-center gap-1 text-[11px] font-semibold text-stone-600">
                      <span>{showHeaderStyleDrawer ? 'Plegar' : 'Obrir'}</span>
                      {showHeaderStyleDrawer ? (
                        <ChevronUp className="h-3.5 w-3.5 text-stone-400" />
                      ) : (
                        <ChevronDown className="h-3.5 w-3.5 text-stone-400" />
                      )}
                    </span>
                  )}
                </button>

                {(advancedMode || showHeaderStyleDrawer) && (
                  <div className="space-y-3 border-t border-[#E7E0D3] bg-white p-3.5">
                    <label className="block text-[11px] font-semibold text-stone-700">
                      Text de capçalera de la fitxa
                      <input
                        type="text"
                        value={worksheetOptions.eventLabel}
                        onChange={(e) =>
                          onChangeWorksheetOptions({
                            ...worksheetOptions,
                            eventLabel: e.target.value,
                          })
                        }
                        className="mt-1 w-full rounded-xl border border-[#DDD4C5] bg-white px-3 py-2 text-xs text-[#1F2429] focus:border-teal-600 focus:outline-none"
                      />
                    </label>

                    {/* School Logo Uploader */}
                    <div className="rounded-xl border border-[#E7E0D3] bg-[#FAF7F0]/60 p-3 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-semibold text-stone-800">
                          Logo de l’escola a la capçalera
                        </span>
                        {worksheetOptions.schoolLogoDataUrl && (
                          <button
                            type="button"
                            onClick={() =>
                              onChangeWorksheetOptions({
                                ...worksheetOptions,
                                schoolLogoDataUrl: '',
                              })
                            }
                            className="text-[11px] font-medium text-stone-500 hover:text-orange-700 hover:underline"
                          >
                            Treure logo
                          </button>
                        )}
                      </div>
                      <div className="flex items-center justify-between gap-3">
                        {worksheetOptions.schoolLogoDataUrl ? (
                          <div className="flex items-center gap-2.5 min-w-0">
                            <img
                              src={worksheetOptions.schoolLogoDataUrl}
                              alt="Previsualització del logo de l’escola"
                              className="h-10 max-w-[96px] rounded border border-[#E2D9C8] bg-white p-1 object-contain"
                            />
                            <span className="truncate text-[11px] text-stone-600">
                              Visible a les fitxes i al PDF
                            </span>
                          </div>
                        ) : (
                          <span className="text-[11px] text-stone-500">
                            PNG, JPG, WebP o SVG
                          </span>
                        )}
                        <label className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl border border-teal-200 bg-teal-50/75 px-2.5 py-1.5 text-[11px] font-semibold text-teal-900 transition-colors hover:bg-teal-100/75">
                          <ImagePlus className="h-3.5 w-3.5 shrink-0 text-teal-700" />
                          <span>{worksheetOptions.schoolLogoDataUrl ? 'Canviar' : 'Afegir logo'}</span>
                          <input
                            type="file"
                            accept="image/png,image/jpeg,image/webp,image/svg+xml"
                            className="sr-only"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              e.target.value = '';
                              if (!file) return;
                              const reader = new FileReader();
                              reader.onload = () => {
                                const rawUrl = typeof reader.result === 'string' ? reader.result : '';
                                if (!rawUrl) return;
                                const img = new Image();
                                img.onload = () => {
                                  try {
                                    const maxW = 360;
                                    const maxH = 160;
                                    const ratio = Math.min(1, maxW / img.width, maxH / img.height);
                                    const w = Math.max(1, Math.round(img.width * ratio));
                                    const h = Math.max(1, Math.round(img.height * ratio));
                                    const canvas = document.createElement('canvas');
                                    canvas.width = w;
                                    canvas.height = h;
                                    const ctx = canvas.getContext('2d');
                                    if (ctx) {
                                      ctx.drawImage(img, 0, 0, w, h);
                                      const optimized = canvas.toDataURL('image/png');
                                      onChangeWorksheetOptions({
                                        ...worksheetOptions,
                                        schoolLogoDataUrl: optimized,
                                      });
                                      return;
                                    }
                                  } catch {
                                    // Fallback to original data URL below
                                  }
                                  onChangeWorksheetOptions({
                                    ...worksheetOptions,
                                    schoolLogoDataUrl: rawUrl,
                                  });
                                };
                                img.onerror = () => {
                                  onChangeWorksheetOptions({
                                    ...worksheetOptions,
                                    schoolLogoDataUrl: rawUrl,
                                  });
                                };
                                img.src = rawUrl;
                              };
                              reader.readAsDataURL(file);
                            }}
                          />
                        </label>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-12">
                      <label className="sm:col-span-7 block text-[11px] font-medium text-stone-700">
                        Nom de l’escola o centre
                        <input
                          type="text"
                          value={worksheetOptions.schoolName ?? ''}
                          onChange={(e) =>
                            onChangeWorksheetOptions({
                              ...worksheetOptions,
                              schoolName: e.target.value,
                            })
                          }
                          placeholder="Ex: Escola Els Til·lers"
                          className="mt-1 w-full rounded-xl border border-[#DDD4C5] bg-white px-2.5 py-1.5 text-xs text-[#1F2429] placeholder:text-stone-400 focus:border-teal-600 focus:outline-none"
                        />
                      </label>

                      <label className="sm:col-span-5 block text-[11px] font-medium text-stone-700">
                        <span className="flex items-center justify-between gap-1">
                          <span>Data</span>
                          <button
                            type="button"
                            onClick={() =>
                              onChangeWorksheetOptions({
                                ...worksheetOptions,
                                activityDate: new Date().toLocaleDateString('ca-ES'),
                              })
                            }
                            className="font-semibold text-teal-800 hover:underline whitespace-nowrap"
                          >
                            Avui
                          </button>
                        </span>
                        <input
                          type="text"
                          value={worksheetOptions.activityDate ?? ''}
                          onChange={(e) =>
                            onChangeWorksheetOptions({
                              ...worksheetOptions,
                              activityDate: e.target.value,
                            })
                          }
                          placeholder="Ex: 24/11/2026"
                          className="mt-1 w-full rounded-xl border border-[#DDD4C5] bg-white px-2.5 py-1.5 text-xs text-[#1F2429] placeholder:text-stone-400 focus:border-teal-600 focus:outline-none"
                        />
                      </label>
                    </div>

                    <label className="block text-[11px] font-medium text-stone-700">
                      Instruccions per a l’alumnat
                      <textarea
                        rows={2}
                        value={worksheetOptions.studentInstructions ?? ''}
                        onChange={(e) =>
                          onChangeWorksheetOptions({
                            ...worksheetOptions,
                            studentInstructions: e.target.value,
                          })
                        }
                        placeholder="Ex: Treballeu en parelles i expliqueu tots els passos."
                        className="mt-1 w-full rounded-xl border border-[#DDD4C5] bg-white px-2.5 py-1.5 text-xs leading-snug text-[#1F2429] placeholder:text-stone-400 focus:border-teal-600 focus:outline-none"
                      />
                    </label>

                    <div className="space-y-1.5 border-t border-[#EFE8DC] pt-2.5">
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span className="font-semibold text-stone-700">
                          Introducció conceptual (opcional)
                        </span>
                        {(worksheetOptions.conceptIntroTitle || worksheetOptions.conceptIntroText) && (
                          <button
                            type="button"
                            onClick={() =>
                              onChangeWorksheetOptions({
                                ...worksheetOptions,
                                conceptIntroTitle: '',
                                conceptIntroText: '',
                              })
                            }
                            className="font-medium text-stone-500 hover:text-orange-700 hover:underline whitespace-nowrap"
                          >
                            Treure
                          </button>
                        )}
                      </div>
                      <input
                        type="text"
                        value={worksheetOptions.conceptIntroTitle ?? ''}
                        onChange={(e) =>
                          onChangeWorksheetOptions({
                            ...worksheetOptions,
                            conceptIntroTitle: e.target.value,
                          })
                        }
                        placeholder="Títol introductori..."
                        className="w-full rounded-xl border border-[#DDD4C5] bg-white px-2.5 py-1.5 text-xs text-[#1F2429] placeholder:text-stone-400 focus:border-teal-600 focus:outline-none"
                      />
                      <textarea
                        rows={2}
                        value={worksheetOptions.conceptIntroText ?? ''}
                        onChange={(e) =>
                          onChangeWorksheetOptions({
                            ...worksheetOptions,
                            conceptIntroText: e.target.value,
                          })
                        }
                        placeholder="Explicació breu per a l’alumnat..."
                        className="w-full rounded-xl border border-[#DDD4C5] bg-white px-2.5 py-1.5 text-xs leading-snug text-[#1F2429] placeholder:text-stone-400 focus:border-teal-600 focus:outline-none"
                      />
                    </div>

                    {/* Exportable / Importable School Profile (#10) */}
                    <div className="rounded-xl border border-[#E7E0D3] bg-[#FAF7F0]/70 p-3 space-y-2">
                      <span className="block text-[11px] font-semibold text-stone-800">
                        Perfil del centre (compartir amb el claustre)
                      </span>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            exportSchoolProfileJson(worksheetOptions);
                            showToast('Perfil del centre exportat (.json) llest per compartir amb el claustre.');
                          }}
                          className="inline-flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-[#DDD4C5] bg-white px-2.5 py-1.5 text-[11px] font-semibold text-stone-700 transition-colors hover:border-teal-400 hover:bg-teal-50/50"
                        >
                          <Download className="h-3.5 w-3.5 text-teal-700" />
                          <span>Exportar (.json)</span>
                        </button>
                        <label className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-teal-200 bg-teal-50/75 px-2.5 py-1.5 text-[11px] font-semibold text-teal-900 transition-colors hover:bg-teal-100/75">
                          <Upload className="h-3.5 w-3.5 text-teal-700" />
                          <span>Importar perfil</span>
                          <input
                            type="file"
                            accept=".json,application/json"
                            className="hidden"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              e.target.value = '';
                              if (!file) return;
                              const reader = new FileReader();
                              reader.onload = () => {
                                const res = parseSchoolProfileJson(
                                  String(reader.result ?? ''),
                                  worksheetOptions,
                                );
                                if (res) {
                                  onChangeWorksheetOptions(res.options);
                                  showToast(`Perfil del centre «${res.schoolName}» aplicat correctament!`);
                                } else {
                                  showToast('El fitxer seleccionat no és un perfil de centre vàlid.');
                                }
                              };
                              reader.readAsText(file);
                            }}
                          />
                        </label>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* PROGRESSIVE DISCLOSURE FOLD 2: Ajustos detallats, ajudes i targetes retallables */}
              {(() => {
                const activePreviewList: Challenge[] =
                  effectivePreviewScope === 'dossier'
                    ? selectedDossierChallenges
                    : effectivePreviewScope === 'batch'
                      ? batchChallenges
                      : challenge
                        ? [challenge]
                        : [];
                const previewLevels =
                  activePreviewList.length > 0
                    ? activePreviewList.map((c) => c.level)
                    : [draftLevel];
                const ciActiveCount = previewLevels.filter((lvl) =>
                  isEarlyPrimaryCleanModeActive(lvl, worksheetOptions),
                ).length;
                const allInCiCleanMode =
                  previewLevels.length > 0 && ciActiveCount === previewLevels.length;
                const someInCiCleanMode = ciActiveCount > 0;
                const earlyMode: EarlyPrimaryMode = worksheetOptions.earlyPrimaryMode ?? 'auto';

                const scaffoldingEffective = isScaffoldingCardsEffective(
                  activePreviewList.length > 0
                    ? activePreviewList
                    : [
                        {
                          level: draftLevel,
                          id: 'preview-placeholder',
                          code: 'REPTE 01',
                          title: '',
                          strategyId: activeStrategyId,
                          secondaryStrategyIds: [],
                          topicId: activeTopicId,
                          statement: '',
                          hint: '',
                          startingQuestions: [],
                          solutionSteps: [],
                          finalAnswer: '',
                          diagram: {type: 'none'},
                          qualityChecks: {
                            clearQuestion: true,
                            allDataPresent: true,
                            invitesThinking: true,
                            verifiable: true,
                          },
                          updatedAt: '',
                        },
                      ],
                  worksheetOptions,
                );
                const scaffoldingPagesCount =
                  activePreviewList.length > 0
                    ? countScaffoldingPages(activePreviewList, worksheetOptions)
                    : scaffoldingEffective &&
                        (worksheetOptions.scaffoldingCardHints !== false ||
                          worksheetOptions.scaffoldingCardLowHigh !== false)
                      ? 1
                      : 0;

                const coreStudentToggles = [
                  {key: 'showHeaderFields', label: 'Camps de Nom / Centre / Curs'},
                  {key: 'easyReadingHighlight', label: 'Mode Lectura Fàcil (ressaltar dades i pregunta)'},
                  {key: 'showDiagram', label: 'Esquema o diagrama visual'},
                  {key: 'showManipulatives', label: 'Materials manipulatius suggerits (només a la fitxa)'},
                ] as const;

                const scaffoldedInlineToggles = [
                  {key: 'showDifficultyBadge', label: 'Mostrar nivell de dificultat (1–5)'},
                  {key: 'showHint', label: '1a pista d’estratègia (dins la fitxa)'},
                  {key: 'showHintLevel2', label: '2a pista quasi resolutiva (dins la fitxa)'},
                  {key: 'showGuidingQuestions', label: 'Preguntes «Per començar» i Porta baixa'},
                  {key: 'showPolyaSteps', label: 'Passos guiats (Comprenem, Planifiquem...)'},
                  {key: 'showHighCeiling', label: 'Sostre alt («Vols anar més enllà? / I si...?»)'},
                  {key: 'showMetacognition', label: 'Autoavaluació metacognitiva i «Una altra manera»'},
                ] as const;

                return (
                  <div className="rounded-2xl border border-[#E7E0D3] bg-[#FAF7F0]/70 overflow-hidden">
                    <button
                      type="button"
                      onClick={() => setShowWorksheetDetailsDrawer((v) => !v)}
                      aria-expanded={advancedMode || showWorksheetDetailsDrawer}
                      className="flex w-full items-center justify-between gap-2 px-3.5 py-2.5 text-left transition-colors hover:bg-[#F3EDE2]/70"
                    >
                      <div className="min-w-0">
                        <div className="font-display text-xs font-bold text-[#1F2429]">
                          Personalitzar blocs i ajudes de la fitxa
                        </div>
                        <p className="truncate text-[10.5px] text-stone-500">
                          Pistes, esquema, Pólya, targetes retallables i guia docent
                        </p>
                      </div>
                      {!advancedMode && (
                        <span className="inline-flex shrink-0 items-center gap-1 text-[11px] font-semibold text-stone-600">
                          <span>{showWorksheetDetailsDrawer ? 'Plegar' : 'Obrir'}</span>
                          {showWorksheetDetailsDrawer ? (
                            <ChevronUp className="h-3.5 w-3.5 text-stone-400" />
                          ) : (
                            <ChevronDown className="h-3.5 w-3.5 text-stone-400" />
                          )}
                        </span>
                      )}
                    </button>

                    {(advancedMode || showWorksheetDetailsDrawer) && (
                      <div className="space-y-3.5 border-t border-[#E7E0D3] bg-white p-3.5">
                        <div>
                          <span className="block text-[11px] font-semibold text-stone-700">
                            Estil visual de la fitxa
                          </span>
                          <div className="mt-1 grid grid-cols-3 gap-1 rounded-xl bg-[#F3EDE2] p-1">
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
                                className={`whitespace-nowrap rounded-lg px-1.5 py-1.5 text-[11px] font-semibold transition-colors ${
                                  (worksheetOptions.visualStyle ?? 'graphic-icons') === vs.id
                                    ? 'bg-white text-teal-900 shadow-2xs'
                                    : 'text-stone-600 hover:text-[#1F2429]'
                                }`}
                              >
                                {vs.label}
                              </button>
                            ))}
                          </div>
                        </div>

                        {/* Mode Cicle Inicial */}
                        <div className="space-y-2 rounded-xl border border-amber-200/80 bg-amber-50/40 p-3">
                          <div className="flex flex-wrap items-baseline justify-between gap-2">
                            <span className="text-xs font-semibold text-amber-950">
                              Mode Cicle Inicial (gran espai obert)
                            </span>
                            <span className="text-[10.5px] font-semibold text-amber-800">
                              {allInCiCleanMode
                                ? 'Actiu a la fitxa'
                                : someInCiCleanMode
                                  ? `Actiu en ${ciActiveCount}/${previewLevels.length} reptes`
                                  : 'Fitxa estàndard'}
                            </span>
                          </div>
                          <div className="grid grid-cols-3 gap-1 rounded-xl border border-amber-200/60 bg-white p-1">
                            {(
                              [
                                {id: 'auto', label: 'Auto (1r–2n)'},
                                {id: 'on', label: 'Actiu'},
                                {id: 'off', label: 'Desactivat'},
                              ] as {id: EarlyPrimaryMode; label: string}[]
                            ).map((opt) => (
                              <button
                                key={opt.id}
                                type="button"
                                onClick={() =>
                                  onChangeWorksheetOptions({
                                    ...worksheetOptions,
                                    earlyPrimaryMode: opt.id,
                                  })
                                }
                                className={`whitespace-nowrap rounded-lg px-2 py-1.5 text-[11px] font-semibold transition-colors ${
                                  earlyMode === opt.id
                                    ? 'bg-amber-500 text-white shadow-2xs'
                                    : 'text-stone-700 hover:bg-amber-50 hover:text-amber-950'
                                }`}
                              >
                                {opt.label}
                              </button>
                            ))}
                          </div>
                        </div>

                        <div className="space-y-1.5">
                          <span className="block text-[11px] font-bold text-[#1F2429]">
                            Blocs de la fitxa de l’alumnat
                          </span>
                          {coreStudentToggles.map((toggle) => (
                            <label
                              key={toggle.key}
                              className="flex cursor-pointer items-center justify-between rounded-xl border border-[#E7E0D3] px-3 py-2 text-xs text-stone-700 hover:bg-[#FAF7F0]"
                            >
                              <span>{toggle.label}</span>
                              <input
                                type="checkbox"
                                checked={Boolean(worksheetOptions[toggle.key])}
                                onChange={(e) =>
                                  onChangeWorksheetOptions({
                                    ...worksheetOptions,
                                    [toggle.key]: e.target.checked,
                                  })
                                }
                                className="h-4 w-4 accent-teal-700"
                              />
                            </label>
                          ))}

                          {allInCiCleanMode && (
                            <div className="rounded-xl border border-[#E7E0D3] bg-[#FAF7F0] px-3 py-2 text-[10.5px] leading-snug text-stone-600">
                              Les ajudes següents s’amaguen automàticament en{' '}
                              <strong className="font-semibold text-stone-800">Mode Cicle Inicial</strong>{' '}
                              per donar més espai de dibuix.
                            </div>
                          )}

                          <div className={allInCiCleanMode ? 'space-y-1.5 opacity-60' : 'space-y-1.5'}>
                            {scaffoldedInlineToggles.map((toggle) => (
                              <label
                                key={toggle.key}
                                className="flex cursor-pointer items-center justify-between rounded-xl border border-[#E7E0D3] px-3 py-2 text-xs text-stone-700 hover:bg-[#FAF7F0]"
                              >
                                <span>{toggle.label}</span>
                                <input
                                  type="checkbox"
                                  checked={
                                    toggle.key === 'showDifficultyBadge'
                                      ? worksheetOptions[toggle.key] !== false
                                      : Boolean(worksheetOptions[toggle.key])
                                  }
                                  onChange={(e) =>
                                    onChangeWorksheetOptions({
                                      ...worksheetOptions,
                                      [toggle.key]: e.target.checked,
                                    })
                                  }
                                  className="h-4 w-4 accent-teal-700"
                                />
                              </label>
                            ))}
                          </div>
                        </div>

                        {/* Annex Cut-Out Scaffolding Cards (A4 2x2) */}
                        <div className="space-y-2 rounded-xl border border-amber-200/85 bg-amber-50/35 p-3">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-950">
                                <Scissors className="h-3.5 w-3.5 shrink-0 text-amber-700" />
                                <span>Targetes annexes retallables (2×2)</span>
                              </span>
                              <p className="mt-0.5 text-[10.5px] leading-snug text-amber-950/75">
                                Full A4 amb 4 targetes de pistes per repartir només a qui ho necessiti.
                              </p>
                            </div>
                            {scaffoldingEffective && scaffoldingPagesCount > 0 && (
                              <span className="shrink-0 font-mono text-[10.5px] font-semibold text-amber-900 tabular-nums">
                                +{scaffoldingPagesCount} A4
                              </span>
                            )}
                          </div>

                          <label className="flex cursor-pointer items-center justify-between rounded-xl border border-amber-200/75 bg-white px-3 py-2 text-xs font-medium text-stone-800 hover:bg-amber-50/40">
                            <span>
                              Inclou full A4 retallable (2×2)
                              {(worksheetOptions.includeScaffoldingCards ?? 'auto') === 'auto' &&
                                someInCiCleanMode && (
                                  <span className="ml-1.5 text-[10.5px] font-normal text-amber-800">
                                    · Auto 1r–2n
                                  </span>
                                )}
                            </span>
                            <input
                              type="checkbox"
                              checked={scaffoldingEffective}
                              onChange={(e) =>
                                onChangeWorksheetOptions({
                                  ...worksheetOptions,
                                  includeScaffoldingCards: e.target.checked ? 'on' : 'off',
                                })
                              }
                              className="h-4 w-4 accent-amber-700"
                            />
                          </label>

                          {scaffoldingEffective && (
                            <div className="space-y-1.5 pl-1">
                              <label className="flex cursor-pointer items-center justify-between rounded-xl border border-amber-200/60 bg-white/90 px-3 py-1.5 text-xs text-stone-700 hover:bg-amber-50/40">
                                <span>Targetes de pistes esglaonades (Pista 1 i Pista 2)</span>
                                <input
                                  type="checkbox"
                                  checked={worksheetOptions.scaffoldingCardHints !== false}
                                  onChange={(e) =>
                                    onChangeWorksheetOptions({
                                      ...worksheetOptions,
                                      scaffoldingCardHints: e.target.checked,
                                    })
                                  }
                                  className="h-4 w-4 accent-amber-700"
                                />
                              </label>
                              <label className="flex cursor-pointer items-center justify-between rounded-xl border border-amber-200/60 bg-white/90 px-3 py-1.5 text-xs text-stone-700 hover:bg-amber-50/40">
                                <span>Targetes de Porta baixa i Sostre alt («I si...?»)</span>
                                <input
                                  type="checkbox"
                                  checked={worksheetOptions.scaffoldingCardLowHigh !== false}
                                  onChange={(e) =>
                                    onChangeWorksheetOptions({
                                      ...worksheetOptions,
                                      scaffoldingCardLowHigh: e.target.checked,
                                    })
                                  }
                                  className="h-4 w-4 accent-amber-700"
                                />
                              </label>
                            </div>
                          )}
                        </div>

                        {/* Extra Teacher Guide Toggle */}
                        <label className="flex cursor-pointer items-center justify-between rounded-xl border border-teal-200/80 bg-teal-50/35 px-3 py-2 text-xs text-stone-800 hover:bg-teal-50/60">
                          <span>Guia del docent (conversa i pautes en pàgina nova)</span>
                          <input
                            type="checkbox"
                            checked={worksheetOptions.includeTeacherConversationGuide !== false}
                            onChange={(e) => {
                              const checked = e.target.checked;
                              onChangeWorksheetOptions({
                                ...worksheetOptions,
                                includeTeacherSolution: checked ? true : worksheetOptions.includeTeacherSolution,
                                includeTeacherConversationGuide: checked,
                              });
                            }}
                            className="h-4 w-4 accent-teal-700"
                          />
                        </label>
                      </div>
                    )}
                  </div>
                );
              })()}

              {/* Step 2 Prominent Footer Export Actions */}
              <div className="space-y-2 border-t border-[#EFE8DC] pt-3">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={
                      isExportingPdf ||
                      (effectivePreviewScope === 'current' && !challenge) ||
                      (effectivePreviewScope === 'batch' && batchChallenges.length === 0) ||
                      (effectivePreviewScope === 'dossier' && selectedDossierChallenges.length === 0)
                    }
                    onClick={() => {
                      if (effectivePreviewScope === 'dossier' && activePreviewDossier) {
                        onDownloadPdfList(selectedDossierChallenges, activePreviewDossier.name);
                      } else if (effectivePreviewScope === 'batch') {
                        onDownloadPdfBatch();
                      } else {
                        onDownloadPdfCurrent();
                      }
                    }}
                    className="flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-2xl bg-orange-600 px-4 py-3 text-xs font-bold text-white shadow-xs transition-colors hover:bg-orange-700 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {isExportingPdf ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Download className="h-4 w-4" />
                    )}
                    <span>
                      {isExportingPdf
                        ? 'Generant PDF...'
                        : worksheetOptions.teacherSolutionOnly
                          ? 'Descarregar PDF Solucionari'
                          : 'Descarregar PDF A4'}
                    </span>
                  </button>

                  <button
                    type="button"
                    disabled={
                      (effectivePreviewScope === 'current' && !challenge) ||
                      (effectivePreviewScope === 'batch' && batchChallenges.length === 0) ||
                      (effectivePreviewScope === 'dossier' && selectedDossierChallenges.length === 0)
                    }
                    onClick={() => {
                      if (effectivePreviewScope === 'dossier' && activePreviewDossier) {
                        downloadChallengesAsWord(
                          selectedDossierChallenges,
                          worksheetOptions,
                          activePreviewDossier.name,
                        );
                      } else if (effectivePreviewScope === 'batch') {
                        downloadChallengesAsWord(batchChallenges, worksheetOptions, 'seleccio');
                      } else if (challenge) {
                        downloadChallengesAsWord([challenge], worksheetOptions, challenge.title);
                      }
                      showToast('Document editable descarregat en format Word (.doc).');
                    }}
                    className="inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-2xl border border-[#DDD4C5] bg-white px-3.5 py-3 text-xs font-semibold text-stone-800 transition-colors hover:bg-[#FAF7F0] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <FileText className="h-3.5 w-3.5 text-teal-700" />
                    <span>Word (.doc)</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {saveFeedback && (
            <div className="rounded-2xl border border-teal-200 bg-teal-50 px-3.5 py-2.5 text-xs font-semibold text-teal-900">
              {saveFeedback}
            </div>
          )}
        </aside>
      </div>

      {/* Keyboard Shortcuts Cheat-Sheet Modal */}
      {showShortcutsModal && (
        <div
          className="no-print fixed inset-0 z-50 flex items-center justify-center bg-stone-950/45 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-label="Dreceres de teclat"
          onClick={() => setShowShortcutsModal(false)}
        >
          <div
            className="w-full max-w-md rounded-3xl border border-[#E7E0D3] bg-[#FFFDF9] p-5 shadow-xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-base font-bold text-[#1F2429]">
                  Dreceres de teclat
                </h2>
                <p className="text-xs text-stone-500">
                  Treballa més ràpid al Taller i a la Pissarra (PDI).
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowShortcutsModal(false)}
                className="rounded-xl border border-[#DDD4C5] bg-white px-2.5 py-1 text-xs font-medium text-stone-600 hover:bg-[#FAF7F0]"
              >
                Esc
              </button>
            </div>

            <div className="space-y-2 text-xs">
              <div className="font-semibold text-teal-800">Al Taller</div>
              <div className="divide-y divide-[#EFE8DC] rounded-2xl border border-[#E7E0D3] bg-[#FAF7F0]/70">
                {[
                  {keys: ['G'], desc: 'Generar un problema nou'},
                  {keys: ['Alt', '←'], desc: 'Anar al problema anterior de l’historial'},
                  {keys: ['Alt', '→'], desc: 'Avançar al problema següent de l’historial'},
                  {keys: ['Ctrl / ⌘', 'S'], desc: 'Desar o actualitzar el repte al Banc'},
                  {keys: ['?'], desc: 'Obrir o tancar aquesta guia de dreceres'},
                ].map((row) => (
                  <div key={row.desc} className="flex items-center justify-between gap-3 px-3 py-2">
                    <span className="text-stone-700">{row.desc}</span>
                    <span className="inline-flex shrink-0 items-center gap-1">
                      {row.keys.map((k) => (
                        <kbd
                          key={k}
                          className="rounded-md border border-[#DDD4C5] bg-white px-1.5 py-0.5 font-mono text-[10.5px] font-semibold text-stone-700 shadow-2xs"
                        >
                          {k}
                        </kbd>
                      ))}
                    </span>
                  </div>
                ))}
              </div>

              <div className="pt-2 font-semibold text-teal-800">A la Pissarra (PDI)</div>
              <div className="divide-y divide-[#EFE8DC] rounded-2xl border border-[#E7E0D3] bg-[#FAF7F0]/70">
                {[
                  {keys: ['←', '→'], desc: 'Canviar fase de Notice & Wonder'},
                  {keys: ['P'], desc: 'Mostrar o amagar la pista'},
                  {keys: ['S'], desc: 'Mostrar o amagar la solució'},
                  {keys: ['F'], desc: 'Pantalla completa PDI'},
                  {keys: ['T'], desc: 'Iniciar o pausar el temporitzador'},
                ].map((row) => (
                  <div key={row.desc} className="flex items-center justify-between gap-3 px-3 py-2">
                    <span className="text-stone-700">{row.desc}</span>
                    <span className="inline-flex shrink-0 items-center gap-1">
                      {row.keys.map((k) => (
                        <kbd
                          key={k}
                          className="rounded-md border border-[#DDD4C5] bg-white px-1.5 py-0.5 font-mono text-[10.5px] font-semibold text-stone-700 shadow-2xs"
                        >
                          {k}
                        </kbd>
                      ))}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
