import { wordsOf } from "./text";

/**
 * Word runs in `answer` that were copied from `source`: every stretch covered by
 * at least one shared sequence of `size` consecutive words. Case and punctuation are ignored.
 */
export function copiedChunks(source: string, answer: string, size: number): string[] {
  const sourceWords = wordsOf(source);
  const answerWords = wordsOf(answer);
  if (size < 1 || answerWords.length < size) return [];

  const sourceGrams = new Set<string>();
  for (let i = 0; i + size <= sourceWords.length; i += 1) sourceGrams.add(sourceWords.slice(i, i + size).join(" "));

  const covered = answerWords.map(() => false);
  for (let i = 0; i + size <= answerWords.length; i += 1) {
    if (!sourceGrams.has(answerWords.slice(i, i + size).join(" "))) continue;
    for (let k = i; k < i + size; k += 1) covered[k] = true;
  }

  const runs: string[] = [];
  let start = -1;
  for (let i = 0; i <= answerWords.length; i += 1) {
    if (i < answerWords.length && covered[i]) {
      if (start < 0) start = i;
    } else if (start >= 0) {
      runs.push(answerWords.slice(start, i).join(" "));
      start = -1;
    }
  }
  return runs;
}
