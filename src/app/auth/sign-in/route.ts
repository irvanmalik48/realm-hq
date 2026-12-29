import { NextResponse } from "next/server";
import * as client from "openid-client";
import { appUrl, oidcConfig, redirectUri } from "@/lib/auth/oidc";
import {
  cookieOptions,
  FLOW_COOKIE,
  FLOW_MAX_AGE,
  safeReturnTo,
  seal,
} from "@/lib/auth/session";

// Starts sign-in through realm-api. PKCE, state and nonce are kept in a short-lived
// encrypted cookie and checked again in /auth/callback.
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const returnTo = safeReturnTo(
    // safeReturnTo only lets same-origin paths through
    // react-doctor-disable-next-line react-doctor/url-prefilled-privileged-action
    searchParams.get("returnTo"),
  );
  const codeVerifier = client.randomPKCECodeVerifier();
  const state = client.randomState();
  const nonce = client.randomNonce();

  let config: client.Configuration;
  try {
    config = await oidcConfig();
  } catch (error) {
    console.error("Sign-in is unavailable:", error);
    return NextResponse.redirect(
      new URL("/auth/signed-out?error=unavailable", appUrl()),
    );
  }

  const authorizationUrl = client.buildAuthorizationUrl(config, {
    redirect_uri: redirectUri(),
    scope: "openid profile email offline_access",
    code_challenge: await client.calculatePKCECodeChallenge(codeVerifier),
    code_challenge_method: "S256",
    state,
    nonce,
    // Asks for the password even when the user is still signed in
    ...(searchParams.has("confirm") && { prompt: "login" }),
  });

  const response = NextResponse.redirect(authorizationUrl);
  response.cookies.set(
    FLOW_COOKIE,
    await seal({ codeVerifier, state, nonce, returnTo }, FLOW_MAX_AGE),
    cookieOptions(FLOW_MAX_AGE),
  );
  return response;
}
