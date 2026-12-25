import crypto from 'node:crypto'
import { prisma } from '../prismaClient.js'
import { logger } from '../../config/logger.js'
import { env } from '../../config/env.js'
import { sendMessage, providerNameFor, type Channel } from './providers.js'
import { publishToRecipient, recipientKey } from './realtime.js'

const WORKER_ID = `${process.pid}-${crypto.randomUUID().slice(0, 8)}`

export interface EnqueueInput {
  dedupKey: string
  eventType: string
  channel: Channel
  category: 'transactional' | 'promotional'
  templateId?: string
  templateVersion?: number
  customerId?: string
  officerId?: string
  partnerId?: string
  recipientAddress: string
  subject?: string | null
  body: string
  scheduledFor?: Date
}

/** Enqueues a message, deduped on `dedupKey` — re-enqueuing the same event+channel is a harmless no-op, never a second send. */
export async function enqueueMessage(input: EnqueueInput): Promise<{ created: boolean; id?: string }> {
  const existing = await prisma.messageOutbox.findUnique({ where: { dedupKey: input.dedupKey } })
  if (existing) return { created: false, id: existing.id }

  try {
    const row = await prisma.messageOutbox.create({
      data: {
        dedupKey: input.dedupKey,
        eventType: input.eventType,
        channel: input.channel,
        category: input.category,
        templateId: input.templateId,
        templateVersion: input.templateVersion,
        customerId: input.customerId,
        officerId: input.officerId,
        partnerId: input.partnerId,
        recipientAddress: input.recipientAddress,
        subject: input.subject,
        body: input.body,
        scheduledFor: input.scheduledFor ?? new Date(),
      },
    })
    return { created: true, id: row.id }
  } catch (err) {
    // Unique constraint race: another worker/request enqueued the same
    // dedupKey between our findUnique and create — treat as already-queued.
    const existingAfterRace = await prisma.messageOutbox.findUnique({ where: { dedupKey: input.dedupKey } })
    if (existingAfterRace) return { created: false, id: existingAfterRace.id }
    throw err
  }
}

/** Reclaims messages stuck in "sending" past the stale threshold (an abandoned claim from a crashed worker) back to "queued" so they get retried. Called once at startup and must be safe to call anytime. */
export async function recoverStaleClaims(): Promise<number> {
  const staleBefore = new Date(Date.now() - env.OUTBOX_CLAIM_STALE_MS)
  const result = await prisma.messageOutbox.updateMany({
    where: { status: 'sending', claimedAt: { lt: staleBefore } },
    data: { status: 'queued', claimedByWorker: null, claimedAt: null },
  })
  if (result.count > 0) logger.warn({ count: result.count }, 'Outbox: recovered stale in-flight claims after restart.')
  return result.count
}

/**
 * Atomically claims one queued, due row for this worker. The conditional
 * `updateMany` (status must still be "queued") is what makes concurrent
 * dispatcher ticks — in this process or another — unable to both claim the
 * same row: at most one call's WHERE clause matches.
 */
async function claimOne(id: string): Promise<boolean> {
  const result = await prisma.messageOutbox.updateMany({
    where: { id, status: 'queued' },
    data: { status: 'sending', claimedByWorker: WORKER_ID, claimedAt: new Date() },
  })
  return result.count === 1
}

async function dispatchOne(id: string): Promise<'sent' | 'failed' | 'requeued' | 'skipped'> {
  const claimed = await claimOne(id)
  if (!claimed) return 'skipped'

  const row = await prisma.messageOutbox.findUnique({ where: { id } })
  if (!row) return 'skipped'

  const result = await sendMessage({
    idempotencyKey: row.idempotencyKey,
    channel: row.channel as Channel,
    recipientAddress: row.recipientAddress,
    subject: row.subject,
    body: row.body,
  })

  if (result.outcome === 'sent') {
    await prisma.messageOutbox.update({
      where: { id },
      data: {
        status: 'sent',
        attempts: { increment: 1 },
        provider: result.providerName,
        providerMessageId: result.providerMessageId,
        sentAt: new Date(),
        lastError: null,
      },
    })
    publishEvent(row)
    return 'sent'
  }

  // "failed" and "ambiguous" are both handled by the same safe retry path:
  // we never know for certain an ambiguous send didn't go through, so we
  // don't re-send blindly — we requeue with backoff and rely on the
  // provider-side idempotency key to make the eventual retry safe even if
  // the first attempt actually succeeded.
  const attempts = row.attempts + 1
  const willRetry = attempts < row.maxAttempts
  await prisma.messageOutbox.update({
    where: { id },
    data: {
      status: willRetry ? 'queued' : 'failed',
      attempts,
      lastError: result.error ?? 'send failed',
      provider: providerNameFor(row.channel as Channel),
      claimedByWorker: null,
      claimedAt: null,
      scheduledFor: willRetry ? new Date(Date.now() + env.OUTBOX_RETRY_BACKOFF_MS) : row.scheduledFor,
    },
  })
  return willRetry ? 'requeued' : 'failed'
}

function publishEvent(row: { customerId: string | null; officerId: string | null; partnerId: string | null; id: string }) {
  try {
    const key = recipientKey({
      customerId: row.customerId ?? undefined,
      officerId: row.officerId ?? undefined,
      partnerId: row.partnerId ?? undefined,
    })
    publishToRecipient(key, 'message_sent', { messageId: row.id })
  } catch {
    // best-effort only
  }
}

/** One dispatcher tick: claim and send up to OUTBOX_MAX_PER_TICK_PER_CHANNEL due messages per channel. Safe to call concurrently or repeatedly. */
export async function runOutboxDispatchCycle(): Promise<{ sent: number; failed: number; requeued: number }> {
  let sent = 0
  let failed = 0
  let requeued = 0

  const channels: Channel[] = ['whatsapp', 'sms', 'email']
  for (const channel of channels) {
    const due = await prisma.messageOutbox.findMany({
      where: { channel, status: 'queued', scheduledFor: { lte: new Date() } },
      orderBy: { scheduledFor: 'asc' },
      take: env.OUTBOX_MAX_PER_TICK_PER_CHANNEL,
      select: { id: true },
    })
    for (const { id } of due) {
      const outcome = await dispatchOne(id)
      if (outcome === 'sent') sent += 1
      else if (outcome === 'failed') failed += 1
      else if (outcome === 'requeued') requeued += 1
    }
  }

  return { sent, failed, requeued }
}

let intervalHandle: NodeJS.Timeout | null = null

/** Started only from server.ts — never when a test imports createApp() directly. */
export function startOutboxDispatcher(): void {
  if (!env.OUTBOX_ENABLED || intervalHandle) return
  intervalHandle = setInterval(() => {
    runOutboxDispatchCycle().catch((err) => logger.error({ err }, 'Outbox dispatch cycle crashed'))
  }, env.OUTBOX_INTERVAL_MS)
  intervalHandle.unref()
  logger.info(`Outbox dispatcher started (every ${env.OUTBOX_INTERVAL_MS}ms).`)
}

export function stopOutboxDispatcher(): void {
  if (intervalHandle) {
    clearInterval(intervalHandle)
    intervalHandle = null
  }
}
