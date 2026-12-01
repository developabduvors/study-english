import { MAX_AUDIO_BASE64, pronunciationRequestSchema } from "@/lib/ai/schemas";
import { handleError, isRateLimited, jsonError, parseBody } from "@/lib/server/http";
import { judgePronunciation } from "@/lib/server/pronunciation";

const MAX_BODY = MAX_AUDIO_BASE64 + 2_000;

/** The learner's recorded voice → the agent says whether the word was pronounced correctly. */
export async function POST(request: Request): Promise<Response> {
  if (isRateLimited(request)) return jsonError(429, "Juda koʻp soʻrov. Bir daqiqa kut.");
  const body = await parseBody(request, pronunciationRequestSchema, MAX_BODY);
  if (!body.ok) return body.response;
  try {
    return Response.json(await judgePronunciation(body.data.word, body.data.audio, body.data.browserHeard));
  } catch (error) {
    return handleError(error);
  }
}
