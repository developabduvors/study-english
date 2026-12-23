import { listeningHelpRequestSchema, listeningHelpSchema } from "@/lib/ai/schemas";
import { handleError, isRateLimited, jsonError, parseBody } from "@/lib/server/http";
import { generateStructured } from "@/lib/server/llm";

const HELPER_SYSTEM = `You are a patient IELTS listening coach for an Uzbek A2 learner.
The learner listened to a recording ONCE and got one answer wrong. Help them find it themselves.
Explain in Uzbek (Latin script). Reply with JSON only.`;

export async function POST(request: Request): Promise<Response> {
  if (isRateLimited(request)) return jsonError(429, "Juda koʻp soʻrov. Bir daqiqa kut.");
  const body = await parseBody(request, listeningHelpRequestSchema);
  if (!body.ok) return body.response;
  const { lines, question, correct, answer } = body.data;

  try {
    const result = await generateStructured(
      listeningHelpSchema,
      HELPER_SYSTEM,
      `Transcript (numbered lines):
${lines.map((l, i) => `${i}. ${l.speaker ? `${l.speaker}: ` : ""}${l.text}`).join("\n")}

Question: ${question}
Correct answer: ${correct}
Learner's answer: ${answer || "(empty)"}

Return JSON:
{"lineIndexes": [the 1-3 line numbers where the answer is heard, including a distractor line if the learner fell for one],
 "hintUz": "a hint that makes the learner listen again for the right thing (which words/sounds to catch, e.g. 'odam fikrini oʻzgartiradi — oxirgi raqamga eʼtibor ber') WITHOUT saying the answer",
 "explanationUz": "after the learner listened again: why the answer is '${correct}', what the trap was (distractor, spelling, number said in words, 'double', 'oh' = 0, etc.) and how to avoid it next time"}`,
      0.3,
      "fast",
    );
    const valid = result.lineIndexes.filter((i) => i < lines.length);
    return Response.json({ ...result, lineIndexes: valid.length > 0 ? valid : [0] });
  } catch (error) {
    return handleError(error);
  }
}
