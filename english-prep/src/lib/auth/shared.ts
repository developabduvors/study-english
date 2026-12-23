import { z } from "zod";

/** Pages reachable without a session. Signed-in users are sent home from them. */
export const AUTH_PAGES = ["/login", "/signup", "/forgot"] as const;

/** API routes that authenticate by other means (credentials, reset code, Telegram secret). */
const PUBLIC_API_ROUTES = ["/api/auth/login", "/api/auth/signup", "/api/auth/reset", "/api/auth/logout", "/api/telegram/webhook"] as const;

export const RESET_CODE_TTL_SECONDS = 300;
export const RESET_CODE_MAX_ATTEMPTS = 3;
export const LAST_LOGIN_KEY = "ep.auth.lastLogin.v1";

// Supabase Auth needs an email. Logins map to a reserved .invalid domain, so no mail can ever be sent.
const LOGIN_EMAIL_DOMAIN = "login.study-english.invalid";

export const usernameSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9_]{3,24}$/, "Login 3–24 ta belgi boʻlsin: lotin harf, raqam yoki _");

export const passwordSchema = z.string().min(8, "Parol kamida 8 ta belgi boʻlsin").max(72, "Parol juda uzun");

export const telegramUsernameSchema = z
  .string()
  .trim()
  .toLowerCase()
  .transform((value) => value.replace(/^@/, ""))
  .pipe(z.string().regex(/^[a-z0-9_]{5,32}$/, "Telegram username 5–32 ta belgi: lotin harf, raqam yoki _"));

export const resetCodeSchema = z
  .string()
  .trim()
  .regex(/^\d{6}$/, "Kod 6 ta raqam");

export const loginRequestSchema = z.object({
  username: usernameSchema,
  password: z.string().min(1).max(72),
});

export const signupRequestSchema = z.object({
  invite: z.string().trim().min(1).max(64),
  username: usernameSchema,
  password: passwordSchema,
  telegramUsername: telegramUsernameSchema,
});

export const resetRequestSchema = z.object({
  username: usernameSchema,
  code: resetCodeSchema,
  password: passwordSchema,
});

export function loginEmail(username: string): string {
  return `${username}@${LOGIN_EMAIL_DOMAIN}`;
}

export function isAuthPage(pathname: string): boolean {
  return AUTH_PAGES.some((page) => pathname === page);
}

export function isPublicPath(pathname: string): boolean {
  return isAuthPage(pathname) || PUBLIC_API_ROUTES.some((route) => pathname === route);
}

// Placeholder origin for parsing relative paths exactly the way the browser will.
const SAME_ORIGIN_BASE = "http://same-origin.invalid";

/** Only same-site paths, so `?next=` can never send someone to another site. */
export function safeNextPath(value: string | null): string {
  if (!value) return "/";
  try {
    // The URL parser drops tabs/newlines and reads a backslash as "/", so tricks like "/<tab>/evil.com" resolve off-site here too.
    const url = new URL(value, SAME_ORIGIN_BASE);
    if (url.origin !== SAME_ORIGIN_BASE) return "/";
    const path = `${url.pathname}${url.search}${url.hash}`;
    return path.startsWith("//") ? "/" : path;
  } catch {
    return "/";
  }
}
