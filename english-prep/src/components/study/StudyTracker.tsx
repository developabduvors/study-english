"use client";

import { usePathname } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { PartyPopper } from "lucide-react";
import { SECTIONS, type SectionKey } from "@/lib/skills";
import { addStudySeconds, announceGoal, formatMinutes, setTrackerState, timeKeyForPath, useGoalEvent } from "@/lib/study-time";

const TICK_MS = 1_000;
/** No mouse/keyboard/touch for this long → the timer pauses. */
const IDLE_MS = 3 * 60_000;
const TOAST_MS = 9_000;
const ACTIVITY_EVENTS = ["pointerdown", "pointermove", "keydown", "scroll", "touchstart", "input"] as const;

/** Counts real study time for the section the learner is on. Renders nothing. */
export function StudyTracker(): null {
  const pathname = usePathname();
  const key = timeKeyForPath(pathname);

  useEffect(() => {
    if (!key) {
      setTrackerState("off");
      return;
    }
    let lastActive = Date.now();
    const markActive = (): void => {
      lastActive = Date.now();
    };
    ACTIVITY_EVENTS.forEach((e) => window.addEventListener(e, markActive, { passive: true }));

    const id = window.setInterval(() => {
      const visible = document.visibilityState === "visible";
      // Listening audio plays without any clicks — that still counts as studying.
      const audioPlaying = "speechSynthesis" in window && window.speechSynthesis.speaking;
      const active = visible && (audioPlaying || Date.now() - lastActive < IDLE_MS);
      setTrackerState(active ? "running" : "idle");
      if (!active) return;
      const events = addStudySeconds(key, TICK_MS / 1000, new Date());
      const last = events.at(-1);
      if (last) announceGoal(last);
    }, TICK_MS);

    return () => {
      window.clearInterval(id);
      ACTIVITY_EVENTS.forEach((e) => window.removeEventListener(e, markActive));
      setTrackerState("off");
    };
  }, [key]);

  return null;
}

/** Celebrates when a section goal or the whole daily goal is reached. */
export function GoalToast(): ReactNode {
  const event = useGoalEvent();

  useEffect(() => {
    if (!event) return;
    const id = window.setTimeout(() => announceGoal(null), TOAST_MS);
    return () => window.clearTimeout(id);
  }, [event]);

  if (!event) return null;
  const label = event.key ? SECTIONS[event.key as SectionKey].label : null;
  return (
    <div className="toast toast-top toast-center z-50">
      <div role="status" className="alert alert-success shadow-xl">
        <PartyPopper className="size-5" />
        <div>
          <p className="font-bold">{label ? `${label}: ${formatMinutes(event.minutes)} bajarildi! ✅` : `Bugungi ${formatMinutes(event.minutes)} toʻliq bajarildi! 🎉`}</p>
          <p className="text-sm">{label ? "Endi rejadagi keyingi koʻnikmaga oʻt." : "Zoʻr ish! Ertaga ham shu tempni ushla."}</p>
        </div>
        <button type="button" className="btn btn-ghost btn-xs" onClick={() => announceGoal(null)} aria-label="Yopish">
          ✕
        </button>
      </div>
    </div>
  );
}
