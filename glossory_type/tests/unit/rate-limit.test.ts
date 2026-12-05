import { describe, expect, it } from "vitest";
import {
  extractClientIp,
  SlidingWindowRateLimiter,
} from "@/lib/rate-limit";

describe("SlidingWindowRateLimiter", () => {
  it("allows requests up to limit and blocks subsequent attempts with retryAfterSec", () => {
    const limiter = new SlidingWindowRateLimiter();
    const t0 = 1_700_000_000_000;

    expect(limiter.check("k1", { limit: 3, windowMs: 60_000, nowMs: t0 })).toEqual({
      allowed: true,
      remaining: 2,
      retryAfterSec: 0,
    });
    expect(
      limiter.check("k1", { limit: 3, windowMs: 60_000, nowMs: t0 + 1000 })
    ).toEqual({
      allowed: true,
      remaining: 1,
      retryAfterSec: 0,
    });
    expect(
      limiter.check("k1", { limit: 3, windowMs: 60_000, nowMs: t0 + 2000 })
    ).toEqual({
      allowed: true,
      remaining: 0,
      retryAfterSec: 0,
    });

    const blocked = limiter.check("k1", {
      limit: 3,
      windowMs: 60_000,
      nowMs: t0 + 3000,
    });
    expect(blocked.allowed).toBe(false);
    expect(blocked.remaining).toBe(0);
    expect(blocked.retryAfterSec).toBe(57);
  });

  it("resets after the sliding window expires and isolates distinct keys", () => {
    const limiter = new SlidingWindowRateLimiter();
    const t0 = 1_700_000_000_000;

    limiter.check("ip-a", { limit: 1, windowMs: 10_000, nowMs: t0 });
    expect(
      limiter.check("ip-a", { limit: 1, windowMs: 10_000, nowMs: t0 + 100 }).allowed
    ).toBe(false);
    expect(
      limiter.check("ip-b", { limit: 1, windowMs: 10_000, nowMs: t0 + 100 }).allowed
    ).toBe(true);

    // After 10 seconds have elapsed, ip-a is allowed again
    expect(
      limiter.check("ip-a", { limit: 1, windowMs: 10_000, nowMs: t0 + 10_001 }).allowed
    ).toBe(true);
  });

  it("caps stored keys via pruning to bound memory", () => {
    const limiter = new SlidingWindowRateLimiter(3);
    const t0 = 1_700_000_000_000;

    for (let i = 0; i < 6; i += 1) {
      const res = limiter.check(`key-${i}`, {
        limit: 2,
        windowMs: 60_000,
        nowMs: t0 + i,
      });
      expect(res.allowed).toBe(true);
    }
  });
});

describe("extractClientIp", () => {
  it("prefers first hop of x-forwarded-for, then x-real-ip, then unknown", () => {
    const h1 = new Headers({ "x-forwarded-for": "103.1.2.3, 10.0.0.1" });
    expect(extractClientIp(h1)).toBe("103.1.2.3");

    const h2 = new Headers({ "x-real-ip": "192.168.1.10" });
    expect(extractClientIp(h2)).toBe("192.168.1.10");

    expect(extractClientIp(new Headers())).toBe("unknown");
  });
});
