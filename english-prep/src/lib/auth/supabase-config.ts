import type { CookieOptionsWithName } from "@supabase/ssr";

// No "server-only" import here: proxy.ts uses this module too.

/** httpOnly: every auth call runs on the server, so page scripts never need to read the tokens. */
export const AUTH_COOKIE_OPTIONS: CookieOptionsWithName = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax",
  path: "/",
};

export interface SupabasePublicConfig {
  url: string;
  publishableKey: string;
}

export function readSupabasePublicConfig(): SupabasePublicConfig | null {
  const url = process.env.SUPABASE_URL?.trim();
  const publishableKey = process.env.SUPABASE_PUBLISHABLE_KEY?.trim();
  if (!url || !publishableKey) return null;
  return { url, publishableKey };
}
