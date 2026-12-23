import { wordInfoRequestSchema, wordInfoSchema } from "@/lib/ai/schemas";
import { handleError, isRateLimited, jsonError, parseBody } from "@/lib/server/http";
import { generateStructured } from "@/lib/server/llm";

const SYSTEM = `You help an Uzbek A2 learner pronounce English words. Reply with JSON only.`;

/** How to read a word: IPA, an Uzbek-letter approximation, stress and one tip. */
export async function POST(request: Request): Promise<Response> {
  if (isRateLimited(request)) return jsonError(429, "Juda koʻp soʻrov. Bir daqiqa kut.");
  const body = await parseBody(request, wordInfoRequestSchema);
  if (!body.ok) return body.response;
  try {
    const info = await generateStructured(
      wordInfoSchema,
      SYSTEM,
      `Word: "${body.data.word}" (British English).
Return JSON: {"ipa": "IPA in slashes, e.g. /nəʊz/",
"uzReading": "how to read it with Uzbek Latin letters so an Uzbek speaker says it right, syllables separated by '-', stressed syllable in CAPITALS, e.g. NOUZ, hed-EYK",
"stressUz": "which syllable is stressed, in Uzbek (empty for one-syllable words)",
"tipUz": "one short tip in Uzbek about the tricky sound (silent letters, th, w vs v, long/short vowel, final consonant)"}`,
      0.2,
      "fast",
    );
    return Response.json(info);
  } catch (error) {
    return handleError(error);
  }
}
