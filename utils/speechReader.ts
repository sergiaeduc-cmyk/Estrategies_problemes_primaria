/**
 * Native Catalan Text-to-Speech helper (Web Speech API) for DUA accessibility
 * in Taller and Board Mode (PDI). Zero external dependencies, works offline.
 */

export function isSpeechSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof window.SpeechSynthesisUtterance !== 'undefined'
  );
}

function pickCatalanVoice(): SpeechSynthesisVoice | null {
  if (!isSpeechSupported()) return null;
  const voices = window.speechSynthesis.getVoices();
  if (!voices || voices.length === 0) return null;

  const exactCa = voices.find((v) => v.lang.toLowerCase().startsWith('ca'));
  if (exactCa) return exactCa;

  const esFallback = voices.find((v) => v.lang.toLowerCase().startsWith('es'));
  if (esFallback) return esFallback;

  return voices[0] ?? null;
}

export function stopSpeaking(): void {
  if (!isSpeechSupported()) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // Ignore speech synthesis cancel errors
  }
}

export function speakCatalanText(
  text: string,
  options?: {
    rate?: number;
    onStart?: () => void;
    onEnd?: () => void;
  },
): boolean {
  if (!isSpeechSupported()) return false;
  const clean = text.replace(/\s+/g, ' ').trim();
  if (!clean) return false;

  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(clean);
    utterance.lang = 'ca-ES';
    utterance.rate = options?.rate ?? 0.94;
    utterance.pitch = 1;

    const voice = pickCatalanVoice();
    if (voice) {
      utterance.voice = voice;
      utterance.lang = voice.lang || 'ca-ES';
    }

    utterance.onstart = () => options?.onStart?.();
    utterance.onend = () => options?.onEnd?.();
    utterance.onerror = () => options?.onEnd?.();

    window.speechSynthesis.speak(utterance);
    return true;
  } catch {
    options?.onEnd?.();
    return false;
  }
}
