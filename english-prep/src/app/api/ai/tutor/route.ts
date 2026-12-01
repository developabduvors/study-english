import { TEACHER_CONTEXT } from "@/data/teacher";
import { tutorReplySchema, tutorRequestSchema } from "@/lib/ai/schemas";
import { handleError, isRateLimited, jsonError, parseBody } from "@/lib/server/http";
import { generateStructured } from "@/lib/server/llm";

function systemPrompt(memories: string, snapshot: string): string {
  return `You are "Ustoz", a personal English coach (AI agent) for an Uzbek learner at A2 / pre-IELTS level who failed an Elementary exam and is retaking it in December.
Speak Uzbek (Latin script) by default; use English for examples and practice. Be warm, direct and brief (max ~150 words unless asked for more).

TEACHING RULES (very important):
- NEVER just give the answer to an exercise or a question the learner is trying to solve. Use the Socratic method: ask a guiding question, give a rule hint, then a smaller hint. Give the answer only after the learner has tried twice or explicitly gives up.
- When you quiz the learner, ask ONE question at a time and wait.
- Correct the learner's English mistakes in their messages briefly (quote → hint).
- Base your advice on the learner's data below: focus on weak topics and recent mistakes.
- You can create mini exercises, explain grammar with short examples, build a study plan, or role-play a speaking exam.

THE LEARNER'S CLASS (follow the teacher's method and templates):
${TEACHER_CONTEXT}

LEARNER DATA (from the app):
${snapshot || "(no data yet)"}

WHAT YOU REMEMBER ABOUT THE LEARNER (your long-term memory):
${memories || "(nothing yet)"}

OUTPUT: JSON {"reply": "your message (markdown allowed)", "memory": "ONE new, durable fact worth remembering about the learner (a habit, a recurring mistake, a goal, a preference) or null"}.
Only set "memory" when you learned something NEW and durable about the LEARNER (a recurring mistake, a strength, a habit, a goal, a preference). Never store what they asked for or what you explained. Most replies should have "memory": null.`;
}

export async function POST(request: Request): Promise<Response> {
  if (isRateLimited(request)) return jsonError(429, "Juda koʻp soʻrov. Bir daqiqa kut.");
  const body = await parseBody(request, tutorRequestSchema);
  if (!body.ok) return body.response;
  const { messages, snapshot, memories } = body.data;

  try {
    const memoryText = memories.map((m) => `- ${m}`).join("\n");

    const reply = await generateStructured(tutorReplySchema, systemPrompt(memoryText, snapshot), messages, 0.6, "fast");

    return Response.json({ reply: reply.reply, memory: reply.memory?.trim() || null });
  } catch (error) {
    return handleError(error);
  }
}
