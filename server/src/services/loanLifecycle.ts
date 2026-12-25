import { prisma } from './prismaClient.js'
import { ApiError } from '../utils/ApiError.js'
import { calculateEmi } from './loanCalculations.js'
import type { Prisma } from '@prisma/client'

export const APPLICATION_STAGES = [
  'submitted',
  'kyc_verification',
  'credit_assessment',
  'field_verification',
  'recommended_for_review',
  'returned_to_customer',
  'approved',
  'agreement_pending',
  'agreement_signed',
  'disbursed',
  'rejected',
] as const

export type ApplicationStage = (typeof APPLICATION_STAGES)[number]

// Maps each stage to the set of stages it may legally move to next. Enforced
// server-side so no client (customer, officer, or an admin test fixture) can
// skip steps in the loan lifecycle.
const STAGE_TRANSITIONS: Record<ApplicationStage, ApplicationStage[]> = {
  submitted: ['kyc_verification', 'credit_assessment', 'returned_to_customer', 'rejected'],
  kyc_verification: ['credit_assessment', 'returned_to_customer', 'rejected'],
  credit_assessment: ['field_verification', 'returned_to_customer', 'rejected'],
  field_verification: ['recommended_for_review', 'returned_to_customer', 'rejected'],
  recommended_for_review: ['approved', 'rejected', 'returned_to_customer'],
  returned_to_customer: ['submitted', 'kyc_verification', 'credit_assessment', 'field_verification'],
  approved: ['agreement_pending'],
  agreement_pending: ['agreement_signed', 'rejected'],
  agreement_signed: ['disbursed'],
  disbursed: [],
  rejected: [],
}

export function assertStageTransition(current: string, next: ApplicationStage) {
  const from = current as ApplicationStage
  const allowed = STAGE_TRANSITIONS[from]
  if (!allowed) {
    throw ApiError.badRequest(`Unknown current application stage "${current}".`)
  }
  if (!allowed.includes(next)) {
    throw ApiError.badRequest(
      `Cannot move application from "${current}" to "${next}". Allowed next stages: ${
        allowed.length ? allowed.join(', ') : 'none (terminal stage)'
      }.`,
    )
  }
}

interface RecordTimelineEventInput {
  applicationId?: string
  loanId?: string
  customerId?: string
  actorId?: string | null
  actorRole?: string | null
  eventType: string
  title: string
  description?: string
}

export function recordTimelineEvent(
  tx: Prisma.TransactionClient | typeof prisma,
  input: RecordTimelineEventInput,
) {
  return tx.loanTimelineEvent.create({
    data: {
      applicationId: input.applicationId,
      loanId: input.loanId,
      customerId: input.customerId,
      actorId: input.actorId ?? undefined,
      actorRole: input.actorRole ?? undefined,
      eventType: input.eventType,
      title: input.title,
      description: input.description,
    },
  })
}

const MONTH_IN_MS = 30 * 24 * 60 * 60 * 1000

/**
 * Generates a monthly flat-EMI repayment schedule for a freshly disbursed
 * loan. Matches the existing seed-data shape (one row per installment, no
 * principal/interest split stored — that split is computed on demand by the
 * public EMI calculator / product detail preview, never persisted).
 */
export function buildRepaymentScheduleInput(
  loanId: string,
  emi: number,
  tenureMonths: number,
  startDate: Date,
): Prisma.RepaymentCreateManyInput[] {
  const rows: Prisma.RepaymentCreateManyInput[] = []
  for (let installmentNo = 1; installmentNo <= tenureMonths; installmentNo++) {
    const dueDate = new Date(startDate.getTime() + installmentNo * MONTH_IN_MS)
    rows.push({
      loanId,
      installmentNo,
      dueDate,
      amount: Math.round(emi),
      status: 'due',
    })
  }
  return rows
}

export function roundEmi(value: number): number {
  return Math.round(value)
}

export { calculateEmi }

const NOC_EPSILON = 0.5

/**
 * Called after any repayment is recorded as paid. If the loan's outstanding
 * balance has reached zero, closes the loan and issues a (demo) NOC exactly
 * once — safe to call repeatedly since it checks nocIssued/status first.
 */
export async function maybeCloseLoanAndIssueNoc(
  tx: Prisma.TransactionClient | typeof prisma,
  loanId: string,
) {
  const loan = await tx.loan.findUniqueOrThrow({ where: { id: loanId } })
  if (loan.status === 'closed' || loan.outstandingAmount > NOC_EPSILON) {
    return loan
  }

  const nocCertificateNo = `TVX-NOC-${loan.id.slice(-6).toUpperCase()}-${new Date().getFullYear()}`
  const closedAt = new Date()

  const updated = await tx.loan.update({
    where: { id: loanId },
    data: {
      status: 'closed',
      outstandingAmount: 0,
      repaymentProgressPercent: 100,
      closedAt,
      nocIssued: true,
      nocCertificateNo,
      nocIssuedAt: closedAt,
    },
  })

  await recordTimelineEvent(tx, {
    loanId,
    applicationId: loan.applicationId ?? undefined,
    eventType: 'loan_closed',
    title: 'Loan closed',
    description: 'All installments repaid. Outstanding balance is now zero.',
  })
  await recordTimelineEvent(tx, {
    loanId,
    applicationId: loan.applicationId ?? undefined,
    eventType: 'noc_issued',
    title: 'No Objection Certificate issued',
    description: `Certificate ${nocCertificateNo} issued (demo — not a legally valid document).`,
  })

  return updated
}
