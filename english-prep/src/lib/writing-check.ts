import type { Structure } from "@/data/writing";
import { countWords, wordsOf } from "./text";

const BLANK = "___";

function normalizeForMatch(text: string): string {
  return text
    .toLowerCase()
    .replace(/[’‘`]/g, "'")
    .replace(/[.,!?;:"“”]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** "In my opinion, ___ because ___." → regex that requires the fixed words in order with content in each blank. */
export function structureRegex(pattern: string): RegExp {
  const withoutOptional = pattern.replace(/\([^)]*\)/g, " ");
  const segments = withoutOptional.split(BLANK).map(normalizeForMatch);
  let source = "";
  segments.forEach((segment, i) => {
    if (segment) source += `\\b${escapeRegex(segment).replace(/ /g, "\\s+")}\\b`;
    if (i < segments.length - 1) source += "\\s*\\w.*?\\s*";
  });
  return new RegExp(source, "i");
}

export function matchesStructure(pattern: string, text: string): boolean {
  if (!pattern.includes(BLANK)) return normalizeForMatch(text).includes(normalizeForMatch(pattern));
  return structureRegex(pattern).test(normalizeForMatch(text));
}

export function fixedWordCount(pattern: string): number {
  return countWords(pattern.replace(/\([^)]*\)/g, " ").split(BLANK).join(" "));
}

export interface SentenceCheck {
  ok: boolean;
  problems: string[];
}

const MIN_SENTENCE_WORDS = 6;

export function checkOwnSentence(structure: Structure, sentence: string): SentenceCheck {
  const problems: string[] = [];
  const trimmed = sentence.trim();
  if (!matchesStructure(structure.pattern, trimmed)) {
    problems.push(`Struktura ishlatilmagan yoki notoʻliq: “${structure.pattern}”. Har bir ___ oʻrnini toʻldir va qolgan soʻzlarni aynan yoz.`);
  }
  if (!/^[A-Z]/.test(trimmed)) problems.push("Gap BOSH harf bilan boshlanishi kerak.");
  if (!/[.!?]$/.test(trimmed)) problems.push("Gap oxirida nuqta (.), ? yoki ! boʻlishi kerak.");
  if (/(^|\s)i(\s|')/.test(trimmed)) problems.push("“I” (men) har doim katta harf bilan yoziladi.");
  const words = countWords(trimmed);
  if (words < Math.max(MIN_SENTENCE_WORDS, fixedWordCount(structure.pattern) + 3)) {
    problems.push("Gap juda qisqa. Koʻproq maʼlumot qoʻsh (kim? nima? qachon? nega?).");
  }
  if (normalizeForMatch(trimmed) === normalizeForMatch(structure.example)) {
    problems.push("Bu namunaning aynan nusxasi. Oʻz gapingni tuz!");
  }
  return { ok: problems.length === 0, problems };
}

export interface EssayAnalysis {
  words: number;
  paragraphs: number;
  sentences: number;
  averageSentenceLength: number;
  structuresUsed: Structure[];
  linkingUsed: string[];
  lowercaseStarts: number;
  lowercaseI: number;
  overused: { word: string; count: number }[];
  hasGreeting: boolean;
  hasClosing: boolean;
}

const OVERUSE_LIMIT = 2;

export function analyseEssay(text: string, structures: Structure[], linkingWords: string[], overusedWords: string[]): EssayAnalysis {
  const paragraphs = text.split(/\n\s*\n|\n/).filter((p) => p.trim().length > 0);
  const sentences = text
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => countWords(s) > 0);
  const lowered = ` ${normalizeForMatch(text)} `;
  const words = countWords(text);
  const tokens = wordsOf(text);

  const linkingUsed = linkingWords.filter((w) => new RegExp(`\\b${escapeRegex(w)}\\b`, "i").test(lowered));
  const structuresUsed = structures.filter((s) => sentences.some((sentence) => matchesStructure(s.pattern, sentence)));
  const overused = overusedWords
    .map((word) => ({
      word,
      count: word.includes(" ")
        ? (lowered.match(new RegExp(`\\b${escapeRegex(word)}\\b`, "g")) ?? []).length
        : tokens.filter((t) => t === word).length,
    }))
    .filter((o) => o.count > OVERUSE_LIMIT);

  return {
    words,
    paragraphs: paragraphs.length,
    sentences: sentences.length,
    averageSentenceLength: sentences.length === 0 ? 0 : Math.round(words / sentences.length),
    structuresUsed,
    linkingUsed,
    lowercaseStarts: sentences.filter((s) => /^[a-z]/.test(s)).length,
    lowercaseI: (text.match(/(^|\s)i(\s|')/g) ?? []).length,
    overused,
    hasGreeting: /^\s*(dear|hi|hello)\b/i.test(text),
    hasClosing: /\b(best wishes|love|regards|see you|yours|take care|bye)\b/i.test(text),
  };
}
