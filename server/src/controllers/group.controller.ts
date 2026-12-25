import type { Request, Response } from 'express'
import { prisma } from '../services/prismaClient.js'
import { sendSuccess } from '../utils/apiResponse.js'
import { ApiError } from '../utils/ApiError.js'
import { computeGroupMetrics, generateGroupCode } from '../services/groupMetrics.js'
import { dispatchEventCommunication } from '../services/communication/events.js'

function logAudit(userId: string, action: string, details?: string) {
  return prisma.auditLog.create({ data: { userId, action, details } })
}

async function getOwnedCentre(officerId: string, centreId: string) {
  const centre = await prisma.centre.findFirst({ where: { id: centreId, assignedOfficerId: officerId } })
  if (!centre) throw ApiError.notFound(`No centre found with id "${centreId}" assigned to you.`)
  return centre
}

async function getOwnedGroup(officerId: string, groupId: string) {
  const group = await prisma.group.findFirst({
    where: { id: groupId, assignedOfficerId: officerId },
    include: { members: true },
  })
  if (!group) throw ApiError.notFound(`No group found with id "${groupId}" assigned to you.`)
  return group
}

// ---------- Centres ----------

export async function listCentres(req: Request, res: Response) {
  const officerId = req.demoUser!.id
  const centres = await prisma.centre.findMany({
    where: { assignedOfficerId: officerId },
    include: { branch: true, groups: true },
    orderBy: { createdAt: 'desc' },
  })
  sendSuccess(res, centres)
}

export async function getCentreById(req: Request, res: Response) {
  const officerId = req.demoUser!.id
  const id = req.params.id as string
  const centre = await prisma.centre.findFirst({
    where: { id, assignedOfficerId: officerId },
    include: {
      branch: true,
      groups: { include: { members: true } },
      meetings: { orderBy: { scheduledDate: 'desc' } },
    },
  })
  if (!centre) throw ApiError.notFound(`No centre found with id "${id}" assigned to you.`)
  sendSuccess(res, centre)
}

// ---------- Groups ----------

export async function listGroups(req: Request, res: Response) {
  const officerId = req.demoUser!.id
  const { centreId } = req.query as { centreId?: string }
  const groups = await prisma.group.findMany({
    where: { assignedOfficerId: officerId, ...(centreId ? { centreId } : {}) },
    include: { centre: true, members: true },
    orderBy: { createdAt: 'desc' },
  })
  sendSuccess(res, groups)
}

export async function createGroup(req: Request, res: Response) {
  const officerId = req.demoUser!.id
  const { centreId, name, type, minMembers, maxMembers } = req.body as {
    centreId: string
    name: string
    type: 'JLG' | 'SHG'
    minMembers?: number
    maxMembers?: number
  }
  await getOwnedCentre(officerId, centreId)

  const min = minMembers ?? 5
  const max = maxMembers ?? 10
  if (min > max) {
    throw ApiError.badRequest('Minimum members cannot be greater than maximum members.', {
      minMembers: 'Must be less than or equal to maximum members.',
    })
  }

  const group = await prisma.group.create({
    data: {
      code: generateGroupCode(),
      name,
      type,
      centreId,
      assignedOfficerId: officerId,
      minMembers: min,
      maxMembers: max,
      status: 'forming',
    },
  })

  await logAudit(officerId, 'group_created', `Group ${group.id} (${group.name}) created in centre ${centreId}.`)
  sendSuccess(res, group, 'Group created successfully.', 201)
}

