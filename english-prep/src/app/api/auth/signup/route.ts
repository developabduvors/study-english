import { loginEmail, signupRequestSchema } from "@/lib/auth/shared";
import { getAuthEnv } from "@/lib/server/auth-env";
import { isRateLimitedBy, jsonError, parseBody } from "@/lib/server/http";
import { createProfile, findProfile } from "@/lib/server/profiles";
import { safeEqual } from "@/lib/server/safe-equal";
import { authFailure, createSessionClient, getAdminClient } from "@/lib/server/supabase";

const MAX_SIGNUPS_PER_MINUTE = 5;
const MAX_BODY_BYTES = 4_000;
const USERNAME_TAKEN = "Bu login band. Boshqasini tanlang.";
const TELEGRAM_TAKEN = "Bu Telegram username boshqa akkauntga bogʻlangan.";

/** Invite-only signup: login + password + Telegram username, then signs the new user in. */
export async function POST(request: Request): Promise<Response> {
  if (isRateLimitedBy(request, "signup", MAX_SIGNUPS_PER_MINUTE)) return jsonError(429, "Juda koʻp urinish. Bir daqiqa kuting.");
  const body = await parseBody(request, signupRequestSchema, MAX_BODY_BYTES);
  if (!body.ok) return body.response;
  const { invite, username, password, telegramUsername } = body.data;

  try {
    if (!safeEqual(invite, getAuthEnv().INVITE_CODE)) return jsonError(403, "Taklif havolasi notoʻgʻri yoki eskirgan.");
    if (await findProfile("username", username)) return jsonError(409, USERNAME_TAKEN);
    if (await findProfile("telegram_username", telegramUsername)) return jsonError(409, TELEGRAM_TAKEN);

    const admin = getAdminClient();
    const { data, error } = await admin.auth.admin.createUser({
      email: loginEmail(username),
      password,
      email_confirm: true,
      app_metadata: { username },
    });
    if (error || !data.user) {
      if (error?.code === "email_exists" || error?.code === "user_already_exists") return jsonError(409, USERNAME_TAKEN);
      if (error?.code === "weak_password") return jsonError(400, "Parol juda oddiy. Uzunroq parol tanlang.");
      throw new Error(`createUser failed: ${error?.code ?? "no user"}`);
    }

    const created = await createProfile({ id: data.user.id, username, telegram_username: telegramUsername });
    if (!created.ok) {
      // Keep auth.users and profiles in step: no account without a profile.
      await admin.auth.admin.deleteUser(data.user.id);
      return created.conflict ? jsonError(409, USERNAME_TAKEN) : authFailure(new Error("profile insert failed"));
    }

    const session = await createSessionClient();
    const { error: signInError } = await session.auth.signInWithPassword({ email: loginEmail(username), password });
    return Response.json({ ok: true, signedIn: !signInError });
  } catch (error) {
    return authFailure(error);
  }
}
