import { prisma } from '../prismaClient.js'
import type { Channel } from './providers.js'

export type RecipientScope = { customerId?: string; officerId?: string; partnerId?: string }

/** Fetches (and lazily creates, with defaults) this recipient's communication preference row. Exactly one of the three ids must be set. */
export async function getOrCreatePreference(scope: RecipientScope) {
  const where = scope.customerId
    ? { customerId: scope.customerId }
    : scope.officerId
      ? { officerId: scope.officerId }
      : { partnerId: scope.partnerId! }

  const existing = await prisma.communicationPreference.findFirst({ where })
  if (existing) return existing

  return prisma.communicationPreference.create({ data: scope })
}

export function isChannelEnabled(pref: { whatsappEnabled: boolean; smsEnabled: boolean; emailEnabled: boolean }, channel: Channel): boolean {
  if (channel === 'whatsapp') return pref.whatsappEnabled
  if (channel === 'sms') return pref.smsEnabled
  return pref.emailEnabled
}

/** True when `now` (local hour) falls inside the recipient's configured quiet hours window, which may wrap past midnight (e.g. 21 -> 8). */
export function isWithinQuietHours(pref: { quietHoursStart: number; quietHoursEnd: number }, now: Date = new Date()): boolean {
  const hour = now.getHours()
  const { quietHoursStart: start, quietHoursEnd: end } = pref
  if (start === end) return false
  if (start < end) return hour >= start && hour < end
  return hour >= start || hour < end
}

/** Next clock time (today or tomorrow) at which quiet hours end, used to defer a scheduled (non-urgent) send rather than suppress it outright. */
export function nextQuietHoursEnd(pref: { quietHoursEnd: number }, from: Date = new Date()): Date {
  const next = new Date(from)
  next.setMinutes(0, 0, 0)
  next.setHours(pref.quietHoursEnd)
  if (next <= from) next.setDate(next.getDate() + 1)
  return next
}
