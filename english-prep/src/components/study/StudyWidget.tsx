"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { Pause, Timer } from "lucide-react";
import { useNow } from "@/lib/hooks";
import type { Skill } from "@/lib/progress";
import { SECTIONS, type SectionKey } from "@/lib/skills";
import { useStored } from "@/lib/storage";
import {
  DEFAULT_GOALS,
  EMPTY_STUDY,
  GOALS_KEY,
  STUDY_KEY,
  daySeconds,
  formatDuration,
  formatMinutes,
  localDay,
  timeKeyForPath,
  totalGoalMinutes,
  useTrackerState,
  type Goals,
  type StudyLog,
} from "@/lib/study-time";

/** Live timer in the sidebar: today's total and the current section vs its goal. */
export function StudyWidget({ compact = false }: { compact?: boolean }): ReactNode {
  const pathname = usePathname();
  const now = useNow();
  const state = useTrackerState();
  const [log] = useStored<StudyLog>(STUDY_KEY, EMPTY_STUDY);
  const [goals] = useStored<Goals>(GOALS_KEY, DEFAULT_GOALS);

  if (now === null) return null;
  const today = log[localDay(new Date(now))];
  const total = daySeconds(today);
  const totalGoal = totalGoalMinutes(goals) * 60;
  const key = timeKeyForPath(pathname);
  const sectionSeconds = key ? (today?.[key] ?? 0) : 0;
  const sectionGoal = key && key in goals ? goals[key as Skill] * 60 : 0;

  const dot =
    state === "running" ? (
      <span className="relative flex size-2.5">
        <span className="absolute inline-flex size-full animate-ping rounded-full bg-success opacity-75" />
        <span className="relative inline-flex size-2.5 rounded-full bg-success" />
      </span>
    ) : state === "idle" ? (
      <Pause className="size-3.5 text-warning" />
    ) : (
      <span className="size-2.5 rounded-full bg-base-300" />
    );

  if (compact) {
    return (
      <span className="badge badge-soft gap-1.5 font-mono">
        {dot} {formatDuration(total)} / {formatMinutes(totalGoal / 60)}
      </span>
    );
  }

  return (
    <div className="rounded-box border border-base-300 bg-base-100 p-3">
      <div className="flex items-center justify-between">
        <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-base-content/60">
          <Timer className="size-3.5" /> Bugun
        </span>
        <span className="flex items-center gap-1.5 text-xs text-base-content/60">
          {dot}
          {state === "running" ? "hisoblanmoqda" : state === "idle" ? "pauza" : "boʻlim tanla"}
        </span>
      </div>
      <p className="mt-1 font-mono text-xl font-extrabold">
        {formatDuration(total)}
        <span className="text-sm font-semibold text-base-content/50"> / {formatMinutes(totalGoal / 60)}</span>
      </p>
      <progress className={`progress h-1.5 w-full ${total >= totalGoal ? "progress-success" : "progress-primary"}`} value={total} max={Math.max(totalGoal, 1)} />
      {key && sectionGoal > 0 ? (
        <div className="mt-2">
          <div className="flex justify-between text-xs">
            <span className="font-semibold">{SECTIONS[key as SectionKey].label}</span>
            <span className="font-mono">
              {formatDuration(sectionSeconds)} / {formatMinutes(sectionGoal / 60)}
            </span>
          </div>
          <progress className={`progress h-1.5 w-full ${sectionSeconds >= sectionGoal ? "progress-success" : "progress-secondary"}`} value={sectionSeconds} max={sectionGoal} />
        </div>
      ) : null}
      {state === "idle" ? <p className="mt-1 text-[11px] text-warning">3 daqiqa harakatsizlik — taymer toʻxtadi</p> : null}
    </div>
  );
}
