import { env } from "@/env";
import { currentVisitorHeaders } from "@/lib/security/visitor";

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

/** The OIDC client id rules are compiled for. */
const HQ_CLIENT_ID = env.HQ_CLIENT_ID;

export type SessionLookup =
  | { status: "ok"; user: Record<string, unknown>; rules: unknown[] }
  | { status: "unauthenticated" }
  | { status: "unavailable" };

async function getJSON(
  path: string,
  token: string,
): Promise<{ status: number; body: Record<string, unknown> | null } | null> {
  try {
    // Callers decide by the returned status
    // react-doctor-disable-next-line react-doctor/no-fetch-response-used-without-status-check
    const res = await fetch(`${getApiBase()}${path}`, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
        ...(await currentVisitorHeaders()),
      },
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(10_000),
    });
    const body = (await res.json().catch(() => null)) as Record<
      string,
      unknown
    > | null;
    return { status: res.status, body };
  } catch {
    return null;
  }
}

/**
 * Resolves the user behind an access token and the CASL rules realm-api compiled for
 * them in HQ. "unauthenticated" means the backend rejected the token; "unavailable"
 * means it could not be reached and the session should be left alone.
 */
export async function lookupSession(token: string): Promise<SessionLookup> {
  const [me, ability] = await Promise.all([
    getJSON("/v1/auth/me", token),
    getJSON(
      `/v1/authz/ability?client_id=${encodeURIComponent(HQ_CLIENT_ID)}`,
      token,
    ),
  ]);
  if (!me || !ability) return { status: "unavailable" };
  if ([401, 403, 404].includes(me.status)) return { status: "unauthenticated" };
  if (me.status !== 200 || ability.status !== 200) {
    return { status: "unavailable" };
  }
  const user = me.body?.user as Record<string, unknown> | undefined;
  if (!user) return { status: "unauthenticated" };
  return {
    status: "ok",
    user,
    rules: Array.isArray(ability.body?.rules) ? ability.body.rules : [],
  };
}
