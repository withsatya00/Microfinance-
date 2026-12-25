import type { Prisma } from '@prisma/client'
import { prisma } from './prismaClient.js'
import { REQUIRED_DOCUMENT_TYPES } from '../utils/documentTypes.js'

/** Reused by both the officer's own document-verification endpoint (Phase 6) and the admin KYC queue (Phase 12.2) — one source of truth for how a customer's overall kycStatus is derived from their individual documents. */
export async function refreshKycStatus(tx: Prisma.TransactionClient | typeof prisma, customerId: string) {
  const documents = await tx.document.findMany({ where: { customerId } })
  const byType = new Map(documents.map((doc) => [doc.type, doc]))

  const hasRejected = documents.some((doc) => doc.status === 'rejected')
  const allRequiredVerified = REQUIRED_DOCUMENT_TYPES.every((type) => byType.get(type)?.status === 'verified')

  const kycStatus = hasRejected ? 'rejected' : allRequiredVerified ? 'verified' : 'pending'
  await tx.customerProfile.update({ where: { id: customerId }, data: { kycStatus } })
  return kycStatus
}
