import { prisma } from '../prismaClient.js'

export const AUTOMATION_RULE_TYPES = [
  'emi_reminder',
  'overdue_alert',
  'missing_documents',
  'lead_followup',
  'visit_reminder',
  'centre_meeting_reminder',
  'promise_to_pay_reminder',
  'commission_update',
  'officer_daily_summary',
] as const
export type AutomationRuleType = (typeof AUTOMATION_RULE_TYPES)[number]

export interface Candidate {
  dedupKey: string
  targetType: string
  targetId: string
  notification: { customerId?: string; officerId?: string; partnerId?: string; title: string; message: string; type: string }
}

function dayBucket(date: Date = new Date()): string {
  return date.toISOString().slice(0, 10)
}

/** EMI reminder: due installments within `thresholdDays` of their due date. */
async function findEmiReminderCandidates(thresholdDays: number): Promise<Candidate[]> {
  const now = new Date()
  const horizon = new Date(now.getTime() + thresholdDays * 24 * 60 * 60 * 1000)
  const repayments = await prisma.repayment.findMany({
    where: { status: { in: ['due', 'partial'] }, dueDate: { gte: now, lte: horizon } },
    include: { loan: { include: { customer: true, product: true } } },
  })
  return repayments.map((r) => ({
    dedupKey: `emi_reminder:${r.id}`,
    targetType: 'repayment',
    targetId: r.id,
    notification: {
      customerId: r.loan.customerId,
      title: 'Upcoming EMI Due',
      message: `Your ${r.loan.product.name} EMI of ₹${r.amount - r.paidAmount} is due on ${new Date(r.dueDate).toLocaleDateString('en-IN')}.`,
      type: 'loan',
    },
  }))
}

/** Overdue alert: due installments already past their due date, bucketed by day so a loan doesn't get re-notified every single automation cycle on the same day. */
async function findOverdueAlertCandidates(): Promise<Candidate[]> {
  const now = new Date()
  const repayments = await prisma.repayment.findMany({
    where: { status: { in: ['due', 'partial'] }, dueDate: { lt: now } },
    include: { loan: { include: { customer: true, product: true } } },
  })
  const bucket = dayBucket(now)
  return repayments.map((r) => ({
    dedupKey: `overdue_alert:${r.id}:${bucket}`,
    targetType: 'repayment',
    targetId: r.id,
    notification: {
      customerId: r.loan.customerId,
      title: 'Overdue Installment',
      message: `Your ${r.loan.product.name} EMI of ₹${r.amount - r.paidAmount} was due on ${new Date(r.dueDate).toLocaleDateString('en-IN')} and is now overdue.`,
      type: 'loan',
    },
  }))
}

/**
 * Missing documents: KYC still pending for a customer already assigned to
 * an officer. Re-fires once per calendar day (bucketed), not once ever, so
 * a persistently-pending document keeps surfacing rather than going silent
 * after the first reminder — `thresholdDays` is accepted for interface
 * consistency with the other rules but unused here since `Document` has no
 * creation timestamp to age against in this schema.
 */
async function findMissingDocumentCandidates(_thresholdDays: number): Promise<Candidate[]> {
  const customers = await prisma.customerProfile.findMany({
    where: { kycStatus: 'pending', assignedOfficerId: { not: null } },
    include: { documents: true, user: true },
  })
  const bucket = dayBucket()
  return customers
    .filter((c) => c.documents.some((d) => d.status === 'pending'))
    .map((c) => ({
      dedupKey: `missing_documents:${c.id}:${bucket}`,
      targetType: 'customer',
      targetId: c.id,
      notification: {
        customerId: c.id,
        title: 'Documents Pending',
        message: 'One or more KYC documents are still pending. Please upload them to continue your application.',
        type: 'kyc',
      },
    }))
}

/** Lead follow-up: a lead's own nextFollowUpDate has arrived and it hasn't been actioned. */
async function findLeadFollowupCandidates(): Promise<Candidate[]> {
  const now = new Date()
  const leads = await prisma.lead.findMany({
    where: { nextFollowUpDate: { lte: now }, status: { in: ['new', 'contacted', 'qualified'] } },
  })
  const bucket = dayBucket(now)
  return leads.map((l) => ({
    dedupKey: `lead_followup:${l.id}:${bucket}`,
    targetType: 'lead',
    targetId: l.id,
    notification: {
      officerId: l.assignedOfficerId,
      title: 'Lead Follow-up Due',
      message: `Follow up with ${l.fullName} (${l.mobile}) — scheduled for today.`,
      type: 'lead',
    },
  }))
}

/** Visit reminder: a scheduled visit happening today, not yet checked in. */
async function findVisitReminderCandidates(): Promise<Candidate[]> {
  const start = new Date()
  start.setHours(0, 0, 0, 0)
  const end = new Date(start.getTime() + 24 * 60 * 60 * 1000)
  const visits = await prisma.fieldVisit.findMany({
    where: { status: 'scheduled', scheduledDate: { gte: start, lt: end }, checkInAt: null },
    include: { customer: { include: { user: true } } },
  })
  const bucket = dayBucket()
  return visits.map((v) => ({
    dedupKey: `visit_reminder:${v.id}:${bucket}`,
    targetType: 'visit',
    targetId: v.id,
    notification: {
      officerId: v.officerId,
      title: 'Field Visit Today',
      message: `Visit scheduled with ${v.customer.user.name}: ${v.purpose}.`,
      type: 'visit',
    },
  }))
}

