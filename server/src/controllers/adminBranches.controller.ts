import type { Request, Response } from 'express'
import { prisma } from '../services/prismaClient.js'
import { sendSuccess } from '../utils/apiResponse.js'
import { ApiError } from '../utils/ApiError.js'
import { resolveBranchScope } from '../middleware/adminAuth.js'
import { resolveOfficerIdScope, parseDateRange } from '../services/admin/scope.js'
import { computeLoanDpd, computeParSummary } from '../services/collections.js'

function logAudit(userId: string, action: string, details?: string) {
  return prisma.auditLog.create({ data: { userId, action, details } })
}

export async function listAdminBranches(_req: Request, res: Response) {
  const branches = await prisma.branch.findMany({
    include: { _count: { select: { officers: true, centres: true } } },
    orderBy: { name: 'asc' },
  })
  sendSuccess(res, branches)
}

export async function createBranch(req: Request, res: Response) {
  const adminId = req.demoUser!.id
  const branch = await prisma.branch.create({ data: req.body })
  await logAudit(adminId, 'branch_created', `Branch "${branch.name}" created.`)
  sendSuccess(res, branch, 'Branch created.', 201)
}

export async function updateBranch(req: Request, res: Response) {
  const adminId = req.demoUser!.id
  const id = req.params.id as string
  const existing = await prisma.branch.findUnique({ where: { id } })
  if (!existing) throw ApiError.notFound(`No branch found with id "${id}".`)

  const patch = req.body as Partial<{
    name: string
    city: string
    state: string
    address: string
    phone: string
    hours: string
    lat: number
    lng: number
    isActive: boolean
  }>

  // Prevent unsafe deactivation: a branch with any active officer, centre,
  // or outstanding loan cannot be deactivated — deactivating never deletes
  // anything, but it must not silently orphan live operational dependents.
  if (patch.isActive === false && existing.isActive) {
    const [activeOfficers, activeCentres, activeLoans] = await Promise.all([
      prisma.officerProfile.count({ where: { branchId: id, isActive: true } }),
      prisma.centre.count({ where: { branchId: id, status: 'active' } }),
      prisma.loan.count({ where: { status: 'active', customer: { assignedOfficer: { officerProfile: { branchId: id } } } } }),
    ])
    if (activeOfficers > 0 || activeCentres > 0 || activeLoans > 0) {
      throw ApiError.badRequest(
        `Cannot deactivate this branch: it still has ${activeOfficers} active officer(s), ${activeCentres} active centre(s), and ${activeLoans} active loan(s). Reassign or close these first.`,
      )
    }
  }

  const updated = await prisma.branch.update({ where: { id }, data: patch })
  await logAudit(adminId, 'branch_updated', `Branch ${id} updated${patch.isActive === false ? ' (deactivated)' : patch.isActive === true ? ' (reactivated)' : ''}.`)
  sendSuccess(res, updated, 'Branch updated.')
}

/** Branch-specific dashboard: identical KPI shape to the org-wide executive dashboard, forced to this one branch regardless of the admin's own scope (an unscoped admin drilling into one branch; a branch-scoped admin only ever reaches their own branch anyway via resolveBranchScope). */
export async function getBranchDashboard(req: Request, res: Response) {
  const ownScope = resolveBranchScope(req)
  const branchId = req.params.id as string
  if (ownScope && ownScope !== branchId) {
    throw ApiError.forbidden('You can only view the dashboard for your own branch.')
  }

  const branch = await prisma.branch.findUnique({ where: { id: branchId } })
  if (!branch) throw ApiError.notFound(`No branch found with id "${branchId}".`)

  const officerIdScope = await resolveOfficerIdScope(branchId)
  const { from, to } = parseDateRange(req)
  const now = new Date()
  const officerFilter = { assignedOfficerId: { in: officerIdScope! } }

  const [customersCount, activeLoans, applicationsCount, pendingApprovalsCount, disbursedInPeriod, officersCount, centresCount, groupsCount] =
    await Promise.all([
      prisma.customerProfile.count({ where: officerFilter }),
      prisma.loan.findMany({
        where: { status: 'active', customer: officerFilter },
        select: { outstandingAmount: true, repayments: { select: { dueDate: true, status: true } } },
      }),
      prisma.loanApplication.count({ where: officerFilter }),
      prisma.loanApplication.count({ where: { currentStage: 'recommended_for_review', ...officerFilter } }),
      prisma.loan.aggregate({
        where: { disbursedAt: { gte: from, lte: to }, customer: officerFilter },
        _sum: { principal: true },
        _count: true,
      }),
      prisma.officerProfile.count({ where: { branchId } }),
      prisma.centre.count({ where: { branchId } }),
      prisma.group.count({ where: { centre: { branchId } } }),
    ])

  const loansWithDpd = activeLoans.map((loan) => ({ outstandingAmount: loan.outstandingAmount, dpd: computeLoanDpd(loan.repayments, now) }))
  const parSummary = computeParSummary(loansWithDpd)

  sendSuccess(res, {
    branch: { id: branch.id, name: branch.name, isActive: branch.isActive },
    period: { from: from.toISOString(), to: to.toISOString() },
    customers: { total: customersCount },
    loans: { activeCount: activeLoans.length, outstandingPortfolio: parSummary.totalOutstanding },
    applications: { total: applicationsCount, pendingApprovals: pendingApprovalsCount },
    disbursements: { count: disbursedInPeriod._count, amount: disbursedInPeriod._sum.principal ?? 0 },
    portfolioRisk: { par30: parSummary.par30, par60: parSummary.par60, par90: parSummary.par90 },
    network: { officers: officersCount, centres: centresCount, groups: groupsCount },
  })
}
