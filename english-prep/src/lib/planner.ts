"use client";

import { assessSkills, buildPlan, type PlanMode } from "./adaptive";
import { EMPTY_MISTAKES, EMPTY_PROGRESS, MISTAKES_KEY, PROGRESS_KEY, type Mistake, type Progress } from "./progress";
import { readStored, writeStored } from "./storage";
import { DEFAULT_GOALS, GOALS_KEY, localDay, totalGoalMinutes, type Goals } from "./study-time";

export interface PlannerState {
  /** When true the agent re-plans the daily minutes every day. */
  auto: boolean;
  lastDay: string;
  mode: PlanMode;
  reasonsUz: string[];
}

export const PLANNER_KEY = "ep.planner.v1";
export const DEFAULT_PLANNER: PlannerState = { auto: true, lastDay: "", mode: "start", reasonsUz: [] };

/** Re-plans the daily goals from current results, keeping the chosen total. */
export function replan(now: Date, totalMinutes?: number): void {
  const progress = readStored<Progress>(PROGRESS_KEY, EMPTY_PROGRESS);
  const mistakes = readStored<Mistake[]>(MISTAKES_KEY, EMPTY_MISTAKES);
  const total = totalMinutes ?? (totalGoalMinutes(readStored<Goals>(GOALS_KEY, DEFAULT_GOALS)) || totalGoalMinutes(DEFAULT_GOALS));
  const plan = buildPlan(assessSkills(progress, mistakes, now), total);
  writeStored<Goals>(GOALS_KEY, DEFAULT_GOALS, plan.goals);
  writeStored<PlannerState>(PLANNER_KEY, DEFAULT_PLANNER, (prev) => ({ ...prev, lastDay: localDay(now), mode: plan.mode, reasonsUz: plan.reasonsUz }));
}
