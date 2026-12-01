import { NextResponse } from "next/server";
import { safeReturnTo } from "@/lib/auth/session";

// Sign-in now happens at Realm Accounts; old /login links forward there.
export function GET(request: Request) {
  const from = new URL(request.url).searchParams.get("from");
  return NextResponse.redirect(
    new URL(
      `/auth/sign-in?returnTo=${encodeURIComponent(safeReturnTo(from))}`,
      request.url,
    ),
  );
}
