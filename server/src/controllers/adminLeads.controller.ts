import type { Request, Response } from 'express'
import { prisma } from '../services/prismaClient.js'
import { sendSuccess } from '../utils/apiResponse.js'
import { ApiError } from '../utils/ApiError.js'
import { resolveBranchScope } from '../middleware/adminAuth.js'
import { resolveOfficerIdScope, parsePagination } from '../services/admin/scope.js'
import { assertNoDuplicateLead } from '../services/leads.js'

function logAudit(userId: string, action: string, details?: string) {
  return prisma.auditLog.create({ data: { userId, action, details } })
}

async function assertOfficerInScope(officerId: string, officerIdScope: string[] | null) {
  if (officerIdScope && !officerIdScope.includes(officerId)) {
    throw ApiError.forbidden('That officer is outside your branch.')
  }
}

export async function listAdminLeads(req: Request, res: Response) {
  const branchId = resolveBranchScope(req)
  const officerIdScope = await resolveOfficerIdScope(branchId)
  const { status, officerId, partnerId } = req.query as { status?: string; officerId?: string; partnerId?: string }
  const { page, pageSize, skip, take } = parsePagination(req)

  const where = {
    ...(status ? { status } : {}),
    ...(officerId ? { assignedOfficerId: officerId } : officerIdScope ? { assignedOfficerId: { in: officerIdScope } } : {}),
    ...(partnerId ? { referredByPartnerId: partnerId } : {}),
  }

  const [items, total] = await Promise.all([
    prisma.lead.findMany({
      where,
      include: { assignedOfficer: true, product: true, referredByPartner: { include: { user: true } } },
      orderBy: { createdAt: 'desc' },
      skip,
      take,
    }),
    prisma.lead.count({ where }),
  ])
  sendSuccess(res, { items, total, page, pageSize })
}

export async function reassignAdminLead(req: Request, res: Response) {
  const adminId = req.demoUser!.id
  const branchId = resolveBranchScope(req)
  const officerIdScope = await resolveOfficerIdScope(branchId)
  const id = req.params.id as string
  const { officerId } = req.body as { officerId: string }

  const lead = await prisma.lead.findFirst({
    where: { id, ...(officerIdScope ? { assignedOfficerId: { in: officerIdScope } } : {}) },
  })
  if (!lead) throw ApiError.notFound(`No lead found with id "${id}" within your authorized scope.`)
  if (lead.status === 'converted') throw ApiError.badRequest('This lead has already been converted and cannot be reassigned.')

  await assertOfficerInScope(officerId, officerIdScope)

  const updated = await prisma.lead.update({ where: { id }, data: { assignedOfficerId: officerId } })
  // Assignment history is preserved via the audit log (append-only), not by
  // mutating/removing any prior record — the lead's own referral
  // attribution (source/referredByPartnerId) is untouched by a reassignment.
  await logAudit(adminId, 'lead_reassigned', `Lead ${id} reassigned from officer ${lead.assignedOfficerId} to ${officerId}.`)
  sendSuccess(res, updated, 'Lead reassigned.')
}

export async function createAdminLead(req: Request, res: Response) {
  const adminId = req.demoUser!.id
  const branchId = resolveBranchScope(req)
  const officerIdScope = await resolveOfficerIdScope(branchId)
  const body = req.body as {
    fullName: string
    mobile: string
    email?: string
    productSlug?: string
    requestedAmount?: number
    city: string
    priority?: string
    notes?: string
    assignedOfficerId: string
  }

  await assertOfficerInScope(body.assignedOfficerId, officerIdScope)
  await assertNoDuplicateLead(body.mobile)

  let productId: string | undefined
  if (body.productSlug) {
    const product = await prisma.loanProduct.findUnique({ where: { slug: body.productSlug } })
    if (!product) throw ApiError.badRequest('Invalid loan product selected.', { productSlug: 'Unknown product slug.' })
    productId = product.id
  }

  const lead = await prisma.lead.create({
    data: {
      fullName: body.fullName,
      mobile: body.mobile,
      email: body.email,
      productId,
      requestedAmount: body.requestedAmount,
      city: body.city,
      priority: body.priority ?? 'medium',
      notes: body.notes,
      assignedOfficerId: body.assignedOfficerId,
      source: 'admin',
    },
  })
  await logAudit(adminId, 'lead_created', `Lead ${lead.id} (${body.fullName}) created by admin, assigned to officer ${body.assignedOfficerId}.`)
  sendSuccess(res, lead, 'Lead created.', 201)
}
