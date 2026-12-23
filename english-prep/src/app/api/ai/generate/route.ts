import { generateRequestSchema } from "@/lib/ai/schemas";
import { generateContent } from "@/lib/server/generate";
import { handleError, isRateLimited, jsonError, parseBody } from "@/lib/server/http";

export async function POST(request: Request): Promise<Response> {
  if (isRateLimited(request)) return jsonError(429, "Juda koʻp soʻrov. Bir daqiqa kut.");
  const body = await parseBody(request, generateRequestSchema);
  if (!body.ok) return body.response;
  try {
    return Response.json(await generateContent(body.data));
  } catch (error) {
    return handleError(error);
  }
}
