import { type NextRequest, NextResponse } from "next/server";
import {
  clearSessionCookie,
  revokeSession,
  SESSION_COOKIE,
} from "@/lib/auth/backend";

export async function POST(req: NextRequest) {
  const token = req.cookies.get(SESSION_COOKIE)?.value;
  if (token) {
    // Revoke server-side so a copied token stops working too
    await revokeSession(token);
  }

  const res = NextResponse.json({
    status: "success",
    message: "Logged out successfully",
  });
  clearSessionCookie(res);
  return res;
}
