import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

// Optimistic routing only: this checks that a session cookie exists, not that it is valid.
// Every /api route forwards the token to realm-api, which validates the session server-side,
// and DashboardShell sends users back to /login once /api/auth/me rejects the session
// (that route also clears the stale cookie, so the /login redirect below cannot loop).
export function middleware(request: NextRequest) {
  const token = request.cookies.get("realm_auth_token")?.value;
  const isLoginPage = request.nextUrl.pathname === "/login";

  if (!token && !isLoginPage) {
    const loginUrl = new URL("/login", request.url);
    if (request.nextUrl.pathname !== "/") {
      loginUrl.searchParams.set("from", request.nextUrl.pathname);
    }
    return NextResponse.redirect(loginUrl);
  }

  if (token && isLoginPage) {
    return NextResponse.redirect(new URL("/", request.url));
  }

  return NextResponse.next();
}

export const proxy = middleware;

export const config = {
  matcher: [
    "/((?!api|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|webmanifest)$).*)",
  ],
};
