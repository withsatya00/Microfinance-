import 'dotenv/config'
import { z } from 'zod'

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000),
  DATABASE_URL: z.string().min(1, 'DATABASE_URL is required'),
  CORS_ORIGIN: z.string().min(1).default('http://localhost:5173'),
  RATE_LIMIT_WINDOW_MS: z.coerce.number().int().positive().default(900_000),
  RATE_LIMIT_MAX: z.coerce.number().int().positive().default(300),
  LOG_LEVEL: z.string().default('info'),

  // Phase 10 — AI gateway. Gemini is OFF by default (AI_PROVIDER=mock) — no
  // paid API call is ever made unless an operator explicitly sets this to
  // "gemini" AND supplies a key. The gateway always tries deterministic
  // local tools/intents first regardless of provider.
  AI_PROVIDER: z.enum(['mock', 'gemini']).default('mock'),
  GEMINI_API_KEY: z.string().optional(),
  GEMINI_MODEL: z.string().default('gemini-1.5-flash'),
  AI_MAX_TOKENS_PER_REQUEST: z.coerce.number().int().positive().default(1024),
  AI_DAILY_TOKEN_BUDGET_PER_USER: z.coerce.number().int().positive().default(20_000),
  AI_RATE_LIMIT_PER_MINUTE: z.coerce.number().int().positive().default(10),
  AI_TIMEOUT_MS: z.coerce.number().int().positive().default(8_000),
  AI_CIRCUIT_BREAKER_THRESHOLD: z.coerce.number().int().positive().default(3),
  AI_CIRCUIT_BREAKER_COOLDOWN_MS: z.coerce.number().int().positive().default(60_000),

  // Phase 10 — automation scheduler. Only ever started from server.ts (never
  // when tests import createApp() directly), and additionally gated by this
  // flag so it can be switched off entirely without a code change.
  // z.coerce.boolean() would treat the literal string "false" as truthy, so
  // this is matched explicitly against "false"/"0" instead.
  AUTOMATION_ENABLED: z
    .string()
    .optional()
    .transform((v) => v === undefined || !['false', '0'].includes(v.toLowerCase())),
  AUTOMATION_INTERVAL_MS: z.coerce.number().int().positive().default(300_000),

  // Phase 11 — communication gateway. All external providers are OFF by
  // default ("mock" mode) — no real WhatsApp/SMS/email send is ever made
  // unless an operator explicitly sets the relevant channel to "live" AND
  // supplies credentials. Even then, this demo's provider adapters refuse
  // to run live without credentials rather than silently pretending to send.
  COMMS_WHATSAPP_MODE: z.enum(['mock', 'live']).default('mock'),
  COMMS_SMS_MODE: z.enum(['mock', 'live']).default('mock'),
  COMMS_EMAIL_MODE: z.enum(['mock', 'live']).default('mock'),
  WHATSAPP_ACCESS_TOKEN: z.string().optional(),
  WHATSAPP_PHONE_NUMBER_ID: z.string().optional(),
  WHATSAPP_WEBHOOK_SECRET: z.string().default('demo-whatsapp-webhook-secret'),
  SMS_WEBHOOK_SECRET: z.string().default('demo-sms-webhook-secret'),
  TWILIO_ACCOUNT_SID: z.string().optional(),
  TWILIO_AUTH_TOKEN: z.string().optional(),
  SMTP_HOST: z.string().optional(),
  SMTP_USER: z.string().optional(),
  SMTP_PASSWORD: z.string().optional(),

  // Outbox dispatcher — only ever started from server.ts, same discipline as
  // the automation scheduler above.
  OUTBOX_ENABLED: z
    .string()
    .optional()
    .transform((v) => v === undefined || !['false', '0'].includes(v.toLowerCase())),
  OUTBOX_INTERVAL_MS: z.coerce.number().int().positive().default(15_000),
  OUTBOX_CLAIM_STALE_MS: z.coerce.number().int().positive().default(120_000),
  OUTBOX_RETRY_BACKOFF_MS: z.coerce.number().int().positive().default(60_000),
  // Per-channel ceiling on messages actually dispatched per dispatcher tick —
  // a simple, configurable "sending limit" so a runaway event storm can't
  // flood a provider (mock or otherwise).
  OUTBOX_MAX_PER_TICK_PER_CHANNEL: z.coerce.number().int().positive().default(50),
})

const parsed = envSchema.safeParse(process.env)

if (!parsed.success) {
  console.error('Invalid environment configuration:')
  console.error(parsed.error.flatten().fieldErrors)
  throw new Error('Environment validation failed. Check your .env file against .env.example.')
}

export const env = parsed.data
