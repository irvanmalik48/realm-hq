import { type NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  identifier,
  intParam,
  readJson,
  requiredParam,
  routeError,
} from "@/lib/api/backend";
import { requireAuth } from "@/lib/auth/server-auth";
import {
  createMetadata,
  getCommentClient,
  promisifyUnary,
} from "@/lib/grpc/client";

const content = z.string().min(1).max(50_000);
const newComment = z.object({
  slug: identifier,
  content,
  parent_id: identifier.optional(),
});
const commentChanges = z.object({
  id: identifier,
  content: content.optional(),
  is_pinned: z.boolean().optional(),
});

export async function GET(req: NextRequest) {
  try {
    const auth = requireAuth(req);
    if (auth.error) return auth.error;

    const { searchParams } = new URL(req.url);
    const limit = intParam(searchParams, "limit", 20, 500);
    const offset = intParam(searchParams, "offset", 0, 10_000_000);
    const search = searchParams.get("search") || "";
    const postSlug = searchParams.get("post_slug") || "";

    const client = getCommentClient();
    const metadata = createMetadata({ token: auth.token });

    const data = await promisifyUnary(
      client,
      "ListAllComments",
      {
        limit,
        offset,
        search: search || undefined,
        post_slug: postSlug || undefined,
      },
      metadata,
    );

    return NextResponse.json(data);
  } catch (err) {
    return routeError(err, "Failed to fetch comments");
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = requireAuth(req);
    if (auth.error) return auth.error;

    const body = await readJson(req, newComment);

    const client = getCommentClient();
    const metadata = createMetadata({ token: auth.token });

    const data = await promisifyUnary(client, "CreateComment", body, metadata);

    return NextResponse.json(data);
  } catch (err) {
    return routeError(err, "Failed to create comment");
  }
}

export async function PUT(req: NextRequest) {
  try {
    const auth = requireAuth(req);
    if (auth.error) return auth.error;

    const body = await readJson(req, commentChanges);

    const client = getCommentClient();
    const metadata = createMetadata({ token: auth.token });

    const data = await promisifyUnary(
      client,
      "AdminUpdateComment",
      body,
      metadata,
    );

    return NextResponse.json(data);
  } catch (err) {
    return routeError(err, "Failed to update comment");
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const auth = requireAuth(req);
    if (auth.error) return auth.error;

    const id = requiredParam(req.nextUrl.searchParams, "id");

    const client = getCommentClient();
    const metadata = createMetadata({ token: auth.token });

    const data = await promisifyUnary(
      client,
      "AdminDeleteComment",
      { id },
      metadata,
    );
    return NextResponse.json(data);
  } catch (err) {
    return routeError(err, "Failed to delete comment");
  }
}
