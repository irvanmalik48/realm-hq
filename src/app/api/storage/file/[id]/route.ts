import { type NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { callApi, pickParams, routeError } from "@/lib/api/backend";

const FORWARDED_HEADERS = [
  "content-type",
  "content-disposition",
  "cache-control",
  "etag",
  "x-blurhash",
  "x-image-width",
  "x-image-height",
];

// Images stay viewable; everything else can only be saved. SVG is left out because it can
// carry scripts.
const INLINE_TYPES = /^image\/(?:avif|bmp|gif|jpeg|png|webp|x-icon)\b/;

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    // A bare UUID, so the id cannot lead to another realm-api path
    const id = z.guid().safeParse((await params).id);
    if (!id.success) {
      return NextResponse.json({ error: "File not found" }, { status: 404 });
    }

    const query = pickParams(req.nextUrl.searchParams, ["format", "download"]);
    const headers: Record<string, string> = {};
    for (const name of ["if-none-match", "accept"]) {
      const value = req.headers.get(name);
      if (value) headers[name === "accept" ? "Accept" : name] = value;
    }
    const res = await callApi(`/v1/storage/${id.data}${query}`, { headers });

    if (res.status === 304) return new NextResponse(null, { status: 304 });
    if (!res.ok) {
      await res.body?.cancel().catch(() => {});
      return NextResponse.json(
        { error: "File not found" },
        { status: res.status },
      );
    }

    const responseHeaders = new Headers({
      "X-Content-Type-Options": "nosniff",
    });
    for (const name of FORWARDED_HEADERS) {
      const value = res.headers.get(name);
      if (value) responseHeaders.set(name, value);
    }
    if (!INLINE_TYPES.test(res.headers.get("content-type") ?? "")) {
      responseHeaders.set("Content-Type", "application/octet-stream");
      const disposition = res.headers.get("content-disposition") ?? "";
      if (!disposition.toLowerCase().startsWith("attachment")) {
        responseHeaders.set("Content-Disposition", "attachment");
      }
    }

    return new NextResponse(res.body, { headers: responseHeaders });
  } catch (err) {
    return routeError(err, "Failed to fetch storage file");
  }
}
