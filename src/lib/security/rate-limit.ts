export type RateLimit = {
  /** Requests allowed at once. */
  burst: number;
  /** Requests regained per minute. */
  perMinute: number;
};

type Bucket = { tokens: number; updatedAt: number };

const MAX_BUCKETS = 10_000;

/**
 * Token buckets kept in this server instance's memory. Each instance counts on its own, so
 * this slows floods down before they reach realm-api; realm-api's own limits stay the
 * authority.
 */
export function createRateLimiter(maxBuckets = MAX_BUCKETS) {
  const buckets = new Map<string, Bucket>();

  /** Takes one request from the bucket. Returns 0 if allowed, else seconds to wait. */
  return function take(key: string, limit: RateLimit, now = Date.now()) {
    const perMs = limit.perMinute / 60_000;
    const previous = buckets.get(key);
    const tokens = previous
      ? Math.min(
          limit.burst,
          previous.tokens + Math.max(0, now - previous.updatedAt) * perMs,
        )
      : limit.burst;
    const allowed = tokens >= 1;

    // Reinserting keeps the map ordered by last use, so the oldest bucket goes first
    buckets.delete(key);
    if (buckets.size >= maxBuckets) {
      const oldest = buckets.keys().next().value;
      if (oldest !== undefined) buckets.delete(oldest);
    }
    buckets.set(key, { tokens: allowed ? tokens - 1 : tokens, updatedAt: now });

    return allowed ? 0 : Math.max(1, Math.ceil((1 - tokens) / perMs / 1000));
  };
}

const SIGN_IN = { name: "sign-in", burst: 20, perMinute: 20 };
const TWO_FACTOR = { name: "2fa", burst: 10, perMinute: 10 };
const GRANT = { name: "grant", burst: 30, perMinute: 30 };
const STREAM = { name: "stream", burst: 10, perMinute: 20 };
// Bulk actions send one request per selected row, up to 200 at once
const WRITE = { name: "write", burst: 300, perMinute: 300 };
const READ = { name: "read", burst: 300, perMinute: 600 };

/** The limit for a request, or null for pages, which hold no data of their own. */
export function rateLimitFor(
  method: string,
  pathname: string,
): (RateLimit & { name: string }) | null {
  if (pathname.startsWith("/auth/")) return SIGN_IN;
  if (!pathname.startsWith("/api/")) return null;
  if (pathname.startsWith("/api/auth/2fa/")) return TWO_FACTOR;
  if (pathname === "/api/telemetry/stream") return STREAM;
  if (method === "GET" || method === "HEAD") return READ;
  // Creating tokens and granting admin rights
  if (
    (method === "POST" || method === "PATCH") &&
    (pathname === "/api/tokens" || pathname === "/api/admins")
  ) {
    return GRANT;
  }
  return WRITE;
}
