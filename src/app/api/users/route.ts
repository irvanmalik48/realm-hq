import type { NextRequest } from "next/server";
import { callApi, pickParams, relayJson, routeError } from "@/lib/api/backend";
import { requireAuth } from "@/lib/auth/server-auth";

export async function GET(req: NextRequest) {
  try {
    const auth = requireAuth(req);
    if (auth.error) return auth.error;

    const query = pickParams(req.nextUrl.searchParams, [
      "limit",
      "offset",
      "search",
      "provider",
    ]);
    const res = await callApi(`/v1/users${query}`, { token: auth.token });
    return relayJson(res, "Failed to fetch users");
  } catch (err) {
    return routeError(err, "Failed to fetch users");
  }
}
