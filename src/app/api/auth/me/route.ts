import { type NextRequest, NextResponse } from "next/server";
import { lookupSession } from "@/lib/auth/backend";
import { ACCESS_COOKIE } from "@/lib/auth/session";

// Returns the signed-in user and the CASL rules that decide what HQ shows them.
export async function GET(req: NextRequest) {
  const token = req.cookies.get(ACCESS_COOKIE)?.value;
  if (!token) {
    return NextResponse.json({ user: null, rules: [] }, { status: 401 });
  }

  const session = await lookupSession(token);
  if (session.status === "unavailable") {
    // A backend outage must not sign everyone out
    return NextResponse.json(
      { user: null, rules: [], error: "Authentication service unavailable" },
      { status: 503 },
    );
  }
  if (session.status === "unauthenticated") {
    return NextResponse.json({ user: null, rules: [] }, { status: 401 });
  }

  return NextResponse.json({
    status: "success",
    user: session.user,
    rules: session.rules,
  });
}
