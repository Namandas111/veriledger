import { sha256Hex } from "./crypto";
import { getRawRecord, putRawRecord } from "./storage";

interface RateLimitBucket {
  count: number;
  resetAt: number;
}

export async function consumeRateLimit(
  namespace: string,
  identifier: string,
  limit: number,
  windowMs: number
): Promise<{ allowed: boolean; remaining: number; resetAt: number }> {
  const now = Date.now();
  const key = `ratelimits/${namespace}_${sha256Hex(identifier)}.enc`;
  const existing = await getRawRecord<RateLimitBucket>(key);

  if (!existing || existing.resetAt <= now) {
    const next: RateLimitBucket = { count: 1, resetAt: now + windowMs };
    await putRawRecord(key, next);
    return { allowed: true, remaining: Math.max(0, limit - 1), resetAt: next.resetAt };
  }

  if (existing.count >= limit) {
    return { allowed: false, remaining: 0, resetAt: existing.resetAt };
  }

  const updated: RateLimitBucket = {
    count: existing.count + 1,
    resetAt: existing.resetAt,
  };
  await putRawRecord(key, updated);
  return {
    allowed: true,
    remaining: Math.max(0, limit - updated.count),
    resetAt: updated.resetAt,
  };
}
