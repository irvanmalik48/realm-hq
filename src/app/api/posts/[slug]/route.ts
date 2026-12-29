import type { NextRequest } from "next/server";
import {
  callApi,
  jsonObject,
  readJson,
  relayJson,
  routeError,
} from "@/lib/api/backend";
import { requireAuth } from "@/lib/auth/server-auth";

type Context = { params: Promise<{ slug: string }> };

const postPath = (slug: string) => `/v1/posts/${encodeURIComponent(slug)}`;

export async function GET(req: NextRequest, { params }: Context) {
  try {
    const auth = requireAuth(req);
    if (auth.error) return auth.error;

    const { slug } = await params;
    const res = await callApi(`${postPath(slug)}?include_drafts=true`, {
      token: auth.token,
    });
    return relayJson(res, "Failed to fetch post");
  } catch (err) {
    return routeError(err, "Failed to fetch post");
  }
}

async function update(
  req: NextRequest,
  { params }: Context,
  method: "PUT" | "PATCH",
) {
  try {
    const auth = requireAuth(req);
    if (auth.error) return auth.error;

    const { slug } = await params;
    const body = await readJson(req, jsonObject);
    const res = await callApi(postPath(slug), {
      method,
      token: auth.token,
      body,
    });
    return relayJson(res, "Failed to update post");
  } catch (err) {
    return routeError(err, "Failed to update post");
  }
}

export async function PUT(req: NextRequest, context: Context) {
  return update(req, context, "PUT");
}

export async function PATCH(req: NextRequest, context: Context) {
  return update(req, context, "PATCH");
}

export async function DELETE(req: NextRequest, { params }: Context) {
  try {
    const auth = requireAuth(req);
    if (auth.error) return auth.error;

    const { slug } = await params;
    const res = await callApi(postPath(slug), {
      method: "DELETE",
      token: auth.token,
    });
    return relayJson(res, "Failed to delete post");
  } catch (err) {
    return routeError(err, "Failed to delete post");
  }
}
