import "server-only";
import { z } from "zod";
import { pronunciationTipsSchema, type PronunciationResult } from "@/lib/ai/schemas";
import { getEnv } from "./env";
import { LlmError } from "./llm";

const AUDIO_TIMEOUT_MS = 30_000;
const WHISPER_MODEL = "whisper-large-v3-turbo";
const DIGIT_WORDS = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];

type EarName = "browser" | "whisper" | "gemini";
interface Ear {
  ear: EarName;
  heard: string;
  ok: boolean;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

/** Recognisers write "3" for "three" and add punctuation/capitals; normalise before comparing. */
function normalizeWords(text: string): string {
  return text
    .toLowerCase()
    .replace(/\b(10|[0-9])\b/g, (d) => ` ${DIGIT_WORDS[Number(d)]} `)
    .replace(/[^a-z' ]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function matches(heard: string, word: string): boolean {
  const said = normalizeWords(heard);
  const target = normalizeWords(word);
  return said === target || ` ${said} `.includes(` ${target} `);
}

async function geminiCall(model: string, parts: unknown[], temperature: number): Promise<string> {
  const env = getEnv();
  const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": env.GEMINI_API_KEY ?? "" },
    signal: AbortSignal.timeout(AUDIO_TIMEOUT_MS),
    body: JSON.stringify({ contents: [{ role: "user", parts }], generationConfig: { temperature, responseMimeType: "application/json" } }),
  });
  if (!response.ok) throw new LlmError(`Gemini audio: ${response.status}`, response.status);
  const data: unknown = await response.json();
  const candidates = isRecord(data) && Array.isArray(data.candidates) ? data.candidates : [];
  const first: unknown = candidates[0];
  const out = isRecord(first) && isRecord(first.content) && Array.isArray(first.content.parts) ? first.content.parts : [];
  return out.map((p: unknown) => (isRecord(p) && typeof p.text === "string" ? p.text : "")).join("");
}

const blindSchema = z.object({ heard: z.string().max(80) });

/**
 * Gemini listens WITHOUT being told the target word — when it knows the
 * target it tends to "hear" it even when the learner said something else.
 */
async function geminiBlind(audio: string): Promise<string> {
  const env = getEnv();
  const text = await geminiCall(
    env.GEMINI_FAST_MODEL,
    [
      { inlineData: { mimeType: "audio/wav", data: audio } },
      { text: 'A person says ONE English word. Write exactly the word you hear — do not correct it to a "nicer" word. JSON only: {"heard": "..."}' },
    ],
    0,
  );
  const parsed = blindSchema.safeParse(JSON.parse(text));
  if (!parsed.success) throw new LlmError("Gemini audio: invalid JSON", 502);
  return parsed.data.heard;
}

async function whisperTranscribe(audio: string): Promise<string> {
  const env = getEnv();
  const form = new FormData();
  form.append("file", new Blob([Buffer.from(audio, "base64")], { type: "audio/wav" }), "speech.wav");
  form.append("model", WHISPER_MODEL);
  form.append("language", "en");
  form.append("response_format", "json");
  const response = await fetch("https://api.groq.com/openai/v1/audio/transcriptions", {
    method: "POST",
    headers: { Authorization: `Bearer ${env.GROQ_API_KEY ?? ""}` },
    body: form,
    signal: AbortSignal.timeout(AUDIO_TIMEOUT_MS),
  });
  if (!response.ok) throw new LlmError(`Whisper: ${response.status}`, response.status);
  const data: unknown = await response.json();
  return isRecord(data) && typeof data.text === "string" ? data.text.trim() : "";
}

/** Only called when the word wasn't recognised: Gemini explains which sound to fix. */
async function geminiTips(word: string, audio: string, heard: string): Promise<z.infer<typeof pronunciationTipsSchema>> {
  const env = getEnv();
  const text = await geminiCall(
    env.GEMINI_FAST_MODEL,
    [
      { inlineData: { mimeType: "audio/wav", data: audio } },
      {
        text: `An Uzbek A2 learner tried to say the English word "${word}", but listeners heard "${heard || "nothing clear"}".
Listen and explain in Uzbek (Latin): which sound/syllable is wrong (typical Uzbek issues: w→v, th→t/s, ship/sheep vowel length, silent letters like k in knee, final consonants, stress),
and one concrete tip how to say it (mouth/tongue position or a similar Uzbek sound). JSON only: {"problemUz": "...", "tipUz": "..."}`,
      },
    ],
    0.2,
  );
  const parsed = pronunciationTipsSchema.safeParse(JSON.parse(text));
  if (!parsed.success) throw new LlmError("Gemini tips: invalid JSON", 502);
  return parsed.data;
}

function mostCommon(values: string[]): string {
  const counts = new Map<string, number>();
  values.filter(Boolean).forEach((v) => counts.set(v, (counts.get(v) ?? 0) + 1));
  return [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? "";
}

/**
 * Up to three independent "ears" (browser speech recognition, Whisper, blind Gemini) vote
 * on whether they heard the target word. Majority decides; a tie is "unsure".
 */
export async function judgePronunciation(word: string, audio: string, browserHeard: string[]): Promise<PronunciationResult> {
  const env = getEnv();
  const ears: Ear[] = [];
  if (browserHeard.length > 0) ears.push({ ear: "browser", heard: browserHeard[0], ok: matches(browserHeard[0], word) });

  const [whisper, gemini] = await Promise.allSettled([
    env.GROQ_API_KEY ? whisperTranscribe(audio) : Promise.reject(new Error("no groq key")),
    env.GEMINI_API_KEY ? geminiBlind(audio) : Promise.reject(new Error("no gemini key")),
  ]);
  if (whisper.status === "fulfilled") ears.push({ ear: "whisper", heard: whisper.value, ok: matches(whisper.value, word) });
  else console.warn("[pronunciation] whisper:", whisper.reason instanceof Error ? whisper.reason.message : whisper.reason);
  if (gemini.status === "fulfilled") ears.push({ ear: "gemini", heard: gemini.value, ok: matches(gemini.value, word) });
  else console.warn("[pronunciation] gemini:", gemini.reason instanceof Error ? gemini.reason.message : gemini.reason);

  if (ears.length === 0) throw new LlmError("Ovozni tekshirib boʻlmadi — AI xizmatlari javob bermadi. Qayta urin.", 502);
  if (ears.every((e) => !normalizeWords(e.heard))) {
    return { heard: "", verdict: "wrong", score: 0, ears, problemUz: "Ovoz eshitilmadi.", tipUz: "Mikrofonga yaqinroq va balandroq ayt. Tugmani bosgach 1 soniya kutib gapir." };
  }

  const yes = ears.filter((e) => e.ok).length;
  const verdict = yes * 2 > ears.length ? "correct" : yes * 2 === ears.length ? "unsure" : "wrong";
  const heard = verdict === "correct" ? word : mostCommon(ears.filter((e) => !e.ok).map((e) => e.heard)) || mostCommon(ears.map((e) => e.heard));
  const score = Math.round((yes / ears.length) * 10);

  if (verdict === "correct") {
    return {
      heard,
      verdict,
      score,
      ears,
      problemUz: "",
      tipUz: yes < ears.length ? "Koʻpchilik tushundi, lekin hammasi emas — sekin variantni eshitib, yana bir bor aniqroq ayt." : "Zoʻr! Hamma tinglovchi aniq tushundi.",
    };
  }

  let tips = {
    problemUz: verdict === "unsure" ? "Tinglovchilarning bir qismi tushundi, bir qismi tushunmadi." : `Tinglovchilar “${heard}” deb eshitdi — “${word}” emas.`,
    tipUz: "Avval 🐢 sekin variantni eshit, keyin boʻgʻinlab, aniq ayt.",
  };
  if (env.GEMINI_API_KEY) {
    try {
      tips = await geminiTips(word, audio, heard);
    } catch (error) {
      console.warn("[pronunciation] tips:", error instanceof Error ? error.message : error);
    }
  }
  return { heard, verdict, score, ears, ...tips };
}
