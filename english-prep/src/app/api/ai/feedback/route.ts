import { TEACHER_CONTEXT } from "@/data/teacher";
import { feedbackRequestSchema, recitationFeedbackSchema, speakingFeedbackSchema, translationCheckSchema, writingFeedbackSchema } from "@/lib/ai/schemas";
import { handleError, isRateLimited, jsonError, parseBody } from "@/lib/server/http";
import { generateStructured } from "@/lib/server/llm";

const EXAMINER_SYSTEM = `You are a strict but kind English examiner for an Uzbek A2 (Elementary / pre-IELTS) learner.
Explain everything for the learner in Uzbek (Latin script). Quote the learner's exact words.
For each error give a hint that teaches the rule (hintUz) AND the corrected fragment (correction) — the app hides the correction until the learner tries.
Be honest: do not praise weak work. Score 0–10 where 6 means "would pass an Elementary exam". Reply with JSON only.

${TEACHER_CONTEXT}
When relevant, check whether the learner used the teacher's template and mention missing parts.`;

export async function POST(request: Request): Promise<Response> {
  if (isRateLimited(request)) return jsonError(429, "Juda koʻp soʻrov. Bir daqiqa kut.");
  const body = await parseBody(request, feedbackRequestSchema);
  if (!body.ok) return body.response;
  const { kind, task, text, structures, reference } = body.data;

  try {
    if (kind === "recitation") {
      if (!reference) return jsonError(400, "Asl matn yuborilmadi");
      const result = await generateStructured(
        recitationFeedbackSchema,
        EXAMINER_SYSTEM,
        `The learner memorised a text and retold it from memory (title: ${task}). The teacher only needs the same ideas told fluently, NOT word-for-word.
Original text:
"""${reference}"""

Learner's retelling (from speech recognition — ignore missing punctuation and small recognition slips):
"""${text}"""

Compare idea by idea. Return JSON:
{"coverage": 0-100 (share of the original's ideas the learner told),
 "summaryUz": "short verdict in Uzbek: ready for class or not, what to repeat",
 "missed": [{"original": "the missed idea quoted from the original", "hintUz": "a short memory cue in Uzbek (key word), NOT the full sentence"}] (in the order of the text, max 8),
 "changed": [{"said": "learner's words", "original": "original words", "okUz": "is this change acceptable? (same meaning = fine)"}] (only meaningful changes, max 8),
 "errors": [{"quote": "...", "category": "grammar"|"spelling"|"punctuation"|"vocabulary"|"structure", "hintUz": "...", "correction": "..."}] (real grammar mistakes in the retelling, max 6),
 "tipUz": "one concrete tip for the next attempt"}`,
        0.2,
      );
      return Response.json(result);
    }

    if (kind === "translation") {
      const result = await generateStructured(
        translationCheckSchema,
        EXAMINER_SYSTEM,
        `Uzbek sentence: "${task}"
Learner's English translation: "${text}"
Decide if the translation is correct English with the same meaning (small natural variations are fine; contractions are fine; missing final full stop is fine).
Return JSON: {"correct": true|false, "hintUz": "if wrong: name the rule or the part of the sentence to fix (e.g. 'he/she bilan feʼl shakli', 'koʻplik qoʻshimchasi') but NEVER write the corrected English words; if correct: short praise or a more natural alternative", "correction": "a correct natural translation"}`,
        0.2,
        "fast",
      );
      return Response.json(result);
    }

    if (kind === "writing") {
      const result = await generateStructured(
        writingFeedbackSchema,
        EXAMINER_SYSTEM,
        `Task: ${task}
${structures && structures.length > 0 ? `Sentence structures the teacher asked the learner to use:\n${structures.map((s) => `- ${s}`).join("\n")}\n` : ""}
Learner's text:
"""${text}"""

Return JSON: {"score": 0-10, "summaryUz": "overall verdict", "strengthsUz": ["…"], "errors": [{"quote": "exact wrong fragment", "category": "grammar"|"spelling"|"punctuation"|"vocabulary"|"structure", "hintUz": "rule hint without the answer", "correction": "corrected fragment"}] (most important first, max 12),
"taskUz": "did they cover every point of the task and use the structures?", "nextStepUz": "one concrete thing to practise next"}`,
        0.3,
      );
      return Response.json(result);
    }

    const result = await generateStructured(
      speakingFeedbackSchema,
      EXAMINER_SYSTEM,
      `Speaking question / cue card: ${task}
Transcript of the learner's spoken answer (from speech recognition, so ignore missing punctuation and small recognition errors):
"""${text}"""

Return JSON: {"score": 0-10, "summaryUz": "fluency, linking, grammar, vocabulary verdict", "errors": [{"quote": "...", "category": "grammar"|"spelling"|"punctuation"|"vocabulary"|"structure", "hintUz": "...", "correction": "..."}],
"betterVersion": "the same ideas rewritten as a natural, well-linked A2+ answer the learner can practise saying", "tipUz": "one tip about linking words or extending answers"}`,
      0.3,
    );
    return Response.json(result);
  } catch (error) {
    return handleError(error);
  }
}
