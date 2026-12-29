import { type NextRequest, NextResponse } from "next/server";
import { appUrl, refreshSession } from "@/lib/auth/oidc";
import {
  ACCESS_COOKIE,
  accessCookieMaxAge,
  clearCookies,
  cookieOptions,
  SESSION_COOKIE,
  SESSION_MAX_AGE,
  type Session,
  seal,
  unseal,
} from "@/lib/auth/session";
import { createRateLimiter, rateLimitFor } from "@/lib/security/rate-limit";
import { clientAddress, isForgedWrite } from "@/lib/security/request-guard";

const REFRESH_MARGIN_MS = 60_000;

const takeRequest = createRateLimiter();

function refuse(error: string, status: number, headers?: HeadersInit) {
  return NextResponse.json({ error }, { status, headers });
}

/** Counts API and sign-in requests per user, or per address while signed out. */
function overLimit(request: NextRequest, session: Session | null) {
  const { pathname } = request.nextUrl;
  const limit = rateLimitFor(request.method, pathname);
  if (!limit) return null;
  const caller = session
    ? `user:${session.sub}`
    : `ip:${clientAddress(request.headers)}`;
  const wait = takeRequest(`${limit.name}:${caller}`, limit);
  if (!wait) return null;
  return refuse("Too many requests. Try again in a moment.", 429, {
    "Retry-After": String(wait),
  });
}

function signedOut(request: NextRequest) {
  // API routes decide for themselves (a few are public); they just get no token.
  const isApi = request.nextUrl.pathname.startsWith("/api/");
  if (isApi) {
    request.cookies.delete(ACCESS_COOKIE);
    const passthrough = NextResponse.next({
      request: { headers: request.headers },
    });
    clearCookies(passthrough.cookies, ACCESS_COOKIE);
    return passthrough;
  }
  const response = NextResponse.redirect(
    new URL(
      `/login?from=${encodeURIComponent(request.nextUrl.pathname + request.nextUrl.search)}`,
      request.url,
    ),
  );
  clearCookies(response.cookies, SESSION_COOKIE, ACCESS_COOKIE);
  return response;
}

// Every page needs a session; API routes check theirs themselves. The proxy refuses writes
// sent by other sites and callers over their limit. It refreshes the access token before it
// expires and keeps the access token cookie, which API routes forward to realm-api, equal
// to the session's current access token. realm-api still decides
// what the token may do.
export async function proxy(request: NextRequest) {
  const { origin, pathname } = request.nextUrl;
  if (isForgedWrite(request.method, request.headers, [origin, appUrl()])) {
    return refuse("Cross-site request refused", 403);
  }

  const session = await unseal<Session>(
    request.cookies.get(SESSION_COOKIE)?.value,
  );

  const limited = overLimit(request, session);
  if (limited) return limited;

  // The sign-in routes manage the session themselves
  if (pathname.startsWith("/auth/")) return NextResponse.next();
  if (!session) return signedOut(request);

  let current = session;
  let sealed: string | null = null;
  if (session.accessTokenExpiresAt - Date.now() <= REFRESH_MARGIN_MS) {
    const refreshed = await refreshSession(session);
    if (!refreshed) return signedOut(request);
    current = refreshed;
    sealed = await seal(refreshed, SESSION_MAX_AGE);
    request.cookies.set(SESSION_COOKIE, sealed);
  }

  const mirrored = request.cookies.get(ACCESS_COOKIE)?.value;
  if (mirrored !== current.accessToken) {
    request.cookies.set(ACCESS_COOKIE, current.accessToken);
  }

  const response = NextResponse.next({ request: { headers: request.headers } });
  if (sealed) {
    response.cookies.set(
      SESSION_COOKIE,
      sealed,
      cookieOptions(SESSION_MAX_AGE),
    );
  }
  if (sealed || mirrored !== current.accessToken) {
    response.cookies.set(
      ACCESS_COOKIE,
      current.accessToken,
      cookieOptions(accessCookieMaxAge(current)),
    );
  }
  return response;
}

export const config = {
  matcher: [
    // Everything but the login page and public files, which all sit at the top level
    "/((?!login$|_next/static/|_next/image$|[^/]+\\.(?:ico|png|svg|txt|webmanifest)$).*)",
  ],
};
