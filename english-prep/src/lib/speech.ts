"use client";

export interface SpokenLine {
  speaker?: "A" | "B";
  text: string;
}

export function isTtsSupported(): boolean {
  return typeof window !== "undefined" && "speechSynthesis" in window;
}

export const VOICE_KEY = "ep.voice.v1";

/**
 * Ranks English voices: neural ("Natural"/"Online") first, then local Microsoft voices
 * (reliable, never cut words off), British before American. Google's network voices
 * come last because they often clip the final consonant of short words ("dark" → "da…").
 */
function voiceRank(v: SpeechSynthesisVoice): number {
  const name = v.name.toLowerCase();
  let score = 0;
  if (name.includes("natural") || name.includes("neural")) score += 40;
  if (name.includes("online")) score += 10;
  if (v.localService) score += 15;
  if (name.includes("google")) score -= 5;
  if (v.lang.toLowerCase() === "en-gb") score += 6;
  else if (v.lang.toLowerCase() === "en-us") score += 4;
  return score;
}

export function englishVoices(): SpeechSynthesisVoice[] {
  return window.speechSynthesis
    .getVoices()
    .filter((v) => v.lang.toLowerCase().replace("_", "-").startsWith("en"))
    .sort((a, b) => voiceRank(b) - voiceRank(a));
}

/** The learner's chosen voice first (if still installed), then the ranked list. */
function orderedVoices(): SpeechSynthesisVoice[] {
  const voices = englishVoices();
  let chosen: string | null = null;
  try {
    chosen = JSON.parse(window.localStorage.getItem(VOICE_KEY) ?? "null") as string | null;
  } catch {
    chosen = null;
  }
  const preferred = voices.find((v) => v.voiceURI === chosen);
  return preferred ? [preferred, ...voices.filter((v) => v !== preferred)] : voices;
}

/** Chrome drops utterances that get garbage-collected mid-speech; keep them referenced until they end. */
const activeUtterances = new Set<SpeechSynthesisUtterance>();
const SHORT_LINE_WORDS = 3;
const START_DELAY_MS = 80;

function voicesReady(): Promise<void> {
  if (window.speechSynthesis.getVoices().length > 0) return Promise.resolve();
  return new Promise((resolve) => {
    const done = (): void => {
      window.speechSynthesis.removeEventListener("voiceschanged", done);
      resolve();
    };
    window.speechSynthesis.addEventListener("voiceschanged", done);
    // Some browsers never fire the event; don't block forever.
    window.setTimeout(done, 1500);
  });
}

export interface SpeakOptions {
  rate?: number;
  /** Use the second-best voice (e.g. when the first one sounded unclear). */
  alternateVoice?: boolean;
  onLine?: (index: number) => void;
  onEnd?: () => void;
}

/**
 * Speaks lines one after another. Long scripts are split per line because
 * Chrome silently stops utterances longer than ~15 seconds.
 * Returns a cancel function.
 */
export function speakLines(lines: readonly SpokenLine[], options: SpeakOptions = {}): () => void {
  let cancelled = false;
  const synth = window.speechSynthesis;
  synth.cancel();

  void voicesReady().then(() => {
    const voices = orderedVoices();
    const voiceA = options.alternateVoice ? (voices[1] ?? voices[0]) : voices[0];
    const voiceB = voices.find((v) => v !== voiceA && v.lang === voiceA?.lang) ?? voices[1] ?? voiceA;

    const speakAt = (index: number): void => {
      if (cancelled) return;
      if (index >= lines.length) {
        options.onEnd?.();
        return;
      }
      const line = lines[index];
      // A final full stop makes voices finish the last consonant of very short lines.
      const text = line.text.trim().split(/\s+/).length <= SHORT_LINE_WORDS && !/[.!?]$/.test(line.text.trim()) ? `${line.text.trim()}.` : line.text;
      const utterance = new SpeechSynthesisUtterance(text);
      activeUtterances.add(utterance);
      const isB = line.speaker === "B";
      const voice = isB ? voiceB : voiceA;
      if (voice) utterance.voice = voice;
      utterance.lang = voice?.lang ?? "en-GB";
      utterance.rate = options.rate ?? 1;
      // Same voice for both speakers is common; pitch keeps them distinguishable.
      utterance.pitch = isB && voiceB === voiceA ? 0.75 : 1;
      utterance.onstart = () => options.onLine?.(index);
      utterance.onend = () => {
        activeUtterances.delete(utterance);
        window.setTimeout(() => speakAt(index + 1), 350);
      };
      utterance.onerror = () => {
        activeUtterances.delete(utterance);
        speakAt(index + 1);
      };
      synth.speak(utterance);
    };
    // Right after cancel() some voices swallow the first sound; start a moment later.
    window.setTimeout(() => speakAt(0), START_DELAY_MS);
  });

  return () => {
    cancelled = true;
    synth.cancel();
  };
}

