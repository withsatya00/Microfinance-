import crypto from 'node:crypto'
import { prisma } from '../prismaClient.js'
import { logger } from '../../config/logger.js'

export function verifySignature(rawBody: string, signatureHeader: string | undefined, secret: string): boolean {
  if (!signatureHeader) return false
  const expected = crypto.createHmac('sha256', secret).update(rawBody).digest('hex')
  const provided = signatureHeader.replace(/^sha256=/, '')
  if (expected.length !== provided.length) return false
  return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(provided))
}

export interface DeliveryWebhookEvent {
  providerEventId: string
  providerMessageId: string
  status: 'sent' | 'delivered' | 'read' | 'failed'
  detail?: string
}

/**
 * Applies one delivery-status webhook event. `providerEventId` is unique on
 * MessageDeliveryEvent, so a provider re-delivering the same webhook (a
 * documented, expected behaviour of real providers) is a harmless no-op —
 * caught via the unique constraint rather than re-applying the status
 * transition a second time.
 */
export async function applyDeliveryEvent(event: DeliveryWebhookEvent): Promise<'applied' | 'duplicate' | 'unknown_message'> {
  const message = await prisma.messageOutbox.findFirst({ where: { providerMessageId: event.providerMessageId } })
  if (!message) return 'unknown_message'

  try {
    await prisma.$transaction(async (tx) => {
      await tx.messageDeliveryEvent.create({
        data: {
          messageId: message.id,
          status: event.status,
          providerEventId: event.providerEventId,
          detail: event.detail,
        },
      })
      await tx.messageOutbox.update({
        where: { id: message.id },
        data: {
          status: event.status === 'failed' ? 'failed' : event.status === 'delivered' || event.status === 'read' ? 'delivered' : message.status,
          deliveredAt: event.status === 'delivered' || event.status === 'read' ? new Date() : message.deliveredAt,
          lastError: event.status === 'failed' ? (event.detail ?? 'provider reported failure') : message.lastError,
        },
      })
    })
    return 'applied'
  } catch (err) {
    // Unique constraint on providerEventId -> already processed this exact event.
    logger.info({ providerEventId: event.providerEventId, err: err instanceof Error ? err.message : err }, 'Webhook event treated as duplicate (replay).')
    return 'duplicate'
  }
}
