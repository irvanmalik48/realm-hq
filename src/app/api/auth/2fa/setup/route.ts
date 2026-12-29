import type { NextRequest } from "next/server";
import { callApi, relayJson, routeError } from "@/lib/api/backend";
import { requireAuth } from "@/lib/auth/server-auth";

export async function POST(req: NextRequest) {
  try {
    const auth = requireAuth(req);
    if (auth.error) return auth.error;

    const res = await callApi("/v1/auth/2fa/setup", {
      method: "POST",
      token: auth.token,
    });
    return relayJson(res, "Failed to initiate 2FA setup");
  } catch (err) {
    return routeError(err, "Failed to initiate 2FA setup");
  }
}
