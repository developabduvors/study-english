import { grammarExplainRequestSchema, grammarExplanationSchema } from "@/lib/ai/schemas";
import { handleError, isRateLimited, jsonError, parseBody } from "@/lib/server/http";
import { generateStructured } from "@/lib/server/llm";

const SYSTEM = `You are a patient English grammar teacher for an Uzbek A2–B1 learner who finds grammar hard.
Explain in simple Uzbek (Latin script); keep English examples in English. Short sentences, no linguistic jargon without explaining it.
Reply with JSON only.`;

/** Step-by-step explanation of one grammar question: rule, formula, why the answer is right and the pick was wrong. */
export async function POST(request: Request): Promise<Response> {
  if (isRateLimited(request)) return jsonError(429, "Juda koʻp soʻrov. Bir daqiqa kut.");
  const body = await parseBody(request, grammarExplainRequestSchema);
  if (!body.ok) return body.response;
  const { sentence, options, answer, picked, hintUz, topic } = body.data;

  try {
    const explanation = await generateStructured(
      grammarExplanationSchema,
      SYSTEM,
      `Grammar question${topic ? ` (topic: ${topic})` : ""}: "${sentence}"
Options: ${options.map((o) => `"${o}"`).join(", ")}
Correct answer: "${answer}"
${picked ? `The learner chose: "${picked}" (wrong).` : "The learner answered correctly but wants to understand the rule better."}
${hintUz ? `Short note shipped with the question: ${hintUz}` : ""}

Return JSON:
{"ruleUz": "the rule in 2-4 simple Uzbek sentences: WHEN we use this form, with the signal words in this sentence",
 "formula": "the form as a short pattern, e.g. 'am/is/are + V-ing'",
 "whyCorrectUz": "why \\"${answer}\\" fits THIS sentence — point to the exact word or context that decides it",
 "whyWrongUz": ${picked ? `"why \\"${picked}\\" is wrong here — which rule it breaks or what it would mean instead"` : `""`},
 "examples": [{"en": "a new everyday example sentence", "uz": "its Uzbek translation"}] (3 items, simple A2 vocabulary),
 "mistakeUz": "the most common mistake Uzbek speakers make with this rule, shown as wrong → right",
 "tipUz": "one memory trick to choose correctly next time"}`,
      0.3,
      "fast",
    );
    return Response.json(explanation);
  } catch (error) {
    return handleError(error);
  }
}
