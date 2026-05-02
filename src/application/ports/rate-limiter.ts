export type RateLimitInput = {
  key: string;
  limit: number;
  windowMs: number;
};

export type RateLimitResult = {
  allowed: boolean;
  retryAfterMs: number;
};

export interface RateLimiter {
  enforce(input: RateLimitInput): Promise<RateLimitResult>;
}
