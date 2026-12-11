const safeMethods = new Set(["GET", "HEAD", "OPTIONS"]);

export function applicationOrigin() {
  const configured = process.env.APP_ORIGIN;
  if (!configured) {
    if (process.env.NODE_ENV !== "production") return "http://localhost:3000";
    throw new Error("APP_ORIGIN is required.");
  }

  const url = new URL(configured);
  const loopback = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
  if (
    url.origin !== configured ||
    (url.protocol !== "https:" && !(loopback && url.protocol === "http:"))
  ) {
    throw new Error("APP_ORIGIN must be a canonical HTTPS or loopback HTTP origin.");
  }

  return url.origin;
}

export function allowsApiRequest(method: string, origin: string | null) {
  return safeMethods.has(method) || origin === applicationOrigin();
}

export function contentSecurityPolicy(nonce: string, development: boolean) {
  return [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${development ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self'",
    development ? "connect-src 'self' ws:" : "connect-src 'self'",
    "media-src 'self' blob:",
    "frame-ancestors 'none'",
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'self'",
  ].join("; ");
}
