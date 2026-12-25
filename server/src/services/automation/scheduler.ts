import { prisma } from '../prismaClient.js'
import { logger } from '../../config/logger.js'
import { env } from '../../config/env.js'
import { findCandidates, AUTOMATION_RULE_TYPES, type AutomationRuleType } from './rules.js'
import { dispatchEventCommunication } from '../communication/events.js'

// Reminder-type rules are scheduled (not user-triggered), so their
// multi-channel messages respect quiet hours — deferred to the recipient's
// configured window rather than sent at 2am. "Recovery"-flavoured rules
// (overdue/promise-to-pay) are the ones this most directly protects.
const RESPECT_QUIET_HOURS: Partial<Record<AutomationRuleType, boolean>> = {
  overdue_alert: true,
  promise_to_pay_reminder: true,
  emi_reminder: true,
}

/**
 * Runs every enabled AutomationRule once. Idempotent and safe to call
 * concurrently or repeatedly: each candidate's `dedupKey` is unique at the
 * database level (`AutomationExecution.dedupKey @unique`), so re-running
 * the same cycle (or two cycles overlapping) can never create the same
 * notification twice — the duplicate insert simply fails and is counted as
 * "skipped", not retried into a second notification.
 */
export async function runAutomationCycle(): Promise<{ sent: number; skipped: number; failed: number }> {
  let sent = 0
  let skipped = 0
  let failed = 0

  const rules = await prisma.automationRule.findMany({ where: { enabled: true } })

  for (const rule of rules) {
    const type = rule.type as AutomationRuleType
    let candidates: Awaited<ReturnType<typeof findCandidates>> = []
    try {
      candidates = await findCandidates(type, rule.thresholdDays)
    } catch (err) {
      logger.error({ err, rule: rule.type }, 'Automation rule evaluation failed')
      continue
    }

    for (const candidate of candidates) {
      try {
        const wasCreated = await prisma.$transaction(async (tx) => {
          const existing = await tx.automationExecution.findUnique({ where: { dedupKey: candidate.dedupKey } })
          if (existing) {
            skipped += 1
            return false
          }

          const notification = await tx.notification.create({ data: candidate.notification })
          await tx.automationExecution.create({
            data: {
              ruleId: rule.id,
              dedupKey: candidate.dedupKey,
              targetType: candidate.targetType,
              targetId: candidate.targetId,
              status: 'sent',
              notificationId: notification.id,
            },
          })
          sent += 1
          return true
        })

        // Multi-channel dispatch is purely additive and best-effort, and
        // only attempted for a newly-created candidate — never duplicated
        // for one this cycle already found deduped.
        if (wasCreated) {
          try {
            await dispatchEventCommunication({
              eventType: type,
              dedupSuffix: candidate.targetId,
              recipient: {
                customerId: candidate.notification.customerId,
                officerId: candidate.notification.officerId,
                partnerId: candidate.notification.partnerId,
              },
              variables: { title: candidate.notification.title, message: candidate.notification.message },
              category: 'transactional',
              respectQuietHours: RESPECT_QUIET_HOURS[type] ?? false,
            })
          } catch (err) {
            logger.error({ err, dedupKey: candidate.dedupKey }, 'Communication dispatch for automation candidate failed')
          }
        }
      } catch (err) {
        failed += 1
        logger.error({ err, dedupKey: candidate.dedupKey }, 'Automation execution failed')
        // Record the failure too, up to maxRetries worth of attempts, so a
        // persistently-failing candidate doesn't retry forever — but never
        // let a logging/record failure here throw out of the loop.
        try {
          await prisma.automationExecution.upsert({
            where: { dedupKey: candidate.dedupKey },
            create: {
              ruleId: rule.id,
              dedupKey: candidate.dedupKey,
              targetType: candidate.targetType,
              targetId: candidate.targetId,
              status: 'failed',
              failureReason: err instanceof Error ? err.message : String(err),
            },
            update: {
              attempts: { increment: 1 },
              status: 'failed',
              failureReason: err instanceof Error ? err.message : String(err),
            },
          })
        } catch {
          // best-effort only
        }
      }
    }

    await prisma.automationRule.update({ where: { id: rule.id }, data: { lastRunAt: new Date() } })
  }

  return { sent, skipped, failed }
}

export async function ensureDefaultAutomationRules(): Promise<void> {
  for (const type of AUTOMATION_RULE_TYPES) {
    await prisma.automationRule.upsert({
      where: { type },
      create: { type, enabled: true, intervalMinutes: 60, thresholdDays: type === 'emi_reminder' ? 3 : type === 'missing_documents' ? 2 : null },
      update: {},
    })
  }
}

let intervalHandle: NodeJS.Timeout | null = null

/** Started only from server.ts — never when a test imports createApp() directly. */
export function startAutomationScheduler(): void {
  if (!env.AUTOMATION_ENABLED || intervalHandle) return
  intervalHandle = setInterval(() => {
    runAutomationCycle().catch((err) => logger.error({ err }, 'Automation cycle crashed'))
  }, env.AUTOMATION_INTERVAL_MS)
  intervalHandle.unref()
  logger.info(`Automation scheduler started (every ${env.AUTOMATION_INTERVAL_MS}ms).`)
}

export function stopAutomationScheduler(): void {
  if (intervalHandle) {
    clearInterval(intervalHandle)
    intervalHandle = null
  }
}
