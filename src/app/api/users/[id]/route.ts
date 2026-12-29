import type { NextRequest } from "next/server";
import { z } from "zod";
import { callApi, readJson, relayJson, routeError } from "@/lib/api/backend";
import { requireAuth } from "@/lib/auth/server-auth";

type Context = { params: Promise<{ id: string }> };

// Only the fields HQ edits; anything else in the body is dropped
const userChanges = z.object({
  username: z.string().max(200).optional(),
  full_name: z.string().max(200).optional(),
  email: z.string().max(320).optional(),
  is_active: z.boolean().optional(),
});

export async function DELETE(req: NextRequest, { params }: Context) {
  try {
    const auth = requireAuth(req);
    if (auth.error) return auth.error;

    const { id } = await params;
    const res = await callApi(`/v1/users/${encodeURIComponent(id)}`, {
      method: "DELETE",
      token: auth.token,
    });
    return relayJson(res, "Failed to delete user");
  } catch (err) {
    return routeError(err, "Failed to delete user");
  }
}

export async function PATCH(req: NextRequest, { params }: Context) {
  try {
    const auth = requireAuth(req);
    if (auth.error) return auth.error;

    const { id } = await params;
    const body = await readJson(req, userChanges);
    const res = await callApi(`/v1/users/${encodeURIComponent(id)}`, {
      method: "PATCH",
      token: auth.token,
      body,
    });
    return relayJson(res, "Failed to update user");
  } catch (err) {
    return routeError(err, "Failed to update user");
  }
}
