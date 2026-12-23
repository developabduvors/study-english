"use client";

import { useSyncExternalStore } from "react";
import { reloadTo } from "@/lib/auth/navigate";
import type { z } from "zod";
import {
  generatedChoiceSchema,
  generatedCueCardSchema,
  generatedErrorSchema,
  generatedFormSchema,
  generatedPassageSchema,
  generatedWritingTaskSchema,
  grammarExplanationSchema,
  lessonSchema,
  listeningHelpSchema,
  modelAnswerSchema,
  pronunciationResultSchema,
  quizItemSchema,
  recitationFeedbackSchema,
  wordInfoSchema,
  speakingFeedbackSchema,
  translationCheckSchema,
  tutorReplySchema,
  writingFeedbackSchema,
  type GenerateRequest,
  type GrammarExplainRequest,
  type GrammarExplanation,
  type Lesson,
  type ListeningHelp,
  type CefrLevel,
  type ModelAnswer,
  type PronunciationResult,
  type QuizItem,
  type RecitationFeedback,
  type WordInfo,
  type MemorySync,
  type SpeakingFeedback,
  type TranslationCheck,
  type WritingFeedback,
} from "./schemas";

export interface AiStatus {
  provider: "gemini" | "groq" | null;
  model: string | null;
  obsidian: boolean;
}

const OFFLINE: AiStatus = { provider: null, model: null, obsidian: false };

let status: AiStatus | null = null;
let loading = false;
const listeners = new Set<() => void>();

function loadStatus(): void {
  if (status || loading) return;
  loading = true;
  fetch("/api/ai/status")
    .then((r) => (r.ok ? (r.json() as Promise<AiStatus>) : OFFLINE))
    .catch(() => OFFLINE)
    .then((value) => {
      status = value;
      listeners.forEach((l) => l());
    });
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  loadStatus();
  return () => listeners.delete(listener);
}

/** null while loading. */
export function useAiStatus(): AiStatus | null {
  return useSyncExternalStore(
    subscribe,
    () => status,
    () => null,
  );
}

export class AiError extends Error {}

async function post(url: string, body: unknown): Promise<unknown> {
  let response: Response;
  try {
    response = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  } catch {
    throw new AiError("Server bilan aloqa yoʻq.");
  }
  if (response.status === 401) {
    // Session ended (logged out elsewhere or expired): back to the login page, then return here.
    reloadTo(`/login?next=${encodeURIComponent(window.location.pathname)}`);
    throw new AiError("Sessiya tugadi. Qayta kiring.");
  }
  const data: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const message = typeof data === "object" && data !== null && "error" in data && typeof data.error === "string" ? data.error : "AI xatosi";
    throw new AiError(message);
  }
  return data;
}

function parseOrThrow<T>(schema: z.ZodType<T>, value: unknown): T {
  const parsed = schema.safeParse(value);
  if (!parsed.success) throw new AiError("AI javobi notoʻgʻri formatda keldi.");
  return parsed.data;
}

function listOf<T>(schema: z.ZodType<T>, value: unknown): T[] {
  const items = typeof value === "object" && value !== null && "items" in value && Array.isArray(value.items) ? value.items : [];
  return items.flatMap((item: unknown) => {
    const parsed = schema.safeParse(item);
    return parsed.success ? [parsed.data] : [];
  });
}

function itemOf(value: unknown): unknown {
  return typeof value === "object" && value !== null && "item" in value ? value.item : null;
}

type Options = Omit<GenerateRequest, "kind">;

/** True when the server answered from its saved bank because the AI was unavailable. */
function isFromBank(value: unknown): boolean {
  return typeof value === "object" && value !== null && "fromBank" in value && value.fromBank === true;
}

export interface Sourced<T> {
  data: T;
  fromBank: boolean;
}

