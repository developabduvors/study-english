"use client";

import { useCallback, useSyncExternalStore } from "react";

type Listener = () => void;

const listeners = new Set<Listener>();
// Cache parsed values by raw string so useSyncExternalStore gets stable references.
const cache = new Map<string, { raw: string | null; value: unknown }>();

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function subscribe(listener: Listener): () => void {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

function parse<T>(raw: string | null, fallback: T): T {
  if (raw === null) return fallback;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (isPlainObject(fallback) && isPlainObject(parsed)) {
      return { ...fallback, ...parsed } as T;
    }
    return parsed as T;
  } catch {
    return fallback;
  }
}

export function readStored<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  const raw = window.localStorage.getItem(key);
  const cached = cache.get(key);
  if (cached && cached.raw === raw) return cached.value as T;
  const value = parse(raw, fallback);
  cache.set(key, { raw, value });
  return value;
}

export function writeStored<T>(key: string, fallback: T, updater: T | ((prev: T) => T)): void {
  const prev = readStored(key, fallback);
  const next = typeof updater === "function" ? (updater as (p: T) => T)(prev) : updater;
  window.localStorage.setItem(key, JSON.stringify(next));
  listeners.forEach((listener) => listener());
}

/**
 * Persistent state backed by localStorage.
 * `fallback` must be a module-level constant so the server snapshot stays stable.
 */
export function useStored<T>(
  key: string,
  fallback: T,
): [T, (updater: T | ((prev: T) => T)) => void] {
  const value = useSyncExternalStore(
    subscribe,
    () => readStored(key, fallback),
    () => fallback,
  );
  const setValue = useCallback(
    (updater: T | ((prev: T) => T)) => writeStored(key, fallback, updater),
    [key, fallback],
  );
  return [value, setValue];
}

const noopSubscribe = (): (() => void) => () => {};

/** True only after hydration on the client. */
export function useHydrated(): boolean {
  return useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  );
}
