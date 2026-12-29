import { type NextRequest, NextResponse } from "next/server";
import {
  callApi,
  jsonObject,
  readJson,
  relayJson,
  routeError,
} from "@/lib/api/backend";
import { requireAuth } from "@/lib/auth/server-auth";

interface RawPost {
  id?: string;
  slug?: string;
  title?: string;
  description?: string;
  tags?: string[];
  reading_time?: string;
  is_published?: boolean;
  published_at?: string;
  created_at?: string;
  updated_at?: string;
  cover_image?: string;
}

export async function GET(req: NextRequest) {
  try {
    const auth = requireAuth(req);
    if (auth.error) return auth.error;

    const { searchParams } = req.nextUrl;
    const query = new URLSearchParams();
    for (const [from, to] of [
      ["limit", "limit"],
      ["offset", "offset"],
      ["search", "search"],
      ["tag", "tag"],
      ["is_published", "published"],
    ]) {
      const value = searchParams.get(from);
      if (value) query.set(to, value);
    }

    // realm-api leaves drafts out for callers without access to posts
    const res = await callApi(`/v1/posts?${query}`, { token: auth.token });
    if (!res.ok) return relayJson(res, "Failed to fetch posts");

    const data = await res.json().catch(() => null);
    const rawPosts: RawPost[] = Array.isArray(data?.posts) ? data.posts : [];
    const posts = rawPosts.map((p) => ({
      ...p,
      slug: p.slug || "",
      title: p.title || "",
      description: p.description || "",
      createdAt: p.created_at || "",
      updatedAt: p.updated_at || "",
      tags: p.tags || [],
    }));

    return NextResponse.json({
      posts,
      total: typeof data?.total === "number" ? data.total : posts.length,
    });
  } catch (err) {
    return routeError(err, "Failed to fetch posts");
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = requireAuth(req);
    if (auth.error) return auth.error;

    const body = await readJson(req, jsonObject);
    const res = await callApi("/v1/posts", {
      method: "POST",
      token: auth.token,
      body,
    });
    return relayJson(res, "Failed to create post");
  } catch (err) {
    return routeError(err, "Failed to create post");
  }
}
