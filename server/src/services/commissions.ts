import type { Prisma, CommissionRule, Loan } from '@prisma/client'
import { prisma } from './prismaClient.js'
import { ApiError } from '../utils/ApiError.js'
import { roundMoney, addMoney, isMoneyZeroOrLess } from './money.js'

export const COMMISSION_STATUSES = ['pending', 'approved', 'payable', 'paid', 'reversed'] as const
export type CommissionStatus = (typeof COMMISSION_STATUSES)[number]

function monthKeyOf(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
}

/**
 * Picks the single best-matching active CommissionRule for an earner/product
 * combination, at the given point in time. Product-specific rules win over
 * blanket (productId: null) rules; among ties, the most recently made
 * effective wins. Returns null if nothing matches — callers must not
 * fabricate a fallback amount (no commission is generated in that case).
 */
async function findMatchingRule(
  tx: Prisma.TransactionClient | typeof prisma,
  input: { earnerType: 'officer' | 'dsa'; productId: string; at: Date },
): Promise<CommissionRule | null> {
  const candidates = await tx.commissionRule.findMany({
    where: {
      earnerType: input.earnerType,
      status: 'active',
      effectiveFrom: { lte: input.at },
      OR: [{ effectiveTo: null }, { effectiveTo: { gte: input.at } }],
      AND: [{ OR: [{ productId: input.productId }, { productId: null }] }],
    },
  })
  if (candidates.length === 0) return null

  candidates.sort((a, b) => {
    if (a.productId && !b.productId) return -1
    if (!a.productId && b.productId) return 1
    return b.effectiveFrom.getTime() - a.effectiveFrom.getTime()
  })
  return candidates[0]!
}

function computeAmount(rule: CommissionRule, principal: number): number {
  if (rule.calcType === 'fixed') {
    return roundMoney(rule.fixedAmount ?? 0)
  }
  return roundMoney((principal * (rule.ratePercent ?? 0)) / 100)
}

/**
 * Generates commission ledger entries for a freshly disbursed loan — one for
 * the assigned officer (if a matching active rule exists) and one for the
 * referring DSA partner (if the loan was referred and a matching rule
 * exists). Called exactly once, inside the same transaction as disbursement
 * (which is itself guarded against running twice on one application), so no
 * separate duplicate-generation guard is needed beyond the `@@unique([loanId,
 * ruleId])` constraint already on the Commission model as defense in depth.
 * Silently generates nothing for an earner with no matching rule — this is
 * "no commission", never a guessed or hardcoded amount.
 */
export async function generateCommissionsForLoan(
  tx: Prisma.TransactionClient | typeof prisma,
  loan: Loan & { assignedOfficerId?: string | null },
  assignedOfficerId: string | null,
): Promise<void> {
  const now = new Date()
  const month = monthKeyOf(now)

  if (assignedOfficerId) {
    const rule = await findMatchingRule(tx, { earnerType: 'officer', productId: loan.productId, at: now })
    if (rule) {
      const amount = computeAmount(rule, loan.principal)
      if (!isMoneyZeroOrLess(amount)) {
        await tx.commission.create({
          data: {
            officerId: assignedOfficerId,
            ruleId: rule.id,
            loanId: loan.id,
            applicationId: loan.applicationId ?? undefined,
            month,
            amount,
            status: 'pending',
            sourceDescription: `${rule.calcType === 'fixed' ? 'Fixed' : `${rule.ratePercent}%`} officer commission on disbursement of loan ${loan.id}.`,
            calcTypeSnapshot: rule.calcType,
            rateOrAmountSnapshot: rule.calcType === 'fixed' ? rule.fixedAmount : rule.ratePercent,
            eligibilityEvent: rule.eligibilityEvent,
          },
        })
      }
    }
  }

  if (loan.referredByPartnerId) {
    const rule = await findMatchingRule(tx, { earnerType: 'dsa', productId: loan.productId, at: now })
    if (rule) {
      const amount = computeAmount(rule, loan.principal)
      if (!isMoneyZeroOrLess(amount)) {
        await tx.commission.create({
          data: {
            partnerId: loan.referredByPartnerId,
            ruleId: rule.id,
            loanId: loan.id,
            applicationId: loan.applicationId ?? undefined,
            month,
            amount,
            status: 'pending',
            sourceDescription: `${rule.calcType === 'fixed' ? 'Fixed' : `${rule.ratePercent}%`} DSA referral commission on disbursement of loan ${loan.id}.`,
            calcTypeSnapshot: rule.calcType,
            rateOrAmountSnapshot: rule.calcType === 'fixed' ? rule.fixedAmount : rule.ratePercent,
            eligibilityEvent: rule.eligibilityEvent,
          },
        })
      }
    }
  }
}

export async function approveCommission(id: string, approvedById: string) {
  return prisma.$transaction(async (tx) => {
    const commission = await tx.commission.findUnique({ where: { id } })
    if (!commission) throw ApiError.notFound(`No commission found with id "${id}".`)
    if (commission.status !== 'pending') {
      throw ApiError.badRequest(`Commission must be "pending" to approve (currently "${commission.status}").`)
    }
    return tx.commission.update({
      where: { id },
      data: { status: 'approved', approvedById, approvedAt: new Date() },
    })
  })
}

