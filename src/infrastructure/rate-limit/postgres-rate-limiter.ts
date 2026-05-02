import type {
  RateLimiter,
  RateLimitInput,
  RateLimitResult,
} from "@/application/ports/rate-limiter";
import type { PrismaClient } from "@/generated/prisma/client";
import { prisma as defaultPrisma } from "@/infrastructure/prisma/client";

export class PostgresRateLimiter implements RateLimiter {
  constructor(private readonly prisma: PrismaClient = defaultPrisma) {}

  async enforce(input: RateLimitInput): Promise<RateLimitResult> {
    const windowInterval = `${Math.ceil(input.windowMs / 1000)} seconds`;

    return this.prisma.$transaction(async (transaction) => {
      await transaction.$queryRawUnsafe(
        "SELECT pg_advisory_xact_lock(hashtext($1))",
        input.key,
      );

      await transaction.$executeRawUnsafe(
        "DELETE FROM rate_limit_hits WHERE hit_at <= now() - ($1::text::interval)",
        windowInterval,
      );

      const activeHits = await transaction.$queryRawUnsafe<
        Array<{ hit_at: Date }>
      >(
        "SELECT hit_at FROM rate_limit_hits WHERE rate_limit_key = $1 AND hit_at > now() - ($2::text::interval) ORDER BY hit_at ASC",
        input.key,
        windowInterval,
      );

      if (activeHits.length >= input.limit) {
        const oldestHit = activeHits[0]?.hit_at.getTime() ?? Date.now();

        return {
          allowed: false,
          retryAfterMs: Math.max(input.windowMs - (Date.now() - oldestHit), 0),
        };
      }

      await transaction.$executeRawUnsafe(
        "INSERT INTO rate_limit_hits (rate_limit_key) VALUES ($1)",
        input.key,
      );

      return {
        allowed: true,
        retryAfterMs: 0,
      };
    });
  }
}
