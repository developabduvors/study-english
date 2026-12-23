import { loginEmail, loginRequestSchema } from "@/lib/auth/shared";
import { isRateLimitedBy, jsonError, parseBody } from "@/lib/server/http";
import { authFailure, createSessionClient } from "@/lib/server/supabase";

const MAX_LOGIN_ATTEMPTS_PER_MINUTE = 10;
const MAX_BODY_BYTES = 4_000;

export async function POST(request: Request): Promise<Response> {
  if (isRateLimitedBy(request, "login", MAX_LOGIN_ATTEMPTS_PER_MINUTE)) return jsonError(429, "Juda koʻp urinish. Bir daqiqa kuting.");
  const body = await parseBody(request, loginRequestSchema, MAX_BODY_BYTES);
  if (!body.ok) return jsonError(401, "Login yoki parol notoʻgʻri");

  try {
    const supabase = await createSessionClient();
    const { error } = await supabase.auth.signInWithPassword({ email: loginEmail(body.data.username), password: body.data.password });
    if (error) {
      if (error.status !== undefined && error.status >= 500) return jsonError(503, "Login xizmati javob bermadi. Qayta urinib koʻring.");
      return jsonError(401, "Login yoki parol notoʻgʻri");
    }
    return Response.json({ ok: true });
  } catch (error) {
    return authFailure(error);
  }
}
