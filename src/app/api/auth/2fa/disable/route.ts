import type { NextRequest } from "next/server";
import {
  callApi,
  jsonObject,
  readJson,
  relayJson,
  routeError,
} from "@/lib/api/backend";
import { requireAuth } from "@/lib/auth/server-auth";

export async function POST(req: NextRequest) {
  try {
    const auth = requireAuth(req);
    if (auth.error) return auth.error;

    const body = await readJson(req, jsonObject);
    const res = await callApi("/v1/auth/2fa/disable", {
      method: "POST",
      token: auth.token,
      body,
    });
    return relayJson(res, "Failed to disable 2FA");
  } catch (err) {
    return routeError(err, "Failed to disable 2FA");
  }
}
