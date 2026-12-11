import { createHash } from "node:crypto";
import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

import { AppError } from "@/lib/http";

interface RateLimitConfig {
  limit: number;
  windowMs: number;
  prefix: string;
}

let redis: Redis | undefined;
const limiters = new Map<string, Ratelimit>();

function getLimiter(config: RateLimitConfig) {
  const existing = limiters.get(config.prefix);
  if (existing) return existing;

  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) throw new AppError(503, "RATE_LIMIT_UNAVAILABLE", "Rate limiting is unavailable.");

  redis ??= new Redis({ url, token });
  const limiter = new Ratelimit({
    redis,
    prefix: `attendly:${config.prefix}`,
    limiter: Ratelimit.slidingWindow(config.limit, `${config.windowMs} ms`),
  });
  limiters.set(config.prefix, limiter);
  return limiter;
}

export async function enforceRateLimit(key: string, config: RateLimitConfig) {
  const identifier = createHash("sha256").update(key).digest("hex");
  const result = await getLimiter(config).limit(identifier);
  if (!result.success) throw new AppError(429, "RATE_LIMITED", "Too many requests. Try again later.");
}

export async function limitAuthAttempts(payload: unknown, action: "login" | "register") {
  await enforceRateLimit("all", { limit: 90, windowMs: 60_000, prefix: `auth:${action}:global` });
  const email = payload && typeof payload === "object" && "email" in payload && typeof payload.email === "string"
    ? payload.email.trim().toLowerCase()
    : "";
  await enforceRateLimit(email, {
    limit: action === "login" ? 8 : 3,
    windowMs: 60_000,
    prefix: `auth:${action}:account`,
  });
}
