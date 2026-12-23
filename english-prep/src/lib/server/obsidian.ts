import "server-only";
import { appendFile, mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { getEnv } from "./env";

/** Root folder inside the vault, or null when Obsidian isn't configured. */
export function memoryRoot(): string | null {
  const env = getEnv();
  if (!env.OBSIDIAN_VAULT_PATH) return null;
  return path.resolve(env.OBSIDIAN_VAULT_PATH, env.OBSIDIAN_FOLDER);
}

/** Resolves a server-built relative path and refuses anything outside the memory folder. */
function resolveInside(relativePath: string): string {
  const root = memoryRoot();
  if (!root) throw new Error("Obsidian vault is not configured");
  const target = path.resolve(root, relativePath);
  if (target !== root && !target.startsWith(root + path.sep)) throw new Error("Path escapes the memory folder");
  return target;
}

export function safeFileName(value: string): string {
  return (
    value
      .replace(/[^\p{L}\p{N} _-]/gu, "")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 60) || "note"
  );
}

export async function writeNote(relativePath: string, content: string): Promise<void> {
  const target = resolveInside(relativePath);
  await mkdir(/*turbopackIgnore: true*/ path.dirname(target), { recursive: true });
  await writeFile(/*turbopackIgnore: true*/ target, content, "utf8");
}

export async function appendNote(relativePath: string, content: string, header: string): Promise<void> {
  const target = resolveInside(relativePath);
  await mkdir(/*turbopackIgnore: true*/ path.dirname(target), { recursive: true });
  const existing = await readNote(relativePath);
  if (existing === null) await writeFile(/*turbopackIgnore: true*/ target, header, "utf8");
  await appendFile(/*turbopackIgnore: true*/ target, content, "utf8");
}

export async function readNote(relativePath: string): Promise<string | null> {
  try {
    return await readFile(/*turbopackIgnore: true*/ resolveInside(relativePath), "utf8");
  } catch {
    return null;
  }
}

export const NOTES = {
  profile: "Profil.md",
  mistakes: "Xatolar.md",
  agentMemory: "Agent xotirasi.md",
  daily: (date: string) => `Kundalik/${date}.md`,
  writing: (stamp: string, title: string) => `Yozuvlar/${stamp} ${safeFileName(title)}.md`,
} as const;
