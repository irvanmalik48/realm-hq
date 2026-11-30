import { type NextRequest, NextResponse } from "next/server";
import {
  clearSessionCookie,
  lookupSession,
  SESSION_COOKIE,
} from "@/lib/auth/backend";

export async function GET(req: NextRequest) {
  const token = req.cookies.get(SESSION_COOKIE)?.value;
  if (!token) {
    return NextResponse.json({ user: null, admin: null });
  }

  const session = await lookupSession(token);

  if (session.status === "unavailable") {
    // Keep the cookie: a backend outage must not sign everyone out
    return NextResponse.json(
      { user: null, admin: null, error: "Authentication service unavailable" },
      { status: 503 },
    );
  }

  if (session.status === "unauthenticated" || !session.admin) {
    const res = NextResponse.json({ user: null, admin: null });
    clearSessionCookie(res);
    return res;
  }

  return NextResponse.json({
    status: "success",
    user: session.user,
    admin: session.admin,
  });
}
