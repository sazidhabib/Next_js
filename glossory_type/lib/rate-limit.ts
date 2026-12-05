import { TooManyRequestsError } from "./api-error";

export interface RateLimitCheckOptions {
  limit: number;
  windowMs: number;
  nowMs?: number;
}

export interface RateLimitCheckResult {
  allowed: boolean;
  remaining: number;
  retryAfterSec: number;
}

/**
 * In-memory sliding-window rate limiter sized for single-VPS deployments,
 * with periodic stale-entry pruning and a bounded key cap.
 */
export class SlidingWindowRateLimiter {
  private readonly buckets = new Map<string, number[]>();
  private opsCount = 0;

  constructor(private readonly maxKeys = 10000) {}

  check(key: string, options: RateLimitCheckOptions): RateLimitCheckResult {
    const nowMs = options.nowMs ?? Date.now();
    const cutoff = nowMs - options.windowMs;

    this.opsCount += 1;
    if (this.opsCount % 250 === 0 || this.buckets.size > this.maxKeys) {
      this.prune(cutoff);
    }

    const existing = this.buckets.get(key) ?? [];
    const active = existing.filter((ts) => ts > cutoff);

    if (active.length >= options.limit) {
      this.buckets.set(key, active);
      const oldestMs = active[0] ?? nowMs;
      const retryAfterSec = Math.max(
        1,
        Math.ceil((oldestMs + options.windowMs - nowMs) / 1000)
      );
      return {
        allowed: false,
        remaining: 0,
        retryAfterSec,
      };
    }

    active.push(nowMs);
    this.buckets.set(key, active);

    return {
      allowed: true,
      remaining: Math.max(0, options.limit - active.length),
      retryAfterSec: 0,
    };
  }

  private prune(cutoff: number): void {
    for (const [key, timestamps] of this.buckets.entries()) {
      const fresh = timestamps.filter((ts) => ts > cutoff);
      if (fresh.length === 0) {
        this.buckets.delete(key);
      } else {
        this.buckets.set(key, fresh);
      }
    }

    while (this.buckets.size > this.maxKeys) {
      const oldestKey = this.buckets.keys().next().value;
      if (oldestKey === undefined) break;
      this.buckets.delete(oldestKey);
    }
  }
}

const globalForRateLimit = globalThis as unknown as {
  __glossoryRateLimiter?: SlidingWindowRateLimiter;
};

export function getRateLimiter(): SlidingWindowRateLimiter {
  if (!globalForRateLimit.__glossoryRateLimiter) {
    globalForRateLimit.__glossoryRateLimiter = new SlidingWindowRateLimiter();
  }
  return globalForRateLimit.__glossoryRateLimiter;
}

export function extractClientIp(headerStore: Headers): string {
  const forwarded = headerStore.get("x-forwarded-for");
  const firstHop = forwarded?.split(",")[0]?.trim();
  if (firstHop) {
    return firstHop;
  }
  const realIp = headerStore.get("x-real-ip")?.trim();
  return realIp || "unknown";
}

export function assertCheckoutRateLimit(
  ip: string,
  normalizedPhone?: string
): void {
  const limiter = getRateLimiter();
  const ipResult = limiter.check(`checkout:ip:${ip}`, {
    limit: 10,
    windowMs: 15 * 60 * 1000,
  });
  if (!ipResult.allowed) {
    throw new TooManyRequestsError(
      "Too many checkout attempts from this network. Please wait before trying again.",
      ipResult.retryAfterSec
    );
  }

  if (normalizedPhone) {
    const phoneResult = limiter.check(`checkout:phone:${normalizedPhone}`, {
      limit: 5,
      windowMs: 30 * 60 * 1000,
    });
    if (!phoneResult.allowed) {
      throw new TooManyRequestsError(
        "Too many recent checkout attempts for this phone number. Please wait before trying again.",
        phoneResult.retryAfterSec
      );
    }
  }
}

export function assertLoginRateLimit(ip: string): void {
  const limiter = getRateLimiter();
  const result = limiter.check(`login:ip:${ip}`, {
    limit: 10,
    windowMs: 15 * 60 * 1000,
  });
  if (!result.allowed) {
    throw new TooManyRequestsError(
      "Too many sign-in attempts. Please wait and try again.",
      result.retryAfterSec
    );
  }
}

export function assertOrderTrackRateLimit(ip: string): void {
  const limiter = getRateLimiter();
  const result = limiter.check(`track:ip:${ip}`, {
    limit: 15,
    windowMs: 15 * 60 * 1000,
  });
  if (!result.allowed) {
    throw new TooManyRequestsError(
      "Too many order lookup requests. Please wait a moment and try again.",
      result.retryAfterSec
    );
  }
}
