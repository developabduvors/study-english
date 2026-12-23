import "server-only";
import { z } from "zod";

const authEnvSchema = z.object({
  SUPABASE_URL: z.url(),
  SUPABASE_PUBLISHABLE_KEY: z.string().trim().min(1),
  SUPABASE_SECRET_KEY: z.string().trim().min(1),
  TELEGRAM_BOT_TOKEN: z.string().trim().regex(/^\d+:[\w-]+$/),
  TELEGRAM_BOT_USERNAME: z.string().trim().regex(/^[A-Za-z0-9_]{5,32}$/),
  // Telegram allows only these characters in the webhook secret_token.
  TELEGRAM_WEBHOOK_SECRET: z.string().trim().regex(/^[A-Za-z0-9_-]{16,256}$/),
  INVITE_CODE: z.string().trim().min(6),
  // On Vercel, fall back to the production domain Vercel provides at build and run time.
  APP_URL: z.preprocess(
    (value) => value || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : undefined),
    z.url(),
  ),
});

export type AuthEnv = z.infer<typeof authEnvSchema>;

export class AuthConfigError extends Error {}

let cached: AuthEnv | null = null;

/** Validated auth settings. Throws AuthConfigError naming the missing keys (never their values). */
export function getAuthEnv(): AuthEnv {
  if (cached) return cached;
  const parsed = authEnvSchema.safeParse(process.env);
  if (!parsed.success) {
    throw new AuthConfigError(`Auth env invalid: ${parsed.error.issues.map((issue) => issue.path.join(".")).join(", ")}`);
  }
  cached = parsed.data;
  return cached;
}
