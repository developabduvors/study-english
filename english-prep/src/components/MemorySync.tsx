"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { ai, useAiStatus } from "@/lib/ai/client";
import {
  DEFAULT_SETTINGS,
  EMPTY_MISTAKES,
  EMPTY_PROGRESS,
  MISTAKES_KEY,
  PROGRESS_KEY,
  SETTINGS_KEY,
  type Mistake,
  type Progress,
  type Settings,
} from "@/lib/progress";
import { readStored, useStored } from "@/lib/storage";
import { EMPTY_MOCKS, MOCKS_KEY, type MockResult } from "@/lib/mocks";
import { DEFAULT_GOALS, EMPTY_STUDY, GOALS_KEY, STUDY_KEY, localDay, type Goals, type StudyLog } from "@/lib/study-time";

const SYNC_DELAY_MS = 8_000;
const MAX_MISTAKES = 300;

/**
 * Mirrors progress into the Obsidian vault a few seconds after it changes,
 * so the AI coach (and the learner) can read it there.
 */
export function MemorySync(): ReactNode {
  const status = useAiStatus();
  const [progress] = useStored<Progress>(PROGRESS_KEY, EMPTY_PROGRESS);
  const [mistakes] = useStored<Mistake[]>(MISTAKES_KEY, EMPTY_MISTAKES);
  const [settings] = useStored<Settings>(SETTINGS_KEY, DEFAULT_SETTINGS);
  const [mocks] = useStored<MockResult[]>(MOCKS_KEY, EMPTY_MOCKS);
  const lastSent = useRef("");

  useEffect(() => {
    if (!status?.obsidian || progress.days.length === 0) return;
    const payload = {
      examDate: settings.examDate,
      skills: progress.skills,
      topics: progress.topics,
      days: progress.days,
      mistakes: mistakes.slice(0, MAX_MISTAKES).map((m) => ({
        skill: m.skill,
        topic: m.topic,
        prompt: m.prompt.slice(0, 400),
        correct: m.correct.slice(0, 400),
        yourAnswer: m.yourAnswer.slice(0, 400),
      })),
      mocks: mocks.slice(-100),
    };
    const serialized = JSON.stringify(payload);
    if (serialized === lastSent.current) return;
    const id = window.setTimeout(() => {
      lastSent.current = serialized;
      // Study time changes every second, so it is read at send time instead of triggering syncs.
      const studyToday = readStored<StudyLog>(STUDY_KEY, EMPTY_STUDY)[localDay(new Date())] ?? {};
      const goals = readStored<Goals>(GOALS_KEY, DEFAULT_GOALS);
      // A failed sync is retried on the next change; it must never block practice.
      ai.syncMemory({ ...payload, studyToday: studyToday as Record<string, number>, goals }).catch(() => {
        lastSent.current = "";
      });
    }, SYNC_DELAY_MS);
    return () => window.clearTimeout(id);
  }, [status?.obsidian, progress, mistakes, settings.examDate, mocks]);

  return null;
}
