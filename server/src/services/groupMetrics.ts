import type { Loan, Repayment } from '@prisma/client'

export interface GroupPerformanceMetrics {
  memberCount: number
  activeMemberCount: number
  totalDisbursed: number
  totalOutstanding: number
  overdueCount: number
  overdueAmount: number
  collectionRatePercent: number
  attendanceRatePercent: number | null
  riskLevel: 'low' | 'medium' | 'high'
}

type LoanWithRepayments = Loan & { repayments: Repayment[] }

// Indicative, display-only risk heuristic for this demo — not a regulatory or
// credit-policy threshold. Flags a group for field-officer attention when a
// meaningful share of its group-linked principal is overdue.
const RISK_OVERDUE_RATIO_HIGH = 0.2
const RISK_OVERDUE_RATIO_MEDIUM = 0

export function computeGroupMetrics(
  memberCount: number,
  activeMemberCount: number,
  loans: LoanWithRepayments[],
  attendance: { present: boolean }[],
): GroupPerformanceMetrics {
  const now = new Date()

  const totalDisbursed = loans.reduce((sum, loan) => sum + loan.principal, 0)
  const totalOutstanding = loans
    .filter((loan) => loan.status === 'active')
    .reduce((sum, loan) => sum + loan.outstandingAmount, 0)
  const totalPaid = loans.reduce((sum, loan) => sum + loan.paidAmount, 0)

  const overdueRepayments = loans.flatMap((loan) =>
    loan.repayments.filter((r) => r.status === 'due' && new Date(r.dueDate) < now),
  )
  const overdueCount = overdueRepayments.length
  const overdueAmount = overdueRepayments.reduce((sum, r) => sum + r.amount, 0)

  const collectionRatePercent =
    totalDisbursed > 0 ? Math.round((totalPaid / (totalPaid + totalOutstanding || 1)) * 100) : 0

  const attendanceRatePercent =
    attendance.length > 0
      ? Math.round((attendance.filter((a) => a.present).length / attendance.length) * 100)
      : null

  const overdueRatio = totalOutstanding > 0 ? overdueAmount / totalOutstanding : 0
  const riskLevel: GroupPerformanceMetrics['riskLevel'] =
    overdueRatio > RISK_OVERDUE_RATIO_HIGH
      ? 'high'
      : overdueRatio > RISK_OVERDUE_RATIO_MEDIUM
        ? 'medium'
        : 'low'

  return {
    memberCount,
    activeMemberCount,
    totalDisbursed,
    totalOutstanding,
    overdueCount,
    overdueAmount,
    collectionRatePercent,
    attendanceRatePercent,
    riskLevel,
  }
}

export function generateCentreCode(): string {
  return `CTR-${Math.floor(1000 + Math.random() * 9000)}`
}

export function generateGroupCode(): string {
  return `GRP-${Math.floor(1000 + Math.random() * 9000)}`
}
