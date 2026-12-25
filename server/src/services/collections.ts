import type { Prisma } from '@prisma/client'
import { prisma } from './prismaClient.js'
import { ApiError } from '../utils/ApiError.js'
import { recordTimelineEvent, maybeCloseLoanAndIssueNoc } from './loanLifecycle.js'
import {
  addMoney,
  subtractMoney,
  roundMoney,
  isMoneyGreaterThan,
  isMoneyZeroOrLess,
} from './money.js'

export const PAYMENT_MODES = ['cash', 'upi', 'bank_transfer'] as const
export type PaymentMode = (typeof PAYMENT_MODES)[number]

const MODE_LABELS: Record<PaymentMode, string> = {
  cash: 'Cash (Demo)',
  upi: 'UPI (Demo)',
  bank_transfer: 'Bank Transfer (Demo)',
}

function generateReceiptNo(role: 'customer' | 'officer'): string {
  const prefix = role === 'officer' ? 'RCPT-FO' : 'RCPT'
  const stamp = Date.now().toString(36).toUpperCase()
  const rand = Math.floor(1000 + Math.random() * 9000)
  return `${prefix}-${stamp}-${rand}`
}

export interface RecordPaymentInput {
  loanId: string
  amount: number
  mode: PaymentMode
  recordedById: string | null
  recordedByRole: 'customer' | 'officer'
  idempotencyKey?: string
  notes?: string
}

/**
 * The single source of truth for recording any money-in event against a
 * loan — used by both the customer self-pay endpoint and the officer
 * collection endpoints. Allocates the payment across unpaid/partially-paid
 * installments oldest-first (arrears-first allocation), supporting full,
 * partial, and advance (spanning multiple future installments) repayment in
 * one call. Rejects any amount that would push the loan into a negative
 * outstanding balance (no overpayment / credit balances in this demo).
 */
