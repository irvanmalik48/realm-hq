import { type NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { identifier, readJson, routeError } from "@/lib/api/backend";
import { requireAuth } from "@/lib/auth/server-auth";
import {
  createMetadata,
  getStorageClient,
  promisifyUnary,
} from "@/lib/grpc/client";

const WEEK_SECONDS = 7 * 24 * 60 * 60;
const presignRequest = z.object({
  id: identifier,
  expiry_seconds: z.int().min(60).max(WEEK_SECONDS).default(3600),
});

export async function POST(req: NextRequest) {
  try {
    const auth = requireAuth(req);
    if (auth.error) return auth.error;

    const body = await readJson(req, presignRequest);

    const client = getStorageClient();
    const metadata = createMetadata({ token: auth.token });

    const data = await promisifyUnary(
      client,
      "GeneratePresignedUrl",
      body,
      metadata,
    );

    return NextResponse.json(data);
  } catch (err) {
    return routeError(err, "Failed to create link");
  }
}
