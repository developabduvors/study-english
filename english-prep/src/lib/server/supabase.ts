import "server-only";
import { createServerClient } from "@supabase/ssr";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { unstable_rethrow } from "next/navigation";
import { AUTH_COOKIE_OPTIONS } from "@/lib/auth/supabase-config";
import { AuthConfigError, getAuthEnv } from "./auth-env";
import { jsonError } from "./http";

/** Client acting as the visitor: reads and writes the session cookies of this request. */
export async function createSessionClient(): Promise<SupabaseClient> {
  // cookies() first: it marks the route as per-request before anything can throw at build time.
  const store = await cookies();
  const env = getAuthEnv();
  return createServerClient(env.SUPABASE_URL, env.SUPABASE_PUBLISHABLE_KEY, {
    cookieOptions: AUTH_COOKIE_OPTIONS,
    cookies: {
      getAll: () => store.getAll(),
      setAll: (cookiesToSet) => cookiesToSet.forEach(({ name, value, options }) => store.set(name, value, options)),
    },
  });
}

let admin: SupabaseClient | null = null;

/** Secret-key client: bypasses RLS. Server only, never pass its results to the browser unfiltered. */
export function getAdminClient(): SupabaseClient {
  if (admin) return admin;
  const env = getAuthEnv();
  admin = createClient(env.SUPABASE_URL, env.SUPABASE_SECRET_KEY, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
  return admin;
}

/** Safe response for unexpected auth failures: no internals leak to the client. */
export function authFailure(error: unknown): Response {
  // Let Next.js own its control-flow errors (e.g. cookies() ending a build-time prerender).
  unstable_rethrow(error);
  if (error instanceof AuthConfigError) {
    console.error(error.message);
    return jsonError(503, "Login hali sozlanmagan. Keyinroq urinib koʻring.");
  }
  console.error(error);
  return jsonError(500, "Kutilmagan xato. Qayta urinib koʻring.");
}
