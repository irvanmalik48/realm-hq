import assert from "node:assert/strict";
import { test } from "node:test";
import {
  createRateLimiter,
  rateLimitFor,
} from "../src/lib/security/rate-limit.ts";

const limit = { burst: 3, perMinute: 60 };

test("allows a burst, then asks callers to wait", () => {
  const take = createRateLimiter();
  assert.deepEqual(
    [0, 0, 0, 0].map(() => take("a", limit, 1000)),
    [0, 0, 0, 1],
  );
});

test("refills over time and never above the burst", () => {
  const take = createRateLimiter();
  for (let i = 0; i < 3; i++) take("a", limit, 0);
  assert.equal(take("a", limit, 1000), 0);
  assert.equal(take("a", limit, 1000), 1);
  const later = 3_600_000;
  assert.deepEqual(
    [0, 0, 0, 0].map(() => take("a", limit, later)),
    [0, 0, 0, 1],
  );
});

test("counts callers separately and forgets the least recently seen", () => {
  const take = createRateLimiter(2);
  for (let i = 0; i < 3; i++) take("a", limit, 0);
  assert.equal(take("b", limit, 0), 0);
  assert.equal(take("a", limit, 0), 1);
  take("c", limit, 0);
  assert.equal(take("a", limit, 0), 1, "a was used after b, so b was dropped");
});

test("picks the limit by route", () => {
  const name = (method: string, path: string) =>
    rateLimitFor(method, path)?.name ?? null;
  assert.equal(name("GET", "/auth/sign-in"), "sign-in");
  assert.equal(name("POST", "/api/auth/2fa/enable"), "2fa");
  assert.equal(name("POST", "/api/tokens"), "grant");
  assert.equal(name("PATCH", "/api/admins"), "grant");
  assert.equal(name("DELETE", "/api/tokens"), "write");
  assert.equal(name("GET", "/api/tokens"), "read");
  assert.equal(name("GET", "/api/telemetry/stream"), "stream");
  assert.equal(name("GET", "/posts"), null);
});

test("a full page of bulk actions fits in the write limit", () => {
  const take = createRateLimiter();
  const write = rateLimitFor("DELETE", "/api/comments");
  assert.ok(write);
  for (let i = 0; i < 200; i++) assert.equal(take("u", write, 0), 0);
});
