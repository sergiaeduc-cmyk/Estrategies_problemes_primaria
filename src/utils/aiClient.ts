export type GeneratorEngineMode = 'auto' | 'local' | 'gemini';

const STORAGE_ENGINE_MODE_KEY = 'lab_problemes_primaria_v2_engine_mode';
const STORAGE_USER_API_KEY = 'lab_problemes_primaria_v2_user_gemini_key';

export interface ServerAiStatus {
  checked: boolean;
  aiConfigured: boolean;
  primaryModel?: string;
  fallbackModel?: string;
}

let cachedServerStatus: ServerAiStatus = {
  checked: false,
  aiConfigured: false,
};

let inflightHealthCheck: Promise<ServerAiStatus> | null = null;

export function getGeneratorEngineMode(): GeneratorEngineMode {
  try {
    const raw = localStorage.getItem(STORAGE_ENGINE_MODE_KEY);
    if (raw === 'local' || raw === 'gemini' || raw === 'auto') {
      return raw;
    }
  } catch {
    // Ignore storage read errors
  }
  return 'auto';
}

export function setGeneratorEngineMode(mode: GeneratorEngineMode): void {
  try {
    localStorage.setItem(STORAGE_ENGINE_MODE_KEY, mode);
    window.dispatchEvent(new CustomEvent('lab-engine-settings-changed'));
  } catch {
    // Ignore storage write errors
  }
}

export function getUserGeminiApiKey(): string {
  try {
    return (localStorage.getItem(STORAGE_USER_API_KEY) || '').trim();
  } catch {
    return '';
  }
}

export function setUserGeminiApiKey(key: string): void {
  try {
    const clean = key.trim();
    if (clean) {
      localStorage.setItem(STORAGE_USER_API_KEY, clean);
    } else {
      localStorage.removeItem(STORAGE_USER_API_KEY);
    }
    window.dispatchEvent(new CustomEvent('lab-engine-settings-changed'));
  } catch {
    // Ignore storage write errors
  }
}

export async function fetchServerAiStatus(force = false): Promise<ServerAiStatus> {
  if (
    typeof window !== 'undefined' &&
    window.location.protocol !== 'http:' &&
    window.location.protocol !== 'https:'
  ) {
    cachedServerStatus = {checked: true, aiConfigured: false};
    return cachedServerStatus;
  }
  if (cachedServerStatus.checked && !force) {
    return cachedServerStatus;
  }
  if (inflightHealthCheck && !force) {
    return inflightHealthCheck;
  }

  inflightHealthCheck = fetch('/api/health', {cache: 'no-store'})
    .then(async (res) => {
      if (!res.ok) {
        return {checked: true, aiConfigured: false};
      }
      const data = (await res.json()) as {
        aiConfigured?: boolean;
        models?: {primary?: string; fallback?: string};
      };
      const status: ServerAiStatus = {
        checked: true,
        aiConfigured: Boolean(data?.aiConfigured),
        primaryModel: data?.models?.primary,
        fallbackModel: data?.models?.fallback,
      };
      cachedServerStatus = status;
      return status;
    })
    .catch(() => {
      const status: ServerAiStatus = {checked: true, aiConfigured: false};
      cachedServerStatus = status;
      return status;
    })
    .finally(() => {
      inflightHealthCheck = null;
    });

  return inflightHealthCheck;
}

export function getCachedServerAiStatus(): ServerAiStatus {
  return cachedServerStatus;
}

export async function shouldTryRemoteGemini(): Promise<boolean> {
  const mode = getGeneratorEngineMode();
  if (mode === 'local') return false;
  if (getUserGeminiApiKey().length >= 16) return true;
  const status = await fetchServerAiStatus();
  if (mode === 'gemini') return true;
  return status.aiConfigured;
}

export function buildAiRequestHeaders(): Record<string, string> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  const userKey = getUserGeminiApiKey();
  if (userKey.length >= 16) {
    headers['X-Gemini-Api-Key'] = userKey;
  }
  return headers;
}