export async function recordPayment(input: RecordPaymentInput) {
  if (!PAYMENT_MODES.includes(input.mode)) {
    throw ApiError.badRequest('Invalid payment mode.', { mode: 'Unknown payment mode.' })
  }

  return prisma.$transaction(async (tx) => {
    if (input.idempotencyKey) {
      const existing = await tx.payment.findUnique({
        where: { idempotencyKey: input.idempotencyKey },
        include: { allocations: true },
      })
      if (existing) {
        const loan = await tx.loan.findUniqueOrThrow({ where: { id: existing.loanId } })
        return { payment: existing, loan, idempotentReplay: true as const }
      }
    }

    const loan = await tx.loan.findUnique({ where: { id: input.loanId } })
    if (!loan) throw ApiError.notFound(`No loan found with id "${input.loanId}".`)
    if (loan.status !== 'active') {
      throw ApiError.badRequest(`Cannot record a payment on a "${loan.status}" loan.`)
    }

    const amount = roundMoney(input.amount)
    if (amount <= 0) {
      throw ApiError.badRequest('Payment amount must be greater than zero.', {
        amount: 'Must be a positive amount.',
      })
    }

    const repayments = await tx.repayment.findMany({
      where: { loanId: input.loanId, status: { in: ['due', 'partial'] } },
      orderBy: { installmentNo: 'asc' },
    })
    if (repayments.length === 0) {
      throw ApiError.badRequest('This loan has no due installments to allocate a payment to.')
    }

    // The true "amount still owed" is the sum of what's left on the actual
    // repayment schedule — NOT loan.outstandingAmount, which tracks the
    // shrinking principal and (by design, pre-dating Phase 8) can already
    // read lower than the final installment's remaining amount once the
    // interest component is folded in. Validating against the schedule
    // itself is what actually prevents overpayment; outstandingAmount is
    // still clamped to zero afterwards for display purposes.
    const totalRemainingScheduled = repayments.reduce(
      (sum, r) => addMoney(sum, subtractMoney(r.amount, r.paidAmount)),
      0,
    )
    if (isMoneyGreaterThan(amount, totalRemainingScheduled)) {
      throw ApiError.badRequest(
        `Payment amount exceeds the total remaining amount owed on this loan (₹${totalRemainingScheduled}). Overpayment is not allowed.`,
        { amount: 'Exceeds remaining amount owed.' },
      )
    }

    let remaining = amount
    const allocations: { repaymentId: string; amount: number; dueOnThis: number }[] = []
    for (const r of repayments) {
      if (isMoneyZeroOrLess(remaining)) break
      const dueOnThis = subtractMoney(r.amount, r.paidAmount)
      if (isMoneyZeroOrLess(dueOnThis)) continue
      const allocate = isMoneyGreaterThan(remaining, dueOnThis) ? dueOnThis : remaining
      allocations.push({ repaymentId: r.id, amount: allocate, dueOnThis })
      remaining = subtractMoney(remaining, allocate)
    }

    const paymentType: 'full' | 'partial' | 'advance' =
      allocations.length > 1
        ? 'advance'
        : isMoneyZeroOrLess(subtractMoney(allocations[0]!.dueOnThis, allocations[0]!.amount))
          ? 'full'
          : 'partial'

    const receiptNo = generateReceiptNo(input.recordedByRole)
    const methodLabel = MODE_LABELS[input.mode]
    const now = new Date()

    const payment = await tx.payment.create({
      data: {
        loanId: input.loanId,
        amount,
        mode: input.mode,
        type: paymentType,
        status: 'recorded',
        receiptNo,
        idempotencyKey: input.idempotencyKey,
        recordedById: input.recordedById ?? undefined,
        recordedByRole: input.recordedByRole,
        notes: input.notes,
        allocations: {
          create: allocations.map((a) => ({ repaymentId: a.repaymentId, amount: a.amount })),
        },
      },
      include: { allocations: true },
    })

    for (const a of allocations) {
      const r = repayments.find((x) => x.id === a.repaymentId)!
      const newPaid = addMoney(r.paidAmount, a.amount)
      const fullyPaid = !isMoneyGreaterThan(r.amount, newPaid)
      await tx.repayment.update({
        where: { id: a.repaymentId },
        data: {
          paidAmount: newPaid,
          status: fullyPaid ? 'paid' : 'partial',
          paidDate: fullyPaid ? now : r.paidDate,
          receiptNo: fullyPaid ? receiptNo : r.receiptNo,
          method: methodLabel,
        },
      })
    }

    const newLoanPaid = addMoney(loan.paidAmount, amount)
    const newOutstanding = Math.max(0, subtractMoney(loan.outstandingAmount, amount))
    const nextDue = await tx.repayment.findFirst({
      where: { loanId: input.loanId, status: { in: ['due', 'partial'] }, id: { notIn: allocations.map((a) => a.repaymentId) } },
      orderBy: { installmentNo: 'asc' },
    })
    const progressPercent = Math.min(100, Math.round((newLoanPaid / loan.principal) * 100))

    await tx.loan.update({
      where: { id: input.loanId },
      data: {
        paidAmount: newLoanPaid,
        outstandingAmount: newOutstanding,
        nextEmiDate: nextDue?.dueDate ?? null,
        nextEmiAmount: nextDue ? subtractMoney(nextDue.amount, nextDue.paidAmount) : null,
        repaymentProgressPercent: progressPercent,
      },
    })

    await recordTimelineEvent(tx, {
      loanId: input.loanId,
      applicationId: loan.applicationId ?? undefined,
      actorId: input.recordedById ?? undefined,
      actorRole: input.recordedByRole,
      eventType: 'repayment_received',
      title: `${paymentType === 'full' ? 'Payment' : paymentType === 'partial' ? 'Partial payment' : 'Advance payment'} recorded (${receiptNo})`,
      description: `₹${amount} via ${methodLabel}. No real transaction was processed.`,
    })

    const closedLoan = await maybeCloseLoanAndIssueNoc(tx, input.loanId)

    return { payment, loan: closedLoan, idempotentReplay: false as const }
  })
}

/**
 * Authorized reversal of a previously recorded payment. The Payment and its
 * PaymentAllocation rows are never deleted or edited in place — only their
 * `status`/`reversedAt`/`reversedById`/`reversalReason` fields change — so
 * the audit history stays immutable and complete. Live repayment/loan
 * balances are unwound to reflect the reversal.
 */
