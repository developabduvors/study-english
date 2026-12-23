import { loginEmail, resetRequestSchema } from "@/lib/auth/shared";
import { clearHits, clientKey, isRateLimitedBy, jsonError, parseBody } from "@/lib/server/http";
import { findProfile } from "@/lib/server/profiles";
import { verifyResetCode } from "@/lib/server/reset-codes";
import { authFailure, createSessionClient, getAdminClient } from "@/lib/server/supabase";

const MAX_RESETS_PER_MINUTE = 10;
const MAX_BODY_BYTES = 4_000;
const NEED_NEW_CODE = "Kod yoʻq yoki muddati oʻtgan. Botda /kod yuborib, yangi kod oling.";

/** Login + code from the Telegram bot + new password. Signs the user in on success. */
export async function POST(request: Request): Promise<Response> {
  if (isRateLimitedBy(request, "reset", MAX_RESETS_PER_MINUTE)) return jsonError(429, "Juda koʻp urinish. Bir daqiqa kuting.");
  const body = await parseBody(request, resetRequestSchema, MAX_BODY_BYTES);
  if (!body.ok) return body.response;
  const { username, code, password } = body.data;

  try {
    const profile = await findProfile("username", username);
    if (!profile) return Response.json({ error: NEED_NEW_CODE, attemptsLeft: 0 }, { status: 400 });
    const result = await verifyResetCode(profile.id, code);
    if (!result.ok) {
      const message = result.reason === "wrong" && result.attemptsLeft > 0 ? `Kod notoʻgʻri. Yana ${result.attemptsLeft} ta urinish qoldi.` : NEED_NEW_CODE;
      return Response.json({ error: message, attemptsLeft: result.attemptsLeft }, { status: 400 });
    }

    const { error } = await getAdminClient().auth.admin.updateUserById(profile.id, { password });
    if (error) {
      if (error.code === "weak_password") return jsonError(400, "Parol juda oddiy. Uzunroq parol tanlang.");
      throw new Error(`updateUserById failed: ${error.code ?? error.status}`);
    }

    // A fresh password ends any failed-login lockout for this account (see login route keys).
    clearHits(`login-fail:${username}`);
    clearHits(`login-fail:${username}:${clientKey(request)}`);

    const session = await createSessionClient();
    const { error: signInError } = await session.auth.signInWithPassword({ email: loginEmail(username), password });
    return Response.json({ ok: true, signedIn: !signInError });
  } catch (error) {
    return authFailure(error);
  }
}
