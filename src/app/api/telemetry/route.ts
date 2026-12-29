import { type NextRequest, NextResponse } from "next/server";
import { routeError } from "@/lib/api/backend";
import { requireAuth } from "@/lib/auth/server-auth";
import {
  createMetadata,
  getHealthClient,
  promisifyUnary,
} from "@/lib/grpc/client";

export async function GET(req: NextRequest) {
  try {
    const auth = requireAuth(req);
    if (auth.error) return auth.error;

    const client = getHealthClient();
    const metadata = createMetadata({ token: auth.token });

    const data = await promisifyUnary(
      client,
      "GetDetailedTelemetry",
      {},
      metadata,
    );
    return NextResponse.json(data);
  } catch (err) {
    return routeError(err, "Failed to fetch telemetry");
  }
}
