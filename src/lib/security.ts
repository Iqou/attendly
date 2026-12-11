import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";

function signPayload(payload: string) {
  const signingKey = process.env.QR_TOKEN_SIGNING_KEY;
  if (!signingKey || Buffer.byteLength(signingKey) < 32) {
    throw new Error("QR_TOKEN_SIGNING_KEY must contain at least 32 bytes.");
  }
  return createHmac("sha256", signingKey).update(payload).digest("base64url");
}

export function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export function generateQrToken(ttlSeconds: number) {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + ttlSeconds * 1000).toISOString();
  const payload = Buffer.from(JSON.stringify({ token, expiresAt })).toString("base64url");
  const signedToken = `${payload}.${signPayload(payload)}`;
  return { token: signedToken, tokenHash: hashToken(signedToken), expiresAt };
}

export function verifySignedQrToken(value: string) {
  const [payload, signature, extra] = value.split(".");
  if (!payload || !signature || extra !== undefined) return null;

  const supplied = Buffer.from(signature);
  const expected = Buffer.from(signPayload(payload));
  if (supplied.length !== expected.length || !timingSafeEqual(supplied, expected)) return null;

  try {
    const parsed: unknown = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (!parsed || typeof parsed !== "object" || !("token" in parsed) || typeof parsed.token !== "string"
      || !("expiresAt" in parsed) || typeof parsed.expiresAt !== "string"
      || !Number.isFinite(Date.parse(parsed.expiresAt))) return null;
    return { token: parsed.token, expiresAt: parsed.expiresAt };
  } catch {
    return null;
  }
}
