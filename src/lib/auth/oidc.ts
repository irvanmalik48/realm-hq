import "server-only";

import * as client from "openid-client";
import { env } from "@/env";
import { getApiBase } from "@/lib/auth/backend";
import type { Session } from "@/lib/auth/session";
import { currentVisitorHeaders } from "@/lib/security/visitor";

// How long an expired session survives failed refreshes, e.g. while realm-api restarts
const OUTAGE_GRACE_MS = 10 * 60_000;

const REQUEST_TIMEOUT_SECONDS = 10;

let configPromise: Promise<client.Configuration> | null = null;

const issuerUrl = () => (env.OIDC_ISSUER || getApiBase()).replace(/\/+$/, "");

export function appUrl(): string {
  return (
    env.NEXT_PUBLIC_APP_URL ||
    (env.NODE_ENV === "production"
      ? "https://hq.irvanma.eu.org"
      : "http://localhost:3000")
  ).replace(/\/+$/, "");
}

/** Adds the visitor's address to calls to the issuer, and to no other host. */
const fetchAsVisitor: client.CustomFetch = async (url, options) => {
  const toIssuer = new URL(url).origin === new URL(issuerUrl()).origin;
  const visitor = toIssuer ? await currentVisitorHeaders() : {};
  return fetch(url, {
    ...options,
    body: options.body as BodyInit,
    headers: { ...options.headers, ...visitor },
    redirect: "manual",
  });
};

/** HQ's OIDC client configuration, discovered once per server instance. */
export function oidcConfig(): Promise<client.Configuration> {
  if (!configPromise) {
    if (!env.HQ_CLIENT_SECRET) {
      return Promise.reject(
        new Error("HQ_CLIENT_SECRET must be set to sign in through realm-api"),
      );
    }
    const issuer = new URL(issuerUrl());
    configPromise = client
      .discovery(
        issuer,
        env.HQ_CLIENT_ID,
        { id_token_signed_response_alg: "EdDSA" },
        client.ClientSecretBasic(env.HQ_CLIENT_SECRET),
        issuer.protocol === "http:"
          ? { execute: [client.allowInsecureRequests] }
          : undefined,
      )
      .then((config) => {
        config.timeout = REQUEST_TIMEOUT_SECONDS;
        config[client.customFetch] = fetchAsVisitor;
        return config;
      })
      .catch((error: unknown) => {
        configPromise = null;
        throw error;
      });
  }
  return configPromise;
}

export const redirectUri = () => `${appUrl()}/auth/callback`;
export const signedOutUri = () => `${appUrl()}/auth/signed-out`;

type TokenSet = client.TokenEndpointResponse &
  client.TokenEndpointResponseHelpers;

export function sessionFromTokens(
  tokens: TokenSet,
  previous?: Session,
): Session {
  const sub = tokens.claims()?.sub ?? previous?.sub;
  if (!sub) throw new Error("token response carried no subject");
  return {
    sub,
    accessToken: tokens.access_token,
    accessTokenExpiresAt: Date.now() + (tokens.expiresIn() ?? 300) * 1000,
    refreshToken: tokens.refresh_token ?? previous?.refreshToken,
    idToken: tokens.id_token ?? previous?.idToken ?? "",
  };
}

/**
 * Exchanges the refresh token. Returns null when the grant is no longer valid. When
 * realm-api cannot be reached, the session comes back unchanged for a while, so that a
 * brief outage does not sign anyone out.
 */
export async function refreshSession(
  session: Session,
): Promise<Session | null> {
  if (!session.refreshToken) return null;
  try {
    const tokens = await client.refreshTokenGrant(
      await oidcConfig(),
      session.refreshToken,
    );
    // A refresh must never turn the session into someone else's
    const sub = tokens.claims()?.sub;
    if (sub && sub !== session.sub) return null;
    return sessionFromTokens(tokens, session);
  } catch (error) {
    const refused =
      error instanceof client.ResponseBodyError &&
      error.status < 500 &&
      error.status !== 429;
    const outlived =
      Date.now() > session.accessTokenExpiresAt + OUTAGE_GRACE_MS;
    return refused || outlived ? null : session;
  }
}
