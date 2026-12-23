"use client";

import { useMemo } from "react";
import { CHOICE_ITEMS, ERROR_ITEMS, type ChoiceItem, type ErrorItem } from "@/data/grammar";
import { FORM_TASKS, type FormTask } from "@/data/listening";
import { READING_PASSAGES, type ReadingPassage } from "@/data/reading";
import { CUE_CARDS, type CueCard } from "@/data/speaking";
import { TEACHER_WRITING_TASKS } from "@/data/teacher";
import { WRITING_TASKS, type WritingTask } from "@/data/writing";
import type { z } from "zod";
import type {
  generatedChoiceSchema,
  generatedCueCardSchema,
  generatedErrorSchema,
  generatedFormSchema,
  generatedPassageSchema,
  generatedWritingTaskSchema,
} from "./ai/schemas";
import { useServerReadings } from "./server-readings";
import { useStored, writeStored } from "./storage";

/** AI-generated content saved locally, so the question pool keeps growing. */
export interface Bank {
  grammar: ChoiceItem[];
  errors: ErrorItem[];
  reading: ReadingPassage[];
  listening: FormTask[];
  writing: WritingTask[];
  cueCards: CueCard[];
}

export const BANK_KEY = "ep.bank.v1";
export const EMPTY_BANK: Bank = { grammar: [], errors: [], reading: [], listening: [], writing: [], cueCards: [] };

const LIMITS: Record<keyof Bank, number> = { grammar: 400, errors: 150, reading: 80, listening: 30, writing: 30, cueCards: 40 };

const WRITING_DEFAULTS: Record<WritingTask["kind"], Pick<WritingTask, "minWords" | "maxWords" | "minutes" | "minParagraphs">> = {
  email: { minWords: 60, maxWords: 80, minutes: 15, minParagraphs: 3 },
  opinion: { minWords: 100, maxWords: 120, minutes: 20, minParagraphs: 4 },
  description: { minWords: 80, maxWords: 100, minutes: 18, minParagraphs: 3 },
  story: { minWords: 80, maxWords: 100, minutes: 18, minParagraphs: 3 },
};

function newId(prefix: string, index: number): string {
  return `ai-${prefix}-${Date.now().toString(36)}-${index}`;
}

function push<K extends keyof Bank>(key: K, items: Bank[K]): void {
  writeStored(BANK_KEY, EMPTY_BANK, (prev) => ({
    ...prev,
    // Newest first; old items fall off when the limit is reached.
    [key]: [...items, ...(prev[key] ?? [])].slice(0, LIMITS[key]),
  }));
}

export const toBank = {
  grammar(items: z.infer<typeof generatedChoiceSchema>[]): ChoiceItem[] {
    const mapped = items.map((item, i) => ({ ...item, id: newId("g", i) }));
    push("grammar", mapped);
    return mapped;
  },
  errors(items: z.infer<typeof generatedErrorSchema>[]): ErrorItem[] {
    const mapped = items.map((item, i) => ({ ...item, id: newId("e", i) }));
    push("errors", mapped);
    return mapped;
  },
  reading(item: z.infer<typeof generatedPassageSchema>): ReadingPassage {
    const id = newId("r", 0);
    const passage: ReadingPassage = {
      ...item,
      id,
      minutes: 13,
      questions: item.questions.map((q, i) => ({ ...q, id: `${id}-q${i}` })),
    };
    push("reading", [passage]);
    return passage;
  },
  listening(item: z.infer<typeof generatedFormSchema>): FormTask {
    const task: FormTask = { ...item, id: newId("l", 0) };
    push("listening", [task]);
    return task;
  },
  writing(item: z.infer<typeof generatedWritingTaskSchema>): WritingTask {
    const task: WritingTask = { ...item, ...WRITING_DEFAULTS[item.kind], id: newId("w", 0) };
    push("writing", [task]);
    return task;
  },
  cueCard(item: z.infer<typeof generatedCueCardSchema>): CueCard {
    const card: CueCard = { ...item, id: newId("c", 0) };
    push("cueCards", [card]);
    return card;
  },
};

export interface Pools {
  bank: Bank;
  grammar: ChoiceItem[];
  errors: ErrorItem[];
  reading: ReadingPassage[];
  listening: FormTask[];
  writing: WritingTask[];
  cueCards: CueCard[];
}

/** Built-in content + everything the AI has generated so far. */
export function usePools(): Pools {
  const [bank] = useStored<Bank>(BANK_KEY, EMPTY_BANK);
  const serverReadings = useServerReadings();
  return useMemo(
    () => ({
      bank,
      grammar: [...(bank.grammar ?? []), ...CHOICE_ITEMS],
      errors: [...(bank.errors ?? []), ...ERROR_ITEMS],
      reading: uniqueByTitle([...(bank.reading ?? []), ...serverReadings, ...READING_PASSAGES]),
      listening: [...(bank.listening ?? []), ...FORM_TASKS],
      writing: [...TEACHER_WRITING_TASKS, ...(bank.writing ?? []), ...WRITING_TASKS],
      cueCards: [...(bank.cueCards ?? []), ...CUE_CARDS],
    }),
    [bank, serverReadings],
  );
}

/** The same passage can be both in this browser's bank and on the server; keep the first copy. */
function uniqueByTitle(passages: ReadingPassage[]): ReadingPassage[] {
  const seen = new Set<string>();
  return passages.filter((p) => {
    const key = p.title.trim().toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}