export async function reversePayment(paymentId: string, reversedById: string, reason: string) {
  if (!reason?.trim()) {
    throw ApiError.badRequest('A reason is required to reverse a payment.', {
      reason: 'Reason is required.',
    })
  }

  return prisma.$transaction(async (tx) => {
    const payment = await tx.payment.findUnique({
      where: { id: paymentId },
      include: { allocations: true, loan: true },
    })
    if (!payment) throw ApiError.notFound(`No payment found with id "${paymentId}".`)
    if (payment.status === 'reversed') {
      throw ApiError.badRequest('This payment has already been reversed.')
    }

    for (const alloc of payment.allocations) {
      const r = await tx.repayment.findUniqueOrThrow({ where: { id: alloc.repaymentId } })
      const newPaid = Math.max(0, subtractMoney(r.paidAmount, alloc.amount))
      const status = isMoneyZeroOrLess(newPaid) ? 'due' : 'partial'
      await tx.repayment.update({
        where: { id: alloc.repaymentId },
        data: {
          paidAmount: newPaid,
          status,
          ...(status === 'due' ? { paidDate: null, receiptNo: null, method: null } : {}),
        },
      })
    }

    const loan = payment.loan
    const newLoanPaid = Math.max(0, subtractMoney(loan.paidAmount, payment.amount))
    const newOutstanding = addMoney(loan.outstandingAmount, payment.amount)
    const nextDue = await tx.repayment.findFirst({
      where: { loanId: loan.id, status: { in: ['due', 'partial'] } },
      orderBy: { installmentNo: 'asc' },
    })
    const progressPercent =
      loan.principal > 0 ? Math.max(0, Math.min(100, Math.round((newLoanPaid / loan.principal) * 100))) : 0
    const wasClosed = loan.status === 'closed'

    const updatedLoan = await tx.loan.update({
      where: { id: loan.id },
      data: {
        paidAmount: newLoanPaid,
        outstandingAmount: newOutstanding,
        nextEmiDate: nextDue?.dueDate ?? null,
        nextEmiAmount: nextDue ? subtractMoney(nextDue.amount, nextDue.paidAmount) : null,
        repaymentProgressPercent: progressPercent,
        ...(wasClosed
          ? { status: 'active', closedAt: null, nocIssued: false, nocCertificateNo: null, nocIssuedAt: null }
          : {}),
      },
    })

    const updatedPayment = await tx.payment.update({
      where: { id: paymentId },
      data: { status: 'reversed', reversedById, reversedAt: new Date(), reversalReason: reason },
      include: { allocations: true },
    })

    await recordTimelineEvent(tx, {
      loanId: loan.id,
      applicationId: loan.applicationId ?? undefined,
      actorId: reversedById,
      actorRole: 'officer',
      eventType: 'payment_reversed',
      title: `Payment ${payment.receiptNo} reversed`,
      description: `${reason}${wasClosed ? ' The loan has been reopened and its NOC revoked as a result.' : ''}`,
    })

    return { payment: updatedPayment, loan: updatedLoan }
  })
}

// ---------- Ledger ----------

export interface LedgerEntry {
  type: 'disbursement' | 'payment' | 'reversal' | 'late_charge' | 'late_charge_waived'
  date: Date
  description: string
  debit: number
  credit: number
  reference?: string | null
}

export async function buildLoanLedger(loanId: string) {
  const loan = await prisma.loan.findUnique({
    where: { id: loanId },
    include: {
      payments: { orderBy: { createdAt: 'asc' } },
      lateCharges: { orderBy: { appliedAt: 'asc' } },
      product: true,
    },
  })
  if (!loan) throw ApiError.notFound(`No loan found with id "${loanId}".`)

  const entries: LedgerEntry[] = []
  entries.push({
    type: 'disbursement',
    date: loan.disbursedAt ?? loan.startDate ?? new Date(),
    description: `Loan disbursed — ${loan.product.name}`,
    debit: loan.principal,
    credit: 0,
  })

  for (const p of loan.payments) {
    entries.push({
      type: p.status === 'reversed' ? 'reversal' : 'payment',
      date: p.status === 'reversed' && p.reversedAt ? p.reversedAt : p.createdAt,
      description:
        p.status === 'reversed'
          ? `Payment ${p.receiptNo} reversed — ${p.reversalReason ?? ''}`.trim()
          : `${p.type.charAt(0).toUpperCase()}${p.type.slice(1)} payment via ${MODE_LABELS[p.mode as PaymentMode] ?? p.mode}`,
      debit: p.status === 'reversed' ? p.amount : 0,
      credit: p.status === 'reversed' ? 0 : p.amount,
      reference: p.receiptNo,
    })
  }

  for (const lc of loan.lateCharges) {
    entries.push({
      type: lc.status === 'waived' ? 'late_charge_waived' : 'late_charge',
      date: lc.waivedAt && lc.status === 'waived' ? lc.waivedAt : lc.appliedAt,
      description:
        lc.status === 'waived'
          ? `Late charge waived — ${lc.waiverReason ?? lc.reason}`
          : `Late charge applied — ${lc.reason}`,
      debit: lc.status === 'waived' ? 0 : lc.amount,
      credit: lc.status === 'waived' ? lc.amount : 0,
    })
  }

  entries.sort((a, b) => a.date.getTime() - b.date.getTime())

  let balance = 0
  const withBalance = entries.map((entry) => {
    balance = addMoney(balance, subtractMoney(entry.debit, entry.credit))
    return { ...entry, balanceAfter: balance }
  })

  return { loan, entries: withBalance }
}

