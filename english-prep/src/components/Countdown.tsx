"use client";

import type { ReactNode } from "react";
import { useCountdown } from "@/lib/hooks";
import { TimerBadge } from "./ui";

interface CountdownProps {
  seconds: number;
  running: boolean;
  onDone: () => void;
  warnAt?: number;
}

/** Remount with a new `key` to restart. */
export function Countdown({ seconds, running, onDone, warnAt }: CountdownProps): ReactNode {
  const left = useCountdown(seconds, running, onDone);
  return <TimerBadge seconds={left} warnAt={warnAt} />;
}
