import { createHash } from "node:crypto";
import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";
import { getUpstashSettings } from "@/lib/env";

interface BucketConfig {
  limit: number;
  windowMs: number;
  prefix: string;
}

export const RATE_LIMIT_BUCKETS = {
  chat: { limit: 20, windowMs: 10 * 60 * 1000, prefix: "portfolio:rl:chat" },
  contact: { limit: 3, windowMs: 10 * 60 * 1000, prefix: "portfolio:rl:contact" },
} as const satisfies Record<string, BucketConfig>;

export type RateLimitBucket = keyof typeof RATE_LIMIT_BUCKETS;

export interface RateLimitResult {
  success: boolean;
  limit: number;
  remaining: number;
  reset: number;
  unavailable?: boolean;
}

interface GlobalRateLimitState {
  memory?: Map<string, number[]>;
  limiters?: Map<string, Ratelimit>;
}

const globalState = globalThis as typeof globalThis & {
  __portfolioRateLimitState?: GlobalRateLimitState;
};

function state(): Required<GlobalRateLimitState> {
  if (!globalState.__portfolioRateLimitState) {
    globalState.__portfolioRateLimitState = {
      memory: new Map(),
      limiters: new Map(),
    };
  }
  return globalState.__portfolioRateLimitState as Required<GlobalRateLimitState>;
}

/** Test helper. Clears in-process counters and cached Upstash limiters. */
export function resetMemoryRateLimitsForTests(): void {
  globalState.__portfolioRateLimitState?.memory?.clear();
  globalState.__portfolioRateLimitState?.limiters?.clear();
}

function memoryLimit(
  bucket: RateLimitBucket,
  identifier: string,
  now = Date.now(),
): RateLimitResult {
  const config = RATE_LIMIT_BUCKETS[bucket];
  const memory = state().memory;
  const key = `${config.prefix}:${identifier}`;
  const recent = (memory.get(key) ?? []).filter(
    (timestamp) => now - timestamp < config.windowMs && timestamp <= now,
  );

  if (recent.length >= config.limit) {
    memory.set(key, recent);
    return {
      success: false,
      limit: config.limit,
      remaining: 0,
      reset: recent[0] + config.windowMs,
    };
  }

  recent.push(now);
  memory.set(key, recent);

  // Opportunistic cleanup so long-running dev servers do not grow unbounded.
  if (memory.size > 1000) {
    for (const [entryKey, timestamps] of memory) {
      if (timestamps.every((timestamp) => now - timestamp >= config.windowMs)) {
        memory.delete(entryKey);
      }
    }
  }

  return {
    success: true,
    limit: config.limit,
    remaining: Math.max(0, config.limit - recent.length),
    reset: recent[0] + config.windowMs,
  };
}

function getUpstashLimiter(bucket: RateLimitBucket): Ratelimit | null {
  const settings = getUpstashSettings();
  if (!settings) return null;

  const config = RATE_LIMIT_BUCKETS[bucket];
  const cacheKey = `${config.prefix}:${settings.url}`;
  const cached = state().limiters.get(cacheKey);
  if (cached) return cached;

  const limiter = new Ratelimit({
    redis: new Redis({ url: settings.url, token: settings.token }),
    limiter: Ratelimit.slidingWindow(
      config.limit,
      `${Math.round(config.windowMs / 1000)} s`,
    ),
    prefix: config.prefix,
    analytics: false,
  });
  state().limiters.set(cacheKey, limiter);
  return limiter;
}

/**
 * Applies a sliding-window limit. Upstash Redis is used whenever both REST
 * credentials are configured; otherwise a process-local limiter keeps local
 * development and tests functional. Upstash failures fail closed so a Redis
 * outage cannot silently remove abuse protection in production.
 */
export async function checkRateLimit(
  bucket: RateLimitBucket,
  identifier: string,
): Promise<RateLimitResult> {
  const safeIdentifier = identifier.trim().slice(0, 120) || "anonymous";
  const limiter = getUpstashLimiter(bucket);

  if (!limiter) {
    return memoryLimit(bucket, safeIdentifier);
  }

  try {
    const result = await limiter.limit(safeIdentifier);
    return {
      success: result.success,
      limit: result.limit,
      remaining: result.remaining,
      reset: result.reset,
    };
  } catch (error) {
    const config = RATE_LIMIT_BUCKETS[bucket];
    console.error(
      "[rate-limit] Upstash request failed:",
      error instanceof Error ? error.name : "unknown error",
    );
    return {
      success: false,
      limit: config.limit,
      remaining: 0,
      reset: Date.now() + 30_000,
      unavailable: true,
    };
  }
}

const IPV4_OR_IPV6 = /^[0-9a-fA-F:.]{2,64}$/;

export function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  const candidate =
    forwarded?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip")?.trim() ||
    "";
  return IPV4_OR_IPV6.test(candidate) ? candidate : "unknown";
}

/** Hashes an identifier so raw IP addresses are not stored in Redis keys. */
export function hashIdentifier(value: string): string {
  return createHash("sha256")
    .update(`mahesh-portfolio:${value}`)
    .digest("hex")
    .slice(0, 32);
}

export function rateLimitHeaders(result: RateLimitResult): HeadersInit {
  const headers: Record<string, string> = {
    "X-RateLimit-Limit": String(result.limit),
    "X-RateLimit-Remaining": String(result.remaining),
    "X-RateLimit-Reset": String(Math.ceil(result.reset / 1000)),
  };
  if (!result.success) {
    headers["Retry-After"] = String(
      Math.max(1, Math.ceil((result.reset - Date.now()) / 1000)),
    );
  }
  return headers;
}