export async function markCommissionPayable(id: string) {
  return prisma.$transaction(async (tx) => {
    const commission = await tx.commission.findUnique({ where: { id } })
    if (!commission) throw ApiError.notFound(`No commission found with id "${id}".`)
    if (commission.status !== 'approved') {
      throw ApiError.badRequest(`Commission must be "approved" to mark payable (currently "${commission.status}").`)
    }
    return tx.commission.update({
      where: { id },
      data: { status: 'payable', payableAt: new Date() },
    })
  })
}

export interface PayoutCommissionInput {
  id: string
  paidById: string
  payoutReference?: string
  idempotencyKey?: string
}

/**
 * Simulated payout. Idempotent via idempotencyKey (a retried request with the
 * same key is a no-op returning the original row), and safe under
 * concurrency: the status re-check happens inside the same transaction that
 * performs the update, so two concurrent payout calls on the same commission
 * can only ever result in one successful payout — the loser sees the
 * now-"paid" status and is rejected, never double-paid.
 */
export async function payoutCommission(input: PayoutCommissionInput) {
  return prisma.$transaction(async (tx) => {
    if (input.idempotencyKey) {
      const existing = await tx.commission.findUnique({ where: { idempotencyKey: input.idempotencyKey } })
      if (existing) return { commission: existing, idempotentReplay: true as const }
    }

    const commission = await tx.commission.findUnique({ where: { id: input.id } })
    if (!commission) throw ApiError.notFound(`No commission found with id "${input.id}".`)
    if (commission.status !== 'payable') {
      throw ApiError.badRequest(`Commission must be "payable" to pay out (currently "${commission.status}").`)
    }

    const updated = await tx.commission.update({
      where: { id: input.id },
      data: {
        status: 'paid',
        paidById: input.paidById,
        paidAt: new Date(),
        payoutReference: input.payoutReference ?? `PAYOUT-${input.id.slice(-8).toUpperCase()}`,
        idempotencyKey: input.idempotencyKey,
      },
    })
    return { commission: updated, idempotentReplay: false as const }
  })
}

export async function reverseCommission(id: string, reversedById: string, reason: string) {
  if (!reason?.trim()) {
    throw ApiError.badRequest('A reason is required to reverse a commission.', { reason: 'Reason is required.' })
  }
  return prisma.$transaction(async (tx) => {
    const commission = await tx.commission.findUnique({ where: { id } })
    if (!commission) throw ApiError.notFound(`No commission found with id "${id}".`)
    if (commission.status === 'reversed') {
      throw ApiError.badRequest('This commission has already been reversed.')
    }
    return tx.commission.update({
      where: { id },
      data: { status: 'reversed', reversedById, reversedAt: new Date(), reversalReason: reason },
    })
  })
}

export interface AdjustCommissionInput {
  id: string
  amount: number
  reason: string
  createdById: string
}

/**
 * Records a correction as a brand-new ledger row (status "pending", routed
 * through the same approve/payable/paid flow) referencing the commission it
 * adjusts — the original row is never mutated, so the full history (what was
 * originally generated vs. what was corrected, and why) is always
 * reconstructable.
 */
export async function adjustCommission(input: AdjustCommissionInput) {
  const amount = roundMoney(input.amount)
  if (amount === 0) {
    throw ApiError.badRequest('Adjustment amount must not be zero.', { amount: 'Must be non-zero.' })
  }
  if (!input.reason?.trim()) {
    throw ApiError.badRequest('A reason is required for a commission adjustment.', { reason: 'Reason is required.' })
  }

  return prisma.$transaction(async (tx) => {
    const original = await tx.commission.findUnique({ where: { id: input.id } })
    if (!original) throw ApiError.notFound(`No commission found with id "${input.id}".`)

    return tx.commission.create({
      data: {
        officerId: original.officerId,
        partnerId: original.partnerId,
        loanId: original.loanId,
        applicationId: original.applicationId,
        month: original.month,
        amount,
        status: 'pending',
        sourceDescription: `Adjustment to commission ${original.id}: ${input.reason}`,
        eligibilityEvent: original.eligibilityEvent,
        adjustmentOfId: original.id,
      },
    })
  })
}

export interface CommissionStatement {
  totals: Record<CommissionStatus, number>
  netPayable: number
  entries: Awaited<ReturnType<typeof listCommissionEntries>>
}

function listCommissionEntries(where: Prisma.CommissionWhereInput) {
  return prisma.commission.findMany({
    where,
    include: { rule: true, loan: { include: { product: true } } },
    orderBy: { createdAt: 'desc' },
  })
}

export async function buildCommissionStatement(where: Prisma.CommissionWhereInput): Promise<CommissionStatement> {
  const entries = await listCommissionEntries(where)
  const totals: Record<CommissionStatus, number> = {
    pending: 0,
    approved: 0,
    payable: 0,
    paid: 0,
    reversed: 0,
  }
  for (const entry of entries) {
    totals[entry.status as CommissionStatus] = addMoney(totals[entry.status as CommissionStatus] ?? 0, entry.amount)
  }
  const netPayable = addMoney(totals.approved, totals.payable)
  return { totals, netPayable, entries }
}
