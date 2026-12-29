import { isIP } from "node:net";

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

/**
 * Whether a request that changes something may have been sent by another site. SameSite
 * cookies do not cover this: the other apps on irvanma.eu.org count as the same site, so
 * the browser attaches HQ's cookies to requests they make. Browsers always send at least one of these
 * headers with a write, so a request with neither is refused.
 */
export function isForgedWrite(
  method: string,
  headers: Headers,
  ownOrigins: string[],
): boolean {
  if (SAFE_METHODS.has(method)) return false;
  const fetchSite = headers.get("sec-fetch-site");
  if (fetchSite) return fetchSite !== "same-origin";
  const origin = headers.get("origin");
  return !origin || !ownOrigins.includes(origin);
}

/**
 * The visitor's address as set by the hosting platform. Vercel overwrites these headers,
 * so a client cannot choose its own value there.
 */
export function clientAddress(headers: Headers): string {
  return (
    headers.get("x-vercel-forwarded-for")?.split(",")[0].trim() ||
    headers.get("x-real-ip")?.trim() ||
    headers.get("x-forwarded-for")?.split(",")[0].trim() ||
    "unknown"
  );
}

/**
 * Tells realm-api which visitor a server call is made for, so that its limits count
 * visitors and not this server. HQ's client credentials vouch for the address. Empty when
 * either is missing.
 */
export function visitorHeaders(
  headers: Headers,
  clientId: string,
  clientSecret: string | undefined,
): Record<string, string> {
  const address =
    headers.get("x-vercel-forwarded-for")?.trim() ||
    headers.get("x-real-ip")?.trim() ||
    "";
  // A zone index (fe80::1%eth0) only means something on one machine
  if (!clientSecret || !isIP(address) || address.includes("%")) return {};
  const credentials = Buffer.from(`${clientId}:${clientSecret}`);
  return {
    "x-realm-client-ip": address,
    "x-realm-client-auth": `Basic ${credentials.toString("base64")}`,
  };
}
