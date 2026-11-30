import { NextResponse } from "next/server";
import { env } from "@/env";

export const SESSION_COOKIE = "realm_auth_token";
export const SESSION_MAX_AGE = 7 * 24 * 60 * 60;

/** Base URL of the realm-api REST server, used for server-to-server calls. */
export function getApiBase(): string {
  const base =
    process.env.API_URL ||
    env.NEXT_PUBLIC_API_URL ||
    process.env.NEXT_PUBLIC_API_URL ||
    (process.env.NODE_ENV === "development"
      ? "http://localhost:8080"
      : "https://api.irvanma.eu.org");
  return base.replace(/\/+$/, "");
}

export interface AdminRole {
  id: string;
  is_superadmin: boolean;
  permissions: string[];
}

export type SessionLookup =
  | { status: "ok"; user: Record<string, unknown>; admin: AdminRole | null }
  | { status: "unauthenticated" }
  | { status: "unavailable" };

/**
 * Resolves the user and admin role behind a session token from the backend.
 * "unauthenticated" means the backend rejected the token; "unavailable" means
 * the backend could not be reached and the session should be left alone.
 */
export async function lookupSession(token: string): Promise<SessionLookup> {
  let res: Response;
  try {
    res = await fetch(`${getApiBase()}/v1/auth/me`, {
      headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
      cache: "no-store",
    });
  } catch {
    return { status: "unavailable" };
  }

  if (res.status === 401 || res.status === 403 || res.status === 404) {
    return { status: "unauthenticated" };
  }
  if (!res.ok) {
    return { status: "unavailable" };
  }

  const data = await res.json().catch(() => null);
  if (!data?.user) {
    return { status: "unauthenticated" };
  }
  return { status: "ok", user: data.user, admin: data.admin ?? null };
}

/** Revokes the session server-side. Errors are ignored: the cookie is cleared regardless. */
export async function revokeSession(token: string): Promise<void> {
  try {
    await fetch(`${getApiBase()}/v1/auth/logout`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
      cache: "no-store",
    });
  } catch {
    // Backend unreachable; the cookie is still removed locally
  }
}

export function setSessionCookie(res: NextResponse, token: string): void {
  res.cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MAX_AGE,
  });
}

export function clearSessionCookie(res: NextResponse): void {
  res.cookies.set(SESSION_COOKIE, "", {
    httpOnly: true,
    secure: env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
}

/**
 * Finishes an HQ sign-in: only accounts the backend reports as administrators get a session cookie.
 * Non-admin tokens are revoked immediately so they do not linger.
 */
export async function completeAdminLogin(
  token: string,
  message: string,
): Promise<NextResponse> {
  const session = await lookupSession(token);
  if (session.status === "unavailable") {
    return NextResponse.json(
      { error: "Authentication service is temporarily unavailable." },
      { status: 503 },
    );
  }
  if (session.status !== "ok" || !session.admin) {
    await revokeSession(token);
    return NextResponse.json(
      {
        error:
          "Access Denied: This account is not an authorized HQ administrator.",
      },
      { status: 403 },
    );
  }

  const res = NextResponse.json({
    status: "success",
    message,
    user: session.user,
    admin: session.admin,
  });
  setSessionCookie(res, token);
  return res;
}
