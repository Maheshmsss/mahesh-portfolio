// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const upstash = vi.hoisted(() => ({
  limit: vi.fn(),
  slidingWindow: vi.fn((_tokens: number, _window: string) => ({ tokens: _tokens, window: _window })),
  constructorSpy: vi.fn(),
  redisConstructorSpy: vi.fn(),
}));

vi.mock("@upstash/ratelimit", () => ({
  Ratelimit: class {
    static slidingWindow = upstash.slidingWindow;
    limit = upstash.limit;
    constructor(options: unknown) {
      upstash.constructorSpy(options);
    }
  },
}));

vi.mock("@upstash/redis", () => ({
  Redis: class {
    constructor(options: unknown) {
      upstash.redisConstructorSpy(options);
    }
  },
}));

import {
  checkRateLimit,
  getClientIp,
  hashIdentifier,
  RATE_LIMIT_BUCKETS,
  rateLimitHeaders,
  resetMemoryRateLimitsForTests,
} from "@/lib/api/rate-limit";

describe("in-memory sliding window fallback", () => {
  beforeEach(() => {
    resetMemoryRateLimitsForTests();
    upstash.limit.mockReset();
  });

  afterEach(() => {
    resetMemoryRateLimitsForTests();
  });

  it("allows contact submissions up to the configured limit, then blocks", async () => {
    const limit = RATE_LIMIT_BUCKETS.contact.limit;
    expect(limit).toBe(3);

    for (let attempt = 1; attempt <= limit; attempt += 1) {
      const result = await checkRateLimit("contact", "visitor-a");
      expect(result.success).toBe(true);
      expect(result.limit).toBe(limit);
      expect(result.remaining).toBe(limit - attempt);
    }

    const blocked = await checkRateLimit("contact", "visitor-a");
    expect(blocked.success).toBe(false);
    expect(blocked.remaining).toBe(0);
    expect(blocked.unavailable).toBeUndefined();
    expect(blocked.reset).toBeGreaterThan(Date.now() - 1000);

    // A different visitor keeps their own bucket.
    expect((await checkRateLimit("contact", "visitor-b")).success).toBe(true);
  });

  it("allows twenty chat messages per ten minutes", async () => {
    const limit = RATE_LIMIT_BUCKETS.chat.limit;
    expect(limit).toBe(20);
    expect(RATE_LIMIT_BUCKETS.chat.windowMs).toBe(10 * 60 * 1000);

    for (let attempt = 0; attempt < limit; attempt += 1) {
      expect((await checkRateLimit("chat", "visitor-a")).success).toBe(true);
    }
    expect((await checkRateLimit("chat", "visitor-a")).success).toBe(false);
  });

  it("does not call Upstash when credentials are absent", async () => {
    vi.stubEnv("UPSTASH_REDIS_REST_URL", "");
    vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", "");
    await checkRateLimit("chat", "visitor-a");
    expect(upstash.limit).not.toHaveBeenCalled();
  });
});

describe("Upstash-backed limiter", () => {
  beforeEach(() => {
    resetMemoryRateLimitsForTests();
    upstash.limit.mockReset();
    vi.stubEnv("UPSTASH_REDIS_REST_URL", "https://redis.example.upstash.io");
    vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", "test-token");
  });

  afterEach(() => {
    resetMemoryRateLimitsForTests();
  });

  it("returns the Upstash decision when the request succeeds", async () => {
    upstash.limit.mockResolvedValue({
      success: true,
      limit: 20,
      remaining: 19,
      reset: 1_800_000_000_000,
    });

    const result = await checkRateLimit("chat", "visitor-a");
    expect(result).toEqual({
      success: true,
      limit: 20,
      remaining: 19,
      reset: 1_800_000_000_000,
    });
    expect(upstash.limit).toHaveBeenCalledWith("visitor-a");
    expect(upstash.slidingWindow).toHaveBeenCalledWith(20, "600 s");
    expect(upstash.constructorSpy).toHaveBeenCalledWith(
      expect.objectContaining({ prefix: "portfolio:rl:chat", analytics: false }),
    );
  });

  it("fails closed and reports unavailability when Upstash throws", async () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    upstash.limit.mockRejectedValue(new Error("redis down"));

    const result = await checkRateLimit("contact", "visitor-a");
    expect(result.success).toBe(false);
    expect(result.unavailable).toBe(true);
    expect(result.limit).toBe(3);
    expect(errorSpy).toHaveBeenCalled();
  });
});

describe("rate-limit helpers", () => {
  it("builds standard rate-limit headers and Retry-After when blocked", () => {
    const now = Date.now();
    const allowed = rateLimitHeaders({
      success: true,
      limit: 20,
      remaining: 5,
      reset: now + 60_000,
    }) as Record<string, string>;
    expect(allowed["X-RateLimit-Limit"]).toBe("20");
    expect(allowed["X-RateLimit-Remaining"]).toBe("5");
    expect(allowed["Retry-After"]).toBeUndefined();

    const blocked = rateLimitHeaders({
      success: false,
      limit: 20,
      remaining: 0,
      reset: now + 45_000,
    }) as Record<string, string>;
    expect(Number(blocked["Retry-After"])).toBeGreaterThanOrEqual(1);
    expect(Number(blocked["Retry-After"])).toBeLessThanOrEqual(46);
  });

  it("hashes identifiers deterministically without storing the raw value", () => {
    const first = hashIdentifier("203.0.113.9");
    const second = hashIdentifier("203.0.113.9");
    expect(first).toBe(second);
    expect(first).toMatch(/^[0-9a-f]{32}$/);
    expect(first).not.toContain("203.0.113.9");
    expect(hashIdentifier("203.0.113.10")).not.toBe(first);
  });

  it("extracts a validated client IP from forwarding headers", () => {
    const forwarded = new Request("https://x.test/", {
      headers: { "x-forwarded-for": "203.0.113.5, 10.0.0.1" },
    });
    expect(getClientIp(forwarded)).toBe("203.0.113.5");

    const realIp = new Request("https://x.test/", {
      headers: { "x-real-ip": "198.51.100.7" },
    });
    expect(getClientIp(realIp)).toBe("198.51.100.7");

    const ipv6 = new Request("https://x.test/", {
      headers: { "x-real-ip": "2001:db8::1" },
    });
    expect(getClientIp(ipv6)).toBe("2001:db8::1");

    const invalid = new Request("https://x.test/", {
      headers: { "x-forwarded-for": "not an ip; drop table" },
    });
    expect(getClientIp(invalid)).toBe("unknown");

    expect(getClientIp(new Request("https://x.test/"))).toBe("unknown");
  });
});
