import { type NextRequest, NextResponse } from "next/server";
import { completeAdminLogin, getApiBase } from "@/lib/auth/backend";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));

    let loginRes: Response;
    try {
      loginRes = await fetch(`${getApiBase()}/v1/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          identifier: body.identifier || "",
          password: body.password || "",
        }),
        cache: "no-store",
      });
    } catch {
      return NextResponse.json(
        { error: "Authentication service is temporarily unavailable." },
        { status: 503 },
      );
    }

    const authData = await loginRes.json().catch(() => null);

    if (!loginRes.ok) {
      return NextResponse.json(
        { error: authData?.error || "Invalid credentials" },
        { status: loginRes.status || 401 },
      );
    }

    // Two-factor accounts get a challenge; no session cookie is set until the code is verified
    if (authData?.two_factor_required) {
      return NextResponse.json({
        status: "2fa_required",
        two_factor_required: true,
        temp_token: authData.temp_token,
      });
    }

    if (!authData?.token) {
      return NextResponse.json(
        { error: "Invalid credentials" },
        { status: 401 },
      );
    }

    return completeAdminLogin(authData.token, "Login successful");
  } catch (error: unknown) {
    console.error("HQ login failed:", error);
    return NextResponse.json(
      { error: "Authentication error occurred" },
      { status: 500 },
    );
  }
}