/** Centre meeting reminder: a meeting scheduled for today. */
async function findCentreMeetingReminderCandidates(): Promise<Candidate[]> {
  const start = new Date()
  start.setHours(0, 0, 0, 0)
  const end = new Date(start.getTime() + 24 * 60 * 60 * 1000)
  const meetings = await prisma.centreMeeting.findMany({
    where: { status: 'scheduled', scheduledDate: { gte: start, lt: end } },
    include: { centre: true },
  })
  const bucket = dayBucket()
  return meetings
    .filter((m) => m.officerId)
    .map((m) => ({
      dedupKey: `centre_meeting_reminder:${m.id}:${bucket}`,
      targetType: 'meeting',
      targetId: m.id,
      notification: {
        officerId: m.officerId!,
        title: 'Centre Meeting Today',
        message: `Meeting at ${m.centre.name} today${m.agenda ? `: ${m.agenda}` : '.'}`,
        type: 'meeting',
      },
    }))
}

/** Promise-to-pay reminder: the promised date has arrived and it's still pending. */
async function findPromiseToPayCandidates(): Promise<Candidate[]> {
  const now = new Date()
  const promises = await prisma.promiseToPay.findMany({
    where: { status: 'pending', promisedDate: { lte: now } },
    include: { loan: { include: { customer: { include: { user: true } } } } },
  })
  const bucket = dayBucket(now)
  return promises.map((p) => ({
    dedupKey: `promise_to_pay_reminder:${p.id}:${bucket}`,
    targetType: 'promise',
    targetId: p.id,
    notification: {
      officerId: p.officerId,
      title: 'Promise to Pay Due',
      message: `${p.loan.customer.user.name} promised ₹${p.promisedAmount} on ${new Date(p.promisedDate).toLocaleDateString('en-IN')} — follow up.`,
      type: 'collection',
    },
  }))
}

/** Commission update: a commission moved to approved/payable/paid since we last looked — one notification per status reached. */
async function findCommissionUpdateCandidates(): Promise<Candidate[]> {
  const commissions = await prisma.commission.findMany({
    where: { status: { in: ['approved', 'payable', 'paid'] } },
    include: { officer: true, partner: { include: { user: true } } },
  })
  return commissions
    .filter((c) => c.officerId || c.partnerId)
    .map((c) => ({
      dedupKey: `commission_update:${c.id}:${c.status}`,
      targetType: 'commission',
      targetId: c.id,
      notification: {
        officerId: c.officerId ?? undefined,
        partnerId: c.partnerId ?? undefined,
        title: 'Commission Update',
        message: `Your commission of ₹${c.amount} (${c.sourceDescription}) is now "${c.status}".`,
        type: 'commission',
      },
    }))
}

/** Officer daily summary: one per officer per day, using the same metrics as the dashboard/AI briefing tool. */
async function findOfficerDailySummaryCandidates(): Promise<Candidate[]> {
  const officers = await prisma.user.findMany({ where: { role: 'officer' } })
  const bucket = dayBucket()
  const candidates: Candidate[] = []
  for (const officer of officers) {
    const [leadsCount, tasksCount, visitsCount] = await Promise.all([
      prisma.lead.count({ where: { assignedOfficerId: officer.id, status: { in: ['new', 'contacted', 'qualified'] } } }),
      prisma.task.count({ where: { officerId: officer.id, status: 'pending' } }),
      prisma.fieldVisit.count({
        where: {
          officerId: officer.id,
          scheduledDate: { gte: new Date(new Date().setHours(0, 0, 0, 0)), lt: new Date(new Date().setHours(24, 0, 0, 0)) },
        },
      }),
    ])
    candidates.push({
      dedupKey: `officer_daily_summary:${officer.id}:${bucket}`,
      targetType: 'officer',
      targetId: officer.id,
      notification: {
        officerId: officer.id,
        title: 'Your Daily Briefing',
        message: `Today: ${leadsCount} open leads, ${tasksCount} pending tasks, ${visitsCount} visits scheduled.`,
        type: 'briefing',
      },
    })
  }
  return candidates
}

export async function findCandidates(type: AutomationRuleType, thresholdDays: number | null): Promise<Candidate[]> {
  switch (type) {
    case 'emi_reminder':
      return findEmiReminderCandidates(thresholdDays ?? 3)
    case 'overdue_alert':
      return findOverdueAlertCandidates()
    case 'missing_documents':
      return findMissingDocumentCandidates(thresholdDays ?? 2)
    case 'lead_followup':
      return findLeadFollowupCandidates()
    case 'visit_reminder':
      return findVisitReminderCandidates()
    case 'centre_meeting_reminder':
      return findCentreMeetingReminderCandidates()
    case 'promise_to_pay_reminder':
      return findPromiseToPayCandidates()
    case 'commission_update':
      return findCommissionUpdateCandidates()
    case 'officer_daily_summary':
      return findOfficerDailySummaryCandidates()
    default:
      return []
  }
}
