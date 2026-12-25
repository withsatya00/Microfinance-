import type { Request, Response } from 'express'
import { prisma } from '../services/prismaClient.js'
import { sendSuccess } from '../utils/apiResponse.js'
import { ApiError } from '../utils/ApiError.js'
import { resolveBranchScope } from '../middleware/adminAuth.js'
import { resolveOfficerIdScope, parsePagination } from '../services/admin/scope.js'
import { recordTimelineEvent } from '../services/loanLifecycle.js'
import { toCsv } from '../services/collections.js'

function logAudit(userId: string, action: string, details?: string) {
  return prisma.auditLog.create({ data: { userId, action, details } })
}

/** Throws if a branch-scoped admin tries to assign/view a customer via an officer outside their own branch. Unscoped admins may use any officer. */
async function assertOfficerInScope(officerId: string | null | undefined, officerIdScope: string[] | null) {
  if (!officerId) return
  if (officerIdScope && !officerIdScope.includes(officerId)) {
    throw ApiError.forbidden('That officer is outside your branch.')
  }
}

export async function listCustomers(req: Request, res: Response) {
  const branchId = resolveBranchScope(req)
  const officerIdScope = await resolveOfficerIdScope(branchId)
  const { q, kycStatus } = req.query as { q?: string; kycStatus?: string }
  const { page, pageSize, skip, take } = parsePagination(req)

  const where = {
    ...(officerIdScope ? { assignedOfficerId: { in: officerIdScope } } : {}),
    ...(kycStatus ? { kycStatus } : {}),
    ...(q
      ? {
          OR: [
            { user: { name: { contains: q } } },
            { user: { email: { contains: q } } },
            { mobile: { contains: q } },
          ],
        }
      : {}),
  }

  const [items, total] = await Promise.all([
    prisma.customerProfile.findMany({
      where,
      include: { user: true, assignedOfficer: true, loans: { select: { status: true, outstandingAmount: true } } },
      orderBy: { user: { name: 'asc' } },
      skip,
      take,
    }),
    prisma.customerProfile.count({ where }),
  ])

  sendSuccess(res, { items, total, page, pageSize })
}

export async function getCustomerDetail(req: Request, res: Response) {
  const branchId = resolveBranchScope(req)
  const officerIdScope = await resolveOfficerIdScope(branchId)
  const id = req.params.id as string

  const customer = await prisma.customerProfile.findFirst({
    where: { id, ...(officerIdScope ? { assignedOfficerId: { in: officerIdScope } } : {}) },
    include: {
      user: true,
      assignedOfficer: true,
      loans: { include: { product: true }, orderBy: { startDate: 'desc' } },
      loanApplications: { include: { product: true }, orderBy: { createdAt: 'desc' } },
      documents: { orderBy: { uploadedAt: 'desc' } },
    },
  })
  if (!customer) throw ApiError.notFound(`No customer found with id "${id}" within your authorized scope.`)

  const unreadNotifications = await prisma.notification.count({ where: { customerId: id, read: false } })

  sendSuccess(res, { ...customer, unreadNotifications })
}

export async function createCustomer(req: Request, res: Response) {
  const adminId = req.demoUser!.id
  const branchId = resolveBranchScope(req)
  const officerIdScope = await resolveOfficerIdScope(branchId)

  const body = req.body as {
    fullName: string
    email: string
    mobile: string
    dob: string
    panMasked: string
    aadhaarMasked: string
    addressLine: string
    city: string
    state: string
    pincode: string
    employmentType: string
    employerName: string
    monthlyIncome: number
    assignedOfficerId?: string
  }

  await assertOfficerInScope(body.assignedOfficerId, officerIdScope)

  const existingEmail = await prisma.user.findUnique({ where: { email: body.email } })
  if (existingEmail) {
    throw ApiError.badRequest('An account with this email already exists.', { email: 'Email already registered.' })
  }

  const { user, profile } = await prisma.$transaction(async (tx) => {
    const createdUser = await tx.user.create({ data: { email: body.email, name: body.fullName, role: 'customer' } })
    const createdProfile = await tx.customerProfile.create({
      data: {
        userId: createdUser.id,
        mobile: body.mobile,
        dob: body.dob,
        panMasked: body.panMasked,
        aadhaarMasked: body.aadhaarMasked,
        addressLine: body.addressLine,
        city: body.city,
        state: body.state,
        pincode: body.pincode,
        employmentType: body.employmentType,
        employerName: body.employerName,
        monthlyIncome: body.monthlyIncome,
        assignedOfficerId: body.assignedOfficerId,
      },
    })
    await recordTimelineEvent(tx, {
      customerId: createdProfile.id,
      actorId: adminId,
      actorRole: 'admin',
      eventType: 'customer_onboarded',
      title: 'Customer onboarded by admin (assisted)',
      description: `Assisted onboarding for ${body.fullName}.`,
    })
    return { user: createdUser, profile: createdProfile }
  })

  await logAudit(adminId, 'customer_onboarded', `Customer ${profile.id} (${body.fullName}) onboarded via assisted admin flow.`)
  sendSuccess(res, { id: profile.id, userId: user.id }, 'Customer onboarded.', 201)
}

export async function updateCustomer(req: Request, res: Response) {
  const adminId = req.demoUser!.id
  const branchId = resolveBranchScope(req)
  const officerIdScope = await resolveOfficerIdScope(branchId)
  const id = req.params.id as string

  const existing = await prisma.customerProfile.findFirst({
    where: { id, ...(officerIdScope ? { assignedOfficerId: { in: officerIdScope } } : {}) },
  })
  if (!existing) throw ApiError.notFound(`No customer found with id "${id}" within your authorized scope.`)

  const patch = req.body as {
    addressLine?: string
    city?: string
    state?: string
    pincode?: string
    employmentType?: string
    employerName?: string
    monthlyIncome?: number
    assignedOfficerId?: string
  }
  await assertOfficerInScope(patch.assignedOfficerId, officerIdScope)

  const updated = await prisma.customerProfile.update({ where: { id }, data: patch })
  await logAudit(adminId, 'customer_profile_updated', `Customer ${id} profile updated by admin.`)
  sendSuccess(res, updated, 'Customer profile updated.')
}

export async function exportCustomersCsv(req: Request, res: Response) {
  const branchId = resolveBranchScope(req)
  const officerIdScope = await resolveOfficerIdScope(branchId)

  const customers = await prisma.customerProfile.findMany({
    where: officerIdScope ? { assignedOfficerId: { in: officerIdScope } } : {},
    include: { user: true, assignedOfficer: true },
    orderBy: { user: { name: 'asc' } },
  })

  const rows = customers.map((c) => ({
    id: c.id,
    name: c.user.name,
    email: c.user.email,
    mobile: c.mobile,
    city: c.city,
    state: c.state,
    kycStatus: c.kycStatus,
    assignedOfficer: c.assignedOfficer?.name ?? '',
  }))
  const csv = toCsv(rows, [
    { key: 'id', header: 'Customer ID' },
    { key: 'name', header: 'Name' },
    { key: 'email', header: 'Email' },
    { key: 'mobile', header: 'Mobile' },
    { key: 'city', header: 'City' },
    { key: 'state', header: 'State' },
    { key: 'kycStatus', header: 'KYC Status' },
    { key: 'assignedOfficer', header: 'Assigned Officer' },
  ])

  res.setHeader('Content-Type', 'text/csv')
  res.setHeader('Content-Disposition', 'attachment; filename="customers.csv"')
  res.send(csv)
}
