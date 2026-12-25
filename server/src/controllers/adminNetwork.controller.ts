import type { Request, Response } from 'express'
import { prisma } from '../services/prismaClient.js'
import { sendSuccess } from '../utils/apiResponse.js'
import { ApiError } from '../utils/ApiError.js'
import { resolveBranchScope } from '../middleware/adminAuth.js'
import { parsePagination } from '../services/admin/scope.js'

function logAudit(userId: string, action: string, details?: string) {
  return prisma.auditLog.create({ data: { userId, action, details } })
}

// ---------- Centres & Groups (admin oversight — branch-scoped, not officer-owned-only) ----------

export async function getAdminCentreById(req: Request, res: Response) {
  const branchId = resolveBranchScope(req)
  const id = req.params.id as string
  const centre = await prisma.centre.findFirst({
    where: { id, ...(branchId ? { branchId } : {}) },
    include: {
      branch: true,
      assignedOfficer: true,
      groups: { include: { members: true } },
      meetings: { orderBy: { scheduledDate: 'desc' }, take: 20 },
    },
  })
  if (!centre) throw ApiError.notFound(`No centre found with id "${id}" within your authorized scope.`)
  sendSuccess(res, centre)
}

export async function listAdminGroups(req: Request, res: Response) {
  const branchId = resolveBranchScope(req)
  const { centreId } = req.query as { centreId?: string }
  const groups = await prisma.group.findMany({
    where: { ...(centreId ? { centreId } : {}), ...(branchId ? { centre: { branchId } } : {}) },
    include: { centre: true, assignedOfficer: true, members: true },
    orderBy: { createdAt: 'desc' },
  })
  sendSuccess(res, groups)
}

export async function getAdminGroupById(req: Request, res: Response) {
  const branchId = resolveBranchScope(req)
  const id = req.params.id as string
  const group = await prisma.group.findFirst({
    where: { id, ...(branchId ? { centre: { branchId } } : {}) },
    include: {
      centre: true,
      assignedOfficer: true,
      members: { include: { customer: { include: { user: true } } }, orderBy: { joinedAt: 'asc' } },
    },
  })
  if (!group) throw ApiError.notFound(`No group found with id "${id}" within your authorized scope.`)
  sendSuccess(res, group)
}

async function getScopedGroupWithMembers(req: Request, groupId: string) {
  const branchId = resolveBranchScope(req)
  const group = await prisma.group.findFirst({
    where: { id: groupId, ...(branchId ? { centre: { branchId } } : {}) },
    include: { members: true },
  })
  if (!group) throw ApiError.notFound(`No group found with id "${groupId}" within your authorized scope.`)
  return group
}

/** Leader assignment / demotion — admin-level, reuses the exact same role-exclusivity rule as the officer's own endpoint (Phase 7), just branch-scoped instead of officer-owned. */
export async function adminSetMemberRole(req: Request, res: Response) {
  const adminId = req.demoUser!.id
  const groupId = req.params.id as string
  const memberId = req.params.memberId as string
  const { role } = req.body as { role: 'leader' | 'member' }

  const group = await getScopedGroupWithMembers(req, groupId)
  const member = group.members.find((m) => m.id === memberId)
  if (!member) throw ApiError.notFound(`No member found with id "${memberId}" in this group.`)
  if (member.status !== 'active') throw ApiError.badRequest('Only an active member can be assigned a role.')

  if (role === 'leader') {
    const existingLeader = group.members.find((m) => m.role === 'leader' && m.id !== memberId && m.status !== 'exited' && m.status !== 'rejected')
    if (existingLeader) throw ApiError.badRequest("This group already has a leader. Demote the current leader to member first.")
  }

  const updated = await prisma.groupMember.update({ where: { id: memberId }, data: { role } })
  await logAudit(adminId, 'group_member_role_changed', `Member ${memberId} in group ${groupId} set to role "${role}" (admin).`)
  sendSuccess(res, updated, 'Member role updated.')
}

/** Membership exit, admin-level — same semantics as the officer endpoint. */
export async function adminExitMember(req: Request, res: Response) {
  const adminId = req.demoUser!.id
  const groupId = req.params.id as string
  const memberId = req.params.memberId as string
  const { reason } = req.body as { reason?: string }

  const group = await getScopedGroupWithMembers(req, groupId)
  const member = group.members.find((m) => m.id === memberId)
  if (!member) throw ApiError.notFound(`No member found with id "${memberId}" in this group.`)
  if (member.status === 'exited') throw ApiError.badRequest('This member has already exited the group.')

  const updated = await prisma.groupMember.update({ where: { id: memberId }, data: { status: 'exited', exitedAt: new Date() } })
  await logAudit(adminId, 'group_member_exited', `Member ${memberId} exited group ${groupId} (admin)${reason ? ` — ${reason}` : ''}.`)
  sendSuccess(res, updated, 'Member exited from the group.')
}

/**
 * Transfer — a member's full membership history is preserved: the old
 * GroupMember row is marked "exited" (never deleted) and a brand-new one
 * is created in the destination group, exactly like every other
 * append-only ledger pattern in this app (commissions, cash deposits).
 */
