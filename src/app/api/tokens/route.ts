import { type NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { readJson, requiredParam, routeError } from "@/lib/api/backend";
import { requireAuth } from "@/lib/auth/server-auth";
import {
  createMetadata,
  getTokenClient,
  promisifyUnary,
} from "@/lib/grpc/client";

// Scopes have no default: a token must never get full access because a field was left out
const newToken = z.object({
  name: z.string().trim().min(1).max(200),
  scopes: z.array(z.string().min(1).max(100)).min(1).max(100),
  rate_limit_rpm: z.int().min(1).max(100_000).default(60),
  expires_in_seconds: z.int().positive().optional(),
});

export async function GET(req: NextRequest) {
  try {
    const auth = requireAuth(req);
    if (auth.error) return auth.error;

    const client = getTokenClient();
    const metadata = createMetadata({ token: auth.token });

    const data = await promisifyUnary(client, "ListTokens", {}, metadata);
    return NextResponse.json(data);
  } catch (err) {
    return routeError(err, "Failed to fetch tokens");
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = requireAuth(req);
    if (auth.error) return auth.error;

    const body = await readJson(req, newToken);

    const client = getTokenClient();
    const metadata = createMetadata({ token: auth.token });

    const data = await promisifyUnary(client, "CreateToken", body, metadata);

    return NextResponse.json(data);
  } catch (err) {
    return routeError(err, "Failed to create token");
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const auth = requireAuth(req);
    if (auth.error) return auth.error;

    const id = requiredParam(req.nextUrl.searchParams, "id");

    const client = getTokenClient();
    const metadata = createMetadata({ token: auth.token });

    const data = await promisifyUnary(client, "RevokeToken", { id }, metadata);
    return NextResponse.json(data);
  } catch (err) {
    return routeError(err, "Failed to revoke token");
  }
}