// ---------- Speech recognition (Chrome / Edge) ----------

interface RecognitionAlternative {
  transcript: string;
}

interface RecognitionResult {
  readonly isFinal: boolean;
  readonly length: number;
  [index: number]: RecognitionAlternative;
}

interface RecognitionEvent {
  readonly resultIndex: number;
  readonly results: {
    readonly length: number;
    [index: number]: RecognitionResult;
  };
}

interface RecognitionErrorEvent {
  readonly error: string;
}

interface Recognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives?: number;
  onresult: ((event: RecognitionEvent) => void) | null;
  onerror: ((event: RecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type RecognitionConstructor = new () => Recognition;

function getRecognitionConstructor(): RecognitionConstructor | null {
  if (typeof window === "undefined") return null;
  const scope = window as unknown as {
    SpeechRecognition?: RecognitionConstructor;
    webkitSpeechRecognition?: RecognitionConstructor;
  };
  return scope.SpeechRecognition ?? scope.webkitSpeechRecognition ?? null;
}

export function isRecognitionSupported(): boolean {
  return getRecognitionConstructor() !== null;
}

export interface ListenHandlers {
  onText: (finalText: string, interimText: string) => void;
  onError?: (message: string) => void;
  onStop?: () => void;
}

/** Starts continuous English recognition. Returns a stop function. */
export function startListening(handlers: ListenHandlers): () => void {
  const Constructor = getRecognitionConstructor();
  if (!Constructor) {
    handlers.onError?.("Brauzeringiz nutqni tanimaydi. Google Chrome ishlating.");
    return () => {};
  }
  const recognition = new Constructor();
  recognition.lang = "en-GB";
  recognition.continuous = true;
  recognition.interimResults = true;

  let finalText = "";
  let stoppedByUser = false;

  recognition.onresult = (event) => {
    let interim = "";
    for (let i = event.resultIndex; i < event.results.length; i += 1) {
      const result = event.results[i];
      const transcript = result[0]?.transcript ?? "";
      if (result.isFinal) finalText = `${finalText} ${transcript}`.trim();
      else interim += transcript;
    }
    handlers.onText(finalText, interim);
  };
  recognition.onerror = (event) => {
    if (event.error === "no-speech" || event.error === "aborted") return;
    const message =
      event.error === "not-allowed"
        ? "Mikrofonga ruxsat berilmadi. Brauzer sozlamalaridan ruxsat bering."
        : `Mikrofon xatosi: ${event.error}`;
    handlers.onError?.(message);
  };
  recognition.onend = () => {
    // Chrome ends sessions after silence; restart until the user stops.
    if (!stoppedByUser) {
      try {
        recognition.start();
        return;
      } catch {
        // fall through to stop
      }
    }
    handlers.onStop?.();
  };
  recognition.start();

  return () => {
    stoppedByUser = true;
    recognition.stop();
  };
}

/**
 * One-shot recognition for a single word: returns every alternative the browser heard
 * (best first). Resolves with [] when recognition is unavailable or hears nothing.
 */
export function recognizeWord(): { stop: () => Promise<string[]> } {
  const Constructor = getRecognitionConstructor();
  if (!Constructor) return { stop: async () => [] };
  const recognition = new Constructor();
  recognition.lang = "en-GB";
  recognition.continuous = false;
  recognition.interimResults = false;
  recognition.maxAlternatives = 5;
  const heard: string[] = [];
  let ended = false;
  let onEnded: (() => void) | null = null;
  recognition.onresult = (event) => {
    for (let i = 0; i < event.results.length; i += 1) {
      const result = event.results[i];
      for (let j = 0; j < result.length; j += 1) {
        const text = result[j]?.transcript?.trim();
        if (text) heard.push(text);
      }
    }
  };
  recognition.onerror = () => undefined;
  recognition.onend = () => {
    ended = true;
    onEnded?.();
  };
  try {
    recognition.start();
  } catch {
    return { stop: async () => [] };
  }
  const RESULT_WAIT_MS = 1_500;
  return {
    stop: () =>
      new Promise((resolve) => {
        if (ended) {
          resolve(heard);
          return;
        }
        // The final result arrives shortly after stop(); don't wait forever for it.
        const timer = window.setTimeout(() => resolve(heard), RESULT_WAIT_MS);
        onEnded = () => {
          window.clearTimeout(timer);
          resolve(heard);
        };
        recognition.stop();
      }),
  };
}
