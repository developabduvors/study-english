"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { isTtsSupported, speakLines, type SpokenLine } from "@/lib/speech";
import { useHydrated } from "@/lib/storage";

export type PlayState = "idle" | "playing" | "finished";

const SLOW_RATE = 0.75;

interface AudioPlayerProps {
  lines: readonly SpokenLine[];
  /** How many times the learner may play the recording. */
  maxPlays: number;
  rate: number;
  /** After answers are checked: unlimited replays, normal or slow, and the player can be stopped. */
  unlocked?: boolean;
  onStateChange?: (state: PlayState) => void;
}

/**
 * Exam-style player: no pause, no rewind, limited plays.
 * The transcript is never shown here — only after answers are checked.
 */
export function AudioPlayer({ lines, maxPlays, rate, unlocked = false, onStateChange }: AudioPlayerProps): ReactNode {
  const hydrated = useHydrated();
  const [plays, setPlays] = useState(0);
  const [state, setState] = useState<PlayState>("idle");
  const [currentLine, setCurrentLine] = useState(0);
  const cancelRef = useRef<(() => void) | null>(null);

  useEffect(() => () => cancelRef.current?.(), []);

  function update(next: PlayState): void {
    setState(next);
    onStateChange?.(next);
  }

  function play(playRate: number): void {
    if (state === "playing" || (!unlocked && plays >= maxPlays)) return;
    setPlays((p) => p + 1);
    setCurrentLine(0);
    update("playing");
    cancelRef.current = speakLines(lines, {
      rate: playRate,
      onLine: (index) => setCurrentLine(index),
      onEnd: () => update("finished"),
    });
  }

  function stop(): void {
    cancelRef.current?.();
    update("finished");
  }

  if (hydrated && !isTtsSupported()) {
    return <div className="alert alert-error">Brauzeringiz ovozli oʻqishni qoʻllamaydi. Chrome yoki Edge ishlating.</div>;
  }

  const left = maxPlays - plays;
  const progressValue = state === "finished" ? lines.length : state === "playing" ? currentLine + 1 : 0;

  return (
    <div className="flex flex-col gap-2 rounded-box bg-base-200 p-4">
      <div className="flex flex-wrap items-center gap-2">
        {unlocked ? (
          state === "playing" ? (
            <button type="button" className="btn btn-neutral btn-sm" onClick={stop}>
              ⏹ Toʻxtatish
            </button>
          ) : (
            <>
              <button type="button" className="btn btn-primary btn-sm" onClick={() => play(rate)}>
                🔁 Qayta eshitish
              </button>
              <button type="button" className="btn btn-outline btn-sm" onClick={() => play(SLOW_RATE)}>
                🐢 Sekin eshitish
              </button>
            </>
          )
        ) : (
          <button type="button" className="btn btn-primary" onClick={() => play(rate)} disabled={left <= 0 || state === "playing"}>
            {state === "playing" ? "🔊 Eshitilmoqda…" : left <= 0 ? "Audio tugadi" : plays === 0 ? "▶ Audioni boshlash" : "▶ Yana eshitish"}
          </button>
        )}
        <span className="text-sm text-base-content/70">
          {unlocked
            ? "Tekshirildi — endi xohlagancha eshit va xatongni top."
            : maxPlays === 1
              ? "Imtihon rejimi: faqat 1 marta, toʻxtatib boʻlmaydi. Tekshirgandan keyin qayta eshitish ochiladi."
              : `Qolgan eshitish: ${left}`}
        </span>
      </div>
      <progress className="progress progress-primary w-full" value={progressValue} max={lines.length} />
      {state === "playing" && !unlocked ? <p className="text-xs text-base-content/60">Eshitayotib javob yoz — IELTSʼda ham shunday!</p> : null}
    </div>
  );
}
