import type { NextRequest } from "next/server";
import { callApi, relayJson, routeError } from "@/lib/api/backend";
import { requireAuth } from "@/lib/auth/server-auth";

export async function GET(req: NextRequest) {
  try {
    const auth = requireAuth(req);
    if (auth.error) return auth.error;

    const { searchParams } = req.nextUrl;
    const query = new URLSearchParams({
      period: searchParams.get("period") || "30d",
      site: searchParams.get("site") || "all",
    });
    const res = await callApi(`/v1/analytics/stats?${query}`, {
      token: auth.token,
    });
    return relayJson(res, "Failed to fetch analytics");
  } catch (err) {
    return routeError(err, "Failed to fetch analytics");
  }
}
