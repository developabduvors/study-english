"use client";

import { writeStored } from "./storage";

export type Skill = "grammar" | "vocabulary" | "listening" | "reading" | "writing" | "speaking";

export const SKILLS: readonly Skill[] = ["grammar", "vocabulary", "listening", "reading", "writing", "speaking"];

export const SKILL_LABELS: Record<Skill, string> = {
  grammar: "Grammar",
  vocabulary: "Lugʻat",
  listening: "Listening",
  reading: "Reading",
  writing: "Writing",
  speaking: "Speaking",
};

export interface Stat {
  correct: number;
  total: number;
}

export interface Progress {
  skills: Record<Skill, Stat>;
  topics: Record<string, Stat>;
  days: string[];
  /** Per-day accuracy per skill (local date), used by analytics and the planner. */
  daily?: Record<string, Partial<Record<Skill, Stat>>>;
}

export const PROGRESS_KEY = "ep.progress.v1";

export const EMPTY_PROGRESS: Progress = {
  skills: {
    grammar: { correct: 0, total: 0 },
    vocabulary: { correct: 0, total: 0 },
    listening: { correct: 0, total: 0 },
    reading: { correct: 0, total: 0 },
    writing: { correct: 0, total: 0 },
    speaking: { correct: 0, total: 0 },
  },
  topics: {},
  daily: {},
  days: [],
};

function localDateKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function todayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

function bump(stat: Stat | undefined, isCorrect: boolean): Stat {
  const base = stat ?? { correct: 0, total: 0 };
  return { correct: base.correct + (isCorrect ? 1 : 0), total: base.total + 1 };
}

export function recordAnswer(skill: Skill, topic: string, isCorrect: boolean): void {
  writeStored(PROGRESS_KEY, EMPTY_PROGRESS, (prev) => {
    const today = todayKey();
    const days = prev.days.includes(today) ? prev.days : [...prev.days, today];
    const local = localDateKey(new Date());
    const dayStats = prev.daily?.[local] ?? {};
    return {
      skills: { ...EMPTY_PROGRESS.skills, ...prev.skills, [skill]: bump(prev.skills[skill], isCorrect) },
      topics: { ...prev.topics, [topic]: bump(prev.topics[topic], isCorrect) },
      days,
      daily: { ...prev.daily, [local]: { ...dayStats, [skill]: bump(dayStats[skill], isCorrect) } },
    };
  });
}

export function percent(stat: Stat): number {
  if (stat.total === 0) return 0;
  return Math.round((stat.correct / stat.total) * 100);
}

/** Consecutive active days ending today or yesterday. */
export function currentStreak(days: string[], now: Date): number {
  const set = new Set(days);
  const cursor = new Date(now);
  if (!set.has(cursor.toISOString().slice(0, 10))) cursor.setDate(cursor.getDate() - 1);
  let streak = 0;
  while (set.has(cursor.toISOString().slice(0, 10))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

// ---------- Mistake notebook ----------

export interface Mistake {
  id: string;
  skill: Skill;
  topic: string;
  prompt: string;
  correct: string;
  accepted?: string[];
  options?: string[];
  yourAnswer: string;
  noteUz?: string;
  /** Text to read aloud during review (listening mistakes). */
  speak?: string;
  /** Free answers that can't be auto-checked: the learner compares with the model. */
  selfCheck?: boolean;
  streak: number;
  addedAt: string;
}

export const MISTAKES_KEY = "ep.mistakes.v1";
export const EMPTY_MISTAKES: Mistake[] = [];
/** A mistake leaves the notebook after this many correct reviews in a row. */
export const MISTAKE_CLEAR_STREAK = 2;

export function addMistake(mistake: Omit<Mistake, "streak" | "addedAt">): void {
  writeStored(MISTAKES_KEY, EMPTY_MISTAKES, (prev) => {
    const rest = prev.filter((m) => m.id !== mistake.id);
    return [{ ...mistake, streak: 0, addedAt: todayKey() }, ...rest];
  });
}

export function reviewMistake(id: string, isCorrect: boolean): void {
  writeStored(MISTAKES_KEY, EMPTY_MISTAKES, (prev) =>
    prev
      .map((m) => (m.id === id ? { ...m, streak: isCorrect ? m.streak + 1 : 0 } : m))
      .filter((m) => m.streak < MISTAKE_CLEAR_STREAK),
  );
}

// ---------- Settings ----------

export interface Settings {
  examDate: string;
  practiceSpeed: number;
}

export const SETTINGS_KEY = "ep.settings.v1";
export const DEFAULT_SETTINGS: Settings = {
  examDate: "2026-12-15",
  practiceSpeed: 0.9,
};
