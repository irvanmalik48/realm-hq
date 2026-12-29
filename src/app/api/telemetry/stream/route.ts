import type { NextRequest } from "next/server";
import { requireAuth } from "@/lib/auth/server-auth";
import {
  createMetadata,
  getHealthClient,
  promisifyUnary,
} from "@/lib/grpc/client";
import { formatGrpcError } from "@/lib/grpc/errors";

const SNAPSHOT_INTERVAL_MS = 1000;
// Bound each connection; EventSource reconnects automatically.
const MAX_STREAM_LIFETIME_MS = 15 * 60 * 1000;

export async function GET(req: NextRequest) {
  const auth = requireAuth(req);
  if (auth.error) return auth.error;

  const client = getHealthClient();
  const metadata = createMetadata({ token: auth.token });

  const encoder = new TextEncoder();
  let stop: () => void = () => {};

  const stream = new ReadableStream({
    start(controller) {
      let isClosed = false;
      let timer: ReturnType<typeof setTimeout> | null = null;
      const lifetimeTimer = setTimeout(() => stop(), MAX_STREAM_LIFETIME_MS);

      const enqueue = (chunk: string) => {
        if (isClosed) return;
        try {
          controller.enqueue(encoder.encode(chunk));
        } catch {
          stop();
        }
      };

      stop = () => {
        if (isClosed) return;
        isClosed = true;
        if (timer) clearTimeout(timer);
        clearTimeout(lifetimeTimer);
        req.signal.removeEventListener("abort", stop);
        try {
          controller.close();
        } catch {}
      };

      // Chain timeouts instead of setInterval so a slow gRPC call never overlaps the next one.
      const tick = async () => {
        if (isClosed) return;
        try {
          const data = await promisifyUnary(
            client,
            "GetDetailedTelemetry",
            {},
            metadata,
          );
          enqueue(`data: ${JSON.stringify(data)}\n\n`);
        } catch (err: unknown) {
          const { message, status } = formatGrpcError(err);
          enqueue(
            `event: error\ndata: ${JSON.stringify({ error: message })}\n\n`,
          );
          // Asking again cannot help once the session or the permission is gone
          if (status === 401 || status === 403) stop();
        }
        if (!isClosed) timer = setTimeout(tick, SNAPSHOT_INTERVAL_MS);
      };

      // Register before the first await so an early disconnect is never missed.
      if (req.signal.aborted) {
        stop();
        return;
      }
      req.signal.addEventListener("abort", stop);
      void tick();
    },
    cancel() {
      stop();
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
