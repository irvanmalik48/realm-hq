import { type NextRequest, NextResponse } from "next/server";
import * as client from "openid-client";
import {
  appUrl,
  oidcConfig,
  redirectUri,
  sessionFromTokens,
} from "@/lib/auth/oidc";
import {
  ACCESS_COOKIE,
  accessCookieMaxAge,
  clearCookies,
  cookieOptions,
  FLOW_COOKIE,
  type LoginFlow,
  OLD_COOKIES,
  SESSION_COOKIE,
  SESSION_MAX_AGE,
  type Session,
  seal,
  unseal,
} from "@/lib/auth/session";

export async function GET(request: NextRequest) {
  const flow = await unseal<LoginFlow>(request.cookies.get(FLOW_COOKIE)?.value);
  if (!flow) {
    return NextResponse.redirect(new URL("/auth/sign-in", appUrl()));
  }

  // Rebuild the callback URL on the registered redirect URI so a proxy's internal host
  // never leaks into the token request.
  const current = new URL(redirectUri());
  current.search = new URL(request.url).search;

  let session: Session;
  try {
    const tokens = await client.authorizationCodeGrant(
      await oidcConfig(),
      current,
      {
        pkceCodeVerifier: flow.codeVerifier,
        expectedState: flow.state,
        expectedNonce: flow.nonce,
        idTokenExpected: true,
      },
    );
    session = sessionFromTokens(tokens);
  } catch {
    const failed = NextResponse.redirect(
      new URL("/auth/signed-out?error=sign-in-failed", appUrl()),
    );
    clearCookies(failed.cookies, FLOW_COOKIE);
    return failed;
  }

  // returnTo passed safeReturnTo and comes from an encrypted cookie
  // react-doctor-disable-next-line react-doctor/clickjacking-redirect-risk
  const response = NextResponse.redirect(new URL(flow.returnTo, appUrl()));
  clearCookies(response.cookies, FLOW_COOKIE, ...OLD_COOKIES);
  response.cookies.set(
    SESSION_COOKIE,
    await seal(session, SESSION_MAX_AGE),
    cookieOptions(SESSION_MAX_AGE),
  );
  response.cookies.set(
    ACCESS_COOKIE,
    session.accessToken,
    cookieOptions(accessCookieMaxAge(session)),
  );
  return response;
}
