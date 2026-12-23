"use client";

import { useSyncExternalStore } from "react";
import type { ReadingPassage } from "@/data/reading";
import { generatedPassageSchema } from "./ai/schemas";

const READING_MINUTES = 13;
const EMPTY: ReadingPassage[] = [];

let passages: ReadingPassage[] = EMPTY;
let requested = false;
const listeners = new Set<() => void>();

/** Stable id from the title, so progress on a passage survives reloads. */
function idFor(title: string): string {
  let hash = 0;
  for (const char of title) hash = (hash * 31 + char.charCodeAt(0)) | 0;
  return `srv-${(hash >>> 0).toString(36)}`;
}

function load(): void {
  if (requested) return;
  requested = true;
  fetch("/api/bank/reading")
    .then((r) => (r.ok ? (r.json() as Promise<unknown>) : null))
    .catch(() => null)
    .then((data) => {
      const items = typeof data === "object" && data !== null && "items" in data && Array.isArray(data.items) ? data.items : [];
      passages = items.flatMap((item: unknown) => {
        const parsed = generatedPassageSchema.safeParse(item);
        if (!parsed.success) return [];
        const id = idFor(parsed.data.title);
        return [{ ...parsed.data, id, minutes: READING_MINUTES, questions: parsed.data.questions.map((q, i) => ({ ...q, id: `${id}-q${i}` })) }];
      });
      listeners.forEach((l) => l());
    });
}

/** Re-reads the server bank, e.g. after the AI wrote a new passage. */
export function refreshServerReadings(): void {
  requested = false;
  load();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  load();
  return () => listeners.delete(listener);
}

/** Passages saved on the server (`.bank/reading.json`), shared by every browser on this computer. */
export function useServerReadings(): ReadingPassage[] {
  return useSyncExternalStore(
    subscribe,
    () => passages,
    () => EMPTY,
  );
}
