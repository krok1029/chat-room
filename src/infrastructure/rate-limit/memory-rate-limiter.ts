import type {
  RateLimiter,
  RateLimitInput,
  RateLimitResult,
} from "@/application/ports/rate-limiter";

type RateLimitWindow = {
  hits: number[];
};

export class MemoryRateLimiter implements RateLimiter {
  private readonly windows = new Map<string, RateLimitWindow>();

  async enforce(input: RateLimitInput): Promise<RateLimitResult> {
    const now = Date.now();
    const windowStart = now - input.windowMs;
    const existingWindow = this.windows.get(input.key);
    const hits = existingWindow?.hits.filter((hit) => hit > windowStart) ?? [];

    if (hits.length >= input.limit) {
      const retryAfterMs = Math.max(input.windowMs - (now - hits[0]!), 0);

      this.windows.set(input.key, { hits });

      return {
        allowed: false,
        retryAfterMs,
      };
    }

    hits.push(now);
    this.windows.set(input.key, { hits });
    this.cleanupExpiredWindows(windowStart);

    return {
      allowed: true,
      retryAfterMs: 0,
    };
  }

  private cleanupExpiredWindows(windowStart: number) {
    for (const [key, window] of this.windows.entries()) {
      const activeHits = window.hits.filter((hit) => hit > windowStart);

      if (activeHits.length === 0) {
        this.windows.delete(key);
        continue;
      }

      if (activeHits.length !== window.hits.length) {
        this.windows.set(key, { hits: activeHits });
      }
    }
  }
}
