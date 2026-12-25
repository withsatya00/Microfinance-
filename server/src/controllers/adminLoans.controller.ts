import type { Request, Response } from 'express'
import { prisma } from '../services/prismaClient.js'
import { sendSuccess } from '../utils/apiResponse.js'
import { ApiError } from '../utils/ApiError.js'
import { resolveBranchScope } from '../middleware/adminAuth.js'
import { resolveOfficerIdScope, parsePagination, parseDateRange } from '../services/admin/scope.js'
import { buildLoanLedger, toCsv } from '../services/collections.js'

export async function listLoans(req: Request, res: Response) {
  const branchId = resolveBranchScope(req)
  const officerIdScope = await resolveOfficerIdScope(branchId)
  const { status } = req.query as { status?: 'active' | 'closed' | 'all' }
  const { page, pageSize, skip, take } = parsePagination(req)

  const where = {
    ...(status && status !== 'all' ? { status } : {}),
    ...(officerIdScope ? { customer: { assignedOfficerId: { in: officerIdScope } } } : {}),
  }

  const [items, total] = await Promise.all([
    prisma.loan.findMany({
      where,
      include: { product: true, customer: { include: { user: true } } },
      orderBy: { startDate: 'desc' },
      skip,
      take,
    }),
    prisma.loan.count({ where }),
  ])

  sendSuccess(res, { items, total, page, pageSize })
}

async function getScopedLoan(req: Request) {
  const branchId = resolveBranchScope(req)
  const officerIdScope = await resolveOfficerIdScope(branchId)
  const id = req.params.id as string
  const loan = await prisma.loan.findFirst({
    where: { id, ...(officerIdScope ? { customer: { assignedOfficerId: { in: officerIdScope } } } : {}) },
    include: { product: true, customer: { include: { user: true } }, repayments: { orderBy: { installmentNo: 'asc' } } },
  })
  if (!loan) throw ApiError.notFound(`No loan found with id "${id}" within your authorized scope.`)
  return loan
}

export async function getLoanDetail(req: Request, res: Response) {
  const loan = await getScopedLoan(req)
  const ledger = await buildLoanLedger(loan.id)
  sendSuccess(res, { loan, ledger: ledger.entries, repayments: loan.repayments })
}

export async function getLoanNoc(req: Request, res: Response) {
  const loan = await getScopedLoan(req)
  if (!loan.nocIssued) {
    throw ApiError.badRequest('No Objection Certificate is only available once this loan is fully closed.')
  }
  sendSuccess(res, {
    certificateNo: loan.nocCertificateNo,
    issuedAt: loan.nocIssuedAt,
    loanId: loan.id,
    product: loan.product.name,
    principal: loan.principal,
    closedAt: loan.closedAt,
    disclaimer: 'Demo document for presentation purposes only — not a legally valid NOC.',
  })
}

export async function exportLoansCsv(req: Request, res: Response) {
  const branchId = resolveBranchScope(req)
  const officerIdScope = await resolveOfficerIdScope(branchId)
  const { status } = req.query as { status?: 'active' | 'closed' | 'all' }

  const loans = await prisma.loan.findMany({
    where: {
      ...(status && status !== 'all' ? { status } : {}),
      ...(officerIdScope ? { customer: { assignedOfficerId: { in: officerIdScope } } } : {}),
    },
    include: { product: true, customer: { include: { user: true } } },
    orderBy: { startDate: 'desc' },
  })

  const rows = loans.map((l) => ({
    id: l.id,
    customerName: l.customer.user.name,
    product: l.product.name,
    principal: l.principal,
    outstandingAmount: l.outstandingAmount,
    status: l.status,
    disbursedAt: l.disbursedAt ?? '',
    closedAt: l.closedAt ?? '',
  }))
  const csv = toCsv(rows, [
    { key: 'id', header: 'Loan ID' },
    { key: 'customerName', header: 'Customer' },
    { key: 'product', header: 'Product' },
    { key: 'principal', header: 'Principal' },
    { key: 'outstandingAmount', header: 'Outstanding' },
    { key: 'status', header: 'Status' },
    { key: 'disbursedAt', header: 'Disbursed At' },
    { key: 'closedAt', header: 'Closed At' },
  ])

  res.setHeader('Content-Type', 'text/csv')
  res.setHeader('Content-Disposition', 'attachment; filename="loans.csv"')
  res.send(csv)
}

export async function exportApplicationsCsv(req: Request, res: Response) {
  const branchId = resolveBranchScope(req)
  const officerIdScope = await resolveOfficerIdScope(branchId)
  const { from, to } = parseDateRange(req)

  const applications = await prisma.loanApplication.findMany({
    where: {
      createdAt: { gte: from, lte: to },
      ...(officerIdScope ? { assignedOfficerId: { in: officerIdScope } } : {}),
    },
    include: { product: true },
    orderBy: { createdAt: 'desc' },
  })

  const rows = applications.map((a) => ({
    id: a.id,
    referenceCode: a.referenceCode,
    fullName: a.fullName,
    product: a.product.name,
    requestedAmount: a.requestedAmount,
    status: a.status,
    currentStage: a.currentStage,
    createdAt: a.createdAt,
  }))
  const csv = toCsv(rows, [
    { key: 'id', header: 'Application ID' },
    { key: 'referenceCode', header: 'Reference' },
    { key: 'fullName', header: 'Applicant' },
    { key: 'product', header: 'Product' },
    { key: 'requestedAmount', header: 'Requested Amount' },
    { key: 'status', header: 'Status' },
    { key: 'currentStage', header: 'Stage' },
    { key: 'createdAt', header: 'Created At' },
  ])

  res.setHeader('Content-Type', 'text/csv')
  res.setHeader('Content-Disposition', 'attachment; filename="applications.csv"')
  res.send(csv)
}
