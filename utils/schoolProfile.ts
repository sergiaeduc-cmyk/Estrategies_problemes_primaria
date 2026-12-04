import type {WorksheetOptions} from '../types/gimcamatica';

export interface SchoolProfilePayload {
  kind: 'laboratori-problemes-school-profile';
  version: 1;
  exportedAt: string;
  schoolName: string;
  schoolLogoDataUrl?: string;
  eventLabel: string;
  visualStyle?: WorksheetOptions['visualStyle'];
  fontFamily?: WorksheetOptions['fontFamily'];
  fontSize?: WorksheetOptions['fontSize'];
  earlyPrimaryMode?: WorksheetOptions['earlyPrimaryMode'];
  gridStyle: WorksheetOptions['gridStyle'];
  format: WorksheetOptions['format'];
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
  includeTeacherSolution: boolean;
  includeTeacherConversationGuide?: boolean;
  includeScaffoldingCards?: WorksheetOptions['includeScaffoldingCards'];
  studentInstructions?: string;
}

export function exportSchoolProfileJson(options: WorksheetOptions): void {
  const payload: SchoolProfilePayload = {
    kind: 'laboratori-problemes-school-profile',
    version: 1,
    exportedAt: new Date().toISOString().slice(0, 10),
    schoolName: options.schoolName?.trim() || '',
    schoolLogoDataUrl: options.schoolLogoDataUrl || undefined,
    eventLabel: options.eventLabel || 'LABORATORI DE PROBLEMES · PRIMÀRIA',
    visualStyle: options.visualStyle,
    fontFamily: options.fontFamily,
    fontSize: options.fontSize,
    earlyPrimaryMode: options.earlyPrimaryMode,
    gridStyle: options.gridStyle,
    format: options.format,
    showHeaderFields: options.showHeaderFields,
    showHint: options.showHint,
    showHintLevel2: options.showHintLevel2,
    easyReadingHighlight: options.easyReadingHighlight,
    showGuidingQuestions: options.showGuidingQuestions,
    showDiagram: options.showDiagram,
    showPolyaSteps: options.showPolyaSteps,
    showDifficultyBadge: options.showDifficultyBadge,
    showManipulatives: options.showManipulatives,
    showHighCeiling: options.showHighCeiling,
    showMetacognition: options.showMetacognition,
    includeTeacherSolution: options.includeTeacherSolution,
    includeTeacherConversationGuide: options.includeTeacherConversationGuide,
    includeScaffoldingCards: options.includeScaffoldingCards,
    studentInstructions: options.studentInstructions,
  };

  const slug = (payload.schoolName || 'centre')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 32);

  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `perfil-centre-${slug || 'escola'}.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function parseSchoolProfileJson(
  rawText: string,
  currentOptions: WorksheetOptions,
): {options: WorksheetOptions; schoolName: string} | null {
  try {
    const parsed = JSON.parse(rawText) as Record<string, unknown>;
    if (!parsed || typeof parsed !== 'object') return null;
    // Allow both our explicit profile schema and partial WorksheetOptions JSON
    const isProfile =
      parsed.kind === 'laboratori-problemes-school-profile' ||
      typeof parsed.schoolName === 'string' ||
      typeof parsed.eventLabel === 'string';
    if (!isProfile) return null;

    const validFormat =
      parsed.format === 'guided' ||
      parsed.format === 'compact-pair' ||
      parsed.format === 'station-poster'
        ? parsed.format
        : currentOptions.format;

    const validGrid =
      parsed.gridStyle === 'square-grid' ||
      parsed.gridStyle === 'lined' ||
      parsed.gridStyle === 'blank'
        ? parsed.gridStyle
        : currentOptions.gridStyle;

    const next: WorksheetOptions = {
      ...currentOptions,
      schoolName:
        typeof parsed.schoolName === 'string'
          ? parsed.schoolName.trim().slice(0, 120)
          : currentOptions.schoolName,
      schoolLogoDataUrl:
        typeof parsed.schoolLogoDataUrl === 'string' &&
        (parsed.schoolLogoDataUrl === '' || parsed.schoolLogoDataUrl.startsWith('data:image/'))
          ? parsed.schoolLogoDataUrl
          : currentOptions.schoolLogoDataUrl,
      eventLabel:
        typeof parsed.eventLabel === 'string' && parsed.eventLabel.trim()
          ? parsed.eventLabel.trim().slice(0, 120)
          : currentOptions.eventLabel,
      format: validFormat,
      gridStyle: validGrid,
      visualStyle:
        parsed.visualStyle === 'minimalist' ||
        parsed.visualStyle === 'graphic-icons' ||
        parsed.visualStyle === 'expanded-writing'
          ? parsed.visualStyle
          : currentOptions.visualStyle,
      fontFamily:
        parsed.fontFamily === 'auto' ||
        parsed.fontFamily === 'impremta' ||
        parsed.fontFamily === 'lligada' ||
        parsed.fontFamily === 'pal'
          ? parsed.fontFamily
          : currentOptions.fontFamily,
      fontSize:
        parsed.fontSize === 'auto' ||
        parsed.fontSize === 'petit' ||
        parsed.fontSize === 'mitja' ||
        parsed.fontSize === 'gran'
          ? parsed.fontSize
          : currentOptions.fontSize,
      earlyPrimaryMode:
        parsed.earlyPrimaryMode === 'auto' ||
        parsed.earlyPrimaryMode === 'on' ||
        parsed.earlyPrimaryMode === 'off'
          ? parsed.earlyPrimaryMode
          : currentOptions.earlyPrimaryMode,
      includeScaffoldingCards:
        parsed.includeScaffoldingCards === 'auto' ||
        parsed.includeScaffoldingCards === 'on' ||
        parsed.includeScaffoldingCards === 'off'
          ? parsed.includeScaffoldingCards
          : currentOptions.includeScaffoldingCards,
      showHeaderFields:
        typeof parsed.showHeaderFields === 'boolean'
          ? parsed.showHeaderFields
          : currentOptions.showHeaderFields,
      showHint:
        typeof parsed.showHint === 'boolean' ? parsed.showHint : currentOptions.showHint,
      showHintLevel2:
        typeof parsed.showHintLevel2 === 'boolean'
          ? parsed.showHintLevel2
          : currentOptions.showHintLevel2,
      easyReadingHighlight:
        typeof parsed.easyReadingHighlight === 'boolean'
          ? parsed.easyReadingHighlight
          : currentOptions.easyReadingHighlight,
      showGuidingQuestions:
        typeof parsed.showGuidingQuestions === 'boolean'
          ? parsed.showGuidingQuestions
          : currentOptions.showGuidingQuestions,
      showDiagram:
        typeof parsed.showDiagram === 'boolean'
          ? parsed.showDiagram
          : currentOptions.showDiagram,
      showPolyaSteps:
        typeof parsed.showPolyaSteps === 'boolean'
          ? parsed.showPolyaSteps
          : currentOptions.showPolyaSteps,
      showDifficultyBadge:
        typeof parsed.showDifficultyBadge === 'boolean'
          ? parsed.showDifficultyBadge
          : currentOptions.showDifficultyBadge,
      showManipulatives:
        typeof parsed.showManipulatives === 'boolean'
          ? parsed.showManipulatives
          : currentOptions.showManipulatives,
      showHighCeiling:
        typeof parsed.showHighCeiling === 'boolean'
          ? parsed.showHighCeiling
          : currentOptions.showHighCeiling,
      showMetacognition:
        typeof parsed.showMetacognition === 'boolean'
          ? parsed.showMetacognition
          : currentOptions.showMetacognition,
      includeTeacherSolution:
        typeof parsed.includeTeacherSolution === 'boolean'
          ? parsed.includeTeacherSolution
          : currentOptions.includeTeacherSolution,
      includeTeacherConversationGuide:
        typeof parsed.includeTeacherConversationGuide === 'boolean'
          ? parsed.includeTeacherConversationGuide
          : currentOptions.includeTeacherConversationGuide,
      studentInstructions:
        typeof parsed.studentInstructions === 'string'
          ? parsed.studentInstructions
          : currentOptions.studentInstructions,
    };

    return {
      options: next,
      schoolName: next.schoolName?.trim() || 'Perfil del centre',
    };
  } catch {
    return null;
  }
}
