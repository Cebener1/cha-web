type Bucket = { count: number; resetAt: number };

const store = new Map<string, Bucket>();

/**
 * Lightweight in-memory rate limiter for public forms.
 * Good for a single Vercel region; swap for Upstash/Redis if you need global limits.
 */
export function rateLimit(key: string, limit = 5, windowMs = 10 * 60 * 1000) {
  const now = Date.now();
  const existing = store.get(key);
  if (!existing || existing.resetAt < now) {
    store.set(key, { count: 1, resetAt: now + windowMs });
    return { ok: true, remaining: limit - 1 };
  }
  existing.count += 1;
  if (existing.count > limit) {
    return { ok: false, remaining: 0 };
  }
  return { ok: true, remaining: limit - existing.count };
}

export function clientKey(request: Request, scope: string) {
  const forwarded = request.headers.get('x-forwarded-for') ?? '';
  const ip = forwarded.split(',')[0]?.trim() || request.headers.get('x-real-ip') || 'unknown';
  return `${scope}:${ip}`;
}
