// In-memory per-IP rate limit (PRD 13 security). Demo-scale: one bucket per
// IP, 20 requests per minute. The server is stateless across restarts by design.
const WINDOW_MS = 60_000
const LIMIT = 20

const buckets = new Map<string, { count: number; resetAt: number }>()

export interface RateLimitResult {
  ok: boolean
  retryAfter: number
}

export function rateLimit(ip: string): RateLimitResult {
  const now = Date.now()
  const bucket = buckets.get(ip)
  if (!bucket || bucket.resetAt <= now) {
    buckets.set(ip, { count: 1, resetAt: now + WINDOW_MS })
    return { ok: true, retryAfter: 0 }
  }
  bucket.count += 1
  if (bucket.count > LIMIT) {
    return { ok: false, retryAfter: Math.ceil((bucket.resetAt - now) / 1000) }
  }
  return { ok: true, retryAfter: 0 }
}

/** First forwarded IP, or a shared bucket when no proxy headers exist. */
export function clientIp(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for')
  if (forwarded) {
    const first = forwarded.split(',')[0]?.trim()
    if (first) return first
  }
  return 'local'
}

/** Test hook: clear all buckets. */
export function __resetRateLimitForTests(): void {
  buckets.clear()
}
