import React, {lazy, Suspense, useEffect, useMemo, useRef, useState} from 'react';
import {flushSync} from 'react-dom';
import {
  getGradeInfo,
  MATH_TOPICS,
  normalizeLegacyLevel,
  OFFICIAL_CHALLENGES,
  STRATEGIES,
} from './data/gimcamaticaData';
import {PrintableWorksheet} from './components/PrintableWorksheet';
import {ProblemGeneratorView} from './components/ProblemGeneratorView';
import {WelcomeModal} from './components/WelcomeModal';
import {EngineSettingsModal} from './components/EngineSettingsModal';
import {createDefaultDiagram} from './components/DiagramEditor';
import {
  decodeChallengeFromShareParam,
  decodeDossierFromShareParam,
} from './utils/shareChallenge';
import {
  fetchServerAiStatus,
  getGeneratorEngineMode,
  getUserGeminiApiKey,
  type GeneratorEngineMode,
  type ServerAiStatus,
} from './utils/aiClient';

const BoardModeView = lazy(() =>
  import('./components/BoardModeView').then((m) => ({default: m.BoardModeView})),
);
const ChallengeBankView = lazy(() =>
  import('./components/ChallengeBankView').then((m) => ({default: m.ChallengeBankView})),
);
const CurriculumMatrixView = lazy(() =>
  import('./components/CurriculumMatrixView').then((m) => ({default: m.CurriculumMatrixView})),
);
const DidacticsToolkitView = lazy(() =>
  import('./components/DidacticsToolkitView').then((m) => ({default: m.DidacticsToolkitView})),
);
const PedagogicalSourcesView = lazy(() =>
  import('./components/PedagogicalSourcesView').then((m) => ({default: m.PedagogicalSourcesView})),
);
const StrategyGuideView = lazy(() =>
  import('./components/StrategyGuideView').then((m) => ({default: m.StrategyGuideView})),
);

function buildPdfFilename(challenges: {title: string}[], isBatch: boolean): string {
  const today = new Date().toISOString().slice(0, 10);
  if (!isBatch && challenges.length === 1) {
    const slug = challenges[0].title
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 48);
    return `laboratori-problemes-${slug || 'fitxa'}-${today}.pdf`;
  }
  return `laboratori-problemes-dossier-${challenges.length}-reptes-${today}.pdf`;
}
import type {
  Challenge,
  DiagramConfig,
  DifficultyLevel,
  GradeLevel,
  MathTopicId,
  SavedDossier,
  StrategyId,
  WorksheetOptions,
} from './types/gimcamatica';

type ActiveView = 'generator' | 'bank' | 'board' | 'resources';
type ResourcesSubTab = 'guide' | 'didactics' | 'matrix' | 'sources';

const STORAGE_CHALLENGES_KEY = 'lab_problemes_primaria_v2_challenges';
const STORAGE_WORKSHEET_KEY = 'lab_problemes_primaria_v2_worksheet_opts';
const STORAGE_LAST_CHALLENGE_KEY = 'lab_problemes_primaria_v2_last_challenge';
const STORAGE_WORKSHOP_UI_KEY = 'lab_problemes_primaria_v2_workshop_ui';
const STORAGE_AUTOSAVE_ENABLED_KEY = 'lab_problemes_primaria_v2_autosave';
const STORAGE_DOSSIERS_KEY = 'lab_problemes_primaria_v2_dossiers';
const STORAGE_WELCOME_SEEN_KEY = 'lab_problemes_primaria_v2_welcome_seen';

interface StoredWorkshopUi {
  selectedForPrintIds?: string[];
  generatorTab?: 'challenge' | 'worksheet';
  previewScope?: 'current' | 'batch';
}

function loadWorkshopUi(): StoredWorkshopUi {
  try {
    const raw = localStorage.getItem(STORAGE_WORKSHOP_UI_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        return parsed as StoredWorkshopUi;
      }
    }
  } catch {
    // Ignore storage read errors
  }
  return {};
}

