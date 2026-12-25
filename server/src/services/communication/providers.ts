import { env } from '../../config/env.js'
import { logger } from '../../config/logger.js'

export type Channel = 'whatsapp' | 'sms' | 'email'

export interface SendResult {
  outcome: 'sent' | 'failed' | 'ambiguous'
  providerMessageId?: string
  providerName: string
  error?: string
}

export interface SendRequest {
  idempotencyKey: string
  channel: Channel
  recipientAddress: string // masked display value, not the raw identifier
  subject?: string | null
  body: string
}

/**
 * Mock provider's own idempotency cache: calling send() twice with the same
 * idempotencyKey (e.g. a safety retry after an ambiguous/timeout outcome)
 * returns the ORIGINAL result instead of sending a second time. This models
 * what a real provider's idempotency-key support does, and is what makes
 * "handle ambiguous provider outcomes safely" actually safe to retry.
 */
const mockSendLog = new Map<string, SendResult>()

function mockSend(req: SendRequest): SendResult {
  const cached = mockSendLog.get(req.idempotencyKey)
  if (cached) return cached

  // Deterministic, demo-safe simulation: a small fraction of sends come back
  // "ambiguous" (as if the HTTP call itself timed out) so the outbox's
  // retry/backoff path is exercised without ever double-sending for real.
  const hash = [...req.idempotencyKey].reduce((acc, ch) => (acc * 31 + ch.charCodeAt(0)) % 997, 0)
  let result: SendResult
  if (hash % 97 === 0) {
    result = { outcome: 'ambiguous', providerName: 'mock', error: 'simulated timeout — delivery status unknown' }
  } else {
    result = {
      outcome: 'sent',
      providerName: 'mock',
      providerMessageId: `mock_${req.channel}_${req.idempotencyKey.slice(0, 12)}`,
    }
  }
  mockSendLog.set(req.idempotencyKey, result)
  logger.info({ channel: req.channel, to: req.recipientAddress, provider: 'mock' }, 'Mock communication send')
  return result
}

/** Real adapters are intentionally inert in this demo — never called unless an operator sets *_MODE=live AND supplies credentials, and even then they refuse without credentials rather than pretending to succeed. */
function sendViaWhatsAppCloudApi(_req: SendRequest): SendResult {
  if (!env.WHATSAPP_ACCESS_TOKEN || !env.WHATSAPP_PHONE_NUMBER_ID) {
    throw new Error('WhatsApp Cloud API is set to live mode but no credentials are configured.')
  }
  throw new Error('Live WhatsApp sending is not wired up in this demo environment.')
}

function sendViaTwilioSms(_req: SendRequest): SendResult {
  if (!env.TWILIO_ACCOUNT_SID || !env.TWILIO_AUTH_TOKEN) {
    throw new Error('SMS provider is set to live mode but no Twilio credentials are configured.')
  }
  throw new Error('Live SMS sending is not wired up in this demo environment.')
}

function sendViaSmtpEmail(_req: SendRequest): SendResult {
  if (!env.SMTP_HOST || !env.SMTP_USER) {
    throw new Error('Email provider is set to live mode but no SMTP credentials are configured.')
  }
  throw new Error('Live email sending is not wired up in this demo environment.')
}

function channelMode(channel: Channel): 'mock' | 'live' {
  if (channel === 'whatsapp') return env.COMMS_WHATSAPP_MODE
  if (channel === 'sms') return env.COMMS_SMS_MODE
  return env.COMMS_EMAIL_MODE
}

export function providerNameFor(channel: Channel): string {
  if (channelMode(channel) === 'mock') return 'mock'
  if (channel === 'whatsapp') return 'whatsapp_cloud_api'
  if (channel === 'sms') return 'twilio_sms'
  return 'smtp_email'
}

export async function sendMessage(req: SendRequest): Promise<SendResult> {
  const mode = channelMode(req.channel)
  if (mode === 'mock') {
    return mockSend(req)
  }
  try {
    if (req.channel === 'whatsapp') return sendViaWhatsAppCloudApi(req)
    if (req.channel === 'sms') return sendViaTwilioSms(req)
    return sendViaSmtpEmail(req)
  } catch (err) {
    return { outcome: 'failed', providerName: providerNameFor(req.channel), error: err instanceof Error ? err.message : String(err) }
  }
}

/** Test-only: clears the mock provider's in-memory idempotency cache between test files. */
export function resetMockProviderForTests(): void {
  mockSendLog.clear()
}
