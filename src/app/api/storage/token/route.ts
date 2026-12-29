import { type NextRequest, NextResponse } from "next/server";
import { getApiBase } from "@/lib/auth/backend";
import { requireAuth } from "@/lib/auth/server-auth";
import { currentVisitorHeaders } from "@/lib/security/visitor";

/**
 * Hands the browser a short-lived, upload-only token for direct uploads to the backend
 * (bypassing the serverless body limit). The HttpOnly session token itself never reaches JS.
 */
export async function POST(req: NextRequest) {
  const auth = requireAuth(req);
  if (auth.error) return auth.error;

  const apiBase = getApiBase();
  let res: Response;
  try {
    // The status is checked right after the error message is read
    // react-doctor-disable-next-line react-doctor/no-fetch-response-used-without-status-check
    res = await fetch(`${apiBase}/v1/auth/upload-token`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${auth.token}`,
        Accept: "application/json",
        ...(await currentVisitorHeaders()),
      },
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(15_000),
    });
  } catch {
    return NextResponse.json(
      { error: "Storage service is temporarily unavailable." },
      { status: 503 },
    );
  }

  const data = await res.json().catch(() => null);
  if (!res.ok || !data?.token) {
    return NextResponse.json(
      { error: data?.error || "Could not authorize upload" },
      { status: res.status || 500 },
    );
  }

  const publicBase = (process.env.NEXT_PUBLIC_API_URL || apiBase).replace(
    /\/+$/,
    "",
  );

  return NextResponse.json(
    {
      token: data.token,
      expiresIn: data.expires_in,
      uploadUrl: `${publicBase}/v1/storage/upload`,
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