export const ai = {
  grammar: async (options: Options) => listOf(generatedChoiceSchema, await post("/api/ai/generate", { kind: "grammar", ...options })),
  errors: async (options: Options) => listOf(generatedErrorSchema, await post("/api/ai/generate", { kind: "errors", ...options })),
  reading: async (options: Options = {}) => parseOrThrow(generatedPassageSchema, itemOf(await post("/api/ai/generate", { kind: "reading", ...options }))),
  listening: async (options: Options = {}) => parseOrThrow(generatedFormSchema, itemOf(await post("/api/ai/generate", { kind: "listening", ...options }))),
  writing: async (options: Options = {}) => parseOrThrow(generatedWritingTaskSchema, itemOf(await post("/api/ai/generate", { kind: "writing", ...options }))),
  cueCard: async (options: Options = {}) => parseOrThrow(generatedCueCardSchema, itemOf(await post("/api/ai/generate", { kind: "cue-card", ...options }))),

  quiz: async (options: Options): Promise<Sourced<QuizItem[]>> => {
    const data = await post("/api/ai/generate", { kind: "quiz", ...options });
    return { data: listOf(quizItemSchema, data), fromBank: isFromBank(data) };
  },
  readingAtLevel: async (options: Options): Promise<Sourced<z.infer<typeof generatedPassageSchema>>> => {
    const data = await post("/api/ai/generate", { kind: "reading", ...options });
    return { data: parseOrThrow(generatedPassageSchema, itemOf(data)), fromBank: isFromBank(data) };
  },

  modelAnswer: async (task: string, level: CefrLevel): Promise<ModelAnswer> =>
    parseOrThrow(modelAnswerSchema, itemOf(await post("/api/ai/generate", { kind: "model-answer", task, level }))),

  recitation: async (title: string, reference: string, text: string): Promise<RecitationFeedback> =>
    parseOrThrow(recitationFeedbackSchema, await post("/api/ai/feedback", { kind: "recitation", task: title, reference, text })),

  writingFeedback: async (task: string, text: string, structures: string[]): Promise<WritingFeedback> =>
    parseOrThrow(writingFeedbackSchema, await post("/api/ai/feedback", { kind: "writing", task, text, structures })),
  speakingFeedback: async (task: string, text: string): Promise<SpeakingFeedback> =>
    parseOrThrow(speakingFeedbackSchema, await post("/api/ai/feedback", { kind: "speaking", task, text })),

  checkTranslation: async (uzbek: string, english: string): Promise<TranslationCheck> =>
    parseOrThrow(translationCheckSchema, await post("/api/ai/feedback", { kind: "translation", task: uzbek, text: english })),

  lesson: async (topic: string, foundation: boolean, mistakes: string[]): Promise<Lesson> => {
    const data = parseOrThrow(lessonSchema, await post("/api/ai/lesson", { topic, foundation, mistakes }));
    return { ...data, practice: listOf(generatedChoiceSchema, { items: data.practice }) };
  },

  listeningHelp: async (lines: { speaker?: "A" | "B"; text: string }[], question: string, correct: string, answer: string): Promise<ListeningHelp> =>
    parseOrThrow(listeningHelpSchema, await post("/api/ai/listening-help", { lines, question, correct, answer })),

  pronunciation: async (word: string, audio: string, browserHeard: string[]): Promise<PronunciationResult> =>
    parseOrThrow(pronunciationResultSchema, await post("/api/ai/pronunciation", { word, audio, browserHeard })),

  wordInfo: async (word: string): Promise<WordInfo> => parseOrThrow(wordInfoSchema, await post("/api/ai/word-info", { word })),
  explainGrammar: async (request: GrammarExplainRequest): Promise<GrammarExplanation> =>
    parseOrThrow(grammarExplanationSchema, await post("/api/ai/explain", request)),

  tutor: async (messages: { role: "user" | "assistant"; content: string }[], snapshot: string, memories: string[]) => {
    const data = await post("/api/ai/tutor", { messages, snapshot, memories });
    const parsed = parseOrThrow(tutorReplySchema, data);
    const savedToVault = typeof data === "object" && data !== null && "savedToVault" in data && data.savedToVault === true;
    return { reply: parsed.reply, memory: parsed.memory ?? null, savedToVault };
  },

  syncMemory: async (payload: MemorySync) => post("/api/memory/sync", payload),
  saveWriting: async (note: { title: string; prompt: string; text: string; feedback?: string }) => post("/api/memory/writing", note),
};
