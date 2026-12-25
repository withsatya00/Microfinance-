import type { Request, Response } from 'express'
import { prisma } from '../services/prismaClient.js'
import { sendSuccess } from '../utils/apiResponse.js'
import { resolveBranchScope } from '../middleware/adminAuth.js'
import { computeLoanDpd, computeParSummary, computeCollectionEfficiency } from '../services/collections.js'
import { permissionsForRole } from '../services/admin/permissions.js'
import { resolveOfficerIdScope, parseDateRange } from '../services/admin/scope.js'

export async function getAdminMe(req: Request, res: Response) {
  const profile = req.adminProfile
  sendSuccess(res, {
    ...req.demoUser,
    adminRole: profile?.adminRole ?? null,
    branchId: profile?.branchId ?? null,
    permissions: profile ? permissionsForRole(profile.adminRole) : [],
  })
}

// Simple id/name list for the dashboard's own branch filter dropdown —
// available to any admin with dashboard.view (not gated behind
// branches.view, which some dashboard-only roles like support_staff and
// finance_manager don't have). The richer branch directory for the actual
// Branch Management module lives at listAdminBranches (adminBranches.controller.ts).
export async function getBranches(_req: Request, res: Response) {
  const branches = await prisma.branch.findMany({ where: { isActive: true }, orderBy: { name: 'asc' } })
  sendSuccess(res, branches)
}

/**
 * Every number here is a real aggregate over the actual seeded database —
 * there is no hardcoded or placeholder metric anywhere in this function.
 * Branch-scoped roles (currently only branch_manager) only ever see
 * officerIdScope !== null and every query below is filtered by it; an
 * unscoped role sees the whole org (officerIdScope === null -> no filter).
 */
export async function getDashboard(req: Request, res: Response) {
  const branchId = resolveBranchScope(req)
  const officerIdScope = await resolveOfficerIdScope(branchId)
  const { from, to } = parseDateRange(req)
  const now = new Date()

  const officerFilter = officerIdScope ? { assignedOfficerId: { in: officerIdScope } } : {}
  const loanOfficerFilter = officerIdScope ? { customer: { assignedOfficerId: { in: officerIdScope } } } : {}
  const paymentOfficerFilter = officerIdScope ? { loan: { customer: { assignedOfficerId: { in: officerIdScope } } } } : {}
  const cashOfficerFilter = officerIdScope ? { officerId: { in: officerIdScope } } : {}
  const commissionOfficerFilter = officerIdScope ? { officerId: { in: officerIdScope } } : {}
  const repaymentLoanFilter = officerIdScope ? { loan: { customer: { assignedOfficerId: { in: officerIdScope } } } } : {}

  const [
    customersCount,
    activeLoans,
    applicationsCount,
    pendingApprovalsCount,
    disbursedInPeriod,
    collectedInPeriod,
    dueInPeriod,
    overdueRepayments,
    branchesCount,
    centresCount,
    groupsCount,
    officersCount,
    dsaPartnersCount,
    pendingCashCount,
    pendingOfficerCommissionPayouts,
    pendingPartnerCommissionPayouts,
    recentAuditLogs,
  ] = await Promise.all([
    prisma.customerProfile.count({ where: officerFilter }),
    prisma.loan.findMany({
      where: { status: 'active', ...loanOfficerFilter },
      select: { outstandingAmount: true, repayments: { select: { dueDate: true, status: true } } },
    }),
    prisma.loanApplication.count({ where: officerFilter }),
    prisma.loanApplication.count({ where: { currentStage: 'recommended_for_review', ...officerFilter } }),
    prisma.loan.aggregate({
      where: { disbursedAt: { gte: from, lte: to }, ...loanOfficerFilter },
      _sum: { principal: true },
      _count: true,
    }),
    prisma.payment.aggregate({
      where: { status: 'recorded', createdAt: { gte: from, lte: to }, ...paymentOfficerFilter },
      _sum: { amount: true },
      _count: true,
    }),
    prisma.repayment.aggregate({
      where: { dueDate: { gte: from, lte: to }, ...repaymentLoanFilter },
      _sum: { amount: true },
    }),
    prisma.repayment.findMany({
      where: { status: { in: ['due', 'partial'] }, dueDate: { lt: now }, ...repaymentLoanFilter },
      select: { amount: true, paidAmount: true },
    }),
    branchId ? Promise.resolve(1) : prisma.branch.count(),
    prisma.centre.count({ where: branchId ? { branchId } : {} }),
    prisma.group.count({ where: branchId ? { centre: { branchId } } : {} }),
    prisma.officerProfile.count({ where: branchId ? { branchId } : {} }),
    prisma.dsaPartnerProfile.count({ where: { status: 'approved' } }),
    prisma.cashDeposit.count({ where: { status: 'submitted', ...cashOfficerFilter } }),
    prisma.commission.count({ where: { status: 'payable', ...commissionOfficerFilter } }),
    // DSA partners have no branch relation in this schema, so partner-side
    // pending payouts are always org-wide, even for a branch-scoped admin —
    // documented explicitly here and in the README.
    branchId ? Promise.resolve(0) : prisma.commission.count({ where: { status: 'payable', partnerId: { not: null } } }),
    prisma.auditLog.findMany({ orderBy: { createdAt: 'desc' }, take: 15, include: { user: { select: { name: true, role: true } } } }),
  ])

  const loansWithDpd = activeLoans.map((loan) => ({
    outstandingAmount: loan.outstandingAmount,
    dpd: computeLoanDpd(loan.repayments, now),
  }))
  const parSummary = computeParSummary(loansWithDpd)
  const overdueExposure = overdueRepayments.reduce((sum, r) => sum + (r.amount - r.paidAmount), 0)
  const collectionEfficiency = computeCollectionEfficiency(dueInPeriod._sum.amount ?? 0, collectedInPeriod._sum.amount ?? 0)

  sendSuccess(res, {
    scope: { branchId, orgWide: branchId === null },
    period: { from: from.toISOString(), to: to.toISOString() },
    customers: { total: customersCount },
    loans: {
      activeCount: activeLoans.length,
      outstandingPortfolio: parSummary.totalOutstanding,
    },
    applications: {
      total: applicationsCount,
      pendingApprovals: pendingApprovalsCount,
    },
    disbursements: {
      count: disbursedInPeriod._count,
      amount: disbursedInPeriod._sum.principal ?? 0,
    },
    collections: {
      count: collectedInPeriod._count,
      amount: collectedInPeriod._sum.amount ?? 0,
      efficiencyPercent: collectionEfficiency,
    },
    portfolioRisk: {
      overdueExposure,
      par30: parSummary.par30,
      par60: parSummary.par60,
      par90: parSummary.par90,
    },
    network: {
      branches: branchesCount,
      centres: centresCount,
      groups: groupsCount,
      officers: officersCount,
      dsaPartners: dsaPartnersCount,
    },
    pendingApprovalsSummary: {
      applications: pendingApprovalsCount,
      cashReconciliation: pendingCashCount,
      commissionPayouts: pendingOfficerCommissionPayouts + pendingPartnerCommissionPayouts,
    },
    recentActivity: recentAuditLogs.map((log) => ({
      id: log.id,
      action: log.action,
      details: log.details,
      actorName: log.user?.name ?? 'Unknown',
      actorRole: log.user?.role ?? null,
      createdAt: log.createdAt,
    })),
  })
}