function formatAutosaveTime(date = new Date()): string {
  return date.toLocaleTimeString('ca-ES', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

const DEFAULT_WORKSHEET_OPTIONS: WorksheetOptions = {
  format: 'guided',
  visualStyle: 'graphic-icons',
  fontFamily: 'auto',
  fontSize: 'auto',
  earlyPrimaryMode: 'auto',
  includeScaffoldingCards: 'auto',
  scaffoldingCardHints: true,
  scaffoldingCardLowHigh: true,
  showHeaderFields: true,
  showHint: true,
  showGuidingQuestions: true,
  showDiagram: true,
  showPolyaSteps: true,
  showDifficultyBadge: true,
  showManipulatives: false,
  showHighCeiling: false,
  showMetacognition: true,
  includeTeacherConversationGuide: true,
  gridStyle: 'square-grid',
  includeTeacherSolution: true,
  eventLabel: 'LABORATORI DE PROBLEMES · PRIMÀRIA',
  schoolName: '',
  schoolLogoDataUrl: '',
  activityDate: '',
  studentInstructions: '',
  conceptIntroTitle: '',
  conceptIntroText: '',
};

function makeBlankChallenge(
  nextNum: number,
  strategyId: StrategyId = 1,
  topicId: MathTopicId = 'mult-div',
  level: GradeLevel = '4t Primària',
  preferredDiagramType?: string,
  difficulty: DifficultyLevel = 3,
): Challenge {
  const strategy = STRATEGIES.find((s) => s.id === strategyId) ?? STRATEGIES[0];
  const topic = MATH_TOPICS.find((t) => t.id === topicId) ?? MATH_TOPICS[0];
  const gradeInfo = getGradeInfo(level);
  const initialDiagram: DiagramConfig =
    preferredDiagramType && preferredDiagramType !== '__AUTO__'
      ? createDefaultDiagram(preferredDiagramType as DiagramConfig['type'])
      : {
          type: 'number-boxes',
          title: 'Dades clau del repte',
          boxes: [
            {label: 'Estratègia', value: strategy.name},
            {label: 'Contingut', value: topic.shortName},
            {label: 'Pregunta', value: '?'},
          ],
          caption: 'Edita o canvia el tipus d’esquema visual al panell esquerre',
        };

  return {
    id: `custom-${Date.now()}`,
    code: `REPTE ${String(nextNum).padStart(2, '0')}`,
    title: `Nou repte de ${topic.shortName}`,
    strategyId,
    secondaryStrategyIds: [],
    topicId,
    level,
    difficulty,
    statement: `Escriu aquí l’enunciat del problema de ${topic.name.toLowerCase()} per a ${level}, assegurant-te que totes les dades siguin clares i convidin a fer servir l’estratègia «${strategy.name}».`,
    hint: strategy.keyQuestion,
    startingQuestions: strategy.helpingQuestions.slice(0, 2),
    manipulatives: gradeInfo.defaultManipulatives.slice(0, 3),
    solutionSteps: [
      '1. Identifica les dades i el que demana la pregunta.',
      `2. Aplica l’estratègia ${strategy.name} (${strategy.verb}) per organitzar o resoldre.`,
      '3. Comprova que el resultat té sentit i explica com hi has arribat.',
    ],
    finalAnswer: 'Resposta final amb unitats.',
    diagram: initialDiagram,
    qualityChecks: {
      clearQuestion: true,
      allDataPresent: true,
      invitesThinking: true,
      verifiable: true,
    },
    isOfficial: false,
    updatedAt: new Date().toISOString().slice(0, 10),
  };
}

export default function App() {
  const [activeView, setActiveView] = useState<ActiveView>('generator');
  const [resourcesSubTab, setResourcesSubTab] = useState<ResourcesSubTab>('guide');
  const [showWelcomeModal, setShowWelcomeModal] = useState<boolean>(() => {
    try {
      return localStorage.getItem(STORAGE_WELCOME_SEEN_KEY) !== '1';
    } catch {
      return false;
    }
  });

  const [showEngineSettings, setShowEngineSettings] = useState(false);
  const [serverAiStatus, setServerAiStatus] = useState<ServerAiStatus>({
    checked: false,
    aiConfigured: false,
  });
  const [engineMode, setEngineMode] = useState<GeneratorEngineMode>(() =>
    getGeneratorEngineMode(),
  );
  const [hasUserApiKey, setHasUserApiKey] = useState<boolean>(
    () => getUserGeminiApiKey().length >= 16,
  );

  useEffect(() => {
    let active = true;
    fetchServerAiStatus().then((status) => {
      if (active) setServerAiStatus(status);
    });
    const syncPrefs = () => {
      setEngineMode(getGeneratorEngineMode());
      setHasUserApiKey(getUserGeminiApiKey().length >= 16);
    };
    window.addEventListener('lab-engine-settings-changed', syncPrefs);
    return () => {
      active = false;
      window.removeEventListener('lab-engine-settings-changed', syncPrefs);
    };
  }, []);

  const isGeminiActive =
    engineMode !== 'local' && (serverAiStatus.aiConfigured || hasUserApiKey);

  const handleCloseWelcome = () => {
    setShowWelcomeModal(false);
    try {
      localStorage.setItem(STORAGE_WELCOME_SEEN_KEY, '1');
    } catch {
      // Ignore storage write errors
    }
  };

  const handleWelcomeNavigate = (view: ActiveView) => {
    handleCloseWelcome();
    setActiveView(view);
  };

  const [challenges, setChallenges] = useState<Challenge[]>(() => {
    const officialById = new Map(OFFICIAL_CHALLENGES.map((c) => [c.id, c]));
    const hydrateStored = (list: Challenge[]): Challenge[] =>
      list.map((c) => {
        const officialMatch = officialById.get(c.id);
        if (officialMatch) {
          return {
            ...c,
            difficulty: c.difficulty ?? officialMatch.difficulty,
            isOfficial: officialMatch.isOfficial,
          };
        }
        return c;
      });

    try {
      const saved = localStorage.getItem(STORAGE_CHALLENGES_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return hydrateStored(
            parsed.map((c: Challenge) => ({
              ...c,
              level: normalizeLegacyLevel(c.level),
            })),
          );
        }
      }
    } catch {
      // Fallback to official challenges
    }
    return OFFICIAL_CHALLENGES;
  });

  const [worksheetOptions, setWorksheetOptions] = useState<WorksheetOptions>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_WORKSHEET_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        const migratedKey = 'lab_problemes_ws_no_manip_default_v1';
        if (!localStorage.getItem(migratedKey)) {
          localStorage.setItem(migratedKey, '1');
          return {...DEFAULT_WORKSHEET_OPTIONS, ...parsed, showManipulatives: false};
        }
        return {...DEFAULT_WORKSHEET_OPTIONS, ...parsed};
      }
    } catch {
      // Fallback to default
    }
    return DEFAULT_WORKSHEET_OPTIONS;
  });

  const [currentChallenge, setCurrentChallenge] = useState<Challenge | null>(() => {
    try {
      const savedLast = localStorage.getItem(STORAGE_LAST_CHALLENGE_KEY);
      if (savedLast) {
        const parsed = JSON.parse(savedLast);
        if (parsed && typeof parsed.id === 'string' && typeof parsed.title === 'string') {
          return parsed as Challenge;
        }
      }
    } catch {
      // Fallback to clean workshop state
    }
    return null;
  });
  const [autosaveEnabled, setAutosaveEnabled] = useState<boolean>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_AUTOSAVE_ENABLED_KEY);
      if (raw !== null) {
        return raw !== 'false';
      }
    } catch {
      // Ignore storage read errors
    }
    return true;
  });

  const [initialWorkshopUi] = useState<StoredWorkshopUi>(() => loadWorkshopUi());

  const [selectedForPrintIds, setSelectedForPrintIds] = useState<string[]>(() =>
    Array.isArray(initialWorkshopUi.selectedForPrintIds)
      ? initialWorkshopUi.selectedForPrintIds
      : [],
  );
  const [generatorTab, setGeneratorTab] = useState<'challenge' | 'worksheet'>(() =>
    initialWorkshopUi.generatorTab === 'worksheet' ? 'worksheet' : 'challenge',
  );
  const [previewScope, setPreviewScope] = useState<'current' | 'batch'>(() =>
    initialWorkshopUi.previewScope === 'batch' ? 'batch' : 'current',
  );
  const [lastAutosaveAt, setLastAutosaveAt] = useState<string | null>(() => {
    try {
      return localStorage.getItem(STORAGE_LAST_CHALLENGE_KEY) ||
        localStorage.getItem(STORAGE_WORKSHEET_KEY)
        ? formatAutosaveTime()
        : null;
    } catch {
      return null;
    }
  });
  const [dossiers, setDossiers] = useState<SavedDossier[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_DOSSIERS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          return parsed.filter(
            (d): d is SavedDossier =>
              Boolean(d && typeof d.id === 'string' && typeof d.name === 'string' && Array.isArray(d.challengeIds)),
          );
        }
      }
    } catch {
      // Fallback to empty dossiers list
    }
    return [];
  });

  const [selectedPreviewDossierId, setSelectedPreviewDossierId] = useState<string | null>(null);
  const [printMode, setPrintMode] = useState<'current' | 'batch'>('current');
  const [printSingleChallenge, setPrintSingleChallenge] = useState<Challenge | null>(null);
  const [printListOverride, setPrintListOverride] = useState<Challenge[] | null>(null);
  const [pdfExportJob, setPdfExportJob] = useState<{
    challenges: Challenge[];
    filename: string;
  } | null>(null);
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const pdfCaptureRef = useRef<HTMLDivElement>(null);
  const [saveFeedback, setSaveFeedback] = useState<string | null>(null);

  const latestPersistRef = useRef({
    autosaveEnabled,
    currentChallenge,
    worksheetOptions,
    selectedForPrintIds,
    generatorTab,
    previewScope,
  });
  latestPersistRef.current = {
    autosaveEnabled,
    currentChallenge,
    worksheetOptions,
    selectedForPrintIds,
    generatorTab,
    previewScope,
  };

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_CHALLENGES_KEY, JSON.stringify(challenges));
    } catch {
      // Ignore storage quota errors
    }
  }, [challenges]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_DOSSIERS_KEY, JSON.stringify(dossiers));
    } catch {
      // Ignore storage quota errors
    }
  }, [dossiers]);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_AUTOSAVE_ENABLED_KEY,
        autosaveEnabled ? 'true' : 'false',
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [autosaveEnabled]);

  useEffect(() => {
    if (!autosaveEnabled) return;
    try {
      if (currentChallenge) {
        localStorage.setItem(STORAGE_LAST_CHALLENGE_KEY, JSON.stringify(currentChallenge));
      } else {
        localStorage.removeItem(STORAGE_LAST_CHALLENGE_KEY);
      }
      setLastAutosaveAt(formatAutosaveTime());
    } catch {
      // Ignore storage quota errors
    }
  }, [currentChallenge, autosaveEnabled]);

  useEffect(() => {
    if (!autosaveEnabled) return;
    try {
      localStorage.setItem(STORAGE_WORKSHEET_KEY, JSON.stringify(worksheetOptions));
      setLastAutosaveAt(formatAutosaveTime());
    } catch {
      // Ignore storage quota errors
    }
  }, [worksheetOptions, autosaveEnabled]);

  useEffect(() => {
    if (!autosaveEnabled) return;
    try {
      localStorage.setItem(
        STORAGE_WORKSHOP_UI_KEY,
        JSON.stringify({
          selectedForPrintIds,
          generatorTab,
          previewScope,
        }),
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [selectedForPrintIds, generatorTab, previewScope, autosaveEnabled]);

  useEffect(() => {
    const flushAllToStorage = () => {
      const snap = latestPersistRef.current;
      if (!snap.autosaveEnabled) return;
      try {
        if (snap.currentChallenge) {
          localStorage.setItem(
            STORAGE_LAST_CHALLENGE_KEY,
            JSON.stringify(snap.currentChallenge),
          );
        } else {
          localStorage.removeItem(STORAGE_LAST_CHALLENGE_KEY);
        }
        localStorage.setItem(
          STORAGE_WORKSHEET_KEY,
          JSON.stringify(snap.worksheetOptions),
        );
        localStorage.setItem(
          STORAGE_WORKSHOP_UI_KEY,
          JSON.stringify({
            selectedForPrintIds: snap.selectedForPrintIds,
            generatorTab: snap.generatorTab,
            previewScope: snap.previewScope,
          }),
        );
      } catch {
        // Ignore storage quota errors
      }
    };

    window.addEventListener('beforeunload', flushAllToStorage);
    return () => window.removeEventListener('beforeunload', flushAllToStorage);
  }, []);

  const showToast = (msg: string) => {
    setSaveFeedback(msg);
    window.setTimeout(() => {
      setSaveFeedback((prev) => (prev === msg ? null : prev));
    }, 3200);
  };

  const [boardDossierId, setBoardDossierId] = useState<string | null>(null);

  const handleOpenDossierInBoard = (dossier: SavedDossier) => {
    const byId = new Map(challenges.map((c) => [c.id, c]));
    const firstValid = dossier.challengeIds
      .map((id) => byId.get(id))
      .find((c): c is Challenge => Boolean(c));
    setBoardDossierId(dossier.id);
    if (firstValid) {
      setCurrentChallenge(firstValid);
    }
    setActiveView('board');
    showToast(`Mode Pissarra de Dossier: «${dossier.name}».`);
  };

  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const sharedDossierParam = params.get('dossier');
      if (sharedDossierParam) {
        const decodedDossier = decodeDossierFromShareParam(sharedDossierParam);
        if (decodedDossier && decodedDossier.challenges.length > 0) {
          const importedIds = decodedDossier.challenges.map((c) => c.id);
          const createdDossier: SavedDossier = {
            id: `dossier-shared-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
            name: decodedDossier.name,
            description: decodedDossier.description,
            challengeIds: importedIds,
            updatedAt: new Date().toISOString().slice(0, 10),
          };
          setChallenges((prev) => [...decodedDossier.challenges, ...prev]);
          setDossiers((prev) => [createdDossier, ...prev]);
          setCurrentChallenge(decodedDossier.challenges[0]);
          setSelectedForPrintIds(importedIds);
          setSelectedPreviewDossierId(createdDossier.id);
          setPreviewScope('batch');
          setGeneratorTab('worksheet');
          setActiveView('generator');
          setShowWelcomeModal(false);
          showToast(
            `Dossier compartit «${createdDossier.name}» carregat amb ${decodedDossier.challenges.length} reptes!`,
          );
          params.delete('dossier');
          const nextSearch = params.toString();
          const cleanUrl = `${window.location.pathname}${nextSearch ? `?${nextSearch}` : ''}${window.location.hash}`;
          window.history.replaceState({}, '', cleanUrl);
          return;
        }
      }

      const sharedParam = params.get('repte');
      if (!sharedParam) return;
      const decoded = decodeChallengeFromShareParam(sharedParam);
      if (!decoded) return;
      setCurrentChallenge(decoded);
      setSelectedPreviewDossierId(null);
      setPreviewScope('current');
      setGeneratorTab('challenge');
      setActiveView('generator');
      setShowWelcomeModal(false);
      showToast(`Repte compartit carregat: «${decoded.title}».`);
      params.delete('repte');
      const nextSearch = params.toString();
      const cleanUrl = `${window.location.pathname}${nextSearch ? `?${nextSearch}` : ''}${window.location.hash}`;
      window.history.replaceState({}, '', cleanUrl);
    } catch {
      // Ignore malformed share links
    }
  }, []);

  const nextChallengeCode = (countOffset = 1) =>
    `REPTE ${String(challenges.length + countOffset).padStart(2, '0')}`;

  const handleSaveToBank = (challengeToSave: Challenge) => {
    const exists = challenges.some((c) => c.id === challengeToSave.id);
    if (exists) {
      setChallenges((prev) =>
        prev.map((c) => (c.id === challengeToSave.id ? challengeToSave : c)),
      );
      showToast(`S’ha actualitzat «${challengeToSave.title}» al Banc de Reptes.`);
    } else {
      setChallenges((prev) => [challengeToSave, ...prev]);
      setSelectedForPrintIds((prev) =>
        prev.includes(challengeToSave.id) ? prev : [challengeToSave.id, ...prev],
      );
      showToast(`S’ha desat «${challengeToSave.title}» al Banc de Reptes i afegit al dossier A4.`);
    }
  };

  const handleSaveAsNew = (challengeToClone: Challenge) => {
    const fresh: Challenge = {
      ...challengeToClone,
      id: `custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      code: nextChallengeCode(1),
      isOfficial: false,
      updatedAt: new Date().toISOString().slice(0, 10),
    };
    setChallenges((prev) => [fresh, ...prev]);
    setCurrentChallenge(fresh);
    setSelectedForPrintIds((prev) => [fresh.id, ...prev]);
    showToast(`S’ha desat com a nou repte: «${fresh.title}».`);
  };

  const handleAddBatchChallenges = (
    createdList: Challenge[],
    dossierTarget?: {newDossierName?: string; dossierId?: string},
  ) => {
    if (createdList.length === 0) return;
    setChallenges((prev) => [...createdList, ...prev]);
    setCurrentChallenge(createdList[0]);
    const createdIds = createdList.map((c) => c.id);
    setSelectedForPrintIds(createdIds);

    const newDossierName = dossierTarget?.newDossierName?.trim();
    if (newDossierName) {
      const createdDossier: SavedDossier = {
        id: `dossier-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: newDossierName,
        challengeIds: Array.from(new Set(createdIds)),
        worksheetFormat: worksheetOptions.format,
        updatedAt: new Date().toISOString().slice(0, 10),
      };
      setDossiers((prev) => [createdDossier, ...prev]);
      setSelectedPreviewDossierId(createdDossier.id);
      setPreviewScope('batch');
      showToast(
        `S’han creat ${createdList.length} reptes i desat el dossier «${createdDossier.name}».`,
      );
      return;
    }

    if (dossierTarget?.dossierId) {
      const targetDossier = dossiers.find((d) => d.id === dossierTarget.dossierId);
      if (targetDossier) {
        const mergedIds = Array.from(new Set([...targetDossier.challengeIds, ...createdIds]));
        const today = new Date().toISOString().slice(0, 10);
        setDossiers((prev) =>
          prev.map((d) =>
            d.id === targetDossier.id
              ? {...d, challengeIds: mergedIds, updatedAt: today}
              : d,
          ),
        );
        setSelectedPreviewDossierId(targetDossier.id);
        setPreviewScope('batch');
        showToast(
          `S’han creat ${createdList.length} reptes i afegit al dossier «${targetDossier.name}».`,
        );
        return;
      }
    }

    setSelectedPreviewDossierId(null);
    setPreviewScope('batch');
    showToast(
      `S’han creat ${createdList.length} reptes diferents, desats al Banc i preparats per imprimir en A4.`,
    );
  };

  const handleSaveChallengeToDossier = (
    challengeToSave: Challenge,
    target: {dossierId?: string; newDossierName?: string},
  ) => {
    const existsInBank = challenges.some((c) => c.id === challengeToSave.id);
    if (existsInBank) {
      setChallenges((prev) =>
        prev.map((c) => (c.id === challengeToSave.id ? challengeToSave : c)),
      );
    } else {
      setChallenges((prev) => [challengeToSave, ...prev]);
    }
    setSelectedForPrintIds((prev) =>
      prev.includes(challengeToSave.id) ? prev : [challengeToSave.id, ...prev],
    );

    const today = new Date().toISOString().slice(0, 10);
    const cleanNewName = target.newDossierName?.trim();
    if (cleanNewName) {
      const createdDossier: SavedDossier = {
        id: `dossier-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: cleanNewName,
        challengeIds: [challengeToSave.id],
        worksheetFormat: worksheetOptions.format,
        updatedAt: today,
      };
      setDossiers((prev) => [createdDossier, ...prev]);
      showToast(
        `S’ha desat «${challengeToSave.title}» al Banc i creat el dossier «${createdDossier.name}».`,
      );
      return;
    }

    if (target.dossierId) {
      const existingDossier = dossiers.find((d) => d.id === target.dossierId);
      if (existingDossier) {
        const alreadyIncluded = existingDossier.challengeIds.includes(challengeToSave.id);
        const nextIds = alreadyIncluded
          ? existingDossier.challengeIds
          : [...existingDossier.challengeIds, challengeToSave.id];
        setDossiers((prev) =>
          prev.map((d) =>
            d.id === existingDossier.id
              ? {...d, challengeIds: nextIds, updatedAt: today}
              : d,
          ),
        );
        showToast(
          alreadyIncluded
            ? `S’ha actualitzat «${challengeToSave.title}» (ja formava part de «${existingDossier.name}»).`
            : `S’ha desat «${challengeToSave.title}» al Banc i afegit a «${existingDossier.name}».`,
        );
      }
    }
  };

  const handleAddBatchToBank = (createdList: Challenge[]) => {
    if (createdList.length === 0) return;
    setChallenges((prev) => [...createdList, ...prev]);
    setSelectedForPrintIds(createdList.map((c) => c.id));
    showToast(
      `S’han generat i afegit ${createdList.length} reptes al Banc de Reptes.`,
    );
  };

  const handleCreateBlank = (
    strategyId: StrategyId = 1,
    topicId: MathTopicId = 'mult-div',
    level: GradeLevel = '4t Primària',
    preferredDiagramType?: string,
    difficulty: DifficultyLevel = 3,
  ) => {
    const next = makeBlankChallenge(
      challenges.length + 1,
      strategyId,
      topicId,
      level,
      preferredDiagramType,
      difficulty,
    );
    setCurrentChallenge(next);
    setPreviewScope('current');
    setGeneratorTab('challenge');
    setActiveView('generator');
  };

  const handleDuplicateChallenge = (ch: Challenge) => {
    const copy: Challenge = {
      ...ch,
      id: `custom-${Date.now()}`,
      code: `REPTE ${String(challenges.length + 1).padStart(2, '0')}`,
      title: `${ch.title} (còpia)`,
      isOfficial: false,
      updatedAt: new Date().toISOString().slice(0, 10),
    };
    setChallenges((prev) => [copy, ...prev]);
    setCurrentChallenge(copy);
    setPreviewScope('current');
    setGeneratorTab('challenge');
    setActiveView('generator');
    showToast(`Còpia creada al Generador: «${copy.title}».`);
  };

  const handleDeleteChallenge = (id: string) => {
    const remaining = challenges.filter((c) => c.id !== id);
    setChallenges(remaining);
    setSelectedForPrintIds((prev) => prev.filter((pid) => pid !== id));
    if (currentChallenge?.id === id) {
      setCurrentChallenge(null);
    }
    showToast('S’ha eliminat el repte del Banc de Reptes.');
  };

  const handleExportJson = () => {
    const payload = JSON.stringify(challenges, null, 2);
    const blob = new Blob([payload], {type: 'application/json'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `laboratori-problemes-primaria-reptes-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportJson = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (Array.isArray(parsed) && parsed.length > 0 && parsed[0]?.title) {
          const normalized: Challenge[] = parsed.map((raw, idx) => ({
            id: typeof raw.id === 'string' && raw.id ? raw.id : `import-${Date.now()}-${idx}`,
            code: typeof raw.code === 'string' && raw.code ? raw.code : `REPTE ${String(idx + 1).padStart(2, '0')}`,
            title: String(raw.title || 'Repte importat'),
            strategyId: Number(raw.strategyId) >= 1 && Number(raw.strategyId) <= 12 ? raw.strategyId : 1,
            secondaryStrategyIds: Array.isArray(raw.secondaryStrategyIds) ? raw.secondaryStrategyIds : [],
            topicId: typeof raw.topicId === 'string' ? raw.topicId : 'mult-div',
            level: normalizeLegacyLevel(raw.level),
            difficulty:
              Number(raw.difficulty) >= 1 && Number(raw.difficulty) <= 5
                ? (Math.round(Number(raw.difficulty)) as DifficultyLevel)
                : 3,
            statement: String(raw.statement || ''),
            hint: String(raw.hint || ''),
            hintLevel2: typeof raw.hintLevel2 === 'string' ? raw.hintLevel2 : undefined,
            startingQuestions: Array.isArray(raw.startingQuestions) ? raw.startingQuestions : [],
            solutionSteps: Array.isArray(raw.solutionSteps) ? raw.solutionSteps : [],
            finalAnswer: String(raw.finalAnswer || ''),
            lowThresholdEntry: typeof raw.lowThresholdEntry === 'string' ? raw.lowThresholdEntry : undefined,
            highCeilingExtension:
              typeof raw.highCeilingExtension === 'string' ? raw.highCeilingExtension : undefined,
            manipulatives: Array.isArray(raw.manipulatives)
              ? raw.manipulatives.filter((m: unknown): m is string => typeof m === 'string')
              : undefined,
            numberlessStatement:
              typeof raw.numberlessStatement === 'string' ? raw.numberlessStatement : undefined,
            teacherGuide:
              raw.teacherGuide && typeof raw.teacherGuide === 'object' ? raw.teacherGuide : undefined,
            diagram: raw.diagram && typeof raw.diagram === 'object' ? raw.diagram : {type: 'none'},
            qualityChecks: {
              clearQuestion: Boolean(raw.qualityChecks?.clearQuestion ?? true),
              allDataPresent: Boolean(raw.qualityChecks?.allDataPresent ?? true),
              invitesThinking: Boolean(raw.qualityChecks?.invitesThinking ?? true),
              verifiable: Boolean(raw.qualityChecks?.verifiable ?? true),
            },
            isOfficial: Boolean(raw.isOfficial),
            isFavorite: Boolean(raw.isFavorite),
            tags: Array.isArray(raw.tags)
              ? Array.from(new Set(raw.tags.map((t: unknown) => String(t).trim()).filter(Boolean)))
              : undefined,
            updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : new Date().toISOString().slice(0, 10),
          }));

          const importedById = new Map(normalized.map((c) => [c.id, c]));
          const existingIds = new Set(challenges.map((c) => c.id));
          const brandNew = normalized.filter((c) => !existingIds.has(c.id));
          const merged = [
            ...brandNew,
            ...challenges.map((c) => importedById.get(c.id) ?? c),
          ];

          setChallenges(merged);
          setCurrentChallenge(normalized[0]);
          setSelectedForPrintIds(normalized.map((c) => c.id));
          showToast(
            `S’han importat ${normalized.length} reptes (${brandNew.length} nous afegits al Banc).`,
          );
        } else {
          showToast('El fitxer JSON no conté cap repte vàlid.');
        }
      } catch {
        showToast('El fitxer JSON no té un format de reptes vàlid.');
      }
    };
    reader.readAsText(file);
  };

  const handleResetOfficial = () => {
    setChallenges(OFFICIAL_CHALLENGES);
    setCurrentChallenge(null);
    setSelectedForPrintIds([]);
    showToast('S’ha restaurat el banc base de reptes de 1r a 6è de Primària.');
  };

  const handleToggleFavoriteChallenge = (id: string) => {
    setChallenges((prev) =>
      prev.map((c) => (c.id === id ? {...c, isFavorite: !c.isFavorite} : c)),
    );
    setCurrentChallenge((prev) =>
      prev && prev.id === id ? {...prev, isFavorite: !prev.isFavorite} : prev,
    );
  };

  const handleUpdateChallengeTags = (id: string, nextTags: string[]) => {
    const cleaned = Array.from(
      new Set(nextTags.map((t) => t.trim()).filter(Boolean)),
    ).slice(0, 8);
    setChallenges((prev) =>
      prev.map((c) =>
        c.id === id ? {...c, tags: cleaned.length > 0 ? cleaned : undefined} : c,
      ),
    );
    setCurrentChallenge((prev) =>
      prev && prev.id === id
        ? {...prev, tags: cleaned.length > 0 ? cleaned : undefined}
        : prev,
    );
  };

  const handleSaveDossier = (name: string, challengeIds: string[], description?: string) => {
    const cleanName = name.trim() || `Dossier ${dossiers.length + 1}`;
    const created: SavedDossier = {
      id: `dossier-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: cleanName,
      description: description?.trim() || undefined,
      challengeIds: Array.from(new Set(challengeIds)),
      worksheetFormat: worksheetOptions.format,
      updatedAt: new Date().toISOString().slice(0, 10),
    };
    setDossiers((prev) => [created, ...prev]);
    showToast(`S’ha desat el dossier «${created.name}».`);
    return created;
  };

  const handleUpdateDossier = (updated: SavedDossier) => {
    const cleanUpdated: SavedDossier = {
      ...updated,
      name: updated.name.trim() || 'Dossier sense nom',
      description: updated.description?.trim() || undefined,
      challengeIds: Array.from(new Set(updated.challengeIds)),
      updatedAt: new Date().toISOString().slice(0, 10),
    };
    setDossiers((prev) => prev.map((d) => (d.id === cleanUpdated.id ? cleanUpdated : d)));
    showToast(`S’ha actualitzat el dossier «${cleanUpdated.name}».`);
  };

  const handleDeleteDossier = (id: string) => {
    setDossiers((prev) => prev.filter((d) => d.id !== id));
    showToast('S’ha eliminat el dossier.');
  };

  const handleLoadDossier = (dossier: SavedDossier) => {
    const existingIds = new Set(challenges.map((c) => c.id));
    const validIds = dossier.challengeIds.filter((id) => existingIds.has(id));
    setSelectedForPrintIds(validIds);
    if (dossier.worksheetFormat) {
      setWorksheetOptions((prev) => ({...prev, format: dossier.worksheetFormat!}));
    }
    showToast(
      `S’ha carregat el dossier «${dossier.name}» (${validIds.length} reptes seleccionats).`,
    );
  };

  const triggerPrint = (mode: 'current' | 'batch', singleOverride?: Challenge) => {
    flushSync(() => {
      setPrintListOverride(null);
      setPrintSingleChallenge(singleOverride ?? null);
      setPrintMode(mode);
    });
    window.print();
  };

  const triggerPrintList = (list: Challenge[]) => {
    if (list.length === 0) return;
    flushSync(() => {
      setPrintSingleChallenge(null);
      setPrintListOverride(list);
    });
    window.print();
  };

  const batchChallenges = useMemo(() => {
    const byId = new Map(challenges.map((c) => [c.id, c]));
    return selectedForPrintIds
      .map((id) =>
        currentChallenge && id === currentChallenge.id ? currentChallenge : byId.get(id),
      )
      .filter((c): c is Challenge => Boolean(c));
  }, [challenges, selectedForPrintIds, currentChallenge]);

  const activeGeneratorDossier = useMemo(
    () =>
      selectedPreviewDossierId
        ? dossiers.find((d) => d.id === selectedPreviewDossierId) ?? null
        : null,
    [dossiers, selectedPreviewDossierId],
  );

  const activeGeneratorDossierChallenges = useMemo(() => {
    if (!activeGeneratorDossier) return [];
    const byId = new Map(challenges.map((c) => [c.id, c]));
    return activeGeneratorDossier.challengeIds
      .map((id) =>
        currentChallenge && id === currentChallenge.id ? currentChallenge : byId.get(id),
      )
      .filter((c): c is Challenge => Boolean(c));
  }, [activeGeneratorDossier, challenges, currentChallenge]);

  const handleDownloadPdf = (mode: 'current' | 'batch', singleOverride?: Challenge) => {
    if (isExportingPdf) return;
    const targetList = singleOverride
      ? [singleOverride]
      : mode === 'batch' && batchChallenges.length > 0
        ? batchChallenges
        : currentChallenge
          ? [currentChallenge]
          : batchChallenges;

    if (targetList.length === 0) {
      showToast('No hi ha cap repte actiu o seleccionat per generar el PDF.');
      return;
    }

    setIsExportingPdf(true);
    const baseFilename = buildPdfFilename(targetList, targetList.length > 1);
    setPdfExportJob({
      challenges: targetList,
      filename: worksheetOptions.teacherSolutionOnly
        ? baseFilename.replace(/\.pdf$/i, '-solucionari.pdf')
        : baseFilename,
    });
  };

  const handleDownloadPdfList = (list: Challenge[], customName?: string) => {
    if (isExportingPdf || list.length === 0) return;
    const slug = (customName || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 40);
    setIsExportingPdf(true);
    const baseFilename = slug
      ? `laboratori-problemes-${slug}-${list.length}-reptes.pdf`
      : buildPdfFilename(list, list.length > 1);
    setPdfExportJob({
      challenges: list,
      filename: worksheetOptions.teacherSolutionOnly
        ? baseFilename.replace(/\.pdf$/i, '-solucionari.pdf')
        : baseFilename,
    });
  };

  useEffect(() => {
    if (!pdfExportJob) return;
    let cancelled = false;

    const run = async () => {
      try {
        if (!pdfCaptureRef.current) return;
        const {exportWorksheetContainerToPdf} = await import('./utils/pdfExporter');
        const pageCount = await exportWorksheetContainerToPdf(
          pdfCaptureRef.current,
          pdfExportJob.filename,
          {
            challenges: pdfExportJob.challenges,
            eventLabel: worksheetOptions.eventLabel,
            schoolName: worksheetOptions.schoolName,
            schoolLogoDataUrl: worksheetOptions.schoolLogoDataUrl,
            activityDate: worksheetOptions.activityDate,
          },
        );
        if (!cancelled) {
          showToast(`S’ha descarregat el PDF A4 (${pageCount} pàg., amb clau de respostes docent).`);
        }
      } catch (err) {
        console.error('Error exportant PDF:', err);
        if (!cancelled) {
          showToast('No s’ha pogut generar el PDF. Prova de tornar-ho a intentar.');
        }
      } finally {
        if (!cancelled) {
          setIsExportingPdf(false);
          setPdfExportJob(null);
        }
      }
    };

    run();
    return () => {
      cancelled = true;
    };
  }, [pdfExportJob]);

  const challengesToPrint =
    printListOverride !== null
      ? printListOverride
      : printSingleChallenge !== null
        ? [printSingleChallenge]
        : printMode === 'batch' && batchChallenges.length > 0
          ? batchChallenges
          : currentChallenge
            ? [currentChallenge]
            : batchChallenges;

  return (
    <div className="min-h-screen bg-[#FAF7F0] text-[#1F2429]">
      {/* Screen-only application shell */}
      <div className="no-print">
        {/* Warm Primary-School Top Bar */}
        <header className="sticky top-0 z-30 border-b border-[#E7E0D3] bg-[#FFFDF9]/95 backdrop-blur">
          <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-2 px-3 py-2.5 sm:gap-5 sm:px-6 sm:py-3">
            {/* Zone 1: Warm notebook emblem + Wordmark */}
            <button
              type="button"
              onClick={() => setActiveView('generator')}
              className="group flex min-w-0 items-center gap-2.5 text-left"
            >
              <span
                aria-hidden="true"
                className="flex h-8 w-8 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-amber-400 via-orange-400 to-orange-500 text-white shadow-xs transition-transform group-hover:scale-105"
              >
                <svg viewBox="0 0 24 24" className="h-4.5 w-4.5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
                  <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
                  <path d="M9 8h6M12 5v6M9.5 14h5" />
                </svg>
              </span>
              <span className="min-w-0 truncate font-display text-base sm:text-lg font-bold tracking-tight text-[#1F2429] transition-colors group-hover:text-teal-800">
                Laboratori de Problemes
              </span>
              <span className="hidden lg:inline-flex shrink-0 items-center rounded-full bg-amber-100/90 px-2 py-0.5 text-[11px] font-bold text-amber-900">
                1r–6è
              </span>
            </button>

            {/* Zone 2: Warm tactile pill-rail navigation */}
            <nav
              aria-label="Navegació principal"
              className="hidden md:flex items-center gap-1 rounded-2xl border border-[#E7E0D3] bg-[#F3EDE2] p-1 text-sm font-semibold text-stone-600"
            >
              {(
                [
                  {id: 'generator', label: 'Taller'},
                  {id: 'bank', label: 'Banc i Dossiers'},
                  {id: 'board', label: 'Pissarra'},
                  {id: 'resources', label: 'Recursos'},
                ] as {id: ActiveView; label: string}[]
              ).map((item) => {
                const active = activeView === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-current={active ? 'page' : undefined}
                    onClick={() => setActiveView(item.id)}
                    className={`whitespace-nowrap shrink-0 rounded-xl px-3.5 py-1.5 transition-all ${
                      active
                        ? 'bg-white text-teal-900 shadow-xs'
                        : 'hover:bg-white/60 hover:text-[#1F2429]'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </nav>

            {/* Zone 3: Engine status & Primary Action */}
            <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
              <button
                type="button"
                onClick={() => setShowEngineSettings(true)}
                title="Configura el motor de generació (Motor Instantani o IA Gemini)"
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2D9C8] bg-[#F7F2E8] px-2.5 py-2 sm:px-3 text-xs font-semibold text-stone-700 transition-colors hover:border-teal-400 hover:bg-teal-50/70 hover:text-teal-900 whitespace-nowrap"
              >
                <span
                  className={`h-2 w-2 shrink-0 rounded-full ${
                    isGeminiActive ? 'bg-teal-600' : 'bg-emerald-600'
                  }`}
                />
                <span className="sm:hidden">{isGeminiActive ? 'IA' : 'Motor'}</span>
                <span className="hidden sm:inline">
                  {isGeminiActive ? 'IA Gemini' : 'Motor Instantani'}
                </span>
              </button>
              <button
                type="button"
                disabled={
                  isExportingPdf ||
                  (activeView === 'bank' && batchChallenges.length === 0) ||
                  (activeView === 'generator' &&
                    (activeGeneratorDossier
                      ? activeGeneratorDossierChallenges.length === 0
                      : !currentChallenge && batchChallenges.length === 0))
                }
                onClick={() => {
                  if (
                    activeView === 'generator' &&
                    activeGeneratorDossier &&
                    activeGeneratorDossierChallenges.length > 0
                  ) {
                    handleDownloadPdfList(
                      activeGeneratorDossierChallenges,
                      activeGeneratorDossier.name,
                    );
                    return;
                  }
                  handleDownloadPdf(
                    batchChallenges.length > 0 &&
                      (activeView === 'bank' ||
                        (activeView === 'generator' &&
                          (previewScope === 'batch' || !currentChallenge)))
                      ? 'batch'
                      : 'current',
                  );
                }}
                className="rounded-xl bg-teal-700 px-3 py-2 sm:px-4 text-xs font-semibold text-white shadow-xs transition-all hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap shrink-0"
              >
                <span className="sm:hidden">{isExportingPdf ? 'PDF...' : 'PDF'}</span>
                <span className="hidden sm:inline">
                  {isExportingPdf ? 'Generant PDF...' : 'Descarregar PDF'}
                </span>
              </button>
            </div>
          </div>

          {/* Mobile navigation row */}
          <nav
            aria-label="Navegació principal mòbil"
            className="flex md:hidden items-center gap-1.5 overflow-x-auto border-t border-[#ECE5D8] bg-[#FAF6EE] px-3 py-2 text-xs font-semibold text-stone-600"
          >
            {(
              [
                {id: 'generator', label: 'Taller'},
                {id: 'bank', label: 'Banc i Dossiers'},
                {id: 'board', label: 'Pissarra'},
                {id: 'resources', label: 'Recursos'},
              ] as {id: ActiveView; label: string}[]
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                aria-current={activeView === item.id ? 'page' : undefined}
                onClick={() => setActiveView(item.id)}
                className={`whitespace-nowrap shrink-0 rounded-lg px-3 py-1.5 transition-colors ${
                  activeView === item.id
                    ? 'bg-white text-teal-900 shadow-2xs ring-1 ring-[#E2D9C8]'
                    : 'text-stone-600 hover:bg-white/60 hover:text-stone-900'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>
        </header>

        {/* Main Content Workspace */}
        <main className="mx-auto max-w-[1440px] px-3 py-4 sm:px-6 sm:py-6">
          {activeView === 'generator' && (
            <ProblemGeneratorView
              challenge={currentChallenge}
              allChallenges={challenges}
              batchChallenges={batchChallenges}
              dossiers={dossiers}
              selectedPreviewDossierId={selectedPreviewDossierId}
              onSelectPreviewDossierId={setSelectedPreviewDossierId}
              activeTab={generatorTab}
              onChangeActiveTab={setGeneratorTab}
              previewScope={previewScope}
              onChangePreviewScope={setPreviewScope}
              isCurrentInPrintBatch={
                currentChallenge ? selectedForPrintIds.includes(currentChallenge.id) : false
              }
              onToggleCurrentInPrintBatch={() => {
                if (!currentChallenge) return;
                const exists = challenges.some((c) => c.id === currentChallenge.id);
                if (!exists) {
                  setChallenges((prev) => [currentChallenge, ...prev]);
                }
                setSelectedForPrintIds((prev) =>
                  prev.includes(currentChallenge.id)
                    ? prev.filter((id) => id !== currentChallenge.id)
                    : [currentChallenge.id, ...prev],
                );
              }}
              onChangeChallenge={setCurrentChallenge}
              onClearChallenge={() => setCurrentChallenge(null)}
              onOpenBank={() => setActiveView('bank')}
              onSaveToBank={handleSaveToBank}
              onSaveAsNew={handleSaveAsNew}
              onSaveChallengeToDossier={handleSaveChallengeToDossier}
              onAddBatchChallenges={handleAddBatchChallenges}
              onCreateBlank={handleCreateBlank}
              worksheetOptions={worksheetOptions}
              onChangeWorksheetOptions={setWorksheetOptions}
              isExportingPdf={isExportingPdf}
              onDownloadPdfCurrent={() => handleDownloadPdf('current')}
              onDownloadPdfBatch={() => handleDownloadPdf('batch')}
              onDownloadPdfList={handleDownloadPdfList}
              onPrintCurrent={() => triggerPrint('current')}
              onPrintBatch={() => triggerPrint('batch')}
              onPrintList={triggerPrintList}
              saveFeedback={saveFeedback}
              autosaveEnabled={autosaveEnabled}
              onToggleAutosave={setAutosaveEnabled}
              lastAutosaveAt={lastAutosaveAt}
              onRecordAutosave={() => setLastAutosaveAt(formatAutosaveTime())}
            />
          )}

          <Suspense
            fallback={
              <div className="rounded-3xl border border-[#E7E0D3] bg-[#FFFDF9] px-6 py-12 text-center shadow-2xs">
                <div className="mx-auto inline-flex items-center gap-2.5 text-sm font-medium text-stone-500">
                  <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-orange-500" />
                  Carregant secció…
                </div>
              </div>
            }
          >
          {activeView === 'bank' && (
            <ChallengeBankView
              challenges={challenges}
              dossiers={dossiers}
              selectedForPrintIds={selectedForPrintIds}
              worksheetOptions={worksheetOptions}
              onChangeWorksheetOptions={setWorksheetOptions}
              onToggleSelectForPrint={(id) =>
                setSelectedForPrintIds((prev) =>
                  prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
                )
              }
              onSelectAllFiltered={(ids) =>
                setSelectedForPrintIds((prev) => Array.from(new Set([...prev, ...ids])))
              }
              onClearPrintSelection={() => setSelectedForPrintIds([])}
              onSaveDossier={handleSaveDossier}
              onUpdateDossier={handleUpdateDossier}
              onDeleteDossier={handleDeleteDossier}
              onLoadDossier={handleLoadDossier}
              onProjectDossier={handleOpenDossierInBoard}
              onCreateNewChallenge={() => handleCreateBlank()}
              onAddBatchToBank={handleAddBatchToBank}
              onEditChallenge={(ch) => {
                setCurrentChallenge(ch);
                setPreviewScope('current');
                setGeneratorTab('challenge');
                setActiveView('generator');
              }}
              onDuplicateChallenge={handleDuplicateChallenge}
              onDeleteChallenge={handleDeleteChallenge}
              onToggleFavorite={handleToggleFavoriteChallenge}
              onUpdateTags={handleUpdateChallengeTags}
              isExportingPdf={isExportingPdf}
              onPrintSingle={(ch) => handleDownloadPdf('current', ch)}
              onNativePrintSingle={(ch) => triggerPrint('current', ch)}
              onPrintSelected={() => handleDownloadPdf('batch')}
              onNativePrintSelected={() => triggerPrint('batch')}
              onPrintChallengeList={handleDownloadPdfList}
              onNativePrintChallengeList={triggerPrintList}
              onExportJson={handleExportJson}
              onImportJson={handleImportJson}
              onResetOfficial={handleResetOfficial}
              feedbackMessage={saveFeedback}
            />
          )}

          {activeView === 'resources' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div className="max-w-2xl">
                  <h1 className="font-display text-2xl sm:text-[1.75rem] font-bold tracking-tight text-[#1F2429]">
                    Recursos i Didàctica Matemàtica
                  </h1>
                  <p className="mt-1 text-sm leading-relaxed text-stone-600">
                    Estratègies pels 4 processos del Decret 175/2022, eines pràctiques d’aula, mapa curricular i fonts pedagògiques.
                  </p>
                </div>
                <div
                  role="tablist"
                  aria-label="Seccions de recursos didàctics"
                  className="flex flex-wrap items-center gap-1 rounded-2xl border border-[#E7E0D3] bg-[#F3EDE2] p-1"
                >
                  {(
                    [
                      {id: 'guide', label: 'Guia d’Estratègies'},
                      {id: 'didactics', label: 'Didàctica a l’Aula'},
                      {id: 'matrix', label: 'Mapa Curricular'},
                      {id: 'sources', label: 'Fonts i Referents'},
                    ] as {id: ResourcesSubTab; label: string}[]
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={resourcesSubTab === tab.id}
                      onClick={() => setResourcesSubTab(tab.id)}
                      className={`whitespace-nowrap rounded-xl px-3.5 py-2 text-xs font-semibold transition-all ${
                        resourcesSubTab === tab.id
                          ? 'bg-white text-teal-900 shadow-2xs'
                          : 'text-stone-600 hover:bg-white/60 hover:text-[#1F2429]'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>

              {resourcesSubTab === 'guide' ? (
                <StrategyGuideView
                  onCreateWithStrategy={(strategyId, level) =>
                    handleCreateBlank(strategyId, undefined, level)
                  }
                  activeIntroTitle={worksheetOptions.conceptIntroTitle ?? ''}
                  activeIntroText={worksheetOptions.conceptIntroText ?? ''}
                  onApplyWorksheetIntro={(title, text) => {
                    setWorksheetOptions((prev) => ({
                      ...prev,
                      conceptIntroTitle: title,
                      conceptIntroText: text,
                    }));
                    showToast('Introducció conceptual afegida a la capçalera de les fitxes A4.');
                  }}
                  onClearWorksheetIntro={() => {
                    setWorksheetOptions((prev) => ({
                      ...prev,
                      conceptIntroTitle: '',
                      conceptIntroText: '',
                    }));
                    showToast('S’ha tret la introducció conceptual de les fitxes.');
                  }}
                  onOpenWorksheetPreview={() => {
                    setGeneratorTab('worksheet');
                    setActiveView('generator');
                  }}
                />
              ) : resourcesSubTab === 'didactics' ? (
                <DidacticsToolkitView />
              ) : resourcesSubTab === 'matrix' ? (
                <CurriculumMatrixView
                  challenges={challenges}
                  onCreateFromPair={(strategyId, topicId, level) =>
                    handleCreateBlank(strategyId, topicId, level)
                  }
                  onOpenChallenge={(ch) => {
                    setCurrentChallenge(ch);
                    setPreviewScope('current');
                    setGeneratorTab('challenge');
                    setActiveView('generator');
                  }}
                />
              ) : (
                <PedagogicalSourcesView />
              )}
            </div>
          )}

          {activeView === 'board' && (
            <BoardModeView
              challenge={currentChallenge ?? challenges[0] ?? OFFICIAL_CHALLENGES[0]}
              challenges={challenges}
              dossiers={dossiers}
              activeDossierId={boardDossierId}
              onSelectDossierId={setBoardDossierId}
              onSelectChallenge={setCurrentChallenge}
              onBackToGenerator={() => setActiveView('generator')}
            />
          )}
          </Suspense>
        </main>
      </div>

      {/* First-visit onboarding modal */}
      {showWelcomeModal && (
        <WelcomeModal
          onClose={handleCloseWelcome}
          onNavigate={handleWelcomeNavigate}
        />
      )}

      {/* Generator engine & optional Gemini API key modal */}
      {showEngineSettings && (
        <EngineSettingsModal
          onClose={() => setShowEngineSettings(false)}
          serverStatus={serverAiStatus}
          onStatusUpdated={setServerAiStatus}
        />
      )}

      {/* Offscreen A4 Capture Container for direct PDF download */}
      {pdfExportJob && (
        <div
          ref={pdfCaptureRef}
          aria-hidden="true"
          className="pdf-export-root fixed -left-[12000px] top-0 z-[-1] bg-white pointer-events-none"
        >
          <PrintableWorksheet
            challenges={pdfExportJob.challenges}
            options={worksheetOptions}
          />
        </div>
      )}

      {/* Print-only A4 Output Container */}
      <div className="print-only-root hidden print:block">
        <PrintableWorksheet
          challenges={challengesToPrint}
          options={worksheetOptions}
        />
      </div>
    </div>
  );
}
