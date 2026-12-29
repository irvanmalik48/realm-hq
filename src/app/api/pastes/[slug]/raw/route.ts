import { type NextRequest, NextResponse } from "next/server";
import { callApi, routeError } from "@/lib/api/backend";

const TEXT_HEADERS = {
  "Content-Type": "text/plain; charset=utf-8",
  "X-Content-Type-Options": "nosniff",
};

// Public on purpose: HQ's "Copy raw link" is meant to be shared
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ slug: string }> },
) {
  try {
    const { slug } = await params;
    const password = req.headers.get("x-paste-password");
    const res = await callApi(`/v1/pastes/${encodeURIComponent(slug)}/raw`, {
      headers: password ? { "X-Paste-Password": password } : undefined,
    });

    if (!res.ok) {
      await res.body?.cancel().catch(() => {});
      return new NextResponse("Paste not found or expired", {
        status: res.status,
        headers: TEXT_HEADERS,
      });
    }
    return new NextResponse(await res.text(), { headers: TEXT_HEADERS });
  } catch (err) {
    return routeError(err, "Failed to fetch raw paste");
  }
}
