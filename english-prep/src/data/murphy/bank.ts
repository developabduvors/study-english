import { z } from "zod";

export const murphyQuestionSchema = z.object({
  id: z.string(),
  unit: z.number().int(),
  q: z.string(),
  options: z.array(z.string()).min(2).max(4),
  answer: z.string(),
  explainUz: z.string(),
});

export type MurphyQuestion = z.infer<typeof murphyQuestionSchema>;

interface Chunk {
  from: number;
  to: number;
  load: () => Promise<{ default: unknown }>;
}

// One JSON file per unit range, loaded lazily so the page does not ship all ~1700 questions up front.
const CHUNKS: readonly Chunk[] = [
  { from: 1, to: 18, load: () => import("./questions/units-001-018.json") },
  { from: 19, to: 37, load: () => import("./questions/units-019-037.json") },
  { from: 38, to: 52, load: () => import("./questions/units-038-052.json") },
  { from: 53, to: 68, load: () => import("./questions/units-053-068.json") },
  { from: 69, to: 81, load: () => import("./questions/units-069-081.json") },
  { from: 82, to: 97, load: () => import("./questions/units-082-097.json") },
  { from: 98, to: 110, load: () => import("./questions/units-098-110.json") },
  { from: 111, to: 120, load: () => import("./questions/units-111-120.json") },
  { from: 121, to: 136, load: () => import("./questions/units-121-136.json") },
  { from: 137, to: 145, load: () => import("./questions/units-137-145.json") },
];

const loaded = new Map<Chunk, MurphyQuestion[]>();

async function loadChunk(chunk: Chunk): Promise<MurphyQuestion[]> {
  const cached = loaded.get(chunk);
  if (cached) return cached;
  const mod = await chunk.load();
  const questions = z.array(murphyQuestionSchema).parse(mod.default);
  loaded.set(chunk, questions);
  return questions;
}

/** All questions whose unit is inside [from, to]. */
export async function loadMurphyQuestions(from: number, to: number): Promise<MurphyQuestion[]> {
  const needed = CHUNKS.filter((chunk) => chunk.to >= from && chunk.from <= to);
  const lists = await Promise.all(needed.map(loadChunk));
  return lists.flat().filter((question) => question.unit >= from && question.unit <= to);
}