export async function getGroupById(req: Request, res: Response) {
  const officerId = req.demoUser!.id
  const id = req.params.id as string
  const group = await prisma.group.findFirst({
    where: { id, assignedOfficerId: officerId },
    include: {
      centre: true,
      members: {
        include: { customer: { include: { user: true } } },
        orderBy: { joinedAt: 'asc' },
      },
      loans: { include: { repayments: true, product: true, customer: { include: { user: true } } } },
      loanApplications: { include: { product: true, customer: { include: { user: true } } } },
    },
  })
  if (!group) throw ApiError.notFound(`No group found with id "${id}" assigned to you.`)

  const activeMembers = group.members.filter((m) => m.status === 'active')
  const customerIds = group.members.map((m) => m.customerId)
  const attendance = await prisma.meetingAttendance.findMany({
    where: { customerId: { in: customerIds }, meeting: { centreId: group.centreId } },
    select: { present: true },
  })

  const metrics = computeGroupMetrics(group.members.length, activeMembers.length, group.loans, attendance)

  sendSuccess(res, { ...group, metrics })
}

export async function updateGroup(req: Request, res: Response) {
  const officerId = req.demoUser!.id
  const id = req.params.id as string
  await getOwnedGroup(officerId, id)

  const updated = await prisma.group.update({ where: { id }, data: req.body })
  await logAudit(officerId, 'group_updated', `Group ${id} updated.`)
  sendSuccess(res, updated, 'Group updated successfully.')
}

// ---------- Members ----------

export async function enrollMember(req: Request, res: Response) {
  const officerId = req.demoUser!.id
  const groupId = req.params.id as string
  const { customerId, role } = req.body as { customerId: string; role?: 'leader' | 'member' }

  const group = await getOwnedGroup(officerId, groupId)

  const customer = await prisma.customerProfile.findFirst({
    where: { id: customerId, assignedOfficerId: officerId },
  })
  if (!customer) {
    throw ApiError.notFound(`No customer found with id "${customerId}" assigned to you.`)
  }

  const existingMembership = group.members.find(
    (m) => m.customerId === customerId && m.status !== 'exited' && m.status !== 'rejected',
  )
  if (existingMembership) {
    throw ApiError.badRequest('This customer is already a member of this group.')
  }

  const activeOrPendingCount = group.members.filter(
    (m) => m.status === 'active' || m.status === 'pending',
  ).length
  if (activeOrPendingCount >= group.maxMembers) {
    throw ApiError.badRequest(
      `This group has reached its configured maximum of ${group.maxMembers} members.`,
    )
  }

  if (role === 'leader') {
    const existingLeader = group.members.find(
      (m) => m.role === 'leader' && m.status !== 'exited' && m.status !== 'rejected',
    )
    if (existingLeader) {
      throw ApiError.badRequest(
        'This group already has a leader. Change the existing leader\'s role before assigning a new one.',
      )
    }
  }

  const member = await prisma.groupMember.create({
    data: { groupId, customerId, role: role ?? 'member', status: 'pending' },
  })

  await logAudit(officerId, 'group_member_enrolled', `Customer ${customerId} enrolled in group ${groupId}.`)
  sendSuccess(res, member, 'Member enrolled. Pending verification.', 201)
}

export async function verifyMember(req: Request, res: Response) {
  const officerId = req.demoUser!.id
  const groupId = req.params.id as string
  const memberId = req.params.memberId as string
  const { status, reason } = req.body as { status: 'active' | 'rejected'; reason?: string }

  const group = await getOwnedGroup(officerId, groupId)
  const member = group.members.find((m) => m.id === memberId)
  if (!member) throw ApiError.notFound(`No member found with id "${memberId}" in this group.`)
  if (member.status !== 'pending') {
    throw ApiError.badRequest(`Member is already "${member.status}", not pending.`)
  }

  const updated = await prisma.groupMember.update({
    where: { id: memberId },
    data: { status, verifiedById: officerId, verifiedAt: new Date() },
  })

  if (status === 'active' && group.status === 'forming') {
    const activeCount = await prisma.groupMember.count({ where: { groupId, status: 'active' } })
    if (activeCount >= group.minMembers) {
      await prisma.group.update({ where: { id: groupId }, data: { status: 'active' } })
    }
  }

  await logAudit(officerId, 'group_member_verified', `Member ${memberId} in group ${groupId} marked "${status}"${reason ? ` — ${reason}` : ''}.`)
  sendSuccess(res, updated, `Member marked "${status}".`)
}

