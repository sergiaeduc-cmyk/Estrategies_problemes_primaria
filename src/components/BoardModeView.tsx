import React, {useEffect, useMemo, useState} from 'react';
import {
  Blocks,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Edit3,
  Eye,
  EyeOff,
  FolderOpen,
  HelpCircle,
  Highlighter,
  Lightbulb,
  Lock,
  Maximize2,
  MessageSquare,
  Minimize2,
  MonitorPlay,
  Moon,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Sun,
  Unlock,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  getCycleForLevel,
  getCycleInfo,
  getProcessById,
  MATH_TOPICS,
  STRATEGIES,
} from '../data/gimcamaticaData';
import type {Challenge, SavedDossier} from '../types/gimcamatica';
import {
  buildAutomaticNumberlessStatement,
  buildStatementWithoutQuestion,
  extractQuestionSentence,
  renderEasyReadingStatement,
} from '../utils/easyReading';
import {isSpeechSupported, speakCatalanText, stopSpeaking} from '../utils/speechReader';
import {ChallengeDiagram} from './ChallengeDiagram';

interface BoardModeViewProps {
  challenge: Challenge;
  challenges: Challenge[];
  dossiers?: SavedDossier[];
  activeDossierId?: string | null;
  onSelectDossierId?: (id: string | null) => void;
  onSelectChallenge: (challenge: Challenge) => void;
  onBackToGenerator: () => void;
}

type BoardTextSize = 'normal' | 'large' | 'xlarge';
type BoardTheme = 'light' | 'dark';
type RevealStage = 'notice' | 'data' | 'full';

