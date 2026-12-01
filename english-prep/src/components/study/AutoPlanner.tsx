"use client";

import { useEffect } from "react";
import { useNow } from "@/lib/hooks";
import { DEFAULT_PLANNER, PLANNER_KEY, replan, type PlannerState } from "@/lib/planner";
import { useStored } from "@/lib/storage";
import { localDay } from "@/lib/study-time";

/** Once a day (first visit) the agent redistributes study time based on results. Renders nothing. */
export function AutoPlanner(): null {
  const now = useNow();
  const [planner] = useStored<PlannerState>(PLANNER_KEY, DEFAULT_PLANNER);

  useEffect(() => {
    if (now === null || !planner.auto) return;
    const today = localDay(new Date(now));
    if (planner.lastDay !== today) replan(new Date(now));
  }, [now, planner.auto, planner.lastDay]);

  return null;
}
