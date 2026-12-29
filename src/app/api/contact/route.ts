import { type NextRequest, NextResponse } from "next/server";
import { intParam, requiredParam, routeError } from "@/lib/api/backend";
import { requireAuth } from "@/lib/auth/server-auth";
import {
  createMetadata,
  getContactClient,
  promisifyUnary,
} from "@/lib/grpc/client";

export async function GET(req: NextRequest) {
  try {
    const auth = requireAuth(req);
    if (auth.error) return auth.error;

    const { searchParams } = new URL(req.url);
    const limit = intParam(searchParams, "limit", 20, 500);
    const offset = intParam(searchParams, "offset", 0, 10_000_000);
    const search = searchParams.get("search") || "";

    const client = getContactClient();
    const metadata = createMetadata({ token: auth.token });

    const data = await promisifyUnary(
      client,
      "ListSubmissions",
      { limit, offset, search: search || undefined },
      metadata,
    );

    return NextResponse.json(data);
  } catch (err) {
    return routeError(err, "Failed to fetch messages");
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const auth = requireAuth(req);
    if (auth.error) return auth.error;

    const id = requiredParam(req.nextUrl.searchParams, "id");

    const client = getContactClient();
    const metadata = createMetadata({ token: auth.token });

    const data = await promisifyUnary(
      client,
      "DeleteSubmission",
      { id },
      metadata,
    );
    return NextResponse.json(data);
  } catch (err) {
    return routeError(err, "Failed to delete message");
  }
}
