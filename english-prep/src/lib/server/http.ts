import "server-only";
import type { z } from "zod";
import { LlmError } from "./llm";

const WINDOW_MS = 60_000;
const MAX_REQUESTS_PER_WINDOW = 30;
const MAX_BODY_BYTES = 200_000;

const hits = new Map<string, number[]>();

function clientKey(request: Request): string {
  return request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
}

/** Per-IP limiter with its own budget per bucket, e.g. stricter for login attempts. */
export function isRateLimitedBy(request: Request, bucket: string, maxPerMinute: number): boolean {
  const key = `${bucket}:${clientKey(request)}`;
  const now = Date.now();
  const recent = (hits.get(key) ?? []).filter((t) => now - t < WINDOW_MS);
  recent.push(now);
  hits.set(key, recent);
  return recent.length > maxPerMinute;
}

/** Small in-memory limiter: protects the free AI quota from runaway loops. */
export function isRateLimited(request: Request): boolean {
  return isRateLimitedBy(request, "ai", MAX_REQUESTS_PER_WINDOW);
}

export function jsonError(status: number, message: string): Response {
  return Response.json({ error: message }, { status });
}

export type ParsedBody<T> = { ok: true; data: T } | { ok: false; response: Response };

export async function parseBody<T>(request: Request, schema: z.ZodType<T>, maxBytes = MAX_BODY_BYTES): Promise<ParsedBody<T>> {
  const length = Number(request.headers.get("content-length") ?? "0");
  if (length > maxBytes) return { ok: false, response: jsonError(413, "Soʻrov juda katta") };
  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return { ok: false, response: jsonError(400, "JSON notoʻgʻri") };
  }
  const parsed = schema.safeParse(raw);
  if (!parsed.success) return { ok: false, response: jsonError(400, "Maʼlumot formati notoʻgʻri") };
  return { ok: true, data: parsed.data };
}

/** Maps errors to safe messages — no stack traces or provider internals leak to the client. */
export function handleError(error: unknown): Response {
  if (error instanceof LlmError) {
    if (error.status === 429) return jsonError(429, "AI limiti tugadi (bepul tarif). Bir daqiqadan keyin urin.");
    if (error.status === 503) return jsonError(503, "AI sozlanmagan: .env.local faylga GEMINI_API_KEY yoki GROQ_API_KEY qoʻy.");
    if (error.status === 401 || error.status === 403) return jsonError(502, "AI kaliti notoʻgʻri yoki ruxsat yoʻq.");
    if (error.status === 404) return jsonError(502, "AI modeli topilmadi — .env.local dagi model nomini tekshir.");
    return jsonError(502, error.message.startsWith("AI ") ? error.message : "AI xizmati javob bermadi. Qayta urin.");
  }
  if (error instanceof DOMException && error.name === "TimeoutError") return jsonError(504, "AI juda uzoq javob berdi. Qayta urin.");
  console.error(error);
  // "fetch failed" and similar: the AI server could not be reached at all.
  if (error instanceof TypeError) return jsonError(503, "AI serveriga ulanib boʻlmadi — internetni tekshirib, “Qayta yuborish”ni bos.");
  return jsonError(500, "Kutilmagan xato. “Qayta yuborish”ni bos; takrorlansa, serverni qayta ishga tushir.");
}
