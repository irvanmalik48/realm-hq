import "server-only";

import { headers } from "next/headers";
import { env } from "@/env";
import { visitorHeaders } from "@/lib/security/request-guard";

/**
 * Headers naming the visitor behind the current request. They hold HQ's client secret, so
 * send them to realm-api only, and never on a request that follows redirects.
 */
export async function currentVisitorHeaders(): Promise<Record<string, string>> {
  return visitorHeaders(
    await headers(),
    env.HQ_CLIENT_ID,
    env.HQ_CLIENT_SECRET,
  );
}
