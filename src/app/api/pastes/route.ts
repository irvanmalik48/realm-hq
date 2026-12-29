import { type NextRequest, NextResponse } from "next/server";
import {
  callApi,
  jsonObject,
  pickParams,
  readJson,
  relayJson,
  routeError,
} from "@/lib/api/backend";
import { requireAuth } from "@/lib/auth/server-auth";

export async function GET(req: NextRequest) {
  try {
    const auth = requireAuth(req);
    if (auth.error) return auth.error;

    const query = pickParams(req.nextUrl.searchParams, [
      "limit",
      "offset",
      "search",
      "syntax",
      "public",
    ]);
    const res = await callApi(`/v1/pastes${query}`, { token: auth.token });
    if (!res.ok) return relayJson(res, "Failed to fetch pastes");

    const data = await res.json().catch(() => null);
    return NextResponse.json({
      pastes: Array.isArray(data?.pastes) ? data.pastes : [],
      total: typeof data?.total === "number" ? data.total : 0,
    });
  } catch (err) {
    return routeError(err, "Failed to fetch pastes");
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = requireAuth(req);
    if (auth.error) return auth.error;

    const body = await readJson(req, jsonObject);
    const res = await callApi("/v1/pastes", {
      method: "POST",
      token: auth.token,
      body,
    });
    return relayJson(res, "Failed to create paste");
  } catch (err) {
    return routeError(err, "Failed to create paste");
  }
}
