type RateLimitWindow = {
  hits: number[];
};

type RateLimitResult = {
  allowed: boolean;
  retryAfterMs: number;
};

const windows = new Map<string, RateLimitWindow>();

export function enforceRateLimit(input: {
  key: string;
  limit: number;
  windowMs: number;
}): RateLimitResult {
  const now = Date.now();
  const windowStart = now - input.windowMs;
  const existingWindow = windows.get(input.key);
  const hits = existingWindow?.hits.filter((hit) => hit > windowStart) ?? [];

  if (hits.length >= input.limit) {
    const retryAfterMs = Math.max(input.windowMs - (now - hits[0]!), 0);

    windows.set(input.key, { hits });

    return {
      allowed: false,
      retryAfterMs,
    };
  }

  hits.push(now);
  windows.set(input.key, { hits });
  cleanupExpiredWindows(windowStart);

  return {
    allowed: true,
    retryAfterMs: 0,
  };
}

function cleanupExpiredWindows(windowStart: number) {
  for (const [key, window] of windows.entries()) {
    const activeHits = window.hits.filter((hit) => hit > windowStart);

    if (activeHits.length === 0) {
      windows.delete(key);
      continue;
    }

    if (activeHits.length !== window.hits.length) {
      windows.set(key, { hits: activeHits });
    }
  }
}
