import { loginEmail, loginRequestSchema } from "@/lib/auth/shared";
import { isKeyRateLimited, isRateLimitedBy, jsonError, parseBody } from "@/lib/server/http";
import { authFailure, createSessionClient } from "@/lib/server/supabase";

const MAX_LOGIN_ATTEMPTS_PER_MINUTE = 10;
// Per account as well, so spreading guesses over many IPs does not help.
const MAX_ATTEMPTS_PER_ACCOUNT = 10;
const ACCOUNT_WINDOW_MS = 15 * 60_000;
const MAX_BODY_BYTES = 4_000;

export async function POST(request: Request): Promise<Response> {
  if (isRateLimitedBy(request, "login", MAX_LOGIN_ATTEMPTS_PER_MINUTE)) return jsonError(429, "Juda koʻp urinish. Bir daqiqa kuting.");
  const body = await parseBody(request, loginRequestSchema, MAX_BODY_BYTES);
  if (!body.ok) return jsonError(401, "Login yoki parol notoʻgʻri");
  if (isKeyRateLimited(`login-account:${body.data.username}`, MAX_ATTEMPTS_PER_ACCOUNT, ACCOUNT_WINDOW_MS)) {
    return jsonError(429, "Bu login uchun urinishlar koʻp boʻldi. 15 daqiqadan keyin urinib koʻring yoki parolni tiklang.");
  }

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
