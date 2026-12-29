import "server-only";

import { type NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getApiBase } from "@/lib/auth/backend";
import { formatGrpcError } from "@/lib/grpc/errors";
import { currentVisitorHeaders } from "@/lib/security/visitor";

const API_TIMEOUT_MS = 15_000;
const MAX_JSON_BYTES = 4 * 1024 * 1024;

/** A request HQ refuses itself, with a message that is safe to show. */
class RequestError extends Error {
  readonly status: number;

  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
  }
}

/** Any JSON object; realm-api validates its fields. */
export const jsonObject = z.record(z.string(), z.unknown());

/** An identifier or slug. */
export const identifier = z.string().trim().min(1).max(300);

async function readText(req: NextRequest, maxBytes: number): Promise<string> {
  const tooLarge = () => new RequestError("Request body is too large", 413);
  if (Number(req.headers.get("content-length")) > maxBytes) throw tooLarge();
  if (!req.body) return "";

  const decoder = new TextDecoder();
  let size = 0;
  let text = "";
  for await (const chunk of req.body as unknown as AsyncIterable<Uint8Array>) {
    size += chunk.byteLength;
    if (size > maxBytes) throw tooLarge();
    text += decoder.decode(chunk, { stream: true });
  }
  return text + decoder.decode();
}

/** Reads a JSON body of limited size and checks its shape. */
export async function readJson<T>(
  req: NextRequest,
  schema: z.ZodType<T>,
): Promise<T> {
  const contentType = req.headers.get("content-type") ?? "";
  if (!contentType.toLowerCase().startsWith("application/json")) {
    throw new RequestError("Expected a JSON body", 415);
  }

  const text = await readText(req, MAX_JSON_BYTES);
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    throw new RequestError("The request body is not valid JSON");
  }

  const result = schema.safeParse(value);
  if (!result.success) {
    const [issue] = result.error.issues;
    const field = issue.path.join(".");
    throw new RequestError(
      field ? `${field}: ${issue.message}` : issue.message,
    );
  }
  return result.data;
}

/** A required query parameter. */
export function requiredParam(params: URLSearchParams, name: string): string {
  const result = identifier.safeParse(params.get(name));
  if (!result.success) throw new RequestError(`${name} parameter is required`);
  return result.data;
}

/** An integer query parameter, kept within bounds. */
export function intParam(
  params: URLSearchParams,
  name: string,
  fallback: number,
  max: number,
): number {
  const value = Number.parseInt(params.get(name) ?? "", 10);
  return Number.isNaN(value) ? fallback : Math.min(Math.max(value, 0), max);
}

/** Copies the named query parameters that are set. */
export function pickParams(params: URLSearchParams, names: string[]): string {
  const picked = new URLSearchParams();
  for (const name of names) {
    const value = params.get(name);
    if (value) picked.set(name, value);
  }
  const query = picked.toString();
  return query && `?${query}`;
}

type ApiRequest = {
  token?: string;
  method?: string;
  body?: unknown;
  headers?: Record<string, string>;
};

/** Calls realm-api's REST interface with a deadline. */
export async function callApi(
  path: string,
  { token, method = "GET", body, headers }: ApiRequest = {},
): Promise<Response> {
  return fetch(`${getApiBase()}${path}`, {
    method,
    headers: {
      Accept: "application/json",
      ...(body !== undefined && { "Content-Type": "application/json" }),
      ...(token && { Authorization: `Bearer ${token}` }),
      ...headers,
      ...(await currentVisitorHeaders()),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(API_TIMEOUT_MS),
  });
}

function refusal(
  error: string,
  status: number,
  retryAfter?: string | null,
  code?: string,
) {
  return NextResponse.json(
    { error, code },
    {
      status,
      headers: retryAfter ? { "Retry-After": retryAfter } : undefined,
    },
  );
}

/** Passes realm-api's JSON answer on, reducing a refusal to its message. */
export async function relayJson(
  res: Response,
  fallback: string,
): Promise<NextResponse> {
  const data = await res.json().catch(() => null);
  if (res.ok) {
    return NextResponse.json(data ?? { success: true }, { status: res.status });
  }

  const message = data?.error || data?.message;
  const retryAfter = res.headers.get("retry-after");
  return refusal(
    typeof message === "string" ? message : fallback,
    res.status,
    retryAfter,
    // The one code pages act on: they offer to sign in again
    data?.code === "reauth_required" ? data.code : undefined,
  );
}

/** Turns anything a route throws into a response that reveals no internals. */
export function routeError(err: unknown, fallback: string): NextResponse {
  if (err instanceof RequestError) {
    return NextResponse.json({ error: err.message }, { status: err.status });
  }
  if (typeof (err as { code?: unknown } | null)?.code === "number") {
    const { message, status, retryAfter } = formatGrpcError(err);
    return refusal(message, status, retryAfter);
  }
  console.error(`${fallback}:`, err);
  const timedOut = err instanceof Error && err.name === "TimeoutError";
  return NextResponse.json(
    { error: fallback },
    { status: timedOut ? 504 : 502 },
  );
}
