import { type NextRequest, NextResponse } from "next/server";
import { completeAdminLogin, getApiBase } from "@/lib/auth/backend";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const tempToken = body.temp_token || body.tempToken || "";
    const code = body.code || "";

    if (!tempToken || !code) {
      return NextResponse.json(
        { error: "Temporary token and 2FA code are required." },
        { status: 400 },
      );
    }

    let verifyRes: Response;
    try {
      verifyRes = await fetch(`${getApiBase()}/v1/auth/2fa/verify`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ temp_token: tempToken, code }),
        cache: "no-store",
      });
    } catch {
      return NextResponse.json(
        { error: "Authentication service is temporarily unavailable." },
        { status: 503 },
      );
    }

    const authData = await verifyRes.json().catch(() => null);

    if (!verifyRes.ok) {
      return NextResponse.json(
        {
          error:
            authData?.error ||
            "Invalid two-factor authentication code or recovery code.",
        },
        { status: verifyRes.status || 401 },
      );
    }

    if (!authData?.token) {
      return NextResponse.json(
        { error: "Authentication failed. Token missing." },
        { status: 401 },
      );
    }

    return completeAdminLogin(
      authData.token,
      "Two-factor authentication verified successfully",
    );
  } catch (err: unknown) {
    console.error("HQ 2FA verification failed:", err);
    return NextResponse.json(
      { error: "Verification error occurred" },
      { status: 500 },
    );
  }
}
