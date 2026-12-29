import type { NextRequest } from "next/server";
import { callApi, relayJson, routeError } from "@/lib/api/backend";
import { requireAuth } from "@/lib/auth/server-auth";

type Context = { params: Promise<{ slug: string }> };

export async function GET(req: NextRequest, { params }: Context) {
  try {
    const auth = requireAuth(req);
    if (auth.error) return auth.error;

    const { slug } = await params;
    const password = req.headers.get("x-paste-password");
    // Looking at a burn-after-read paste here must not use up its only view
    const res = await callApi(
      `/v1/pastes/${encodeURIComponent(slug)}?hold_burn=true`,
      { headers: password ? { "X-Paste-Password": password } : undefined },
    );
    return relayJson(res, "Failed to fetch paste");
  } catch (err) {
    return routeError(err, "Failed to fetch paste");
  }
}

export async function DELETE(req: NextRequest, { params }: Context) {
  try {
    const auth = requireAuth(req);
    if (auth.error) return auth.error;

    const { slug } = await params;
    const res = await callApi(`/v1/pastes/${encodeURIComponent(slug)}`, {
      method: "DELETE",
      token: auth.token,
    });
    return relayJson(res, "Failed to delete paste");
  } catch (err) {
    return routeError(err, "Failed to delete paste");
  }
}
