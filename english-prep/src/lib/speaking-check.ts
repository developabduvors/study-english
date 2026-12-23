import { FILLERS, SPEAKING_CONNECTORS } from "@/data/speaking";
import { wordsOf } from "./text";

const STOP_WORDS = new Set(["a", "an", "the", "i", "it", "is", "was", "to", "and", "of", "my", "he", "she", "we", "they", "at", "in", "on"]);

function contentWords(text: string): string[] {
  return wordsOf(text).filter((w) => !STOP_WORDS.has(w));
}

/** Share of the target's content words that appear in what was said (0–1). */
export function coverage(target: string, spoken: string): number {
  const wanted = contentWords(target);
  if (wanted.length === 0) return 1;
  const said = new Set(wordsOf(spoken));
  return wanted.filter((w) => said.has(w) || said.has(w.replace(/n't$/, ""))).length / wanted.length;
}

export function missingWords(target: string, spoken: string): string[] {
  const said = new Set(wordsOf(spoken));
  return wordsOf(target).filter((w) => !said.has(w));
}

export function hasPhrase(text: string, phrase: string): boolean {
  const lowered = ` ${wordsOf(text).join(" ")} `;
  return lowered.includes(` ${wordsOf(phrase).join(" ")} `);
}

export interface SpeechAnalysis {
  words: number;
  wordsPerMinute: number;
  connectors: string[];
  fillers: number;
  repeatedAnd: number;
}

export function analyseSpeech(text: string, seconds: number): SpeechAnalysis {
  const tokens = wordsOf(text);
  const minutes = Math.max(seconds, 1) / 60;
  return {
    words: tokens.length,
    wordsPerMinute: Math.round(tokens.length / minutes),
    connectors: SPEAKING_CONNECTORS.filter((c) => hasPhrase(text, c)),
    fillers: tokens.filter((t) => FILLERS.includes(t)).length,
    repeatedAnd: tokens.filter((t) => t === "and").length,
  };
}
