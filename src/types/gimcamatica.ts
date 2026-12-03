export type StrategyId = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12;

export type CurriculumProcessId = 'resolucio' | 'representacio' | 'connexions' | 'raonament';

export type PrimaryCycle = 'CI' | 'CM' | 'CS';

export type GradeLevel =
  | '1r Primària'
  | '2n Primària'
  | '3r Primària'
  | '4t Primària'
  | '5è Primària'
  | '6è Primària';

export type StrategyPriority = 'prioritaria' | 'recomanada' | 'exploratoria';

export type DifficultyLevel = 1 | 2 | 3 | 4 | 5;

export type MathTopicId =
  | 'sumes-restes'
  | 'mult-div'
  | 'operacions-enters'
  | 'fraccions-percentatges'
  | 'multiples-divisors'
  | 'potencies-arrels'
  | 'geometria-arees'
  | 'mesura-proporcionalitat'
  | 'coordenades-grafics'
  | 'patrons-algebra'
  | 'logica-combinatoria';

export interface CycleInfo {
  id: PrimaryCycle;
  name: string;
  shortName: string;
  ageRange: string;
  grades: GradeLevel[];
  pedagogicalFocus: string;
  priorityStrategies: StrategyId[];
  recommendedStrategies: StrategyId[];
}

export interface GradeInfo {
  level: GradeLevel;
  shortLabel: string;
  cycle: PrimaryCycle;
  ageRange: string;
  numberRange: string;
  readingNote: string;
  priorityStrategies: StrategyId[];
  defaultManipulatives: string[];
}

export interface InterestThemeInfo {
  id: string;
  label: string;
  cycles: PrimaryCycle[];
  category: 'interes-2026' | 'quotidia';
  promptDescription: string;
}

export interface PedagogicalSource {
  id: string;
  organization: string;
  title: string;
  url: string;
  category: string;
  summary: string;
  appContribution: string;
}

export interface CurriculumProcessInfo {
  id: CurriculumProcessId;
  code: string;
  name: string;
  shortName: string;
  curriculumRef: string;
  subtitle: string;
  strategyIds: StrategyId[];
}

export interface StrategyInfo {
  id: StrategyId;
  name: string;
  verb: string;
  processId: CurriculumProcessId;
  tagline: string;
  whatIDo: string;
  whenHelpful: string;
  keyQuestion: string;
  helpingQuestions: string[];
  shortExample: string;
  cyclePriority: Record<PrimaryCycle, StrategyPriority>;
  cycleExamples: Record<PrimaryCycle, string>;
}

export interface StrategyConfusion {
  pairTitle: string;
  explanation: string;
}

export interface MathTopicInfo {
  id: MathTopicId;
  name: string;
  shortName: string;
  cycleFocus: string;
  cycles: PrimaryCycle[];
  defaultLevel: GradeLevel;
  description: string;
  curriculumKeywords: string[];
  suggestedStrategies: StrategyId[];
}

export interface TeacherConversationGuide {
  expectedApproaches: string[];
  commonErrors: string[];
  unblockingQuestions: string[];
  convincingPrompt: string;
}

export type DiagramConfig =
  | { type: 'none' }
  | {
      type: 'bars';
      title: string;
      items: { label: string; value: number; unit: string }[];
    }
  | {
      type: 'grid-coords';
      startX: number;
      startY: number;
      dx: number;
      dy: number;
      caption: string;
    }
  | {
      type: 'l-shape';
      outerW: number;
      outerH: number;
      cutW: number;
      cutH: number;
      unit: string;
      label: string;
    }
  | {
      type: 'score-rules';
      title: string;
      rules: { label: string; points: string; summary: string }[];
      footer: string;
    }
  | {
      type: 'flow-inverse';
      startLabel: string;
      operationLabel: string;
      endLabel: string;
      caption: string;
    }
  | {
      type: 'color-items';
      title: string;
      colors: { name: string; hex: string }[];
      caption: string;
    }
  | {
      type: 'step-target';
      bigValue: string;
      subLabel: string;
      options: string[];
      caption: string;
    }
  | {
      type: 'led-frames';
      frames: number[];
      caption: string;
    }
  | {
      type: 'number-boxes';
      title: string;
      boxes: { label: string; value: string }[];
      caption: string;
    }
  | {
      type: 'number-line';
      title: string;
      min: number;
      max: number;
      step: number;
      markers: { value: number; label: string }[];
      caption: string;
    }
  | {
      type: 'double-entry-table';
      title: string;
      cornerLabel: string;
      colHeaders: string[];
      rowHeaders: string[];
      cells: string[][];
      caption: string;
    }
  | {
      type: 'polya-scheme';
      title: string;
      understand: string;
      plan: string;
      execute: string;
      verify: string;
      caption: string;
    }
  | {
      type: 'venn';
      title: string;
      leftLabel: string;
      rightLabel: string;
      leftOnly: string;
      both: string;
      rightOnly: string;
      outside?: string;
      caption: string;
    }
  | {
      type: 'tree-diagram';
      title: string;
      rootLabel: string;
      branches: {label: string; children: string[]}[];
      caption: string;
    }
  | {
      type: 'balance-scale';
      title: string;
      leftPan: string;
      rightPan: string;
      status: 'balanced' | 'left-heavier' | 'right-heavier';
      caption: string;
    }
  | {
      type: 'image';
      src: string;
      caption: string;
    };

