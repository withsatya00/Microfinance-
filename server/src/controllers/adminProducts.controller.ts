import type { Request, Response } from 'express'
import { prisma } from '../services/prismaClient.js'
import { sendSuccess } from '../utils/apiResponse.js'
import { ApiError } from '../utils/ApiError.js'

function logAudit(userId: string, action: string, details?: string) {
  return prisma.auditLog.create({ data: { userId, action, details } })
}

export async function listAdminProducts(_req: Request, res: Response) {
  const products = await prisma.loanProduct.findMany({ orderBy: { name: 'asc' } })
  sendSuccess(res, products)
}

export async function createProduct(req: Request, res: Response) {
  const adminId = req.demoUser!.id
  const body = req.body as {
    slug: string
    name: string
    tagline: string
    description: string
    loanAmountMin: number
    loanAmountMax: number
    tenureMonthsMin: number
    tenureMonthsMax: number
    indicativeRateMin: number
    indicativeRateMax: number
    repaymentFrequency?: string
    processingFeePercent?: number
    maxFoirPercent?: number
    lateChargeRatePercent?: number
    lateChargeGraceDays?: number
  }

  const existing = await prisma.loanProduct.findUnique({ where: { slug: body.slug } })
  if (existing) throw ApiError.badRequest('A product with this slug already exists.', { slug: 'Slug already in use.' })

  const product = await prisma.loanProduct.create({ data: { ...body, updatedById: adminId } })
  await logAudit(adminId, 'loan_product_created', `Loan product "${product.name}" (${product.slug}) created.`)
  sendSuccess(res, product, 'Loan product created.', 201)
}

export async function updateProduct(req: Request, res: Response) {
  const adminId = req.demoUser!.id
  const id = req.params.id as string
  const existing = await prisma.loanProduct.findUnique({ where: { id } })
  if (!existing) throw ApiError.notFound(`No loan product found with id "${id}".`)

  const patch = req.body as Partial<{
    name: string
    tagline: string
    description: string
    loanAmountMin: number
    loanAmountMax: number
    tenureMonthsMin: number
    tenureMonthsMax: number
    indicativeRateMin: number
    indicativeRateMax: number
    repaymentFrequency: string
    processingFeePercent: number
    maxFoirPercent: number
    lateChargeRatePercent: number
    lateChargeGraceDays: number
    isActive: boolean
  }>

  // Any term-affecting field bumps the version — a pure traceability
  // marker. It is never re-read by anything that touches an existing
  // contract: LoanAgreement already snapshots principal/interestRate/
  // tenureMonths/emi at approval time, so this edit cannot retroactively
  // change any issued loan or application already in flight.
  const termsChanged = Object.keys(patch).some((key) => key !== 'isActive')

  const updated = await prisma.loanProduct.update({
    where: { id },
    data: {
      ...patch,
      updatedById: adminId,
      version: termsChanged ? { increment: 1 } : undefined,
    },
  })
  await logAudit(adminId, 'loan_product_updated', `Loan product "${updated.name}" updated (version ${updated.version}).`)
  sendSuccess(res, updated, 'Loan product updated.')
}
