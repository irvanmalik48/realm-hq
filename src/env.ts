import { createEnv } from "@t3-oss/env-nextjs";
import { z } from "zod";

export const env = createEnv({
  server: {
    GRPC_API_URL: z.string().optional(),
    API_TOKEN: z.string().optional(),
    NODE_ENV: z
      .enum(["development", "test", "production"])
      .default("development"),
    SUPERADMIN_EMAILS: z.string().optional(),
    REVALIDATION_SECRET: z.string().optional(),
    // Single sign-on through realm-api (the issuer defaults to the API base URL)
    OIDC_ISSUER: z.string().optional(),
    HQ_CLIENT_ID: z.string().default("realm-hq"),
    HQ_CLIENT_SECRET: z.string().optional(),
    // 64 hex characters; encrypts the session cookie that holds the OIDC tokens
    SESSION_SECRET: z
      .string()
      .regex(/^[0-9a-f]{64}$/i, "must be 64 hex characters")
      .optional(),
  },
  client: {
    NEXT_PUBLIC_SITE_NAME: z.string().default("Realm HQ"),
    NEXT_PUBLIC_APP_URL: z.string().optional(),
    NEXT_PUBLIC_API_URL: z.string().optional(),
    NEXT_PUBLIC_CDN_URL: z.string().optional(),
    NEXT_PUBLIC_BLOG_URL: z.string().optional(),
  },
  experimental__runtimeEnv: {
    NEXT_PUBLIC_SITE_NAME: process.env.NEXT_PUBLIC_SITE_NAME,
    NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL,
    NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL,
    NEXT_PUBLIC_CDN_URL: process.env.NEXT_PUBLIC_CDN_URL,
    NEXT_PUBLIC_BLOG_URL: process.env.NEXT_PUBLIC_BLOG_URL,
  },
});