export interface ChallengeQualityChecks {
  clearQuestion: boolean;
  allDataPresent: boolean;
  invitesThinking: boolean;
  verifiable: boolean;
}

export interface Challenge {
  id: string;
  code: string;
  title: string;
  strategyId: StrategyId;
  secondaryStrategyIds: StrategyId[];
  topicId: MathTopicId;
  level: GradeLevel;
  difficulty?: DifficultyLevel;
  statement: string;
  hint: string;
  hintLevel2?: string;
  startingQuestions: string[];
  solutionSteps: string[];
  finalAnswer: string;
  diagram: DiagramConfig;
  /** CESIRE / NRICH Low Threshold entry prompt */
  lowThresholdEntry?: string;
  /** CESIRE / NRICH High Ceiling "What if...?" extension */
  highCeilingExtension?: string;
  /** Concrete manipulatives suggested for CPA learning */
  manipulatives?: string[];
  /** NCTM Notice & Wonder numberless narrative (without question) */
  numberlessStatement?: string;
  /** Teacher conversation guide: diverse strategies, misconceptions, unblocking prompts */
  teacherGuide?: TeacherConversationGuide;
  qualityChecks: ChallengeQualityChecks;
  isOfficial?: boolean;
  isFavorite?: boolean;
  tags?: string[];
  feedback?: 'up' | 'down' | null;
  updatedAt: string;
}

export type WorksheetFormat = 'guided' | 'compact-pair' | 'station-poster';

export type GridStyle = 'square-grid' | 'lined' | 'blank';

export type WorksheetVisualStyle = 'minimalist' | 'graphic-icons' | 'expanded-writing';

export type WorksheetFontFamily = 'auto' | 'impremta' | 'lligada' | 'pal';

export type WorksheetFontSize = 'auto' | 'petit' | 'mitja' | 'gran';

export type EarlyPrimaryMode = 'auto' | 'on' | 'off';

export interface WorksheetOptions {
  format: WorksheetFormat;
  visualStyle?: WorksheetVisualStyle;
  fontFamily?: WorksheetFontFamily;
  fontSize?: WorksheetFontSize;
  earlyPrimaryMode?: EarlyPrimaryMode;
  includeScaffoldingCards?: 'auto' | 'on' | 'off';
  scaffoldingCardHints?: boolean;
  scaffoldingCardLowHigh?: boolean;
  showHeaderFields: boolean;
  showHint: boolean;
  showHintLevel2?: boolean;
  easyReadingHighlight?: boolean;
  showGuidingQuestions: boolean;
  showDiagram: boolean;
  showPolyaSteps: boolean;
  showDifficultyBadge?: boolean;
  showManipulatives?: boolean;
  showHighCeiling?: boolean;
  showMetacognition?: boolean;
  includeTeacherConversationGuide?: boolean;
  gridStyle: GridStyle;
  includeTeacherSolution: boolean;
  teacherSolutionOnly?: boolean;
  eventLabel: string;
  schoolName?: string;
  schoolLogoDataUrl?: string;
  activityDate?: string;
  studentInstructions?: string;
  conceptIntroTitle?: string;
  conceptIntroText?: string;
}

export interface SavedDossier {
  id: string;
  name: string;
  description?: string;
  challengeIds: string[];
  worksheetFormat?: WorksheetFormat;
  updatedAt: string;
}
