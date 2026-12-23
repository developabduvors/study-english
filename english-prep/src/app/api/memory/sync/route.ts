import { memorySyncSchema } from "@/lib/ai/schemas";
import { handleError, isRateLimited, jsonError, parseBody } from "@/lib/server/http";
import { dailyNote, mistakesNote, profileNote } from "@/lib/server/memory-notes";
import { NOTES, memoryRoot, writeNote } from "@/lib/server/obsidian";

/** Writes the learner's progress into the Obsidian vault as markdown notes. */
export async function POST(request: Request): Promise<Response> {
  if (isRateLimited(request)) return jsonError(429, "Juda koʻp soʻrov.");
  if (!memoryRoot()) return jsonError(503, "Obsidian sozlanmagan (OBSIDIAN_VAULT_PATH).");
  const body = await parseBody(request, memorySyncSchema);
  if (!body.ok) return body.response;

  try {
    const today = new Date().toISOString().slice(0, 10);
    await Promise.all([
      writeNote(NOTES.profile, profileNote(body.data, today)),
      writeNote(NOTES.mistakes, mistakesNote(body.data, today)),
      writeNote(NOTES.daily(today), dailyNote(body.data, today)),
    ]);
    return Response.json({ ok: true, syncedAt: new Date().toISOString() });
  } catch (error) {
    return handleError(error);
  }
}