export const BoardModeView: React.FC<BoardModeViewProps> = ({
  challenge,
  challenges,
  dossiers = [],
  activeDossierId = null,
  onSelectDossierId,
  onSelectChallenge,
  onBackToGenerator,
}) => {
  const [textSize, setTextSize] = useState<BoardTextSize>('large');
  const [boardTheme, setBoardTheme] = useState<BoardTheme>('light');
  const [revealStage, setRevealStage] = useState<RevealStage>('full');
  const [showDiagram, setShowDiagram] = useState(true);
  const [showHint, setShowHint] = useState(false);
  const [showHintLevel2, setShowHintLevel2] = useState(false);
  const [easyReading, setEasyReading] = useState(false);
  const [showGuidingQuestions, setShowGuidingQuestions] = useState(false);
  const [showManipulatives, setShowManipulatives] = useState(false);
  const [showHighCeiling, setShowHighCeiling] = useState(false);
  const [showTeacherGuide, setShowTeacherGuide] = useState(false);
  const [showSolution, setShowSolution] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [simplifiedMode, setSimplifiedMode] = useState(false);

  // Interactive Click-to-Reveal Notice & Wonder sequence state
  const [interactiveSequence, setInteractiveSequence] = useState(false);
  const [nwStep, setNwStep] = useState<number>(1);
  const [nwShowHint1, setNwShowHint1] = useState(false);
  const [nwShowHint2, setNwShowHint2] = useState(false);
  const [nwShowSolution, setNwShowSolution] = useState(false);

  // Simple classroom countdown timer (default 10 minutes)
  const [timerSeconds, setTimerSeconds] = useState<number>(600);
  const [timerRunning, setTimerRunning] = useState(false);

  useEffect(() => {
    if (!timerRunning) return;
    const interval = window.setInterval(() => {
      setTimerSeconds((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [timerRunning]);

  useEffect(() => {
    const handleFsChange = () => {
      const fsActive = Boolean(document.fullscreenElement);
      setIsFullscreen(fsActive);
      if (!fsActive) {
        setSimplifiedMode(false);
      }
    };
    document.addEventListener('fullscreenchange', handleFsChange);
    return () => document.removeEventListener('fullscreenchange', handleFsChange);
  }, []);

  // Escape key exits simplified live-projection mode cleanly
  useEffect(() => {
    if (!simplifiedMode) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSimplifiedMode(false);
        if (document.fullscreenElement) {
          document.exitFullscreen().catch(() => {});
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [simplifiedMode]);

  // Reset teacher reveal toggles & Notice & Wonder sequence when switching to another challenge
  useEffect(() => {
    setShowHint(false);
    setShowHintLevel2(false);
    setShowGuidingQuestions(false);
    setShowHighCeiling(false);
    setShowTeacherGuide(false);
    setShowSolution(false);
    setNwStep(1);
    setNwShowHint1(false);
    setNwShowHint2(false);
    setNwShowSolution(false);
    stopSpeaking();
    setIsSpeaking(false);
  }, [challenge.id]);

  const [isSpeaking, setIsSpeaking] = useState(false);
  const speechAvailable = isSpeechSupported();

  useEffect(() => {
    return () => stopSpeaking();
  }, []);

  const activeDossier = useMemo(
    () => (activeDossierId ? dossiers.find((d) => d.id === activeDossierId) ?? null : null),
    [dossiers, activeDossierId],
  );

  const scopedChallenges = useMemo(() => {
    if (!activeDossier) return challenges;
    const byId = new Map(challenges.map((c) => [c.id, c]));
    const list = activeDossier.challengeIds
      .map((id) => byId.get(id))
      .filter((c): c is Challenge => Boolean(c));
    return list.length > 0 ? list : challenges;
  }, [activeDossier, challenges]);

  const currentIndex = useMemo(
    () => scopedChallenges.findIndex((c) => c.id === challenge.id),
    [scopedChallenges, challenge.id],
  );

  const strategy = STRATEGIES.find((s) => s.id === challenge.strategyId) ?? STRATEGIES[0];
  const curriculumProcess = getProcessById(strategy.processId);
  const topic = MATH_TOPICS.find((t) => t.id === challenge.topicId) ?? MATH_TOPICS[0];
  const cycleInfo = getCycleInfo(getCycleForLevel(challenge.level));

  const numberlessText = useMemo(
    () =>
      challenge.numberlessStatement?.trim() ||
      buildAutomaticNumberlessStatement(challenge.statement),
    [challenge.numberlessStatement, challenge.statement],
  );

  const dataWithoutQuestionText = useMemo(
    () => buildStatementWithoutQuestion(challenge.statement),
    [challenge.statement],
  );

  const questionText = useMemo(
    () => extractQuestionSentence(challenge.statement),
    [challenge.statement],
  );

  const displayedStatement = useMemo(() => {
    if (revealStage === 'notice') {
      return numberlessText;
    }
    if (revealStage === 'data') {
      return dataWithoutQuestionText;
    }
    return challenge.statement;
  }, [challenge.statement, dataWithoutQuestionText, numberlessText, revealStage]);

  const handleToggleReadAloud = () => {
    if (isSpeaking) {
      stopSpeaking();
      setIsSpeaking(false);
      return;
    }
    const textToRead = interactiveSequence
      ? nwStep === 1
        ? numberlessText
        : nwStep === 2
          ? dataWithoutQuestionText
          : challenge.statement
      : displayedStatement;
    const fullSpeech = `${challenge.title}. ${textToRead}`;
    speakCatalanText(fullSpeech, {
      onStart: () => setIsSpeaking(true),
      onEnd: () => setIsSpeaking(false),
    });
  };

  const startInteractiveSequence = () => {
    setInteractiveSequence(true);
    setNwStep(1);
    setNwShowHint1(false);
    setNwShowHint2(false);
    setNwShowSolution(false);
    setShowSolution(false);
  };

  const resetInteractiveSequence = () => {
    setNwStep(1);
    setNwShowHint1(false);
    setNwShowHint2(false);
    setNwShowSolution(false);
    setShowSolution(false);
  };

  const isDark = boardTheme === 'dark';

  const titleSizeClass =
    textSize === 'xlarge'
      ? 'text-3xl sm:text-4xl lg:text-5xl'
      : textSize === 'large'
        ? 'text-2xl sm:text-3xl lg:text-4xl'
        : 'text-xl sm:text-2xl lg:text-3xl';

  const statementSizeClass =
    textSize === 'xlarge'
      ? 'text-2xl sm:text-3xl lg:text-[2.5rem] leading-[1.38]'
      : textSize === 'large'
        ? 'text-xl sm:text-2xl lg:text-[2rem] leading-[1.42]'
        : 'text-lg sm:text-xl lg:text-2xl leading-relaxed';

  const scaffoldSizeClass =
    textSize === 'xlarge'
      ? 'text-lg sm:text-xl lg:text-2xl leading-relaxed'
      : textSize === 'large'
        ? 'text-base sm:text-lg lg:text-xl leading-relaxed'
        : 'text-sm sm:text-base lg:text-lg leading-relaxed';

  const handleStepChallenge = (delta: number) => {
    if (scopedChallenges.length === 0) return;
    const baseIdx = currentIndex >= 0 ? currentIndex : 0;
    const nextIdx = (baseIdx + delta + scopedChallenges.length) % scopedChallenges.length;
    onSelectChallenge(scopedChallenges[nextIdx]);
  };

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Ignore if embedded iframe denies fullscreen API
    }
  };

  const enterSimplifiedProjection = async () => {
    // Automatically hide solutions & teacher conversation guide before projecting
    setShowSolution(false);
    setShowTeacherGuide(false);
    setNwShowSolution(false);
    setSimplifiedMode(true);
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      }
    } catch {
      // Gracefully keep full-viewport fixed overlay when iframe restricts native fullscreen
    }
  };

  const exitSimplifiedProjection = async () => {
    setSimplifiedMode(false);
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      }
    } catch {
      // Ignore exit fullscreen error
    }
  };

  // Classroom PDI keyboard shortcuts: ArrowLeft/Right/Space phases, PageUp/PageDown or Shift+Arrows slides, P hint, S solution, F fullscreen, T timer, R read aloud
  useEffect(() => {
    const stages: RevealStage[] = ['notice', 'data', 'full'];
    const handleBoardKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }

      // Slide navigation for presentation remotes / dossier projection
      if (e.key === 'PageDown' || (e.shiftKey && e.key === 'ArrowRight')) {
        e.preventDefault();
        handleStepChallenge(1);
        return;
      }
      if (e.key === 'PageUp' || (e.shiftKey && e.key === 'ArrowLeft')) {
        e.preventDefault();
        handleStepChallenge(-1);
        return;
      }

      const key = e.key.toLowerCase();
      if (e.key === 'ArrowRight' || (e.key === ' ' && target?.tagName !== 'BUTTON')) {
        if (e.key === ' ') e.preventDefault();
        if (interactiveSequence) {
          setNwStep((s) => Math.min(3, s + 1));
        } else {
          setRevealStage((curr) => {
            const idx = stages.indexOf(curr);
            return stages[Math.min(stages.length - 1, idx + 1)];
          });
        }
        return;
      }
      if (e.key === 'ArrowLeft') {
        if (interactiveSequence) {
          setNwStep((s) => Math.max(1, s - 1));
        } else {
          setRevealStage((curr) => {
            const idx = stages.indexOf(curr);
            return stages[Math.max(0, idx - 1)];
          });
        }
        return;
      }
      if (key === 'p') {
        if (interactiveSequence) {
          setNwShowHint1((v) => !v);
        } else {
          setShowHint((v) => !v);
        }
        return;
      }
      if (key === 's') {
        if (interactiveSequence) {
          setNwShowSolution((v) => !v);
        } else {
          setShowSolution((v) => !v);
        }
        return;
      }
      if (key === 'f') {
        toggleFullscreen();
        return;
      }
      if (key === 't') {
        setTimerRunning((v) => !v);
        return;
      }
      if (key === 'r' && speechAvailable) {
        handleToggleReadAloud();
      }
    };

    window.addEventListener('keydown', handleBoardKeyDown);
    return () => window.removeEventListener('keydown', handleBoardKeyDown);
  }, [interactiveSequence, scopedChallenges, currentIndex, isSpeaking, displayedStatement, nwStep]);

  const formatClock = (totalSec: number) => {
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  return (
    <div
      className={
        simplifiedMode
          ? `fixed inset-0 z-50 flex flex-col justify-between overflow-y-auto px-6 py-8 sm:px-12 sm:py-10 lg:px-16 lg:py-12 transition-colors ${
              isDark ? 'bg-slate-950 text-slate-50' : 'bg-white text-slate-950'
            }`
          : 'space-y-5'
      }
    >
      {/* Editorial Section Title & Simplified Projection Primary Action (hidden in simplified live projection) */}
      {!simplifiedMode && (
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="min-w-0 max-w-2xl">
            <h1 className="font-display text-2xl sm:text-[1.75rem] font-bold tracking-tight text-slate-950">
              Mode Pissarra · Projecció a l’aula
            </h1>
            <p className="mt-1 text-sm leading-relaxed text-slate-600">
              Projecta el repte en gran format per a tota la classe, guia la rutina Notice &amp; Wonder i activa la visualització simplificada per amagar solucions i controls docents.
            </p>
          </div>
          <button
            type="button"
            onClick={enterSimplifiedProjection}
            className="inline-flex items-center gap-2 whitespace-nowrap rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-teal-800 shadow-xs shrink-0"
          >
            <MonitorPlay className="h-4 w-4 shrink-0" />
            <span>Visualització simplificada (PDI)</span>
          </button>
        </div>
      )}

      {/* Teacher PDI Control Strip (hidden automatically in Visualització simplificada) */}
      {!simplifiedMode && (
      <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-xs">
        {/* Challenge & Dossier Slide Navigation */}
        <div className="flex flex-wrap items-center gap-2">
          {dossiers.length > 0 && onSelectDossierId && (
            <div className="flex items-center gap-1.5 rounded-lg border border-teal-200 bg-teal-50/60 px-2 py-1">
              <FolderOpen className="h-3.5 w-3.5 shrink-0 text-teal-700" />
              <select
                aria-label="Projectar dossier sencer (diapositives)"
                value={activeDossier?.id ?? '__ALL__'}
                onChange={(e) => {
                  const val = e.target.value;
                  if (val === '__ALL__') {
                    onSelectDossierId(null);
                    return;
                  }
                  onSelectDossierId(val);
                  const pickedDossier = dossiers.find((d) => d.id === val);
                  if (pickedDossier) {
                    const byId = new Map(challenges.map((c) => [c.id, c]));
                    const first = pickedDossier.challengeIds
                      .map((id) => byId.get(id))
                      .find((c): c is Challenge => Boolean(c));
                    if (first) onSelectChallenge(first);
                  }
                }}
                className="max-w-[180px] truncate bg-transparent text-xs font-semibold text-teal-950 focus:outline-none"
              >
                <option value="__ALL__">Tots els reptes ({challenges.length})</option>
                {dossiers.map((d) => (
                  <option key={d.id} value={d.id}>
                    Dossier: {d.name} ({d.challengeIds.length})
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 p-0.5">
            <button
              type="button"
              onClick={() => handleStepChallenge(-1)}
              disabled={scopedChallenges.length <= 1}
              aria-label="Repte anterior"
              title="Diapositiva anterior (PageUp o Shift+←)"
              className="flex h-8 w-8 items-center justify-center rounded-md text-slate-700 transition-colors hover:bg-white disabled:opacity-40"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <select
              aria-label="Seleccionar repte per projectar"
              value={currentIndex >= 0 ? challenge.id : ''}
              onChange={(e) => {
                const picked = scopedChallenges.find((c) => c.id === e.target.value);
                if (picked) onSelectChallenge(picked);
              }}
              className="max-w-[220px] sm:max-w-[270px] truncate rounded-md bg-transparent px-2 py-1 text-xs font-semibold text-slate-900 focus:outline-none"
            >
              {currentIndex < 0 && (
                <option value="">{challenge.title} (no desat)</option>
              )}
              {scopedChallenges.map((c, idx) => (
                <option key={c.id} value={c.id}>
                  {idx + 1}/{scopedChallenges.length} · {c.title}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => handleStepChallenge(1)}
              disabled={scopedChallenges.length <= 1}
              aria-label="Següent repte"
              title="Diapositiva següent (PageDown o Shift+→)"
              className="flex h-8 w-8 items-center justify-center rounded-md text-slate-700 transition-colors hover:bg-white disabled:opacity-40"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          {speechAvailable && (
            <button
              type="button"
              onClick={handleToggleReadAloud}
              title={isSpeaking ? 'Aturar lectura en veu alta (R)' : 'Llegir l’enunciat en veu alta en català (R)'}
              className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                isSpeaking
                  ? 'border-teal-700 bg-teal-700 text-white'
                  : 'border-slate-300 bg-white text-slate-700 hover:border-teal-400 hover:bg-teal-50/70 hover:text-teal-900'
              }`}
            >
              {isSpeaking ? (
                <VolumeX className="h-3.5 w-3.5" />
              ) : (
                <Volume2 className="h-3.5 w-3.5 text-teal-700" />
              )}
              <span>{isSpeaking ? 'Aturar veu' : 'Llegir'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={onBackToGenerator}
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <Edit3 className="h-3.5 w-3.5" />
            <span>Anar al Taller</span>
          </button>
        </div>

        {/* Display Size, Theme & Classroom Timer */}
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Font Scale */}
          <div className="flex items-center gap-0.5 rounded-lg border border-slate-200 bg-slate-100 p-0.5">
            {(
              [
                {id: 'normal', label: 'A'},
                {id: 'large', label: 'A+'},
                {id: 'xlarge', label: 'A++'},
              ] as {id: BoardTextSize; label: string}[]
            ).map((sz) => (
              <button
                key={sz.id}
                type="button"
                onClick={() => setTextSize(sz.id)}
                title={
                  sz.id === 'normal'
                    ? 'Mida estàndard'
                    : sz.id === 'large'
                      ? 'Mida gran per a PDI'
                      : 'Mida molt gran'
                }
                className={`whitespace-nowrap rounded-md px-2.5 py-1 font-mono text-xs font-semibold transition-colors ${
                  textSize === sz.id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {sz.label}
              </button>
            ))}
          </div>

          {/* Board Contrast Theme */}
          <div className="flex items-center gap-0.5 rounded-lg border border-slate-200 bg-slate-100 p-0.5">
            <button
              type="button"
              onClick={() => setBoardTheme('light')}
              className={`inline-flex items-center gap-1 whitespace-nowrap rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                boardTheme === 'light'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Sun className="h-3.5 w-3.5" />
              <span>Clar</span>
            </button>
            <button
              type="button"
              onClick={() => setBoardTheme('dark')}
              className={`inline-flex items-center gap-1 whitespace-nowrap rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                boardTheme === 'dark'
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Moon className="h-3.5 w-3.5" />
              <span>Fosc</span>
            </button>
          </div>

          {/* Classroom Timer */}
          <div className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1">
            <Clock className="h-3.5 w-3.5 text-teal-700 shrink-0" />
            <span
              className={`font-mono text-xs font-bold tabular-nums ${
                timerSeconds === 0 ? 'text-orange-700' : 'text-slate-900'
              }`}
            >
              {formatClock(timerSeconds)}
            </span>
            <button
              type="button"
              onClick={() => setTimerRunning((v) => !v)}
              aria-label={timerRunning ? 'Pausar temporitzador' : 'Iniciar temporitzador'}
              className="rounded p-1 text-slate-700 hover:bg-white"
            >
              {timerRunning ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
            </button>
            <button
              type="button"
              onClick={() => {
                setTimerRunning(false);
                setTimerSeconds(600);
              }}
              aria-label="Reiniciar a 10 minuts"
              className="rounded p-1 text-slate-500 hover:bg-white hover:text-slate-800"
            >
              <RotateCcw className="h-3 w-3" />
            </button>
            <div className="hidden sm:flex items-center gap-1 border-l border-slate-200 pl-1.5">
              {[5, 10, 15].map((mins) => (
                <button
                  key={mins}
                  type="button"
                  onClick={() => {
                    setTimerRunning(false);
                    setTimerSeconds(mins * 60);
                  }}
                  className="rounded px-1.5 py-0.5 font-mono text-[11px] font-medium text-slate-600 hover:bg-white hover:text-slate-900 tabular-nums"
                >
                  {mins}m
                </button>
              ))}
            </div>
          </div>

          {/* Scaffold Reveal Toggles */}
          <div className="flex flex-wrap items-center gap-1.5">
            {challenge.diagram.type !== 'none' && (
              <button
                type="button"
                onClick={() => setShowDiagram((v) => !v)}
                className={`inline-flex items-center gap-1 whitespace-nowrap rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                  showDiagram
                    ? 'border-teal-600 bg-teal-50 text-teal-900'
                    : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                {showDiagram ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                <span>Esquema</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setEasyReading((v) => !v)}
              title="Ressalta les dades clau i la pregunta dins de l’enunciat"
              className={`inline-flex items-center gap-1 whitespace-nowrap rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                easyReading
                  ? 'border-amber-500 bg-amber-50 text-amber-900'
                  : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Highlighter className="h-3.5 w-3.5" />
              <span>Lectura fàcil</span>
            </button>

            {challenge.hint && (
              <button
                type="button"
                onClick={() => setShowHint((v) => !v)}
                className={`inline-flex items-center gap-1 whitespace-nowrap rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                  showHint
                    ? 'border-orange-500 bg-orange-50 text-orange-900'
                    : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                <Lightbulb className="h-3.5 w-3.5" />
                <span>{challenge.hintLevel2?.trim() ? 'Pista 1' : 'Pista'}</span>
              </button>
            )}

            {challenge.hintLevel2?.trim() && (
              <button
                type="button"
                onClick={() => setShowHintLevel2((v) => !v)}
                className={`inline-flex items-center gap-1 whitespace-nowrap rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                  showHintLevel2
                    ? 'border-amber-500 bg-amber-50 text-amber-900'
                    : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                <Lightbulb className="h-3.5 w-3.5" />
                <span>Pista 2</span>
              </button>
            )}

            {challenge.startingQuestions.some((q) => q.trim()) && (
              <button
                type="button"
                onClick={() => setShowGuidingQuestions((v) => !v)}
                className={`inline-flex items-center gap-1 whitespace-nowrap rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                  showGuidingQuestions
                    ? 'border-teal-600 bg-teal-50 text-teal-900'
                    : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                <HelpCircle className="h-3.5 w-3.5" />
                <span>Preguntes</span>
              </button>
            )}

            {challenge.manipulatives && challenge.manipulatives.length > 0 && (
              <button
                type="button"
                onClick={() => setShowManipulatives((v) => !v)}
                className={`inline-flex items-center gap-1 whitespace-nowrap rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                  showManipulatives
                    ? 'border-teal-600 bg-teal-50 text-teal-900'
                    : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                <Blocks className="h-3.5 w-3.5" />
                <span>Materials</span>
              </button>
            )}

            {challenge.highCeilingExtension?.trim() && (
              <button
                type="button"
                onClick={() => setShowHighCeiling((v) => !v)}
                className={`inline-flex items-center gap-1 whitespace-nowrap rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                  showHighCeiling
                    ? 'border-amber-500 bg-amber-50 text-amber-900'
                    : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>Sostre alt</span>
              </button>
            )}

            {challenge.teacherGuide && (
              <button
                type="button"
                onClick={() => setShowTeacherGuide((v) => !v)}
                className={`inline-flex items-center gap-1 whitespace-nowrap rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                  showTeacherGuide
                    ? 'border-slate-800 bg-slate-800 text-white'
                    : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                <MessageSquare className="h-3.5 w-3.5" />
                <span>Guia docent</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setShowSolution((v) => !v)}
              className={`inline-flex items-center gap-1 whitespace-nowrap rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                showSolution
                  ? 'border-slate-900 bg-slate-900 text-white'
                  : 'border-slate-300 bg-white text-slate-800 hover:bg-slate-50'
              }`}
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span>{showSolution ? 'Amagar solució' : 'Mostrar solució'}</span>
            </button>

            <button
              type="button"
              onClick={toggleFullscreen}
              title={isFullscreen ? 'Sortir de pantalla completa' : 'Pantalla completa per a PDI'}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
            >
              {isFullscreen ? (
                <Minimize2 className="h-3.5 w-3.5" />
              ) : (
                <Maximize2 className="h-3.5 w-3.5" />
              )}
            </button>
          </div>
        </div>

        {/* Progressive Notice & Wonder Stage Bar */}
        <div className="flex w-full flex-wrap items-center justify-between gap-2.5 border-t border-slate-100 pt-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-slate-700">
              Rutina d’aula (Notice &amp; Wonder):
            </span>
            <button
              type="button"
              onClick={() =>
                interactiveSequence
                  ? setInteractiveSequence(false)
                  : startInteractiveSequence()
              }
              aria-pressed={interactiveSequence}
              className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border px-3 py-1 text-xs font-semibold transition-colors ${
                interactiveSequence
                  ? 'border-teal-700 bg-teal-700 text-white shadow-2xs'
                  : 'border-teal-300 bg-teal-50/80 text-teal-900 hover:bg-teal-100'
              }`}
            >
              <Sparkles className="h-3.5 w-3.5 shrink-0" />
              <span>
                {interactiveSequence
                  ? 'Seqüència interactiva activa'
                  : 'Convertir en seqüència interactiva'}
              </span>
            </button>

            {!interactiveSequence && (
              <div className="inline-flex items-center gap-0.5 rounded-lg border border-slate-200 bg-slate-100 p-0.5">
                {(
                  [
                    {id: 'notice', label: '1. Sense nombres'},
                    {id: 'data', label: '2. Dades'},
                    {id: 'full', label: '3. Repte complet'},
                  ] as {id: RevealStage; label: string}[]
                ).map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => setRevealStage(st.id)}
                    className={`whitespace-nowrap rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                      revealStage === st.id
                        ? 'bg-teal-700 text-white shadow-2xs'
                        : 'text-slate-700 hover:bg-white'
                    }`}
                  >
                    {st.label}
                  </button>
                ))}
              </div>
            )}
          </div>
          <span className="text-[11px] text-slate-500">
            {interactiveSequence
              ? 'L’alumnat clica sobre cada bloc per revelar història → dades → pregunta, amb la solució amagada fins al final.'
              : revealStage === 'notice'
                ? 'Comença sense càlculs: què passa a la història i quines preguntes podem fer?'
                : revealStage === 'data'
                  ? 'Mostra els nombres: quines preguntes matemàtiques podríem resoldre?'
                  : 'Enunciat complet llest per resoldre en parelles o petit grup.'}
          </span>
        </div>

        <div className="hidden sm:flex w-full flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2 text-[10.5px] text-slate-400">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="font-semibold text-slate-500">Dreceres PDI:</span>
            <span><kbd className="rounded border border-slate-200 bg-slate-50 px-1 py-0.5 font-mono text-[10px] text-slate-600">←</kbd> <kbd className="rounded border border-slate-200 bg-slate-50 px-1 py-0.5 font-mono text-[10px] text-slate-600">→</kbd> fases</span>
            <span><kbd className="rounded border border-slate-200 bg-slate-50 px-1 py-0.5 font-mono text-[10px] text-slate-600">Shift+←/→</kbd> diapositives</span>
            <span><kbd className="rounded border border-slate-200 bg-slate-50 px-1 py-0.5 font-mono text-[10px] text-slate-600">P</kbd> pista</span>
            <span><kbd className="rounded border border-slate-200 bg-slate-50 px-1 py-0.5 font-mono text-[10px] text-slate-600">S</kbd> solució</span>
            <span><kbd className="rounded border border-slate-200 bg-slate-50 px-1 py-0.5 font-mono text-[10px] text-slate-600">R</kbd> llegir</span>
            <span><kbd className="rounded border border-slate-200 bg-slate-50 px-1 py-0.5 font-mono text-[10px] text-slate-600">F</kbd> pantalla completa</span>
            <span><kbd className="rounded border border-slate-200 bg-slate-50 px-1 py-0.5 font-mono text-[10px] text-slate-600">T</kbd> temporitzador</span>
          </div>
          {activeDossier && (
            <span className="rounded-full bg-teal-50 px-2.5 py-0.5 text-[10.5px] font-semibold text-teal-800 ring-1 ring-inset ring-teal-200">
              Pissarra de Dossier: «{activeDossier.name}» · Diapositiva {Math.max(1, currentIndex + 1)}/{scopedChallenges.length}
            </span>
          )}
        </div>
      </section>
      )}

      {/* Main High-Legibility PDI Projection Surface */}
      <article
        className={
          simplifiedMode
            ? 'mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center pb-20 transition-colors'
            : `rounded-3xl border p-6 sm:p-10 lg:p-12 transition-colors ${
                isDark
                  ? 'border-slate-800 bg-slate-950 text-slate-50 shadow-xl'
                  : 'border-slate-200 bg-white text-slate-900 shadow-sm'
              }`
        }
      >
        {/* Quiet Unboxed Context Kicker */}
        <header
          className={`flex flex-wrap items-center justify-between gap-4 border-b pb-5 ${
            isDark ? 'border-slate-800' : 'border-slate-200'
          }`}
        >
          <div className="space-y-2">
            <div
              className={`flex flex-wrap items-center gap-2.5 text-sm sm:text-base font-medium ${
                isDark ? 'text-teal-300' : 'text-teal-800'
              }`}
            >
              {simplifiedMode ? (
                <>
                  <span>{challenge.level}</span>
                  <span aria-hidden="true">·</span>
                  <span>{topic.name}</span>
                </>
              ) : (
                <>
                  <span>Laboratori de Problemes</span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {cycleInfo.name} ({challenge.level})
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    Estratègia {String(strategy.id).padStart(2, '0')}: {strategy.name} ({strategy.verb})
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{topic.name}</span>
                  <span aria-hidden="true">·</span>
                  <span>{curriculumProcess.name}</span>
                  {challenge.difficulty && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        Nivell {challenge.difficulty}/5
                      </span>
                    </>
                  )}
                </>
              )}
            </div>

            <h1
              className={`font-display font-bold tracking-tight text-balance ${titleSizeClass} ${
                isDark ? 'text-white' : 'text-slate-950'
              }`}
            >
              {challenge.title}
            </h1>
          </div>

          {timerRunning || timerSeconds !== 600 ? (
            <div
              className={`shrink-0 rounded-2xl border px-5 py-3 text-right ${
                isDark
                  ? 'border-slate-800 bg-slate-900 text-teal-300'
                  : 'border-teal-200 bg-teal-50/70 text-teal-900'
              }`}
            >
              <div className="text-xs font-semibold opacity-80">Temps de treball</div>
              <div
                className={`font-mono text-2xl sm:text-3xl font-bold tabular-nums ${
                  timerSeconds === 0 ? 'text-orange-500' : ''
                }`}
              >
                {formatClock(timerSeconds)}
              </div>
            </div>
          ) : null}
        </header>

        {/* Main Projected Statement: Interactive Click-to-Reveal Notice & Wonder Sequence OR Classic View */}
        {interactiveSequence ? (
          <div className="mt-8 space-y-5">
            {/* Progress & Sequence Controls */}
            <div
              className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-4 py-3 ${
                isDark
                  ? 'border-slate-800 bg-slate-900/70 text-slate-200'
                  : 'border-slate-200 bg-slate-50/80 text-slate-700'
              }`}
            >
              <div className="flex flex-wrap items-center gap-2.5 text-xs sm:text-sm font-semibold">
                <span className={isDark ? 'text-teal-300' : 'text-teal-800'}>
                  Seqüència Notice &amp; Wonder · Pas {Math.min(nwStep, 3)} de 3
                </span>
                <span className="opacity-50" aria-hidden="true">
                  ·
                </span>
                <span className="font-normal opacity-80">
                  Clica sobre cada bloc per anar descobrint el problema
                </span>
              </div>
              <div className="flex items-center gap-2">
                {nwStep < 3 && (
                  <button
                    type="button"
                    onClick={() => setNwStep(3)}
                    className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors ${
                      isDark
                        ? 'border-teal-700 bg-teal-950/60 text-teal-200 hover:bg-teal-900'
                        : 'border-teal-300 bg-white text-teal-900 hover:bg-teal-50'
                    }`}
                  >
                    <Eye className="h-3.5 w-3.5" />
                    <span>Revelar blocs</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={resetInteractiveSequence}
                  className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors ${
                    isDark
                      ? 'border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Reiniciar</span>
                </button>
              </div>
            </div>

            {/* BLOC 1: Notice & Wonder — Situació sense nombres (sempre visible) */}
            <section
              className={`rounded-2xl border p-6 sm:p-8 space-y-5 transition-all ${
                isDark
                  ? 'border-teal-700/80 bg-slate-900/90'
                  : 'border-teal-200 bg-teal-50/40'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div
                  className={`flex items-center gap-2.5 text-xs sm:text-sm font-bold uppercase tracking-wider ${
                    isDark ? 'text-teal-300' : 'text-teal-800'
                  }`}
                >
                  <span
                    className={`inline-flex h-6 w-6 items-center justify-center rounded-full font-mono text-xs ${
                      isDark ? 'bg-teal-800 text-teal-100' : 'bg-teal-700 text-white'
                    }`}
                  >
                    1
                  </span>
                  <span>Què observes? Què et preguntes? (Sense nombres)</span>
                </div>
                <span className="font-mono text-xs opacity-60">Obert</span>
              </div>

              <p
                className={`font-medium tracking-normal ${statementSizeClass} ${
                  isDark ? 'text-slate-50' : 'text-slate-950'
                }`}
              >
                {numberlessText}
              </p>

              <div
                className={`grid grid-cols-1 gap-3 border-t pt-4 sm:grid-cols-2 ${
                  isDark
                    ? 'border-slate-800 text-slate-200'
                    : 'border-teal-200/80 text-slate-700'
                }`}
              >
                <div className={scaffoldSizeClass}>
                  <span className="font-bold">Què observes</span> en aquesta història?
                </div>
                <div className={scaffoldSizeClass}>
                  <span className="font-bold">Què et preguntes</span> o què t’agradaria saber?
                </div>
              </div>
            </section>

            {/* BLOC 2: Les dades (i esquema visual si n'hi ha) */}
            {nwStep < 2 ? (
              <button
                type="button"
                onClick={() => setNwStep(2)}
                className={`group flex w-full items-center justify-between gap-4 rounded-2xl border-2 border-dashed p-6 sm:p-7 text-left transition-all ${
                  isDark
                    ? 'border-teal-600/70 bg-slate-900/60 text-slate-100 hover:border-teal-400 hover:bg-slate-900'
                    : 'border-teal-400 bg-white text-slate-900 hover:border-teal-600 hover:bg-teal-50/40 shadow-xs'
                }`}
              >
                <div className="flex items-center gap-4 min-w-0">
                  <span
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl font-mono text-sm font-bold transition-colors ${
                      isDark
                        ? 'bg-teal-900 text-teal-200 group-hover:bg-teal-700 group-hover:text-white'
                        : 'bg-teal-100 text-teal-900 group-hover:bg-teal-700 group-hover:text-white'
                    }`}
                  >
                    2
                  </span>
                  <div className="min-w-0">
                    <div className="font-display text-base sm:text-xl font-bold">
                      Pas 2 · Descobrir les dades del problema
                    </div>
                    <p
                      className={`mt-0.5 text-xs sm:text-sm ${
                        isDark ? 'text-slate-400' : 'text-slate-600'
                      }`}
                    >
                      Clica aquest bloc per revelar els nombres i l’esquema visual (sense mostrar encara la pregunta)
                    </p>
                  </div>
                </div>
                <span
                  className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl px-4 py-2 text-xs sm:text-sm font-semibold transition-colors ${
                    isDark
                      ? 'bg-teal-700 text-white group-hover:bg-teal-600'
                      : 'bg-teal-700 text-white group-hover:bg-teal-800'
                  }`}
                >
                  <Unlock className="h-4 w-4" />
                  <span>Revelar dades</span>
                </span>
              </button>
            ) : (
              <section
                className={`rounded-2xl border p-6 sm:p-8 space-y-5 transition-all ${
                  isDark
                    ? 'border-sky-700/70 bg-slate-900/90'
                    : 'border-sky-200 bg-sky-50/35'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div
                    className={`flex items-center gap-2.5 text-xs sm:text-sm font-bold uppercase tracking-wider ${
                      isDark ? 'text-sky-300' : 'text-sky-900'
                    }`}
                  >
                    <span
                      className={`inline-flex h-6 w-6 items-center justify-center rounded-full font-mono text-xs ${
                        isDark ? 'bg-sky-800 text-sky-100' : 'bg-sky-700 text-white'
                      }`}
                    >
                      2
                    </span>
                    <span>Dades revelades · Quines preguntes podríem resoldre?</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setNwStep(1);
                      setNwShowSolution(false);
                    }}
                    className="text-xs font-medium opacity-65 hover:opacity-100 hover:underline"
                  >
                    Tornar a tapar
                  </button>
                </div>

                <div
                  className={`grid grid-cols-1 gap-6 items-start ${
                    showDiagram && challenge.diagram.type !== 'none' ? 'lg:grid-cols-12' : ''
                  }`}
                >
                  <div
                    className={
                      showDiagram && challenge.diagram.type !== 'none' ? 'lg:col-span-7' : ''
                    }
                  >
                    <p
                      className={`font-medium tracking-normal ${statementSizeClass} ${
                        isDark ? 'text-slate-50' : 'text-slate-950'
                      }`}
                    >
                      {renderEasyReadingStatement(
                        dataWithoutQuestionText,
                        easyReading,
                        isDark ? 'dark' : 'light',
                      )}
                    </p>
                  </div>

                  {showDiagram && challenge.diagram.type !== 'none' && (
                    <aside className="lg:col-span-5">
                      <div
                        className={`rounded-2xl border p-4 sm:p-5 ${
                          isDark
                            ? 'border-slate-700 bg-white text-slate-900'
                            : 'border-slate-200 bg-white'
                        }`}
                      >
                        <ChallengeDiagram diagram={challenge.diagram} />
                      </div>
                    </aside>
                  )}
                </div>

                <div
                  className={`border-t pt-4 ${
                    isDark ? 'border-slate-800 text-sky-200' : 'border-sky-200/80 text-sky-950'
                  } ${scaffoldSizeClass}`}
                >
                  <span className="font-bold">Ara que coneixem els nombres:</span> quina pregunta
                  matemàtica creieu que ens farà el repte?
                </div>
              </section>
            )}

            {/* BLOC 3: La pregunta del repte */}
            {nwStep < 3 ? (
              <button
                type="button"
                onClick={() => setNwStep(3)}
                className={`group flex w-full items-center justify-between gap-4 rounded-2xl border-2 border-dashed p-6 sm:p-7 text-left transition-all ${
                  nwStep === 2
                    ? isDark
                      ? 'border-teal-500 bg-slate-900/80 text-slate-100 hover:border-teal-400'
                      : 'border-teal-500 bg-white text-slate-900 hover:bg-teal-50/40 shadow-xs'
                    : isDark
                      ? 'border-slate-800 bg-slate-900/35 text-slate-400 hover:border-slate-700 hover:text-slate-200'
                      : 'border-slate-200 bg-slate-50/60 text-slate-500 hover:border-slate-300 hover:bg-white hover:text-slate-800'
                }`}
              >
                <div className="flex items-center gap-4 min-w-0">
                  <span
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl font-mono text-sm font-bold transition-colors ${
                      nwStep === 2
                        ? isDark
                          ? 'bg-teal-800 text-teal-100 group-hover:bg-teal-600'
                          : 'bg-teal-700 text-white'
                        : isDark
                          ? 'bg-slate-800 text-slate-400'
                          : 'bg-slate-200 text-slate-600'
                    }`}
                  >
                    3
                  </span>
                  <div className="min-w-0">
                    <div className="font-display text-base sm:text-xl font-bold">
                      Pas 3 · Descobrir la pregunta del repte
                    </div>
                    <p className="mt-0.5 text-xs sm:text-sm opacity-80">
                      {nwStep === 2
                        ? 'Clica aquí per mostrar la pregunta final i començar a resoldre'
                        : 'Revela primer el Pas 2 o clica directament per obrir la pregunta'}
                    </p>
                  </div>
                </div>
                <span
                  className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl px-4 py-2 text-xs sm:text-sm font-semibold transition-colors ${
                    nwStep === 2
                      ? 'bg-teal-700 text-white group-hover:bg-teal-800'
                      : isDark
                        ? 'border border-slate-700 bg-slate-800 text-slate-300'
                        : 'border border-slate-300 bg-white text-slate-700'
                  }`}
                >
                  <Unlock className="h-4 w-4" />
                  <span>Revelar pregunta</span>
                </span>
              </button>
            ) : (
              <section
                className={`rounded-2xl border-2 p-6 sm:p-8 space-y-3 transition-all ${
                  isDark
                    ? 'border-teal-500 bg-teal-950/35 text-white'
                    : 'border-teal-600 bg-teal-50/70 text-slate-950'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div
                    className={`flex items-center gap-2.5 text-xs sm:text-sm font-bold uppercase tracking-wider ${
                      isDark ? 'text-teal-300' : 'text-teal-800'
                    }`}
                  >
                    <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-teal-700 font-mono text-xs text-white">
                      3
                    </span>
                    <span>El repte · Pregunta a resoldre</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setNwStep(2);
                      setNwShowSolution(false);
                    }}
                    className="text-xs font-medium opacity-65 hover:opacity-100 hover:underline"
                  >
                    Tornar a tapar
                  </button>
                </div>

                <p className={`font-display font-bold tracking-tight ${statementSizeClass}`}>
                  {renderEasyReadingStatement(
                    questionText,
                    easyReading,
                    isDark ? 'dark' : 'light',
                  )}
                </p>
              </section>
            )}

            {/* BLOC 4: Pistes interactives opcionals (disponibles quan la pregunta ja s'ha revelat) */}
            {nwStep >= 3 && (challenge.hint || challenge.hintLevel2?.trim()) && (
              <div className="space-y-3">
                {!nwShowHint1 ? (
                  <button
                    type="button"
                    onClick={() => setNwShowHint1(true)}
                    className={`flex w-full items-center justify-between gap-4 rounded-2xl border border-dashed px-6 py-4 text-left transition-colors ${
                      isDark
                        ? 'border-orange-500/50 bg-orange-950/20 text-orange-200 hover:bg-orange-950/40'
                        : 'border-orange-300 bg-orange-50/40 text-orange-950 hover:bg-orange-50'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <Lightbulb className="h-5 w-5 shrink-0 text-orange-600" />
                      <div>
                        <div className="text-sm sm:text-base font-bold">
                          Necessiteu una pista d’estratègia? (Opcional)
                        </div>
                        <p className="text-xs opacity-80">
                          Clica aquí només si el grup necessita una empenta per arrencar
                        </p>
                      </div>
                    </div>
                    <span className="shrink-0 whitespace-nowrap rounded-lg border border-orange-300 bg-white px-3 py-1.5 text-xs font-semibold text-orange-900">
                      Obrir Pista 1
                    </span>
                  </button>
                ) : (
                  <section
                    className={`rounded-2xl border p-6 space-y-3 ${
                      isDark
                        ? 'border-orange-500/40 bg-orange-950/30 text-orange-100'
                        : 'border-orange-200 bg-orange-50/70 text-slate-900'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div
                        className={`flex items-center gap-2 text-sm sm:text-base font-bold ${
                          isDark ? 'text-orange-300' : 'text-orange-800'
                        }`}
                      >
                        <Lightbulb className="h-5 w-5 shrink-0" />
                        <span>
                          {challenge.hintLevel2?.trim()
                            ? 'Pista 1 · Orientació estratègica'
                            : 'Pista d’estratègia'}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setNwShowHint1(false);
                          setNwShowHint2(false);
                        }}
                        className="text-xs font-medium opacity-70 hover:opacity-100 hover:underline"
                      >
                        Amagar pista
                      </button>
                    </div>
                    <p className={scaffoldSizeClass}>{challenge.hint}</p>

                    {challenge.hintLevel2?.trim() && (
                      <div
                        className={`border-t pt-3 ${
                          isDark ? 'border-orange-500/30' : 'border-orange-200'
                        }`}
                      >
                        {!nwShowHint2 ? (
                          <button
                            type="button"
                            onClick={() => setNwShowHint2(true)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400 bg-white px-3 py-1.5 text-xs font-semibold text-amber-950 hover:bg-amber-50"
                          >
                            <Lightbulb className="h-3.5 w-3.5 text-amber-600" />
                            <span>Clica per revelar la Pista 2 (més guiada)</span>
                          </button>
                        ) : (
                          <div className="space-y-1.5">
                            <div
                              className={`text-sm font-bold ${
                                isDark ? 'text-amber-300' : 'text-amber-900'
                              }`}
                            >
                              Pista 2 · Quasi resolutiva
                            </div>
                            <p className={scaffoldSizeClass}>{challenge.hintLevel2}</p>
                          </div>
                        )}
                      </div>
                    )}
                  </section>
                )}
              </div>
            )}

            {/* BLOC FINAL: Solució i posada en comú (ESTRICTAMENT AMAGADA fins al final; oculta en Visualització simplificada) */}
            {!simplifiedMode && (
              <div className="pt-2">
                {nwStep < 3 ? (
                  <div
                    className={`flex items-center justify-between gap-3 rounded-2xl border px-5 py-4 text-xs sm:text-sm ${
                      isDark
                        ? 'border-slate-800 bg-slate-900/40 text-slate-500'
                        : 'border-slate-200 bg-slate-50 text-slate-500'
                    }`}
                  >
                    <span className="inline-flex items-center gap-2.5 font-medium">
                      <Lock className="h-4 w-4 shrink-0" />
                      <span>
                        Pas final · Solució amagada fins que s’hagin revelat tots els blocs del repte (1 → 3)
                      </span>
                    </span>
                  </div>
                ) : !nwShowSolution ? (
                  <button
                    type="button"
                    onClick={() => setNwShowSolution(true)}
                    className={`group flex w-full items-center justify-between gap-4 rounded-2xl border-2 border-dashed p-5 sm:p-6 text-left transition-all ${
                      isDark
                        ? 'border-slate-700 bg-slate-900/60 text-slate-200 hover:border-teal-500 hover:bg-slate-900'
                        : 'border-slate-300 bg-slate-50/70 text-slate-800 hover:border-teal-600 hover:bg-teal-50/40'
                    }`}
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <Lock className="h-5 w-5 shrink-0 text-slate-500 group-hover:text-teal-700" />
                      <div className="min-w-0">
                        <div className="font-display text-sm sm:text-lg font-bold">
                          Pas final · Solució i posada en comú (amagada)
                        </div>
                        <p className="text-xs opacity-75">
                          Clica només al final de la sessió quan l’alumnat hagi compartit les seves estratègies
                        </p>
                      </div>
                    </div>
                    <span className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl bg-slate-900 px-4 py-2 text-xs sm:text-sm font-semibold text-white group-hover:bg-teal-700">
                      <CheckCircle2 className="h-4 w-4" />
                      <span>Revelar solució</span>
                    </span>
                  </button>
                ) : (
                  <section
                    className={`rounded-2xl border p-6 sm:p-8 space-y-4 ${
                      isDark
                        ? 'border-teal-700 bg-teal-950/40 text-slate-50'
                        : 'border-teal-300 bg-teal-50/60 text-slate-900'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div
                        className={`flex items-center gap-2 text-base sm:text-lg font-bold ${
                          isDark ? 'text-teal-300' : 'text-teal-900'
                        }`}
                      >
                        <CheckCircle2 className="h-5 w-5 shrink-0" />
                        <span>Posada en comú i resolució</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setNwShowSolution(false)}
                        className="text-xs font-medium opacity-70 hover:opacity-100 hover:underline"
                      >
                        Tornar a amagar
                      </button>
                    </div>

                    {challenge.solutionSteps.filter((s) => s.trim()).length > 0 && (
                      <ol className={`list-decimal space-y-2 pl-7 ${scaffoldSizeClass}`}>
                        {challenge.solutionSteps
                          .filter((step) => step.trim())
                          .map((step, idx) => (
                            <li key={idx}>{step}</li>
                          ))}
                      </ol>
                    )}

                    {challenge.finalAnswer && (
                      <div
                        className={`rounded-xl border px-5 py-3.5 font-display font-bold ${scaffoldSizeClass} ${
                          isDark
                            ? 'border-teal-600 bg-teal-900/60 text-white'
                            : 'border-teal-300 bg-white text-teal-950'
                        }`}
                      >
                        Resposta final: {challenge.finalAnswer}
                      </div>
                    )}
                  </section>
                )}
              </div>
            )}
          </div>
        ) : (
        <div
          className={`mt-8 grid grid-cols-1 gap-8 items-start ${
            showDiagram && challenge.diagram.type !== 'none' && revealStage !== 'notice'
              ? 'lg:grid-cols-12'
              : ''
          }`}
        >
          <section
            className={
              showDiagram && challenge.diagram.type !== 'none' && revealStage !== 'notice'
                ? 'lg:col-span-7'
                : ''
            }
          >
            <div
              className={`rounded-2xl border p-6 sm:p-8 ${
                isDark
                  ? 'border-teal-800/70 bg-slate-900/80'
                  : 'border-teal-200 bg-teal-50/35'
              }`}
            >
              {revealStage !== 'full' && (
                <div
                  className={`mb-3 text-xs sm:text-sm font-semibold ${
                    isDark ? 'text-teal-300' : 'text-teal-800'
                  }`}
                >
                  {revealStage === 'notice'
                    ? 'Fase 1 · Observo i pregunto (sense nombres ni pregunta)'
                    : 'Fase 2 · Dades conegudes (quina pregunta podríem fer?)'}
                </div>
              )}

              <p
                className={`font-medium tracking-normal ${statementSizeClass} ${
                  isDark ? 'text-slate-50' : 'text-slate-950'
                }`}
              >
                {renderEasyReadingStatement(
                  displayedStatement,
                  easyReading && revealStage === 'full',
                  isDark ? 'dark' : 'light',
                )}
              </p>

              {revealStage === 'notice' && (
                <div
                  className={`mt-6 grid grid-cols-1 gap-3 border-t pt-4 sm:grid-cols-2 ${
                    isDark
                      ? 'border-slate-800 text-slate-200'
                      : 'border-teal-200/80 text-slate-700'
                  }`}
                >
                  <div className={scaffoldSizeClass}>
                    <span className="font-bold">Què observes</span> en aquesta situació?
                  </div>
                  <div className={scaffoldSizeClass}>
                    <span className="font-bold">Què et preguntes</span> o què necessitaries saber?
                  </div>
                </div>
              )}

              {revealStage === 'data' && (
                <div
                  className={`mt-6 border-t pt-4 ${
                    isDark
                      ? 'border-slate-800 text-teal-200'
                      : 'border-teal-200/80 text-teal-900'
                  } ${scaffoldSizeClass}`}
                >
                  <span className="font-bold">Abans de veure la pregunta:</span> quines preguntes
                  matemàtiques podríem respondre amb aquestes dades?
                </div>
              )}
            </div>
          </section>

          {showDiagram && challenge.diagram.type !== 'none' && revealStage !== 'notice' && (
            <aside className="lg:col-span-5">
              <div
                className={`rounded-2xl border p-4 sm:p-5 ${
                  isDark
                    ? 'border-slate-700 bg-white text-slate-900'
                    : 'border-slate-200 bg-white'
                }`}
              >
                <ChallengeDiagram diagram={challenge.diagram} />
              </div>
            </aside>
          )}
        </div>
        )}

        {/* Concrete Manipulatives & High Ceiling Extension */}
        {(showManipulatives || showHighCeiling) && (
          <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-2">
            {showManipulatives &&
              challenge.manipulatives &&
              challenge.manipulatives.length > 0 && (
                <section
                  className={`rounded-2xl border p-5 ${
                    isDark
                      ? 'border-slate-800 bg-slate-900 text-slate-100'
                      : 'border-slate-200 bg-slate-50 text-slate-900'
                  }`}
                >
                  <div
                    className={`flex items-center gap-2 text-sm sm:text-base font-bold ${
                      isDark ? 'text-teal-300' : 'text-teal-800'
                    }`}
                  >
                    <Blocks className="h-5 w-5 shrink-0" />
                    <span>Materials manipulatius recomanats</span>
                  </div>
                  <p className={`mt-2 ${scaffoldSizeClass}`}>
                    {challenge.manipulatives.join(' · ')}
                  </p>
                  {challenge.lowThresholdEntry?.trim() && (
                    <p
                      className={`mt-2.5 border-t pt-2.5 text-sm sm:text-base ${
                        isDark
                          ? 'border-slate-800 text-slate-300'
                          : 'border-slate-200 text-slate-700'
                      }`}
                    >
                      <span className="font-bold">Porta baixa:</span> {challenge.lowThresholdEntry}
                    </p>
                  )}
                </section>
              )}

            {showHighCeiling && challenge.highCeilingExtension?.trim() && (
              <section
                className={`rounded-2xl border p-5 ${
                  isDark
                    ? 'border-amber-500/40 bg-amber-950/25 text-amber-100'
                    : 'border-amber-200 bg-amber-50/70 text-slate-900'
                }`}
              >
                <div
                  className={`flex items-center gap-2 text-sm sm:text-base font-bold ${
                    isDark ? 'text-amber-300' : 'text-amber-900'
                  }`}
                >
                  <Sparkles className="h-5 w-5 shrink-0" />
                  <span>Sostre alt · Vols anar més enllà?</span>
                </div>
                <p className={`mt-2 ${scaffoldSizeClass}`}>{challenge.highCeilingExtension}</p>
              </section>
            )}
          </div>
        )}

        {/* Progressive Classroom Scaffolds (revealed on teacher demand) */}
        {(showHint || showHintLevel2 || showGuidingQuestions) && (
          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2">
            {(showHint || showHintLevel2) && (challenge.hint || challenge.hintLevel2?.trim()) && (
              <section
                className={`rounded-2xl border p-6 space-y-3 ${
                  isDark
                    ? 'border-orange-500/40 bg-orange-950/30 text-orange-100'
                    : 'border-orange-200 bg-orange-50/70 text-slate-900'
                }`}
              >
                {showHint && challenge.hint && (
                  <div>
                    <div
                      className={`flex items-center gap-2 text-sm sm:text-base font-bold ${
                        isDark ? 'text-orange-300' : 'text-orange-800'
                      }`}
                    >
                      <Lightbulb className="h-5 w-5 shrink-0" />
                      <span>
                        {challenge.hintLevel2?.trim()
                          ? 'Pista 1 · Orientació estratègica'
                          : 'Pista d’estratègia'}
                      </span>
                    </div>
                    <p className={`mt-1.5 ${scaffoldSizeClass}`}>{challenge.hint}</p>
                  </div>
                )}

                {showHintLevel2 && challenge.hintLevel2?.trim() && (
                  <div
                    className={
                      showHint && challenge.hint
                        ? isDark
                          ? 'border-t border-orange-500/30 pt-3'
                          : 'border-t border-orange-200 pt-3'
                        : ''
                    }
                  >
                    <div
                      className={`flex items-center gap-2 text-sm sm:text-base font-bold ${
                        isDark ? 'text-amber-300' : 'text-amber-900'
                      }`}
                    >
                      <Lightbulb className="h-5 w-5 shrink-0" />
                      <span>Pista 2 · Quasi resolutiva</span>
                    </div>
                    <p className={`mt-1.5 ${scaffoldSizeClass}`}>{challenge.hintLevel2}</p>
                  </div>
                )}
              </section>
            )}

            {showGuidingQuestions &&
              challenge.startingQuestions.some((q) => q.trim()) && (
                <section
                  className={`rounded-2xl border p-6 ${
                    isDark
                      ? 'border-slate-800 bg-slate-900 text-slate-100'
                      : 'border-slate-200 bg-slate-50 text-slate-900'
                  }`}
                >
                  <div
                    className={`flex items-center gap-2 text-sm sm:text-base font-bold ${
                      isDark ? 'text-teal-300' : 'text-teal-800'
                    }`}
                  >
                    <HelpCircle className="h-5 w-5 shrink-0" />
                    <span>Per començar a pensar</span>
                  </div>
                  <ul className={`mt-2 list-disc space-y-2 pl-6 ${scaffoldSizeClass}`}>
                    {challenge.startingQuestions
                      .filter((q) => q.trim())
                      .map((q, idx) => (
                        <li key={idx}>{q}</li>
                      ))}
                  </ul>
                </section>
              )}
          </div>
        )}

        {/* Teacher Debrief Solution Reveal (hidden in simplified projection & in interactive sequence where Bloc 5 controls it) */}
        {!simplifiedMode && !interactiveSequence && showSolution && (
          <section
            className={`mt-8 rounded-2xl border p-6 sm:p-8 space-y-4 ${
              isDark
                ? 'border-teal-700 bg-teal-950/40 text-slate-50'
                : 'border-teal-300 bg-teal-50/60 text-slate-900'
            }`}
          >
            <div
              className={`flex items-center gap-2 text-base sm:text-lg font-bold ${
                isDark ? 'text-teal-300' : 'text-teal-900'
              }`}
            >
              <CheckCircle2 className="h-5 w-5 shrink-0" />
              <span>Posada en comú i resolució</span>
            </div>

            {challenge.solutionSteps.filter((s) => s.trim()).length > 0 && (
              <ol className={`list-decimal space-y-2 pl-7 ${scaffoldSizeClass}`}>
                {challenge.solutionSteps
                  .filter((step) => step.trim())
                  .map((step, idx) => (
                    <li key={idx}>{step}</li>
                  ))}
              </ol>
            )}

            {challenge.finalAnswer && (
              <div
                className={`rounded-xl border px-5 py-3.5 font-display font-bold ${scaffoldSizeClass} ${
                  isDark
                    ? 'border-teal-600 bg-teal-900/60 text-white'
                    : 'border-teal-300 bg-white text-teal-950'
                }`}
              >
                Resposta final: {challenge.finalAnswer}
              </div>
            )}
          </section>
        )}

        {/* Collapsible Teacher Conversation Guide (always hidden in simplified projection) */}
        {!simplifiedMode && showTeacherGuide && challenge.teacherGuide && (
          <section
            className={`mt-8 rounded-2xl border p-6 space-y-4 ${
              isDark
                ? 'border-slate-700 bg-slate-900/90 text-slate-100'
                : 'border-slate-300 bg-slate-50 text-slate-900'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm sm:text-base font-bold">
                <MessageSquare className="h-5 w-5 text-teal-600 shrink-0" />
                <span>Guia docent de conversa matemàtica (CESIRE · NRICH · YouCubed)</span>
              </div>
              <button
                type="button"
                onClick={() => setShowTeacherGuide(false)}
                className="text-xs font-medium text-slate-500 hover:underline"
              >
                Amagar
              </button>
            </div>
            <div className="grid grid-cols-1 gap-5 md:grid-cols-3 text-sm sm:text-base">
              <div>
                <div className="font-bold text-teal-700">Camins previstos</div>
                <ul className="mt-1.5 list-disc space-y-1 pl-5">
                  {challenge.teacherGuide.expectedApproaches.map((a, i) => (
                    <li key={i}>{a}</li>
                  ))}
                </ul>
              </div>
              <div>
                <div className="font-bold text-amber-700">Errors habituals</div>
                <ul className="mt-1.5 list-disc space-y-1 pl-5">
                  {challenge.teacherGuide.commonErrors.map((e, i) => (
                    <li key={i}>{e}</li>
                  ))}
                </ul>
              </div>
              <div>
                <div className="font-bold text-slate-800">Preguntes de desbloqueig</div>
                <ul className="mt-1.5 list-disc space-y-1 pl-5">
                  {challenge.teacherGuide.unblockingQuestions.map((q, i) => (
                    <li key={i}>{q}</li>
                  ))}
                </ul>
              </div>
            </div>
            {challenge.teacherGuide.convincingPrompt && (
              <div
                className={`rounded-xl border px-4 py-3 text-sm sm:text-base ${
                  isDark
                    ? 'border-teal-800 bg-teal-950/40 text-teal-100'
                    : 'border-teal-200 bg-white text-slate-800'
                }`}
              >
                <span className="font-bold text-teal-800">Per convèncer i justificar: </span>
                {challenge.teacherGuide.convincingPrompt}
              </div>
            )}
          </section>
        )}

        {/* Quiet Polya Classroom Reminder Footer */}
        <footer
          className={`mt-8 flex flex-wrap items-center justify-between gap-4 border-t pt-4 text-xs sm:text-sm ${
            isDark
              ? 'border-slate-800 text-slate-400'
              : 'border-slate-200 text-slate-500'
          }`}
        >
          <span>1. Comprenem · 2. Planifiquem · 3. Resolem · 4. Comprovem i expliquem</span>
          <span>L’important no és córrer: és raonar i justificar</span>
        </footer>
      </article>

      {/* Discreet Student-Safe Floating Dock for Live Classroom Projection */}
      {simplifiedMode && (
        <div
          className={`fixed bottom-5 right-5 z-50 flex flex-wrap items-center gap-1.5 rounded-2xl border px-2.5 py-2 shadow-lg backdrop-blur transition-opacity opacity-85 hover:opacity-100 ${
            isDark
              ? 'border-slate-700/90 bg-slate-900/90 text-slate-100'
              : 'border-slate-200/90 bg-white/95 text-slate-800'
          }`}
        >
          {challenges.length > 1 && (
            <div className="flex items-center gap-0.5 pr-1">
              <button
                type="button"
                onClick={() => handleStepChallenge(-1)}
                aria-label="Repte anterior"
                className={`flex h-8 w-8 items-center justify-center rounded-lg transition-colors ${
                  isDark ? 'hover:bg-slate-800' : 'hover:bg-slate-100'
                }`}
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <span className="px-1 font-mono text-[11px] font-semibold tabular-nums opacity-75">
                {currentIndex >= 0 ? `${currentIndex + 1}/${challenges.length}` : '1/1'}
              </span>
              <button
                type="button"
                onClick={() => handleStepChallenge(1)}
                aria-label="Següent repte"
                className={`flex h-8 w-8 items-center justify-center rounded-lg transition-colors ${
                  isDark ? 'hover:bg-slate-800' : 'hover:bg-slate-100'
                }`}
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          )}

          {/* Interactive Notice & Wonder toggle in simplified projection */}
          <button
            type="button"
            onClick={() =>
              interactiveSequence
                ? setInteractiveSequence(false)
                : startInteractiveSequence()
            }
            title="Activar o sortir de la seqüència Notice & Wonder interactiva"
            className={`inline-flex items-center gap-1 whitespace-nowrap rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors ${
              interactiveSequence
                ? 'bg-teal-700 text-white'
                : isDark
                  ? 'hover:bg-slate-800 text-slate-200'
                  : 'hover:bg-slate-100 text-slate-700'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>N&amp;W</span>
          </button>

          {/* Compact Notice & Wonder 1-2-3 switcher (classic view) */}
          {!interactiveSequence && (
            <div
              className={`flex items-center gap-0.5 rounded-lg p-0.5 ${
                isDark ? 'bg-slate-800' : 'bg-slate-100'
              }`}
              title="Etapes Notice & Wonder"
            >
              {(
                [
                  {id: 'notice', label: '1'},
                  {id: 'data', label: '2'},
                  {id: 'full', label: '3'},
                ] as {id: RevealStage; label: string}[]
              ).map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setRevealStage(st.id)}
                  title={
                    st.id === 'notice'
                      ? '1. Sense nombres'
                      : st.id === 'data'
                        ? '2. Dades (sense pregunta)'
                        : '3. Repte complet'
                  }
                  className={`rounded-md px-2 py-1 font-mono text-[11px] font-bold transition-colors ${
                    revealStage === st.id
                      ? 'bg-teal-700 text-white'
                      : isDark
                        ? 'text-slate-300 hover:bg-slate-700'
                        : 'text-slate-600 hover:bg-white'
                  }`}
                >
                  {st.label}
                </button>
              ))}
            </div>
          )}

          {/* Student-safe Pista toggle */}
          {challenge.hint && (
            <button
              type="button"
              onClick={() => setShowHint((v) => !v)}
              title="Mostrar o amagar la pista d’estratègia"
              className={`inline-flex items-center gap-1 whitespace-nowrap rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                showHint
                  ? 'bg-orange-600 text-white'
                  : isDark
                    ? 'hover:bg-slate-800 text-slate-200'
                    : 'hover:bg-slate-100 text-slate-700'
              }`}
            >
              <Lightbulb className="h-3.5 w-3.5" />
              <span>Pista</span>
            </button>
          )}

          {/* Text size quick cycle */}
          <button
            type="button"
            onClick={() =>
              setTextSize((prev) =>
                prev === 'normal' ? 'large' : prev === 'large' ? 'xlarge' : 'normal',
              )
            }
            title="Canviar mida del text"
            className={`rounded-lg px-2 py-1.5 font-mono text-xs font-bold transition-colors ${
              isDark ? 'hover:bg-slate-800 text-slate-200' : 'hover:bg-slate-100 text-slate-700'
            }`}
          >
            {textSize === 'xlarge' ? 'A++' : textSize === 'large' ? 'A+' : 'A'}
          </button>

          {/* Theme toggle */}
          <button
            type="button"
            onClick={() => setBoardTheme((t) => (t === 'light' ? 'dark' : 'light'))}
            aria-label={isDark ? 'Canviar a fons clar' : 'Canviar a fons fosc'}
            className={`flex h-8 w-8 items-center justify-center rounded-lg transition-colors ${
              isDark ? 'hover:bg-slate-800 text-slate-200' : 'hover:bg-slate-100 text-slate-700'
            }`}
          >
            {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          {/* Exit simplified projection */}
          <button
            type="button"
            onClick={exitSimplifiedProjection}
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-slate-800"
          >
            <Minimize2 className="h-3.5 w-3.5" />
            <span>Sortir (Esc)</span>
          </button>
        </div>
      )}
    </div>
  );
};
