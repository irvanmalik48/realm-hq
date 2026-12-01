import { type NextRequest, NextResponse } from "next/server";
import { refreshSession } from "@/lib/auth/oidc";
import {
  ACCESS_COOKIE,
  accessCookieMaxAge,
  cookieOptions,
  SESSION_COOKIE,
  SESSION_MAX_AGE,
  type Session,
  seal,
  unseal,
} from "@/lib/auth/session";

const REFRESH_MARGIN_MS = 60_000;

function signedOut(request: NextRequest) {
  // API routes decide for themselves (a few are public); they just get no token.
  const isApi = request.nextUrl.pathname.startsWith("/api/");
  if (isApi) {
    request.cookies.delete(ACCESS_COOKIE);
    const passthrough = NextResponse.next({
      request: { headers: request.headers },
    });
    passthrough.cookies.delete(ACCESS_COOKIE);
    return passthrough;
  }
  const response = NextResponse.redirect(
    new URL(
      `/auth/sign-in?returnTo=${encodeURIComponent(request.nextUrl.pathname + request.nextUrl.search)}`,
      request.url,
    ),
  );
  response.cookies.delete(SESSION_COOKIE);
  response.cookies.delete(ACCESS_COOKIE);
  return response;
}

// Every page needs a session; API routes check theirs themselves. The proxy refreshes the access token before
// it expires and keeps the "realm_auth_token" cookie, which API routes forward to
// realm-api, equal to the session's current access token. realm-api still decides
// what the token may do.
export async function proxy(request: NextRequest) {
  const session = await unseal<Session>(
    request.cookies.get(SESSION_COOKIE)?.value,
  );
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
    "/((?!auth/|login|_next/static|_next/image|favicon.ico|robots.txt|.*\\.(?:svg|png|jpg|jpeg|gif|webp|webmanifest)$).*)",
  ],
};
