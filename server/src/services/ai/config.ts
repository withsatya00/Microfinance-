import { env } from '../../config/env.js'

export const aiConfig = {
  provider: env.AI_PROVIDER,
  geminiApiKey: env.GEMINI_API_KEY,
  geminiModel: env.GEMINI_MODEL,
  maxTokensPerRequest: env.AI_MAX_TOKENS_PER_REQUEST,
  dailyTokenBudgetPerUser: env.AI_DAILY_TOKEN_BUDGET_PER_USER,
  rateLimitPerMinute: env.AI_RATE_LIMIT_PER_MINUTE,
  timeoutMs: env.AI_TIMEOUT_MS,
  circuitBreakerThreshold: env.AI_CIRCUIT_BREAKER_THRESHOLD,
  circuitBreakerCooldownMs: env.AI_CIRCUIT_BREAKER_COOLDOWN_MS,
}

/** True only when an operator has explicitly opted into real Gemini calls. */
export function isLiveGeminiEnabled(): boolean {
  return aiConfig.provider === 'gemini' && Boolean(aiConfig.geminiApiKey)
}
