"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { Brain, Volume2, X } from "lucide-react";
import { recordAnswer } from "@/lib/progress";
import { speakLines } from "@/lib/speech";
import { readStored, useStored } from "@/lib/storage";
import {
  DEFAULT_REMINDER,
  EMPTY_LEARNING,
  LEARNING_KEY,
  MASTER_STREAK,
  REMINDER_KEY,
  answerReminder,
  nextReminderWord,
  type LearningWord,
  type ReminderSettings,
} from "@/lib/vocab-srs";

/** Pages where a pop-up would break an exam simulation. */
const QUIET_PATHS = new Set(["/mock"]);
const MASTERED_NOTE_MS = 2_500;

/** Every N minutes shows one unknown word in the corner to recall. */
export function VocabReminder(): ReactNode {
  const pathname = usePathname();
  const [settings] = useStored<ReminderSettings>(REMINDER_KEY, DEFAULT_REMINDER);
  const [learning] = useStored<LearningWord[]>(LEARNING_KEY, EMPTY_LEARNING);
  const [word, setWord] = useState<LearningWord | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [mastered, setMastered] = useState<string | null>(null);

  const quiet = QUIET_PATHS.has(pathname);
  const active = settings.enabled && !quiet && learning.length > 0;

  useEffect(() => {
    if (!active) return;
    const id = window.setInterval(() => {
      if (document.visibilityState !== "visible") return;
      // Read fresh from storage: the list may have changed since the timer started.
      const next = nextReminderWord(readStored<LearningWord[]>(LEARNING_KEY, EMPTY_LEARNING));
      setWord((current) => current ?? next);
    }, settings.minutes * 60_000);
    return () => window.clearInterval(id);
  }, [active, settings.minutes]);

  useEffect(() => {
    if (!mastered) return;
    const id = window.setTimeout(() => setMastered(null), MASTERED_NOTE_MS);
    return () => window.clearTimeout(id);
  }, [mastered]);

  if (mastered) {
    return (
      <div className="toast toast-end z-40">
        <div className="alert alert-success">🎉 “{mastered}” yodlandi!</div>
      </div>
    );
  }
  if (!word || quiet) return null;

  function answer(known: boolean): void {
    if (!word) return;
    recordAnswer("vocabulary", "reminder", known);
    if (answerReminder(word.en, known)) setMastered(word.en);
    setRevealed(false);
    setWord(null);
  }

  return (
    <div className="toast toast-end z-40">
      <div className="card card-enter w-72 border-lime-500/50 bg-base-100 shadow-2xl">
        <div className="card-body gap-2 p-4">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-lime-700 dark:text-lime-300">
              <Brain className="size-4" /> Esla!
            </span>
            <button type="button" className="btn btn-ghost btn-xs btn-square" onClick={() => {
                setRevealed(false);
                setWord(null);
              }}
              aria-label="Keyinroq">
              <X className="size-4" />
            </button>
          </div>
          <div className="flex items-center gap-2">
            <p className="flex-1 text-2xl font-extrabold">{word.en}</p>
            <button type="button" className="btn btn-ghost btn-sm btn-square" onClick={() => speakLines([{ text: word.en }], { rate: 0.85 })} aria-label="Eshitish">
              <Volume2 className="size-4" />
            </button>
          </div>
          <p className="text-xs text-base-content/50">
            {"●".repeat(word.streak)}
            {"○".repeat(MASTER_STREAK - word.streak)} · {MASTER_STREAK} marta ketma-ket bilsang — yodlangan
          </p>
          {revealed ? (
            <>
              <p className="rounded-lg bg-lime-500/10 px-3 py-2 font-semibold">{word.uz}</p>
              <div className="grid grid-cols-2 gap-2">
                <button type="button" className="btn btn-sm btn-error btn-outline" onClick={() => answer(false)}>
                  Bilmadim
                </button>
                <button type="button" className="btn btn-sm btn-success" onClick={() => answer(true)}>
                  Bildim ✓
                </button>
              </div>
            </>
          ) : (
            <button type="button" className="btn btn-sm btn-primary" onClick={() => setRevealed(true)}>
              Maʼnosini oʻyla → tekshir
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
