import { type NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { env } from "@/env";
import { identifier, readJson, routeError } from "@/lib/api/backend";
import { buildAbility, canScope } from "@/lib/auth/ability";
import { lookupSession } from "@/lib/auth/backend";
import { requireAuth } from "@/lib/auth/server-auth";

const POST_SCOPES = ["posts:write", "posts:publish", "posts:delete"];

// realm-api is not involved in clearing the blog's cache, so HQ checks the permission here
export async function POST(req: NextRequest) {
  try {
    const auth = requireAuth(req);
    if (auth.error) return auth.error;

    const { slug } = await readJson(
      req,
      z.object({ slug: identifier.optional() }),
    );

    const session = await lookupSession(auth.token);
    if (session.status !== "ok") {
      return NextResponse.json(
        { error: "Your session could not be checked" },
        { status: session.status === "unauthenticated" ? 401 : 503 },
      );
    }
    const ability = buildAbility(session.rules);
    if (!POST_SCOPES.some((scope) => canScope(ability, scope))) {
      return NextResponse.json(
        { error: "You don't have permission to manage posts" },
        { status: 403 },
      );
    }

    const url = new URL(
      "/api/revalidate",
      env.NEXT_PUBLIC_BLOG_URL || "http://localhost:3001",
    );
    if (slug) url.searchParams.set("slug", slug);
    url.searchParams.set("tag", "posts");

    // The secret goes in a header only, because addresses end up in access logs
    const res = await fetch(url, {
      method: "POST",
      headers: env.REVALIDATION_SECRET
        ? { "x-revalidate-secret": env.REVALIDATION_SECRET }
        : undefined,
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    });
    await res.body?.cancel().catch(() => {});

    if (!res.ok) {
      return NextResponse.json(
        { success: false, error: "Revalidation failed" },
        { status: 502 },
      );
    }
    return NextResponse.json({ success: true });
  } catch (err) {
    return routeError(err, "Failed to refresh the blog");
  }
}