// ---------- DPD / PAR / collection efficiency ----------

export function computeLoanDpd(
  repayments: { dueDate: Date | string; status: string }[],
  now: Date = new Date(),
): number {
  const overdue = repayments.filter((r) => r.status !== 'paid' && new Date(r.dueDate) < now)
  if (overdue.length === 0) return 0
  const oldest = overdue.reduce((min, r) => (new Date(r.dueDate) < new Date(min.dueDate) ? r : min))
  return Math.max(0, Math.floor((now.getTime() - new Date(oldest.dueDate).getTime()) / (24 * 60 * 60 * 1000)))
}

export function parBucketLabel(dpd: number): '0' | '1-29' | '30-59' | '60-89' | '90+' {
  if (dpd <= 0) return '0'
  if (dpd < 30) return '1-29'
  if (dpd < 60) return '30-59'
  if (dpd < 90) return '60-89'
  return '90+'
}

export function computeParSummary(loans: { outstandingAmount: number; dpd: number }[]) {
  const totalOutstanding = loans.reduce((s, l) => addMoney(s, l.outstandingAmount), 0)
  const parAt = (thresholdDays: number) => {
    if (totalOutstanding <= 0) return 0
    const atRisk = loans
      .filter((l) => l.dpd >= thresholdDays)
      .reduce((s, l) => addMoney(s, l.outstandingAmount), 0)
    return Math.round((atRisk / totalOutstanding) * 10000) / 100
  }
  return {
    totalOutstanding,
    par30: parAt(30),
    par60: parAt(60),
    par90: parAt(90),
  }
}

export function computeCollectionEfficiency(dueInPeriod: number, collectedInPeriod: number): number {
  if (dueInPeriod <= 0) return 100
  return Math.round((collectedInPeriod / dueInPeriod) * 10000) / 100
}

// ---------- Late charges ----------

export async function applyLateCharge(
  tx: Prisma.TransactionClient | typeof prisma,
  input: { loanId: string; repaymentId?: string; amount: number; reason: string; appliedById: string },
) {
  const amount = roundMoney(input.amount)
  if (amount <= 0) throw ApiError.badRequest('Late charge amount must be greater than zero.')
  const charge = await tx.lateCharge.create({
    data: {
      loanId: input.loanId,
      repaymentId: input.repaymentId,
      amount,
      reason: input.reason,
      appliedById: input.appliedById,
    },
  })
  await recordTimelineEvent(tx, {
    loanId: input.loanId,
    actorId: input.appliedById,
    actorRole: 'officer',
    eventType: 'late_charge_applied',
    title: `Late charge of ₹${amount} applied`,
    description: input.reason,
  })
  return charge
}

export async function waiveLateCharge(
  tx: Prisma.TransactionClient | typeof prisma,
  input: { lateChargeId: string; waivedById: string; waiverReason: string },
) {
  if (!input.waiverReason?.trim()) {
    throw ApiError.badRequest('A reason is required to waive a late charge.', {
      waiverReason: 'Reason is required.',
    })
  }
  const existing = await tx.lateCharge.findUnique({ where: { id: input.lateChargeId } })
  if (!existing) throw ApiError.notFound(`No late charge found with id "${input.lateChargeId}".`)
  if (existing.status === 'waived') {
    throw ApiError.badRequest('This late charge has already been waived.')
  }
  const updated = await tx.lateCharge.update({
    where: { id: input.lateChargeId },
    data: { status: 'waived', waivedById: input.waivedById, waivedAt: new Date(), waiverReason: input.waiverReason },
  })
  await recordTimelineEvent(tx, {
    loanId: existing.loanId,
    actorId: input.waivedById,
    actorRole: 'officer',
    eventType: 'late_charge_waived',
    title: `Late charge of ₹${existing.amount} waived`,
    description: input.waiverReason,
  })
  return updated
}

// ---------- CSV ----------

export function toCsv<T extends Record<string, unknown>>(rows: T[], columns: { key: keyof T; header: string }[]): string {
  const escape = (value: unknown): string => {
    const str = value === null || value === undefined ? '' : String(value)
    if (/[",\n]/.test(str)) return `"${str.replace(/"/g, '""')}"`
    return str
  }
  const header = columns.map((c) => escape(c.header)).join(',')
  const lines = rows.map((row) => columns.map((c) => escape(row[c.key])).join(','))
  return [header, ...lines].join('\n')
}
