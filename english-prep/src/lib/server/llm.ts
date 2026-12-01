import "server-only";
import type { z } from "zod";
import { activeProvider, getEnv, type Provider } from "./env";

/** Free "thinking" models sometimes hang; give up early and fall back to the fast model. */
const QUALITY_TIMEOUT_MS = 40_000;
const FAST_TIMEOUT_MS = 30_000;
const MAX_ATTEMPTS = 2;

export class LlmError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

export type Tier = "quality" | "fast";

interface CallOptions {
  tier: Tier;
  system: string;
  messages: ChatMessage[];
  json: boolean;
  temperature: number;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

async function readError(response: Response): Promise<string> {
  const body: unknown = await response.json().catch(() => null);
  if (isRecord(body) && isRecord(body.error) && typeof body.error.message === "string") return body.error.message;
  return response.statusText;
}

function timeoutFor(tier: Tier): number {
  return tier === "fast" ? FAST_TIMEOUT_MS : QUALITY_TIMEOUT_MS;
}

async function callGemini({ tier, system, messages, json, temperature }: CallOptions): Promise<string> {
  const env = getEnv();
  const model = tier === "fast" ? env.GEMINI_FAST_MODEL : env.GEMINI_MODEL;
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": env.GEMINI_API_KEY ?? "" },
    signal: AbortSignal.timeout(timeoutFor(tier)),
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: system }] },
      contents: messages.map((m) => ({ role: m.role === "assistant" ? "model" : "user", parts: [{ text: m.content }] })),
      generationConfig: { temperature, ...(json ? { responseMimeType: "application/json" } : {}) },
    }),
  });
  if (!response.ok) throw new LlmError(`Gemini: ${await readError(response)}`, response.status);
  const data: unknown = await response.json();
  const candidates = isRecord(data) && Array.isArray(data.candidates) ? data.candidates : [];
  const first: unknown = candidates[0];
  const parts = isRecord(first) && isRecord(first.content) && Array.isArray(first.content.parts) ? first.content.parts : [];
  const text = parts
    .map((p: unknown) => (isRecord(p) && typeof p.text === "string" ? p.text : ""))
    .join("");
  if (!text) throw new LlmError("Gemini returned an empty answer", 502);
  return text;
}

async function callGroq({ tier, system, messages, json, temperature }: CallOptions): Promise<string> {
  const env = getEnv();
  const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${env.GROQ_API_KEY ?? ""}` },
    signal: AbortSignal.timeout(timeoutFor(tier)),
    body: JSON.stringify({
      model: env.GROQ_MODEL,
      temperature,
      messages: [{ role: "system", content: system }, ...messages],
      ...(json ? { response_format: { type: "json_object" } } : {}),
    }),
  });
  if (!response.ok) throw new LlmError(`Groq: ${await readError(response)}`, response.status);
  const data: unknown = await response.json();
  const choices = isRecord(data) && Array.isArray(data.choices) ? data.choices : [];
  const first: unknown = choices[0];
  const text = isRecord(first) && isRecord(first.message) && typeof first.message.content === "string" ? first.message.content : "";
  if (!text) throw new LlmError("Groq returned an empty answer", 502);
  return text;
}

/** Network drops ("fetch failed"), timeouts, overload and rate limits are worth another try. */
function isRetryable(error: unknown): boolean {
  if (error instanceof DOMException && (error.name === "TimeoutError" || error.name === "AbortError")) return true;
  if (error instanceof TypeError) return true;
  return error instanceof LlmError && (error.status >= 500 || error.status === 429);
}

async function callGeminiWithFallback(options: CallOptions): Promise<string> {
  try {
    return await callGemini(options);
  } catch (error) {
    if (!isRetryable(error)) throw error;
    // The strong model hung, or the connection dropped: one more try on the fast model.
    return callGemini({ ...options, tier: "fast" });
  }
}

async function callModel(options: CallOptions): Promise<string> {
  const env = getEnv();
  const primary = activeProvider(env);
  if (!primary) throw new LlmError("AI kaliti sozlanmagan", 503);
  const secondary = primary === "gemini" ? (env.GROQ_API_KEY ? "groq" : null) : env.GEMINI_API_KEY ? "gemini" : null;
  const run = (provider: Provider): Promise<string> => (provider === "gemini" ? callGeminiWithFallback(options) : callGroq(options));

  try {
    return await run(primary);
  } catch (error) {
    if (!secondary) throw error;
    // Both keys are configured: when one provider fails for any reason (down, bad model, quota), answer with the other.
    console.warn(`[llm] ${primary} failed (${error instanceof Error ? error.message : "unknown"}), switching to ${secondary}`);
    return run(secondary);
  }
}

function parseJson(text: string): unknown {
  const cleaned = text.trim().replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/, "");
  return JSON.parse(cleaned);
}

/**
 * Asks the model for JSON and validates it. On invalid output the model gets
 * one more try with the validation error, because free models slip sometimes.
 */
export async function generateStructured<T>(
  schema: z.ZodType<T>,
  system: string,
  prompt: string | ChatMessage[],
  temperature = 0.8,
  tier: Tier = "quality",
): Promise<T> {
  const messages: ChatMessage[] = typeof prompt === "string" ? [{ role: "user", content: prompt }] : [...prompt];
  let lastProblem = "";
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt += 1) {
    const text = await callModel({ tier, system, messages, json: true, temperature });
    let candidate: unknown;
    try {
      candidate = parseJson(text);
    } catch {
      lastProblem = "The answer was not valid JSON.";
      messages.push({ role: "assistant", content: text }, { role: "user", content: `${lastProblem} Reply again with ONLY valid JSON.` });
      continue;
    }
    const parsed = schema.safeParse(candidate);
    if (parsed.success) return parsed.data;
    lastProblem = parsed.error.issues
      .slice(0, 5)
      .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
      .join("; ");
    messages.push(
      { role: "assistant", content: text },
      { role: "user", content: `The JSON did not match the required format (${lastProblem}). Fix it and reply with ONLY the corrected JSON.` },
    );
  }
  throw new LlmError(`AI notoʻgʻri formatda javob berdi: ${lastProblem}`, 502);
}
