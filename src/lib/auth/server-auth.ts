import { type NextRequest, NextResponse } from "next/server";
import { ACCESS_COOKIE } from "@/lib/auth/session";

export type AuthResult =
  { token: string; error?: never } | { token?: never; error: NextResponse };

export function requireAuth(req: NextRequest): AuthResult {
  const token = req.cookies.get(ACCESS_COOKIE)?.value;
  if (!token) {
    return {
      error: NextResponse.json(
        { error: "Unauthorized: authentication required" },
        { status: 401 },
      ),
    };
  }
  return { token };
}
