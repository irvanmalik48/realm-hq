import { type NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  identifier,
  readJson,
  requiredParam,
  routeError,
} from "@/lib/api/backend";
import { requireAuth } from "@/lib/auth/server-auth";
import {
  createMetadata,
  getAdminClient,
  promisifyUnary,
} from "@/lib/grpc/client";

const permissions = z.array(z.string().min(1).max(100)).max(100);
const newAdmin = z.object({
  email: z.string().trim().min(1).max(320),
  permissions: permissions.default([]),
});
// The list replaces the old one, so leaving it out must not clear every permission
const adminChanges = z.object({ admin_id: identifier, permissions });

export async function GET(req: NextRequest) {
  try {
    const auth = requireAuth(req);
    if (auth.error) return auth.error;

    const client = getAdminClient();
    const metadata = createMetadata({ token: auth.token });

    const data = await promisifyUnary(client, "ListAdmins", {}, metadata);
    return NextResponse.json(data);
  } catch (err) {
    return routeError(err, "Failed to fetch admins");
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = requireAuth(req);
    if (auth.error) return auth.error;

    const body = await readJson(req, newAdmin);

    const client = getAdminClient();
    const metadata = createMetadata({ token: auth.token });

    const data = await promisifyUnary(client, "AddAdmin", body, metadata);

    return NextResponse.json(data);
  } catch (err) {
    return routeError(err, "Failed to add admin");
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const auth = requireAuth(req);
    if (auth.error) return auth.error;

    const body = await readJson(req, adminChanges);

    const client = getAdminClient();
    const metadata = createMetadata({ token: auth.token });

    const data = await promisifyUnary(
      client,
      "UpdateAdminPermissions",
      body,
      metadata,
    );

    return NextResponse.json(data);
  } catch (err) {
    return routeError(err, "Failed to update admin");
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const auth = requireAuth(req);
    if (auth.error) return auth.error;

    const adminId = requiredParam(req.nextUrl.searchParams, "admin_id");

    const client = getAdminClient();
    const metadata = createMetadata({ token: auth.token });

    const data = await promisifyUnary(
      client,
      "RemoveAdmin",
      { admin_id: adminId },
      metadata,
    );

    return NextResponse.json(data);
  } catch (err) {
    return routeError(err, "Failed to remove admin");
  }
}