export async function setMemberRole(req: Request, res: Response) {
  const officerId = req.demoUser!.id
  const groupId = req.params.id as string
  const memberId = req.params.memberId as string
  const { role } = req.body as { role: 'leader' | 'member' }

  const group = await getOwnedGroup(officerId, groupId)
  const member = group.members.find((m) => m.id === memberId)
  if (!member) throw ApiError.notFound(`No member found with id "${memberId}" in this group.`)
  if (member.status !== 'active') {
    throw ApiError.badRequest('Only an active member can be assigned a role.')
  }

  if (role === 'leader') {
    const existingLeader = group.members.find(
      (m) => m.role === 'leader' && m.id !== memberId && m.status !== 'exited' && m.status !== 'rejected',
    )
    if (existingLeader) {
      throw ApiError.badRequest(
        'This group already has a leader. Demote the current leader to member first.',
      )
    }
  }

  const updated = await prisma.groupMember.update({ where: { id: memberId }, data: { role } })
  await logAudit(officerId, 'group_member_role_changed', `Member ${memberId} in group ${groupId} set to role "${role}".`)
  sendSuccess(res, updated, 'Member role updated.')
}

export async function exitMember(req: Request, res: Response) {
  const officerId = req.demoUser!.id
  const groupId = req.params.id as string
  const memberId = req.params.memberId as string
  const { reason } = req.body as { reason?: string }

  const group = await getOwnedGroup(officerId, groupId)
  const member = group.members.find((m) => m.id === memberId)
  if (!member) throw ApiError.notFound(`No member found with id "${memberId}" in this group.`)
  if (member.status === 'exited') {
    throw ApiError.badRequest('This member has already exited the group.')
  }

  const updated = await prisma.groupMember.update({
    where: { id: memberId },
    data: { status: 'exited', exitedAt: new Date() },
  })

  await logAudit(officerId, 'group_member_exited', `Member ${memberId} exited group ${groupId}${reason ? ` — ${reason}` : ''}.`)
  sendSuccess(res, updated, 'Member exited from the group.')
}

// ---------- Member-wise collections (reuses the existing repayment service) ----------

export async function listGroupCollections(req: Request, res: Response) {
  const officerId = req.demoUser!.id
  const groupId = req.params.id as string
  await getOwnedGroup(officerId, groupId)

  const collections = await prisma.repayment.findMany({
    where: { status: { in: ['due', 'partial'] }, loan: { groupId } },
    include: { loan: { include: { customer: { include: { user: true } }, product: true } } },
    orderBy: { dueDate: 'asc' },
  })
  sendSuccess(res, collections)
}

// ---------- Centre meetings ----------

export async function listCentreMeetings(req: Request, res: Response) {
  const officerId = req.demoUser!.id
  const centreId = req.params.id as string
  await getOwnedCentre(officerId, centreId)

  const meetings = await prisma.centreMeeting.findMany({
    where: { centreId },
    orderBy: { scheduledDate: 'desc' },
  })
  sendSuccess(res, meetings)
}

export async function createMeeting(req: Request, res: Response) {
  const officerId = req.demoUser!.id
  const centreId = req.params.id as string
  await getOwnedCentre(officerId, centreId)

  const { scheduledDate, agenda } = req.body as { scheduledDate: string; agenda?: string }
  const meeting = await prisma.centreMeeting.create({
    data: {
      centreId,
      scheduledDate: new Date(scheduledDate),
      agenda,
      officerId,
      status: 'scheduled',
    },
  })

  await logAudit(officerId, 'meeting_scheduled', `Meeting ${meeting.id} scheduled for centre ${centreId}.`)

  // Broadcast is scoped strictly to this officer's own centre's active
  // group members — never an arbitrary recipient list — so it can't be
  // used as a general bulk-messaging vector.
  const members = await prisma.groupMember.findMany({
    where: { status: 'active', group: { centreId } },
    select: { customerId: true },
  })
  for (const member of members) {
    await dispatchEventCommunication({
      eventType: 'meeting_scheduled',
      dedupSuffix: `${meeting.id}:${member.customerId}`,
      recipient: { customerId: member.customerId },
      variables: { scheduledDate: new Date(scheduledDate).toLocaleDateString('en-IN'), agenda: agenda ?? '' },
    })
  }

  sendSuccess(res, meeting, 'Meeting scheduled successfully.', 201)
}

