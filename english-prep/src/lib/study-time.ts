"use client";

import { useSyncExternalStore } from "react";
import type { Skill } from "./progress";
import { readStored, writeStored } from "./storage";

/** Sections whose time is tracked. Skills have daily goals; the rest count toward the total. */
export type TimeKey = Skill | "mock" | "coach" | "mistakes";

export const GOAL_SKILLS: readonly Skill[] = ["grammar", "vocabulary", "listening", "reading", "writing", "speaking"];

export type Goals = Record<Skill, number>;

export const GOALS_KEY = "ep.goals.v1";
/** Minutes per day — 2 hours in total by default. */
export const DEFAULT_GOALS: Goals = { grammar: 30, vocabulary: 15, listening: 20, reading: 20, writing: 20, speaking: 15 };

export type DayLog = Partial<Record<TimeKey, number>>;
export type StudyLog = Record<string, DayLog>;

export const STUDY_KEY = "ep.studytime.v1";
export const EMPTY_STUDY: StudyLog = {};
const KEEP_DAYS = 90;

const PATH_TO_KEY: Record<string, TimeKey> = {
  "/grammar": "grammar",
  "/vocabulary": "vocabulary",
  "/listening": "listening",
  "/reading": "reading",
  "/writing": "writing",
  "/speaking": "speaking",
  "/mock": "mock",
  "/coach": "coach",
  "/mistakes": "mistakes",
  // Agent lessons are grammar study time.
  "/lessons": "grammar",
};

export function timeKeyForPath(pathname: string): TimeKey | null {
  return PATH_TO_KEY[pathname] ?? null;
}

/** Local calendar date (the learner's day), not UTC. */
export function localDay(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function totalGoalMinutes(goals: Goals): number {
  return GOAL_SKILLS.reduce((sum, s) => sum + (goals[s] ?? 0), 0);
}

export function daySeconds(day: DayLog | undefined): number {
  if (!day) return 0;
  return Object.values(day).reduce((sum, v) => sum + (v ?? 0), 0);
}

export function formatDuration(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  if (h > 0) return `${h}:${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
  return `${m}:${String(sec).padStart(2, "0")}`;
}

export function formatMinutes(minutes: number): string {
  // Round first so 119.7 shows as "2 soat", not "1 soat 60 daq".
  const total = Math.round(minutes);
  const h = Math.floor(total / 60);
  const m = total % 60;
  if (h === 0) return `${m} daq`;
  return m === 0 ? `${h} soat` : `${h} soat ${m} daq`;
}

export interface GoalEvent {
  /** null = the whole daily goal. */
  key: TimeKey | null;
  minutes: number;
}

/** Adds seconds to today's log. Returns goals that were just crossed by this tick. */
export function addStudySeconds(key: TimeKey, seconds: number, now: Date): GoalEvent[] {
  const today = localDay(now);
  const goals = readStored<Goals>(GOALS_KEY, DEFAULT_GOALS);
  const before = readStored<StudyLog>(STUDY_KEY, EMPTY_STUDY)[today] ?? {};
  const events: GoalEvent[] = [];

  writeStored<StudyLog>(STUDY_KEY, EMPTY_STUDY, (prev) => {
    const day = prev[today] ?? {};
    const next: StudyLog = { ...prev, [today]: { ...day, [key]: (day[key] ?? 0) + seconds } };
    // Drop old days only when a new day starts, to keep the write cheap.
    if (!prev[today]) {
      const cutoff = new Date(now);
      cutoff.setDate(cutoff.getDate() - KEEP_DAYS);
      const oldest = localDay(cutoff);
      Object.keys(next).forEach((d) => {
        if (d < oldest) delete next[d];
      });
    }
    return next;
  });

  const goal = key in goals ? goals[key as Skill] * 60 : 0;
  const was = before[key] ?? 0;
  if (goal > 0 && was < goal && was + seconds >= goal) events.push({ key, minutes: goals[key as Skill] });
  const total = totalGoalMinutes(goals) * 60;
  const totalBefore = daySeconds(before);
  if (total > 0 && totalBefore < total && totalBefore + seconds >= total) events.push({ key: null, minutes: totalGoalMinutes(goals) });
  return events;
}

// ---------- Live tracker state (running / idle) shared with the UI ----------

export type TrackerState = "running" | "idle" | "off";

let trackerState: TrackerState = "off";
let lastEvent: GoalEvent | null = null;
const listeners = new Set<() => void>();

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function emit(): void {
  listeners.forEach((l) => l());
}

export function setTrackerState(next: TrackerState): void {
  if (next === trackerState) return;
  trackerState = next;
  emit();
}

export function announceGoal(event: GoalEvent | null): void {
  lastEvent = event;
  emit();
}

export function useTrackerState(): TrackerState {
  return useSyncExternalStore(
    subscribe,
    () => trackerState,
    () => "off",
  );
}

export function useGoalEvent(): GoalEvent | null {
  return useSyncExternalStore(
    subscribe,
    () => lastEvent,
    () => null,
  );
}
