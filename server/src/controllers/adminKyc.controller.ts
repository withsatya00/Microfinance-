import type { Request, Response } from 'express'
import { prisma } from '../services/prismaClient.js'
import { sendSuccess } from '../utils/apiResponse.js'
import { ApiError } from '../utils/ApiError.js'
import { resolveBranchScope } from '../middleware/adminAuth.js'
import { resolveOfficerIdScope, parsePagination } from '../services/admin/scope.js'
import { refreshKycStatus } from '../services/kyc.js'
import { recordTimelineEvent } from '../services/loanLifecycle.js'
import { dispatchEventCommunication } from '../services/communication/events.js'

function logAudit(userId: string, action: string, details?: string) {
  return prisma.auditLog.create({ data: { userId, action, details } })
}

/**
 * Pending-verification queue, branch-scoped like every other admin list.
 * Document previews stay metadata-only (type/fileName/status/uploadedAt) —
 * this app has never stored real file bytes for any document, in any
 * phase, so there is nothing else to "securely preview."
 */
export async function listKycQueue(req: Request, res: Response) {
  const branchId = resolveBranchScope(req)
  const officerIdScope = await resolveOfficerIdScope(branchId)
  const { status } = req.query as { status?: string }
  const { page, pageSize, skip, take } = parsePagination(req)

  const where = {
    status: status ?? 'pending',
    customer: officerIdScope ? { assignedOfficerId: { in: officerIdScope } } : undefined,
  }

  const [items, total] = await Promise.all([
    prisma.document.findMany({
      where,
      include: { customer: { include: { user: true, assignedOfficer: true } } },
      orderBy: { uploadedAt: 'asc' },
      skip,
      take,
    }),
    prisma.document.count({ where }),
  ])

  sendSuccess(res, { items, total, page, pageSize })
}

/** Resubmission tracking is reconstructed from the existing LoanTimelineEvent trail (document_uploaded/document_verified/document_rejected) rather than a new model — every upload/decision on this customer's documents is already recorded there. */
export async function getCustomerKycHistory(req: Request, res: Response) {
  const branchId = resolveBranchScope(req)
  const officerIdScope = await resolveOfficerIdScope(branchId)
  const customerId = req.params.customerId as string

  const customer = await prisma.customerProfile.findFirst({
    where: { id: customerId, ...(officerIdScope ? { assignedOfficerId: { in: officerIdScope } } : {}) },
    include: { documents: true },
  })
  if (!customer) throw ApiError.notFound(`No customer found with id "${customerId}" within your authorized scope.`)

  const history = await prisma.loanTimelineEvent.findMany({
    where: { customerId, eventType: { in: ['document_uploaded', 'document_verified', 'document_rejected'] } },
    orderBy: { createdAt: 'asc' },
  })

  sendSuccess(res, { documents: customer.documents, history })
}

export async function verifyKycDocument(req: Request, res: Response) {
  const adminId = req.demoUser!.id
  const branchId = resolveBranchScope(req)
  const officerIdScope = await resolveOfficerIdScope(branchId)
  const docId = req.params.docId as string
  const { status, reason } = req.body as { status: 'verified' | 'rejected'; reason?: string }

  const document = await prisma.document.findFirst({
    where: { id: docId, customer: officerIdScope ? { assignedOfficerId: { in: officerIdScope } } : undefined },
    include: { customer: true },
  })
  if (!document) throw ApiError.notFound(`No document found with id "${docId}" within your authorized scope.`)
  if (document.status === status) {
    throw ApiError.badRequest(`Document is already marked "${status}".`)
  }

  const kycStatus = await prisma.$transaction(async (tx) => {
    await tx.document.update({
      where: { id: docId },
      data: {
        status,
        verifiedById: adminId,
        verifiedAt: new Date(),
        rejectionReason: status === 'rejected' ? (reason ?? null) : null,
      },
    })
    await recordTimelineEvent(tx, {
      customerId: document.customerId,
      actorId: adminId,
      actorRole: 'admin',
      eventType: status === 'verified' ? 'document_verified' : 'document_rejected',
      title: `${document.type} ${status} (admin)`,
      description: status === 'rejected' ? reason : undefined,
    })
    return refreshKycStatus(tx, document.customerId)
  })

  await logAudit(adminId, 'kyc_document_decision', `Document ${docId} (${document.type}) marked "${status}" by admin.`)
  await dispatchEventCommunication({
    eventType: 'kyc_status_update',
    dedupSuffix: `${docId}:admin:${Date.now()}`,
    recipient: { customerId: document.customerId },
    variables: { documentType: document.type, status },
  })

  sendSuccess(res, { documentId: docId, status, customerKycStatus: kycStatus }, 'Document reviewed.')
}
