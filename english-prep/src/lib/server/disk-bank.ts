import "server-only";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";

/**
 * Every AI-generated item is also saved on disk (`.bank/<kind>.json`), so when
 * the free AI quota runs out the app can keep serving questions it has not shown yet.
 */

const BANK_DIR = path.join(process.cwd(), ".bank");
const MAX_ITEMS_PER_KIND = 3000;

export type BankKind = "quiz" | "reading";

interface Entry {
  key: string;
  addedAt: string;
  item: unknown;
}

function fileFor(kind: BankKind): string {
  return path.join(BANK_DIR, `${kind}.json`);
}

export function bankKey(text: string): string {
  return text.trim().toLowerCase().replace(/\s+/g, " ");
}

async function readEntries(kind: BankKind): Promise<Entry[]> {
  try {
    const parsed: unknown = JSON.parse(await readFile(fileFor(kind), "utf-8"));
    return Array.isArray(parsed) ? (parsed as Entry[]) : [];
  } catch {
    return [];
  }
}

// Writes are serialised per kind so two parallel requests can't overwrite each other.
const queues = new Map<BankKind, Promise<void>>();

export function saveToDiskBank(kind: BankKind, key: string, items: unknown[]): Promise<void> {
  const previous = queues.get(kind) ?? Promise.resolve();
  const next = previous
    .then(async () => {
      const entries = await readEntries(kind);
      const addedAt = new Date().toISOString();
      const merged = [...items.map((item) => ({ key, addedAt, item })), ...entries].slice(0, MAX_ITEMS_PER_KIND);
      await mkdir(BANK_DIR, { recursive: true });
      const target = fileFor(kind);
      await writeFile(`${target}.tmp`, JSON.stringify(merged), "utf-8");
      await rename(`${target}.tmp`, target);
    })
    .catch((error: unknown) => console.warn("[disk-bank] save failed:", error instanceof Error ? error.message : error));
  queues.set(kind, next);
  return next;
}

/** Random saved items for this key whose text is not in `exclude`. */
export async function takeFromDiskBank(kind: BankKind, key: string, count: number, textOf: (item: unknown) => string, exclude: string[]): Promise<unknown[]> {
  const skip = new Set(exclude.map(bankKey));
  const matching = (await readEntries(kind)).filter((e) => e.key === key && !skip.has(bankKey(textOf(e.item))));
  return matching
    .map((e) => ({ e, r: Math.random() }))
    .sort((a, b) => a.r - b.r)
    .slice(0, count)
    .map(({ e }) => e.item);
}

/** All saved items of a kind, newest first, without duplicates. */
export async function listDiskBank(kind: BankKind): Promise<unknown[]> {
  const seen = new Set<string>();
  return (await readEntries(kind)).flatMap((e) => {
    const id = JSON.stringify(e.item);
    if (seen.has(id)) return [];
    seen.add(id);
    return [e.item];
  });
}

export async function diskBankSize(kind: BankKind, key: string): Promise<number> {
  return (await readEntries(kind)).filter((e) => e.key === key).length;
}
