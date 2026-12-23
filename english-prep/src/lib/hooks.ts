"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { isRecognitionSupported, startListening } from "./speech";
import { useHydrated } from "./storage";

const TICK_MS = 250;

/**
 * Countdown that only ticks while `running` is true.
 * Reset it by remounting the component (change its `key`).
 */
export function useCountdown(totalSeconds: number, running: boolean, onDone: () => void): number {
  const [remaining, setRemaining] = useState(totalSeconds);
  const remainingRef = useRef(totalSeconds);
  const onDoneRef = useRef(onDone);

  useEffect(() => {
    onDoneRef.current = onDone;
  }, [onDone]);

  useEffect(() => {
    if (!running || remainingRef.current <= 0) return;
    const deadline = Date.now() + remainingRef.current * 1000;
    const id = window.setInterval(() => {
      const left = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
      remainingRef.current = left;
      setRemaining(left);
      if (left === 0) {
        window.clearInterval(id);
        onDoneRef.current();
      }
    }, TICK_MS);
    return () => window.clearInterval(id);
  }, [running]);

  return remaining;
}

/** Counts seconds up while `running`. */
export function useStopwatch(running: boolean): number {
  const [elapsed, setElapsed] = useState(0);
  const elapsedRef = useRef(0);
  useEffect(() => {
    if (!running) return;
    const startedAt = Date.now() - elapsedRef.current * 1000;
    const id = window.setInterval(() => {
      const value = Math.floor((Date.now() - startedAt) / 1000);
      elapsedRef.current = value;
      setElapsed(value);
    }, TICK_MS);
    return () => window.clearInterval(id);
  }, [running]);
  return elapsed;
}

export interface Recognizer {
  supported: boolean;
  listening: boolean;
  text: string;
  interim: string;
  error: string | null;
  start: () => void;
  stop: () => void;
  reset: () => void;
}

export function useRecognizer(): Recognizer {
  const hydrated = useHydrated();
  const [listening, setListening] = useState(false);
  const [text, setText] = useState("");
  const [interim, setInterim] = useState("");
  const [error, setError] = useState<string | null>(null);
  const stopRef = useRef<(() => void) | null>(null);

  const stop = useCallback(() => {
    stopRef.current?.();
    stopRef.current = null;
    setListening(false);
    setInterim("");
  }, []);

  const start = useCallback(() => {
    stopRef.current?.();
    setError(null);
    setText("");
    setInterim("");
    setListening(true);
    stopRef.current = startListening({
      onText: (finalText, interimText) => {
        setText(finalText);
        setInterim(interimText);
      },
      onError: (message) => {
        setError(message);
        setListening(false);
      },
      onStop: () => setListening(false),
    });
  }, []);

  const reset = useCallback(() => {
    stop();
    setText("");
    setError(null);
  }, [stop]);

  useEffect(() => () => stopRef.current?.(), []);

  return {
    supported: hydrated && isRecognitionSupported(),
    listening,
    text,
    interim,
    error,
    start,
    stop,
    reset,
  };
}

const MINUTE_MS = 60_000;

function subscribeMinute(callback: () => void): () => void {
  const id = window.setInterval(callback, MINUTE_MS);
  return () => window.clearInterval(id);
}

function minuteSnapshot(): number {
  return Math.floor(Date.now() / MINUTE_MS) * MINUTE_MS;
}

/** Current time rounded to the minute; null during SSR/hydration. */
export function useNow(): number | null {
  return useSyncExternalStore(subscribeMinute, minuteSnapshot, () => null);
}
