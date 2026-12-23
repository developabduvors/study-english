"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Bot, Mic, Square, Volume2 } from "lucide-react";
import { ai, AiError, useAiStatus } from "@/lib/ai/client";
import type { PronunciationResult, WordInfo } from "@/lib/ai/schemas";
import { recordAnswer } from "@/lib/progress";
import { MicError, startRecording, type Recording } from "@/lib/recorder";
import { speakLines } from "@/lib/speech";
import { readStored, useStored, writeStored } from "@/lib/storage";

const SLOW_RATE = 0.6;
const MAX_RECORD_MS = 3_500;
const WORD_INFO_KEY = "ep.wordinfo.v1";
const EMPTY_INFO: Record<string, WordInfo> = {};
const MAX_CACHED_WORDS = 500;

const EAR_LABEL = { browser: "Chrome", whisper: "Whisper", gemini: "Gemini" } as const;

type Phase = "idle" | "recording" | "judging" | "done";

function say(word: string, rate: number): void {
  speakLines([{ text: word }], { rate });
}

/** Cached "how to read it" info so each word costs one AI call at most. */
async function loadWordInfo(word: string): Promise<WordInfo> {
  const key = word.toLowerCase();
  const cached = readStored<Record<string, WordInfo>>(WORD_INFO_KEY, EMPTY_INFO)[key];
  if (cached) return cached;
  const info = await ai.wordInfo(word);
  writeStored<Record<string, WordInfo>>(WORD_INFO_KEY, EMPTY_INFO, (prev) => {
    const entries = Object.entries({ ...prev, [key]: info });
    return Object.fromEntries(entries.slice(-MAX_CACHED_WORDS));
  });
  return info;
}

interface WordPronounceProps {
  word: string;
  meaningUz?: string;
  onJudged?: (correct: boolean) => void;
}

