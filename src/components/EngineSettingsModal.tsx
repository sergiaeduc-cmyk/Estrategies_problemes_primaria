import React, {useEffect, useState} from 'react';
import {CheckCircle2, Cpu, ExternalLink, KeyRound, Loader2, Sparkles, Wifi, X} from 'lucide-react';
import {
  fetchServerAiStatus,
  getGeneratorEngineMode,
  getUserGeminiApiKey,
  setGeneratorEngineMode,
  setUserGeminiApiKey,
  type GeneratorEngineMode,
  type ServerAiStatus,
} from '../utils/aiClient';
import {testGeminiConnection} from '../utils/directGeminiClient';

interface EngineSettingsModalProps {
  onClose: () => void;
  serverStatus: ServerAiStatus;
  onStatusUpdated: (status: ServerAiStatus) => void;
}

export const EngineSettingsModal: React.FC<EngineSettingsModalProps> = ({
  onClose,
  serverStatus,
  onStatusUpdated,
}) => {
  const [mode, setMode] = useState<GeneratorEngineMode>(() => getGeneratorEngineMode());
  const [apiKeyInput, setApiKeyInput] = useState<string>(() => getUserGeminiApiKey());
  const [savedFeedback, setSavedFeedback] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ok: boolean; message: string} | null>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const handleTest = async () => {
    setTesting(true);
    setTestResult(null);
    try {
      const res = await testGeminiConnection(apiKeyInput);
      setTestResult({ok: res.ok, message: res.message});
    } finally {
      setTesting(false);
    }
  };

  const handleSave = async () => {
    setGeneratorEngineMode(mode);
    setUserGeminiApiKey(apiKeyInput);
    const fresh = await fetchServerAiStatus(true);
    onStatusUpdated(fresh);
    setSavedFeedback(true);
    window.setTimeout(() => {
      setSavedFeedback(false);
      onClose();
    }, 600);
  };

  const hasAnyAi = serverStatus.aiConfigured || apiKeyInput.trim().length >= 16;

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="engine-settings-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs font-semibold text-teal-700">
              Connexió amb IA · Google Gemini
            </p>
            <h2
              id="engine-settings-title"
              className="font-display text-lg font-bold tracking-tight text-slate-900"
            >
              12 estratègies · IA Gemini i Motor Instantani
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tancar configuració"
            className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 space-y-4">
          <div className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-700">
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold text-slate-800">Estat actual</span>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                  hasAnyAi && mode !== 'local'
                    ? 'bg-teal-100 text-teal-900'
                    : 'bg-emerald-100 text-emerald-900'
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    hasAnyAi && mode !== 'local' ? 'bg-teal-600' : 'bg-emerald-600'
                  }`}
                />
                {serverStatus.aiConfigured && mode !== 'local'
                  ? `IA Gemini al servidor (${serverStatus.primaryModel || 'gemini-3.5-flash-lite'})`
                  : apiKeyInput.trim().length >= 16 && mode !== 'local'
                    ? 'IA Gemini directa (clau pròpia)'
                    : 'Motor Instantani actiu (sense clau)'}
              </span>
            </div>
            <p className="mt-1 text-[11px] leading-relaxed text-slate-600">
              Amb una clau de <strong>Google Gemini</strong> (gratuïta a Google AI Studio), l’app genera propostes creatives infinites adaptades a les teves condicions i contextos. Si no hi ha clau o falla la xarxa, el <strong>Motor Instantani</strong> continua generant problemes verificats per a les 12 estratègies.
            </p>
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-semibold text-slate-800">
              Mode de generació
            </label>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setMode('auto')}
                className={`flex flex-col items-start gap-1 rounded-xl border p-3 text-left transition-colors ${
                  mode === 'auto'
                    ? 'border-teal-700 bg-teal-50/70 text-teal-950'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                }`}
              >
                <span className="inline-flex items-center gap-1.5 text-xs font-bold">
                  <Sparkles className="h-3.5 w-3.5 text-teal-700" />
                  IA Gemini + reserva instantània
                </span>
                <span className="text-[11px] leading-snug text-slate-600">
                  Prioritza Gemini (via servidor o directe al navegador) i té el Motor Instantani de seguretat.
                </span>
              </button>

              <button
                type="button"
                onClick={() => setMode('local')}
                className={`flex flex-col items-start gap-1 rounded-xl border p-3 text-left transition-colors ${
                  mode === 'local'
                    ? 'border-emerald-700 bg-emerald-50/70 text-emerald-950'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                }`}
              >
                <span className="inline-flex items-center gap-1.5 text-xs font-bold">
                  <Cpu className="h-3.5 w-3.5 text-emerald-700" />
                  Només Motor Instantani
                </span>
                <span className="text-[11px] leading-snug text-slate-600">
                  Generació 100% offline i immediata al navegador, sense consum de quota d’API.
                </span>
              </button>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="user-gemini-key"
                className="flex items-center gap-1.5 text-xs font-semibold text-slate-800"
              >
                <KeyRound className="h-3.5 w-3.5 text-slate-500" />
                Clau API de Google Gemini
              </label>
              <a
                href="https://aistudio.google.com/apikey"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-teal-700 hover:underline"
              >
                <span>Obtenir clau gratuïta</span>
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>

            <div className="flex gap-2">
              <input
                id="user-gemini-key"
                type="password"
                value={apiKeyInput}
                onChange={(e) => {
                  setApiKeyInput(e.target.value);
                  setTestResult(null);
                }}
                placeholder="AIza... (enganxa aquí la teva clau de Google AI Studio)"
                className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-teal-700 focus:outline-none"
              />
              <button
                type="button"
                disabled={testing}
                onClick={handleTest}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-60"
              >
                {testing ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Wifi className="h-3.5 w-3.5 text-teal-700" />
                )}
                <span>Provar</span>
              </button>
            </div>

            {testResult && (
              <div
                className={`rounded-lg border px-3 py-2 text-[11px] leading-relaxed ${
                  testResult.ok
                    ? 'border-teal-200 bg-teal-50 text-teal-900'
                    : 'border-amber-200 bg-amber-50 text-amber-900'
                }`}
              >
                {testResult.message}
              </div>
            )}

            <p className="text-[11px] leading-relaxed text-slate-500">
              Funciona tant en un desplegament de centre (Vercel amb{' '}
              <code className="text-[10px]">GEMINI_API_KEY</code>) com obrint l’HTML directament al teu ordinador amb la teva clau pròpia (desada només a{' '}
              <code className="text-[10px]">localStorage</code>).
            </p>
          </div>
        </div>

        <div className="mt-5 flex items-center justify-between gap-3 border-t border-slate-100 pt-4">
          <span className="text-[11px] text-slate-500">
            {mode === 'local' || !hasAnyAi
              ? 'Actiu: Motor Instantani (12 estratègies)'
              : 'Actiu: IA Gemini (gemini-3.5-flash-lite)'}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancel·lar
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-teal-800"
            >
              {savedFeedback ? (
                <>
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Desat
                </>
              ) : (
                'Desar i activar'
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