export async function adminTransferMember(req: Request, res: Response) {
  const adminId = req.demoUser!.id
  const groupId = req.params.id as string
  const memberId = req.params.memberId as string
  const { toGroupId } = req.body as { toGroupId: string }

  const group = await getScopedGroupWithMembers(req, groupId)
  const member = group.members.find((m) => m.id === memberId)
  if (!member) throw ApiError.notFound(`No member found with id "${memberId}" in this group.`)
  if (member.status !== 'active') throw ApiError.badRequest('Only an active member can be transferred.')

  const destination = await getScopedGroupWithMembers(req, toGroupId)
  const alreadyThere = destination.members.find((m) => m.customerId === member.customerId && m.status !== 'exited' && m.status !== 'rejected')
  if (alreadyThere) throw ApiError.badRequest('This customer is already a member of the destination group.')

  const [, created] = await prisma.$transaction([
    prisma.groupMember.update({ where: { id: memberId }, data: { status: 'exited', exitedAt: new Date() } }),
    prisma.groupMember.create({ data: { groupId: toGroupId, customerId: member.customerId, role: 'member', status: 'active', verifiedById: adminId, verifiedAt: new Date() } }),
  ])

  await logAudit(adminId, 'group_member_transferred', `Member (customer ${member.customerId}) transferred from group ${groupId} to ${toGroupId}.`)
  sendSuccess(res, created, 'Member transferred.')
}

// ---------- Field Officer directory & lifecycle ----------

export async function listAdminOfficers(req: Request, res: Response) {
  const branchId = resolveBranchScope(req)
  const { page, pageSize, skip, take } = parsePagination(req)
  const where = { officerProfile: branchId ? { branchId } : {} }

  const [items, total] = await Promise.all([
    prisma.user.findMany({
      where,
      include: {
        officerProfile: { include: { branch: true } },
        _count: { select: { assignedCustomers: true, assignedCentres: true, assignedGroups: true } },
      },
      orderBy: { name: 'asc' },
      skip,
      take,
    }),
    prisma.user.count({ where }),
  ])
  sendSuccess(res, { items, total, page, pageSize })
}

export async function getAdminOfficerById(req: Request, res: Response) {
  const branchId = resolveBranchScope(req)
  const id = req.params.id as string
  const officer = await prisma.user.findFirst({
    where: { id, officerProfile: branchId ? { branchId } : {} },
    include: {
      officerProfile: { include: { branch: true } },
      assignedCustomers: { select: { id: true, user: { select: { name: true } }, kycStatus: true } },
      assignedCentres: { select: { id: true, name: true } },
      assignedGroups: { select: { id: true, name: true, status: true } },
    },
  })
  if (!officer) throw ApiError.notFound(`No officer found with id "${id}" within your authorized scope.`)

  const [openTasks, visitsToday, leadsOpen] = await Promise.all([
    prisma.task.count({ where: { officerId: officer.id, status: 'pending' } }),
    prisma.fieldVisit.count({
      where: { officerId: officer.id, scheduledDate: { gte: new Date(new Date().setHours(0, 0, 0, 0)), lt: new Date(new Date().setHours(24, 0, 0, 0)) } },
    }),
    prisma.lead.count({ where: { assignedOfficerId: officer.id, status: { in: ['new', 'contacted', 'qualified'] } } }),
  ])

  sendSuccess(res, { ...officer, workload: { openTasks, visitsToday, leadsOpen } })
}

// `:id` here is the officer's User.id — the same id listAdminOfficers/getAdminOfficerById return — not OfficerProfile.id, so the frontend never needs two different ids for the same officer.
export async function updateAdminOfficer(req: Request, res: Response) {
  const adminId = req.demoUser!.id
  const branchId = resolveBranchScope(req)
  const userId = req.params.id as string
  const existing = await prisma.officerProfile.findFirst({ where: { userId, ...(branchId ? { branchId } : {}) } })
  if (!existing) throw ApiError.notFound(`No officer found with id "${userId}" within your authorized scope.`)

  const patch = req.body as Partial<{ assignedArea: string; branchId: string; isActive: boolean }>
  if (patch.branchId && branchId && patch.branchId !== branchId) {
    throw ApiError.forbidden('You cannot reassign an officer to a branch outside your own.')
  }

  const updated = await prisma.officerProfile.update({ where: { userId }, data: patch })
  await logAudit(
    adminId,
    'officer_updated',
    `Officer ${userId} updated${patch.isActive === false ? ' (suspended)' : patch.isActive === true ? ' (reactivated)' : ''}.`,
  )
  sendSuccess(res, updated, 'Officer updated.')
}

/** Administrative task assignment — reuses the existing Task model (Phase 9), just with assignedById set so it's distinguishable from an officer's own self-created tasks. */
export async function assignAdminTask(req: Request, res: Response) {
  const adminId = req.demoUser!.id
  const branchId = resolveBranchScope(req)
  const { officerId, title, description, dueDate, priority } = req.body as {
    officerId: string
    title: string
    description?: string
    dueDate?: string
    priority?: 'low' | 'medium' | 'high'
  }

  if (branchId) {
    const officer = await prisma.officerProfile.findFirst({ where: { userId: officerId, branchId } })
    if (!officer) throw ApiError.forbidden('That officer is outside your branch.')
  }

  const task = await prisma.task.create({
    data: { officerId, title, description, dueDate: dueDate ? new Date(dueDate) : undefined, priority: priority ?? 'medium', assignedById: adminId },
  })
  await logAudit(adminId, 'admin_task_assigned', `Task "${title}" assigned to officer ${officerId}.`)
  sendSuccess(res, task, 'Task assigned.', 201)
}
