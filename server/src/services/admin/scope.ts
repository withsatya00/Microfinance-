import { prisma } from '../prismaClient.js'

/**
 * Resolves the set of a branch-scoped admin's own officers' User ids, or
 * null for an unrestricted (org-wide) view. Every branch-scoped admin query
 * across the admin modules (dashboard, customers, KYC, applications, loans)
 * filters through this — one source of truth for "what does my branch
 * actually contain," derived from the real `OfficerProfile.branchId` FK.
 */
export async function resolveOfficerIdScope(branchId: string | null): Promise<string[] | null> {
  if (branchId === null) return null
  const officers = await prisma.officerProfile.findMany({ where: { branchId }, select: { userId: true } })
  return officers.map((o) => o.userId)
}

export function parseDateRange(req: { query: Record<string, unknown> }): { from: Date; to: Date } {
  const query = req.query as { from?: string; to?: string }
  const to = query.to ? new Date(query.to) : new Date()
  const from = query.from ? new Date(query.from) : new Date(to.getFullYear(), to.getMonth(), 1)
  return { from, to }
}

export interface Pagination {
  page: number
  pageSize: number
  skip: number
  take: number
}

export function parsePagination(req: { query: Record<string, unknown> }): Pagination {
  const query = req.query as { page?: string; pageSize?: string }
  const page = Math.max(1, parseInt(query.page ?? '1', 10) || 1)
  const pageSize = Math.min(100, Math.max(1, parseInt(query.pageSize ?? '20', 10) || 20))
  return { page, pageSize, skip: (page - 1) * pageSize, take: pageSize }
}