/** Listen → see how it's read → say it → the agent (three "ears") judges it. */
export function WordPronounce({ word, meaningUz, onJudged }: WordPronounceProps): ReactNode {
  const status = useAiStatus();
  const [infoCache] = useStored<Record<string, WordInfo>>(WORD_INFO_KEY, EMPTY_INFO);
  const [infoError, setInfoError] = useState("");
  const [phase, setPhase] = useState<Phase>("idle");
  const [result, setResult] = useState<PronunciationResult | null>(null);
  const [error, setError] = useState("");
  const recordingRef = useRef<{ stop: () => Promise<Recording> } | null>(null);
  const timerRef = useRef<number | null>(null);
  const info = infoCache[word.toLowerCase()];

  // Fetch "how to read it" once per word when AI is available.
  useEffect(() => {
    if (!status?.provider || info) return;
    let cancelled = false;
    loadWordInfo(word).catch((e: unknown) => {
      if (!cancelled) setInfoError(e instanceof AiError ? e.message : "");
    });
    return () => {
      cancelled = true;
    };
  }, [status?.provider, word, info]);

  useEffect(
    () => () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
      void recordingRef.current?.stop().catch(() => undefined);
    },
    [],
  );

  async function finishRecording(): Promise<void> {
    if (timerRef.current) window.clearTimeout(timerRef.current);
    const recording = recordingRef.current;
    recordingRef.current = null;
    if (!recording) return;
    setPhase("judging");
    try {
      const { audio, browserHeard, silent } = await recording.stop();
      if (silent) {
        setError("Ovoz eshitilmadi — mikrofonga yaqinroq, balandroq ayt.");
        setPhase("idle");
        return;
      }
      const judged = await ai.pronunciation(word, audio, browserHeard.slice(0, 5));
      setResult(judged);
      setPhase("done");
      const ok = judged.verdict === "correct";
      recordAnswer("speaking", "pronunciation", ok);
      onJudged?.(ok);
    } catch (e) {
      setError(e instanceof AiError || e instanceof MicError ? e.message : "Tekshirib boʻlmadi. Qayta urin.");
      setPhase("idle");
    }
  }

  async function startSaying(): Promise<void> {
    setError("");
    setResult(null);
    try {
      recordingRef.current = await startRecording();
      setPhase("recording");
      timerRef.current = window.setTimeout(() => void finishRecording(), MAX_RECORD_MS);
    } catch (e) {
      setError(e instanceof MicError ? e.message : "Mikrofon ishlamadi.");
    }
  }

  const verdictStyle =
    result?.verdict === "correct"
      ? { tone: "border-success/50 bg-success/10", title: "✅ Toʻgʻri talaffuz!" }
      : result?.verdict === "unsure"
        ? { tone: "border-warning/50 bg-warning/10", title: "🤔 Aniq emas — yana bir marta ayt" }
        : { tone: "border-error/50 bg-error/10", title: "❌ Hali toʻgʻri emas" };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <p className="text-3xl font-extrabold">{word}</p>
        {meaningUz ? <span className="text-base-content/60">— {meaningUz}</span> : null}
      </div>

      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn btn-sm btn-outline gap-1" onClick={() => say(word, 0.95)}>
          <Volume2 className="size-4" /> Eshitish
        </button>
        <button type="button" className="btn btn-sm btn-outline gap-1" onClick={() => say(word, SLOW_RATE)}>
          🐢 Sekin
        </button>
      </div>

      {info ? (
        <div className="rounded-xl bg-base-200 p-3 text-sm">
          <p>
            <span className="font-mono text-base-content/70">{info.ipa}</span>
            <span className="mx-2 text-base-content/40">·</span>
            Oʻqilishi: <b className="tracking-wide">{info.uzReading}</b>
          </p>
          {info.stressUz ? <p className="text-xs text-base-content/70">Urgʻu: {info.stressUz}</p> : null}
          {info.tipUz ? <p className="mt-1 text-xs">💡 {info.tipUz}</p> : null}
        </div>
      ) : status?.provider && !infoError ? (
        <p className="text-xs text-base-content/50">
          <span className="loading loading-dots loading-xs" /> qanday oʻqilishi yuklanmoqda…
        </p>
      ) : null}

      <div className="flex flex-wrap items-center gap-2">
        {phase === "recording" ? (
          <button type="button" className="btn btn-error gap-2" onClick={() => void finishRecording()}>
            <Square className="size-4" /> Tayyor
            <span className="loading loading-bars loading-xs" />
          </button>
        ) : (
          <button type="button" className="btn btn-primary gap-2" onClick={() => void startSaying()} disabled={phase === "judging" || !status?.provider}>
            {phase === "judging" ? <span className="loading loading-spinner loading-sm" /> : <Mic className="size-4" />}
            {phase === "judging" ? "Agent tinglamoqda…" : result ? "Yana ayt" : "Ayt — agent tekshiradi"}
          </button>
        )}
        {phase === "recording" ? <span className="text-sm text-error">Gapir! (3 soniya)</span> : null}
        {status && !status.provider ? <span className="text-xs text-base-content/60">Talaffuzni tekshirish uchun AI kaliti kerak.</span> : null}
      </div>
      {error ? <p className="text-sm text-error">{error}</p> : null}

      {result ? (
        <div className={`space-y-2 rounded-xl border p-3 text-sm ${verdictStyle.tone}`}>
          <div className="flex items-center justify-between gap-2">
            <p className="font-bold">{verdictStyle.title}</p>
            <span className="badge badge-sm">{result.score}/10</span>
          </div>
          {result.problemUz ? <p>{result.problemUz}</p> : null}
          {result.tipUz ? (
            <p className="flex items-start gap-1.5">
              <Bot className="mt-0.5 size-4 shrink-0 text-teal-600" />
              {result.tipUz}
            </p>
          ) : null}
          <div className="flex flex-wrap gap-1.5 text-xs">
            {result.ears.map((e) => (
              <span key={e.ear} className={`badge badge-sm ${e.ok ? "badge-success badge-soft" : "badge-error badge-soft"}`}>
                {EAR_LABEL[e.ear]}: “{e.heard || "—"}” {e.ok ? "✓" : "✗"}
              </span>
            ))}
          </div>
          {result.verdict !== "correct" ? (
            <button type="button" className="btn btn-xs btn-outline gap-1" onClick={() => say(word, SLOW_RATE)}>
              <Volume2 className="size-3.5" /> Toʻgʻrisini sekin eshit
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
