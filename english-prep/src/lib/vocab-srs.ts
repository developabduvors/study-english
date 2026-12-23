"use client";

import { writeStored } from "./storage";

/** A word the learner didn't know, kept until it is answered right several times in a row. */
export interface LearningWord {
  en: string;
  uz: string;
  /** Correct reminders in a row. */
  streak: number;
  /** Times the learner got it wrong (for analytics). */
  misses: number;
  addedAt: string;
  lastSeen: number;
}

export const LEARNING_KEY = "ep.vocab.learning.v1";
export const EMPTY_LEARNING: LearningWord[] = [];

export const LEARNED_KEY = "ep.vocab.learned.v1";
export const EMPTY_LEARNED: string[] = [];

/** After this many correct reminders in a row the word counts as memorised. */
export const MASTER_STREAK = 3;
const MAX_LEARNING = 300;

export interface ReminderSettings {
  enabled: boolean;
  minutes: number;
}

export const REMINDER_KEY = "ep.vocab.reminder.v1";
export const DEFAULT_REMINDER: ReminderSettings = { enabled: true, minutes: 1 };

function dateKey(now: Date): string {
  return now.toISOString().slice(0, 10);
}

export function markUnknown(word: { en: string; uz: string }): void {
  writeStored(LEARNING_KEY, EMPTY_LEARNING, (prev) => {
    const existing = prev.find((w) => w.en === word.en);
    const rest = prev.filter((w) => w.en !== word.en);
    const updated: LearningWord = existing
      ? { ...existing, streak: 0, misses: existing.misses + 1 }
      : { en: word.en, uz: word.uz, streak: 0, misses: 1, addedAt: dateKey(new Date()), lastSeen: 0 };
    return [updated, ...rest].slice(0, MAX_LEARNING);
  });
}

/** Records a reminder answer. Returns true when the word has just been memorised. */
export function answerReminder(en: string, known: boolean): boolean {
  let mastered = false;
  writeStored(LEARNING_KEY, EMPTY_LEARNING, (prev) =>
    prev.flatMap((w) => {
      if (w.en !== en) return [w];
      const streak = known ? w.streak + 1 : 0;
      if (streak >= MASTER_STREAK) {
        mastered = true;
        return [];
      }
      return [{ ...w, streak, misses: w.misses + (known ? 0 : 1), lastSeen: Date.now() }];
    }),
  );
  if (mastered) writeStored(LEARNED_KEY, EMPTY_LEARNED, (prev) => (prev.includes(en) ? prev : [...prev, en]));
  return mastered;
}

/** Least recently seen word first, so every word comes back regularly. */
export function nextReminderWord(words: LearningWord[]): LearningWord | null {
  if (words.length === 0) return null;
  return [...words].sort((a, b) => a.lastSeen - b.lastSeen)[0];
}
