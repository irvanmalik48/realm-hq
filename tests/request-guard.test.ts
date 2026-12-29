import assert from "node:assert/strict";
import { test } from "node:test";
import {
  clientAddress,
  isForgedWrite,
} from "../src/lib/security/request-guard.ts";

const own = ["https://hq.irvanma.eu.org"];
const forged = (method: string, headers: Record<string, string>) =>
  isForgedWrite(method, new Headers(headers), own);

test("reads are never refused", () => {
  assert.equal(forged("GET", { "sec-fetch-site": "cross-site" }), false);
  assert.equal(forged("HEAD", {}), false);
});

test("writes must come from HQ itself", () => {
  assert.equal(forged("POST", { "sec-fetch-site": "same-origin" }), false);
  assert.equal(forged("POST", { "sec-fetch-site": "cross-site" }), true);
  assert.equal(
    forged("DELETE", { "sec-fetch-site": "same-site" }),
    true,
    "other apps on the same domain",
  );
});

test("falls back to Origin in browsers without Sec-Fetch-Site", () => {
  assert.equal(forged("POST", { origin: own[0] }), false);
  assert.equal(forged("POST", { origin: "https://bin.irvanma.eu.org" }), true);
  assert.equal(forged("POST", { origin: "null" }), true);
  assert.equal(forged("POST", {}), true);
});

test("Sec-Fetch-Site wins over a matching Origin", () => {
  assert.equal(
    forged("POST", { "sec-fetch-site": "same-site", origin: own[0] }),
    true,
  );
});

test("reads the visitor's address from the platform headers", () => {
  const address = (headers: Record<string, string>) =>
    clientAddress(new Headers(headers));
  assert.equal(
    address({ "x-real-ip": "1.1.1.1", "x-forwarded-for": "2.2.2.2" }),
    "1.1.1.1",
  );
  assert.equal(
    address({ "x-vercel-forwarded-for": "4.4.4.4", "x-real-ip": "1.1.1.1" }),
    "4.4.4.4",
  );
  assert.equal(address({ "x-forwarded-for": "2.2.2.2, 3.3.3.3" }), "2.2.2.2");
  assert.equal(address({}), "unknown");
});
