import { Ratelimit } from '@upstash/ratelimit'
import { Redis } from '@upstash/redis'

interface InMemoryEntry {
  count: number
  resetAt: number
}

// One bounded store per key scope ("view", "contact", ...) so cheap keys can't evict checkout/contact limits
const MAX_KEYS_PER_SCOPE = 10_000
const inMemoryStores = new Map<string, Map<string, InMemoryEntry>>()

function inMemoryRateLimit(
  key: string,
  maxRequests: number,
  windowMs: number,
  cost: number
): { allowed: boolean; retryAfter: number } {
  const now = Date.now()
  const scope = key.split(':', 1)[0]
  let store = inMemoryStores.get(scope)
  if (!store) inMemoryStores.set(scope, (store = new Map()))
  const entry = store.get(key)

  if (!entry || now > entry.resetAt) {
    if (cost > maxRequests) return { allowed: false, retryAfter: Math.ceil(windowMs / 1000) }
    if (!entry && store.size >= MAX_KEYS_PER_SCOPE) {
      for (const [k, e] of store) if (now > e.resetAt) store.delete(k)
      // Still full of live entries: drop the oldest (Map keeps insertion order)
      for (const k of store.keys()) {
        if (store.size < MAX_KEYS_PER_SCOPE) break
        store.delete(k)
      }
    }
    store.delete(key)
    store.set(key, { count: cost, resetAt: now + windowMs })
    return { allowed: true, retryAfter: 0 }
  }

  if (entry.count + cost > maxRequests) {
    return { allowed: false, retryAfter: Math.ceil((entry.resetAt - now) / 1000) }
  }

  entry.count += cost
  return { allowed: true, retryAfter: 0 }
}

let redis: Redis | null = null
const redisLimiters = new Map<string, Ratelimit>()

function getRedis(): Redis | null {
  if (!process.env.UPSTASH_REDIS_REST_URL || !process.env.UPSTASH_REDIS_REST_TOKEN) {
    return null
  }
  if (!redis) {
    try {
      redis = new Redis({
        url: process.env.UPSTASH_REDIS_REST_URL,
        token: process.env.UPSTASH_REDIS_REST_TOKEN,
      })
    } catch {
      return null
    }
  }
  return redis
}

/** Shared (multi-instance) limiter for the scopes worth a Redis call, using the caller's own limit */
function getRedisLimiter(key: string, maxRequests: number, windowMs: number): Ratelimit | null {
  if (!/^(contact|checkout|auth|withdrawal):/.test(key)) return null
  const r = getRedis()
  if (!r) return null
  const id = `${maxRequests}:${windowMs}`
  let limiter = redisLimiters.get(id)
  if (!limiter) {
    limiter = new Ratelimit({
      redis: r,
      limiter: Ratelimit.slidingWindow(maxRequests, `${windowMs} ms`),
      prefix: `rl:${id}`,
    })
    redisLimiters.set(id, limiter)
  }
  return limiter
}

/** `cost` counts one call as several requests, e.g. the number of pieces a checkout holds */
export async function rateLimit(
  key: string,
  maxRequests: number,
  windowMs: number,
  cost = 1
): Promise<{ allowed: boolean; retryAfter: number }> {
  const limiter = getRedisLimiter(key, maxRequests, windowMs)

  if (!limiter) {
    return inMemoryRateLimit(key, maxRequests, windowMs, cost)
  }

  try {
    const { success, reset } = await limiter.limit(key, { rate: cost })
    const retryAfter = success ? 0 : Math.ceil((reset - Date.now()) / 1000)
    return { allowed: success, retryAfter }
  } catch {
    return inMemoryRateLimit(key, maxRequests, windowMs, cost)
  }
}

/**
 * Assumes the app is reached only through Railway's edge, which sets X-Real-IP to the client address
 * (docs.railway.com/networking/public-networking/specs-and-limits). X-Forwarded-For and Vercel headers are
 * client-controlled there and must not be trusted. Behind another proxy/CDN, read that proxy's header instead.
 */
export function getClientIp(request: Request): string {
  return request.headers.get('x-real-ip')?.trim() || 'unknown'
}
