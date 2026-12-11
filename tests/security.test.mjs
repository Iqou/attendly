import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import test from "node:test";

import { allowsApiRequest, applicationOrigin, contentSecurityPolicy } from "../src/lib/request-policy.ts";

test("mutations require the configured browser origin", () => {
  process.env.APP_ORIGIN = "https://attendance.example.com";
  assert.equal(allowsApiRequest("POST", "https://attendance.example.com"), true);
  assert.equal(allowsApiRequest("POST", "https://other.example.com"), false);
  assert.equal(allowsApiRequest("POST", null), false);
  assert.equal(allowsApiRequest("GET", null), true);
  process.env.APP_ORIGIN = "http://localhost:3000";
  assert.equal(applicationOrigin(), "http://localhost:3000");
  process.env.APP_ORIGIN = "https://attendance.example.com/extra";
  assert.throws(applicationOrigin);
  delete process.env.APP_ORIGIN;
});

test("production CSP limits scripts to the per-request nonce", () => {
  const nonce = randomBytes(16).toString("base64");
  const scriptDirective = contentSecurityPolicy(nonce, false).split("; ").find((value) => value.startsWith("script-src"));
  assert(scriptDirective.includes("'nonce-" + nonce + "'"));
  assert(!scriptDirective.includes("'unsafe-inline'"));
  assert(!scriptDirective.includes("'unsafe-eval'"));
  assert(contentSecurityPolicy(nonce, false).includes("frame-ancestors 'none'"));
});

test("QR signing and validation agree on a new token", async () => {
  process.env.QR_TOKEN_SIGNING_KEY = randomBytes(32).toString("hex");
  const { generateQrToken, hashToken, verifySignedQrToken } = await import("../src/lib/security.ts");
  const qr = generateQrToken(45);
  assert.equal(verifySignedQrToken(qr.token)?.expiresAt, qr.expiresAt);
  assert.equal(hashToken(qr.token), qr.tokenHash);
  assert.notEqual(generateQrToken(45).tokenHash, qr.tokenHash);
});
