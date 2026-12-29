import { status as grpcStatus } from "@grpc/grpc-js";

function grpcStatusToHttpStatus(code?: number): number {
  switch (code) {
    case grpcStatus.OK:
      return 200;
    case grpcStatus.INVALID_ARGUMENT:
    case grpcStatus.FAILED_PRECONDITION:
    case grpcStatus.OUT_OF_RANGE:
      return 400;
    case grpcStatus.UNAUTHENTICATED:
      return 401;
    case grpcStatus.PERMISSION_DENIED:
      return 403;
    case grpcStatus.NOT_FOUND:
      return 404;
    case grpcStatus.ALREADY_EXISTS:
    case grpcStatus.ABORTED:
      return 409;
    case grpcStatus.RESOURCE_EXHAUSTED:
      return 429;
    case grpcStatus.UNIMPLEMENTED:
      return 501;
    case grpcStatus.UNAVAILABLE:
      return 503;
    case grpcStatus.DEADLINE_EXCEEDED:
      return 504;
    default:
      return 500;
  }
}

interface GrpcErrorLike {
  metadata?: { get(key: string): unknown[] };
  code?: number;
  details?: string;
  message?: string;
}

export function formatGrpcError(err: unknown): {
  message: string;
  status: number;
  /** Seconds to wait, when realm-api refused the call for being over a limit. */
  retryAfter?: string;
} {
  const e = err as GrpcErrorLike | undefined;
  const httpStatus = grpcStatusToHttpStatus(e?.code);
  // Raw text of server-side failures can name internal addresses or queries
  if (httpStatus >= 500) console.error("realm-api call failed:", err);
  const message =
    httpStatus === 503
      ? "Service is unavailable right now. Try again in a moment."
      : httpStatus === 504
        ? "The service took too long to answer. Try again in a moment."
        : httpStatus >= 500
          ? "Internal server error"
          : e?.details || "Request failed";
  const [wait] =
    httpStatus === 429 ? (e?.metadata?.get("retry-after") ?? []) : [];
  const retryAfter =
    typeof wait === "string" && /^\d+$/.test(wait) ? wait : undefined;
  return { message, status: httpStatus, retryAfter };
}
