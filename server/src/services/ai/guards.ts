import { aiConfig } from './config.js'

/**
 * In-memory sliding-window rate limiter, keyed by session id. Deliberately
 * not persisted — a restart resetting everyone's window is an acceptable
 * demo tradeoff, and avoids adding a cache/queue dependency for this.
 */
const requestTimestamps = new Map<string, number[]>()

export function checkRateLimit(key: string): { allowed: boolean; retryAfterMs?: number } {
  const now = Date.now()
  const windowMs = 60_000
  const existing = (requestTimestamps.get(key) ?? []).filter((t) => now - t < windowMs)

  if (existing.length >= aiConfig.rateLimitPerMinute) {
    const oldest = existing[0]!
    requestTimestamps.set(key, existing)
    return { allowed: false, retryAfterMs: windowMs - (now - oldest) }
  }

  existing.push(now)
  requestTimestamps.set(key, existing)
  return { allowed: true }
}

/**
 * Simple consecutive-failure circuit breaker for the Gemini provider only —
 * local tools and the mock provider never trip it and are never affected by
 * it. Once it trips, every call falls back to a local/mock response for the
 * cooldown window rather than retrying a provider that's currently failing.
 */
let consecutiveFailures = 0
let openUntil = 0

export function isCircuitOpen(): boolean {
  return Date.now() < openUntil
}

export function recordProviderSuccess(): void {
  consecutiveFailures = 0
  openUntil = 0
}

export function recordProviderFailure(): void {
  consecutiveFailures += 1
  if (consecutiveFailures >= aiConfig.circuitBreakerThreshold) {
    openUntil = Date.now() + aiConfig.circuitBreakerCooldownMs
  }
}

export function getCircuitState() {
  return { consecutiveFailures, open: isCircuitOpen(), openUntil }
}

// Test-only reset so suites don't bleed circuit-breaker/rate-limit state
// into one another across files sharing the same process.
export function resetAiGuardsForTests(): void {
  requestTimestamps.clear()
  consecutiveFailures = 0
  openUntil = 0
}
