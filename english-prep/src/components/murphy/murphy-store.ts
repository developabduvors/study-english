"use client";

import { writeStored } from "@/lib/storage";
import type { MurphyQuestion } from "@/data/murphy/bank";
import { shuffle } from "@/lib/text";

/** Ids of every question the learner has already answered — used so no question is ever shown twice. */
export const MURPHY_SEEN_KEY = "ep.murphySeen.v1";
export const EMPTY_SEEN: string[] = [];

export interface UnitStat {
  correct: number;
  total: number;
}

export const MURPHY_STATS_KEY = "ep.murphyUnits.v1";
export const EMPTY_STATS: Record<string, UnitStat> = {};

export function markAnswered(question: MurphyQuestion, isCorrect: boolean): void {
  writeStored<string[]>(MURPHY_SEEN_KEY, EMPTY_SEEN, (prev) => (prev.includes(question.id) ? prev : [...prev, question.id]));
  writeStored<Record<string, UnitStat>>(MURPHY_STATS_KEY, EMPTY_STATS, (prev) => {
    const key = String(question.unit);
    const base = prev[key] ?? { correct: 0, total: 0 };
    return { ...prev, [key]: { correct: base.correct + (isCorrect ? 1 : 0), total: base.total + 1 } };
  });
}

/** Forget the given questions so they can be practised again. */
export function resetSeen(ids: readonly string[]): void {
  const drop = new Set(ids);
  writeStored<string[]>(MURPHY_SEEN_KEY, EMPTY_SEEN, (prev) => prev.filter((id) => !drop.has(id)));
}

/**
 * Picks `count` unseen questions, spread across units round-robin so a mixed exam
 * covers as many units as possible instead of clustering on a few.
 */
export function pickUnseen(pool: readonly MurphyQuestion[], seen: ReadonlySet<string>, count: number): MurphyQuestion[] {
  const byUnit = new Map<number, MurphyQuestion[]>();
  for (const question of pool) {
    if (seen.has(question.id)) continue;
    const list = byUnit.get(question.unit) ?? [];
    list.push(question);
    byUnit.set(question.unit, list);
  }
  const queues = shuffle([...byUnit.values()].map((list) => shuffle(list)));
  const picked: MurphyQuestion[] = [];
  while (picked.length < count && queues.some((queue) => queue.length > 0)) {
    for (const queue of queues) {
      const next = queue.shift();
      if (next) picked.push(next);
      if (picked.length >= count) break;
    }
  }
  return shuffle(picked).map((question) => ({ ...question, options: shuffle(question.options) }));
}
