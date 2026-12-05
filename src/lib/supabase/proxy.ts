import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import type { Database } from "@/lib/database.types";

/** Pages anyone can open without signing in. */
const PUBLIC_PATHS = ["/login", "/forgot-password"];
const PUBLIC_PREFIXES = ["/auth/", "/pay/", "/api/webhooks/", "/api/jobs/"];

function isPublic(pathname: string) {
  return PUBLIC_PATHS.includes(pathname) || PUBLIC_PREFIXES.some((prefix) => pathname.startsWith(prefix));
}

function isEmployeeArea(pathname: string) {
  return pathname === "/me" || pathname.startsWith("/me/");
}

/**
 * Runs before every page request:
 * 1. Refreshes the Supabase session cookie so the user stays signed in.
 * 2. Sends signed-out visitors to /login.
 * 3. Sends employees away from manager pages (to /me) and managers away from /me (to /).
 * The page layouts check the role again against the database, so this is a fast first gate,
 * not the only one.
 */
export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) {
    // Supabase is not configured yet: nobody can be signed in, so only public pages open.
    return isPublic(request.nextUrl.pathname) ? response : redirectTo(request, "/login", response);
  }

  const supabase = createServerClient<Database>(url, key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers?: Record<string, string>) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        if (headers) {
          Object.entries(headers).forEach(([name, value]) => response.headers.set(name, value));
        }
      },
    },
  });

  // getClaims() checks the signed session token. Do not put any code between creating the
  // client and this call: it is what keeps the session fresh.
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  const { pathname, search } = request.nextUrl;

  if (!claims) {
    if (isPublic(pathname)) return response;
    const next = pathname === "/" ? "" : `?next=${encodeURIComponent(pathname + search)}`;
    return redirectTo(request, `/login${next}`, response);
  }

  const role = (claims.app_metadata as { role?: string } | undefined)?.role === "manager" ? "manager" : "employee";
  const home = role === "manager" ? "/" : "/me";

  if (pathname === "/login" || pathname === "/forgot-password") return redirectTo(request, home, response);
  if (isPublic(pathname) || pathname.startsWith("/api/")) return response;
  if (role === "employee" && !isEmployeeArea(pathname)) return redirectTo(request, "/me", response);
  if (role === "manager" && isEmployeeArea(pathname)) return redirectTo(request, "/", response);

  return response;
}

/** Redirect while keeping any refreshed session cookies. */
function redirectTo(request: NextRequest, path: string, from: NextResponse) {
  const redirect = NextResponse.redirect(new URL(path, request.url));
  from.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie));
  return redirect;
}
