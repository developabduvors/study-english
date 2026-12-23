import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { isAuthPage, isPublicPath } from "@/lib/auth/shared";
import { AUTH_COOKIE_OPTIONS, readSupabasePublicConfig } from "@/lib/auth/supabase-config";

const TELEGRAM_WEBHOOK_PATH = "/api/telegram/webhook";

/** Carries refreshed session cookies over to a redirect response. */
function withCookies(target: NextResponse, source: NextResponse): NextResponse {
  source.cookies.getAll().forEach((cookie) => target.cookies.set(cookie));
  return target;
}

/** Refreshes the Supabase session and keeps every page and API route behind login. */
export async function proxy(request: NextRequest): Promise<NextResponse> {
  const { pathname, search } = request.nextUrl;
  // Telegram authenticates with its own secret header; it never carries a session.
  if (pathname === TELEGRAM_WEBHOOK_PATH) return NextResponse.next();

  const config = readSupabasePublicConfig();
  if (!config) {
    // Fail closed: without auth config nobody gets in.
    return NextResponse.json({ error: "Login hali sozlanmagan" }, { status: 503 });
  }

  let response = NextResponse.next({ request });
  const supabase = createServerClient(config.url, config.publishableKey, {
    cookieOptions: AUTH_COOKIE_OPTIONS,
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        Object.entries(headers).forEach(([key, value]) => response.headers.set(key, value));
      },
    },
  });

  const { data } = await supabase.auth.getClaims();
  const signedIn = Boolean(data?.claims);

  if (isAuthPage(pathname)) {
    return signedIn ? withCookies(NextResponse.redirect(new URL("/", request.url)), response) : response;
  }
  if (signedIn || isPublicPath(pathname)) return response;

  if (pathname.startsWith("/api/")) {
    return NextResponse.json({ error: "Avval tizimga kiring" }, { status: 401 });
  }
  const loginUrl = new URL("/login", request.url);
  if (pathname !== "/") loginUrl.searchParams.set("next", `${pathname}${search}`);
  return withCookies(NextResponse.redirect(loginUrl), response);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|jpeg|gif|svg|webp|ico|mp3|wav|txt|xml|webmanifest)$).*)"],
};
