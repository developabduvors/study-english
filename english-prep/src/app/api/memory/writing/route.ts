import { writingNoteSchema } from "@/lib/ai/schemas";
import { handleError, isRateLimited, jsonError, parseBody } from "@/lib/server/http";
import { NOTES, memoryRoot, writeNote } from "@/lib/server/obsidian";

/** Saves one writing attempt (and AI feedback, if any) as its own note. */
export async function POST(request: Request): Promise<Response> {
  if (isRateLimited(request)) return jsonError(429, "Juda koʻp soʻrov.");
  if (!memoryRoot()) return jsonError(503, "Obsidian sozlanmagan.");
  const body = await parseBody(request, writingNoteSchema);
  if (!body.ok) return body.response;

  try {
    const now = new Date();
    const stamp = `${now.toISOString().slice(0, 10)} ${now.toISOString().slice(11, 16).replace(":", "-")}`;
    const { title, prompt, text, feedback } = body.data;
    await writeNote(
      NOTES.writing(stamp, title),
      `---
tags: [english-prep, writing]
sana: ${now.toISOString().slice(0, 10)}
---

# ✍️ ${title}

> ${prompt}

## Mening matnim

${text}
${feedback ? `\n## AI tekshiruvi\n\n${feedback}\n` : ""}
Bogʻliq: [[Profil]]
`,
    );
    return Response.json({ ok: true });
  } catch (error) {
    return handleError(error);
  }
}