async function getOwnedMeeting(officerId: string, meetingId: string) {
  const meeting = await prisma.centreMeeting.findFirst({
    where: { id: meetingId, centre: { assignedOfficerId: officerId } },
  })
  if (!meeting) throw ApiError.notFound(`No meeting found with id "${meetingId}" assigned to you.`)
  return meeting
}

export async function getMeetingById(req: Request, res: Response) {
  const officerId = req.demoUser!.id
  const id = req.params.id as string
  await getOwnedMeeting(officerId, id)

  const meeting = await prisma.centreMeeting.findUnique({
    where: { id },
    include: {
      centre: {
        include: {
          groups: {
            include: { members: { where: { status: 'active' }, include: { customer: { include: { user: true } } } } },
          },
        },
      },
      attendance: true,
    },
  })
  sendSuccess(res, meeting)
}

export async function updateMeeting(req: Request, res: Response) {
  const officerId = req.demoUser!.id
  const id = req.params.id as string
  const meeting = await getOwnedMeeting(officerId, id)

  const { scheduledDate, status, ...rest } = req.body as {
    scheduledDate?: string
    status?: 'scheduled' | 'completed' | 'cancelled'
    agenda?: string
    notes?: string
  }

  const updated = await prisma.centreMeeting.update({
    where: { id },
    data: {
      ...rest,
      ...(status ? { status } : {}),
      ...(scheduledDate ? { scheduledDate: new Date(scheduledDate) } : {}),
      ...(status === 'completed' && !meeting.completedAt ? { completedAt: new Date() } : {}),
    },
  })

  await logAudit(officerId, 'meeting_updated', `Meeting ${id} updated.`)
  sendSuccess(res, updated, 'Meeting updated successfully.')
}

export async function recordAttendance(req: Request, res: Response) {
  const officerId = req.demoUser!.id
  const id = req.params.id as string
  const meeting = await getOwnedMeeting(officerId, id)

  const { records } = req.body as {
    records: { customerId: string; present: boolean; note?: string }[]
  }

  const centreMembers = await prisma.groupMember.findMany({
    where: { group: { centreId: meeting.centreId }, status: 'active' },
    select: { customerId: true },
  })
  const allowedCustomerIds = new Set(centreMembers.map((m) => m.customerId))

  for (const record of records) {
    if (!allowedCustomerIds.has(record.customerId)) {
      throw ApiError.badRequest(
        `Customer "${record.customerId}" is not an active member of any group in this centre.`,
      )
    }
  }

  await prisma.$transaction([
    ...records.map((record) =>
      prisma.meetingAttendance.upsert({
        where: { meetingId_customerId: { meetingId: id, customerId: record.customerId } },
        create: { meetingId: id, customerId: record.customerId, present: record.present, note: record.note },
        update: { present: record.present, note: record.note },
      }),
    ),
    prisma.centreMeeting.update({
      where: { id },
      data: { status: 'completed', completedAt: meeting.completedAt ?? new Date() },
    }),
  ])

  const updated = await prisma.centreMeeting.findUnique({ where: { id }, include: { attendance: true } })
  await logAudit(officerId, 'meeting_attendance_recorded', `Attendance recorded for meeting ${id}.`)
  sendSuccess(res, updated, 'Attendance recorded successfully.')
}
