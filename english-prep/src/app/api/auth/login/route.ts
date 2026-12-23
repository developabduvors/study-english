import { loginEmail, loginRequestSchema } from "@/lib/auth/shared";
import { clearHits, clientKey, isRateLimitedBy, jsonError, parseBody, recentHits, recordHit } from "@/lib/server/http";
import { authFailure, createSessionClient } from "@/lib/server/supabase";

const MAX_LOGIN_ATTEMPTS_PER_MINUTE = 10;
// Failed passwords only. The strict limit is per account + IP, so a stranger cannot lock the
// owner out from elsewhere; the account-wide limit is high and only slows distributed guessing.
const MAX_FAILURES_PER_ACCOUNT_AND_IP = 10;
const MAX_FAILURES_PER_ACCOUNT = 100;
const FAILURE_WINDOW_MS = 15 * 60_000;
const MAX_BODY_BYTES = 4_000;

export async function POST(request: Request): Promise<Response> {
  if (isRateLimitedBy(request, "login", MAX_LOGIN_ATTEMPTS_PER_MINUTE)) return jsonError(429, "Juda koʻp urinish. Bir daqiqa kuting.");
  const body = await parseBody(request, loginRequestSchema, MAX_BODY_BYTES);
  if (!body.ok) return jsonError(401, "Login yoki parol notoʻgʻri");
  const accountKey = `login-fail:${body.data.username}`;
  const accountIpKey = `${accountKey}:${clientKey(request)}`;
  if (recentHits(accountIpKey, FAILURE_WINDOW_MS) >= MAX_FAILURES_PER_ACCOUNT_AND_IP || recentHits(accountKey, FAILURE_WINDOW_MS) >= MAX_FAILURES_PER_ACCOUNT) {
    return jsonError(429, "Bu login uchun xato urinishlar koʻp boʻldi. 15 daqiqadan keyin urinib koʻring yoki parolni tiklang.");
  }

  try {
    const supabase = await createSessionClient();
    const { error } = await supabase.auth.signInWithPassword({ email: loginEmail(body.data.username), password: body.data.password });
    if (error) {
      if (error.status !== undefined && error.status >= 500) return jsonError(503, "Login xizmati javob bermadi. Qayta urinib koʻring.");
      recordHit(accountKey);
      recordHit(accountIpKey);
      return jsonError(401, "Login yoki parol notoʻgʻri");
    }
    clearHits(accountKey);
    clearHits(accountIpKey);
    return Response.json({ ok: true });
  } catch (error) {
    return authFailure(error);
  }
}
