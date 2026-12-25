import { prisma } from '../prismaClient.js'
import { logger } from '../../config/logger.js'
import { findTemplate, renderTemplate, TemplateValidationError } from './templates.js'
import { getOrCreatePreference, isChannelEnabled, isWithinQuietHours, nextQuietHoursEnd } from './preferences.js'
import { enqueueMessage } from './outbox.js'
import { maskEmail, maskMobile } from './mask.js'
import type { Channel } from './providers.js'

export type RecipientScope = { customerId?: string; officerId?: string; partnerId?: string }

async function resolveContact(scope: RecipientScope): Promise<{ mobile: string; email: string } | null> {
  if (scope.customerId) {
    const profile = await prisma.customerProfile.findUnique({ where: { id: scope.customerId }, include: { user: true } })
    if (!profile) return null
    return { mobile: profile.mobile, email: profile.user.email }
  }
  if (scope.officerId) {
    const profile = await prisma.officerProfile.findUnique({ where: { userId: scope.officerId }, include: { user: true } })
    if (!profile) return null
    return { mobile: profile.mobile, email: profile.user.email }
  }
  if (scope.partnerId) {
    const profile = await prisma.dsaPartnerProfile.findUnique({ where: { id: scope.partnerId }, include: { user: true } })
    if (!profile) return null
    return { mobile: profile.mobile, email: profile.user.email }
  }
  return null
}

function addressFor(channel: Channel, contact: { mobile: string; email: string }): string {
  return channel === 'email' ? maskEmail(contact.email) : maskMobile(contact.mobile)
}

export interface DispatchEventInput {
  eventType: string
  dedupSuffix: string // unique per occurrence, e.g. a loan/payment/lead id
  recipient: RecipientScope
  variables: Record<string, string>
  category?: 'transactional' | 'promotional'
  language?: string
  /** Scheduled reminders should respect quiet hours; immediate user-triggered confirmations should not. Defaults to false (send now). */
  respectQuietHours?: boolean
}

/**
 * Enqueues outbound WhatsApp/SMS/email messages for one business event, one
 * per channel that has an active template AND the recipient hasn't disabled.
 * This is purely additive on top of the existing in-app Notification flow —
 * it never creates/modifies a Notification row itself, so every Phase 1-10
 * notification call site keeps working exactly as before.
 */
export async function dispatchEventCommunication(input: DispatchEventInput): Promise<void> {
  const { eventType, dedupSuffix, recipient, variables, category = 'transactional', language = 'en' } = input

  const contact = await resolveContact(recipient)
  if (!contact) return

  const preference = await getOrCreatePreference(recipient)
  if (category === 'promotional' && !preference.promotionalOptIn) return

  const channels: Channel[] = ['whatsapp', 'sms', 'email']
  for (const channel of channels) {
    try {
      if (!isChannelEnabled(preference, channel)) continue

      const template = await findTemplate(eventType, channel, language)
      if (!template) continue
      if (template.category !== category) continue

      const rendered = renderTemplate(template, variables)

      const scheduledFor =
        input.respectQuietHours && isWithinQuietHours(preference) ? nextQuietHoursEnd(preference) : new Date()

      await enqueueMessage({
        dedupKey: `${eventType}:${channel}:${dedupSuffix}`,
        eventType,
        channel,
        category,
        templateId: template.id,
        templateVersion: template.version,
        customerId: recipient.customerId,
        officerId: recipient.officerId,
        partnerId: recipient.partnerId,
        recipientAddress: addressFor(channel, contact),
        subject: rendered.subject,
        body: rendered.body,
        scheduledFor,
      })
    } catch (err) {
      if (err instanceof TemplateValidationError) {
        logger.warn({ eventType, channel, err: err.message }, 'Communication template validation failed — skipping channel.')
      } else {
        logger.error({ err, eventType, channel }, 'dispatchEventCommunication failed for one channel')
      }
    }
  }
}
