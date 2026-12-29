import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV === "development";

function originOf(value: string | undefined, fallback: string): string {
  return value && URL.canParse(value) ? new URL(value).origin : fallback;
}

const apiOrigin = originOf(
  process.env.NEXT_PUBLIC_API_URL,
  isDev ? "http://localhost:8080" : "https://api.irvanma.eu.org",
);
const issuerOrigin = originOf(process.env.OIDC_ISSUER, apiOrigin);

// Next.js puts inline scripts into its prerendered pages, and a page built ahead of time
// cannot carry a per-request nonce, so script-src keeps 'unsafe-inline'. The other rules
// limit what an injected script could load or send elsewhere.
const contentSecurityPolicy = [
  "default-src 'self'",
  // React needs eval for its development error stacks only
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  // Avatars and post images come from any host
  `img-src 'self' blob: data: https: ${apiOrigin}`,
  "font-src 'self' data:",
  // Uploads go straight to realm-api
  `connect-src 'self' ${apiOrigin}`,
  // Signing out posts a form that realm-api then redirects
  `form-action 'self' ${issuerOrigin}`,
  "frame-src 'none'",
  "frame-ancestors 'none'",
  "object-src 'none'",
  "base-uri 'none'",
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: contentSecurityPolicy },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  { key: "Cross-Origin-Resource-Policy", value: "same-site" },
  { key: "X-Permitted-Cross-Domain-Policies", value: "none" },
  {
    key: "Permissions-Policy",
    value:
      "camera=(), microphone=(), geolocation=(), payment=(), usb=(), serial=(), bluetooth=(), browsing-topics=()",
  },
  {
    key: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains; preload",
  },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  cacheComponents: true,
  partialPrefetching: true,
  reactCompiler: true,
  outputFileTracingIncludes: {
    "/**": ["./src/proto/**/*"],
  },
  experimental: {
    webpackMemoryOptimizations: true,
    serverSourceMaps: false,
    turbopackRustReactCompiler: true,
  },
  productionBrowserSourceMaps: false,
  // HQ does not use next/image, so the public optimizer endpoint has nothing to serve
  images: { unoptimized: true },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: securityHeaders,
      },
      {
        // Uploaded files share HQ's origin here, so they never get to run anything. This
        // comes after the general policy because the last match wins.
        source: "/api/storage/file/:path*",
        headers: [
          {
            key: "Content-Security-Policy",
            value: "default-src 'none'; sandbox",
          },
        ],
      },
      {
        // Everything except stored files, which set their own caching
        source: "/api/:path((?!storage/file/).*)",
        headers: [{ key: "Cache-Control", value: "private, no-store" }],
      },
    ];
  },
};

export default nextConfig;
