export function normalizeAnswer(value: string): string {
  return value
    .toLowerCase()
    .replace(/[’‘`]/g, "'")
    .replace(/[“”"]/g, "")
    .replace(/\s+/g, " ")
    .replace(/[.,!?;:]+$/g, "")
    .trim();
}

export interface CompareOptions {
  /** Ignore spaces and hyphens (phone numbers, codes). */
  compact?: boolean;
}

function prepare(value: string, options: CompareOptions): string {
  const normalized = normalizeAnswer(value).replace(/^£/, "");
  return options.compact ? normalized.replace(/[\s-]/g, "") : normalized;
}

export function isAnswerCorrect(input: string, accepted: readonly string[], options: CompareOptions = {}): boolean {
  const given = prepare(input, options);
  if (given.length === 0) return false;
  return accepted.some((answer) => prepare(answer, options) === given);
}

export type DiffKind = "ok" | "missing" | "extra";

export interface DiffPart {
  char: string;
  kind: DiffKind;
}

/** Character-level LCS diff so the learner sees exactly which letters were wrong. */
export function charDiff(expected: string, actual: string): DiffPart[] {
  const a = expected.toLowerCase();
  const b = actual.toLowerCase().trim();
  const table: number[][] = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i -= 1) {
    for (let j = b.length - 1; j >= 0; j -= 1) {
      table[i][j] = a[i] === b[j] ? table[i + 1][j + 1] + 1 : Math.max(table[i + 1][j], table[i][j + 1]);
    }
  }
  const parts: DiffPart[] = [];
  let i = 0;
  let j = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      parts.push({ char: expected[i], kind: "ok" });
      i += 1;
      j += 1;
    } else if (table[i + 1][j] >= table[i][j + 1]) {
      parts.push({ char: expected[i], kind: "missing" });
      i += 1;
    } else {
      parts.push({ char: b[j], kind: "extra" });
      j += 1;
    }
  }
  while (i < a.length) parts.push({ char: expected[i++], kind: "missing" });
  while (j < b.length) parts.push({ char: b[j++], kind: "extra" });
  return parts;
}

export function countWords(text: string): number {
  const words = text.trim().match(/[A-Za-z0-9']+/g);
  return words ? words.length : 0;
}

export function wordsOf(text: string): string[] {
  return (text.toLowerCase().match(/[a-z0-9']+/g) ?? []).map((w) => w.replace(/^'+|'+$/g, ""));
}

export function shuffle<T>(items: readonly T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function pickRandom<T>(items: readonly T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}

export function formatSeconds(totalSeconds: number): string {
  const safe = Math.max(0, totalSeconds);
  const minutes = Math.floor(safe / 60);
  const seconds = safe % 60;
  return `${minutes}:${seconds.toString().padStart(2, "0")}`;
}

// ---------- Numbers to words (for listening drills) ----------

const ONES = [
  "zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine",
  "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen",
];
const TENS = ["", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"];

function underHundred(n: number): string {
  if (n < 20) return ONES[n];
  const tens = TENS[Math.floor(n / 10)];
  return n % 10 === 0 ? tens : `${tens}-${ONES[n % 10]}`;
}

export function numberToWords(n: number): string {
  if (n < 100) return underHundred(n);
  if (n < 1000) {
    const rest = n % 100;
    const head = `${ONES[Math.floor(n / 100)]} hundred`;
    return rest === 0 ? head : `${head} and ${underHundred(rest)}`;
  }
  const thousands = Math.floor(n / 1000);
  const rest = n % 1000;
  const head = `${numberToWords(thousands)} thousand`;
  if (rest === 0) return head;
  return rest < 100 ? `${head} and ${underHundred(rest)}` : `${head} ${numberToWords(rest)}`;
}

const ORDINAL_IRREGULAR: Record<number, string> = {
  1: "first", 2: "second", 3: "third", 5: "fifth", 8: "eighth", 9: "ninth", 12: "twelfth",
};

export function ordinalWords(n: number): string {
  if (ORDINAL_IRREGULAR[n]) return ORDINAL_IRREGULAR[n];
  if (n > 20 && n % 10 !== 0) {
    return `${TENS[Math.floor(n / 10)]}-${ordinalWords(n % 10)}`;
  }
  const word = underHundred(n);
  return word.endsWith("y") ? `${word.slice(0, -1)}ieth` : `${word}th`;
}

export function ordinalSuffix(n: number): string {
  if (n % 100 >= 11 && n % 100 <= 13) return "th";
  return ["th", "st", "nd", "rd"][n % 10] ?? "th";
}
