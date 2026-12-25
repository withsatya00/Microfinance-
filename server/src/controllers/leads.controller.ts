import type { Request, Response } from 'express'
import { prisma } from '../services/prismaClient.js'
import { sendSuccess } from '../utils/apiResponse.js'
import { ApiError } from '../utils/ApiError.js'

export async function createLeadApplication(req: Request, res: Response) {
  const { name, mobile, productSlug, requestedAmount, city } = req.body as {
    name: string
    mobile: string
    productSlug: string
    requestedAmount: number
    city: string
  }

  const product = await prisma.loanProduct.findUnique({ where: { slug: productSlug } })
  if (!product) {
    throw ApiError.badRequest('Invalid loan product selected.', { productSlug: 'Unknown product slug.' })
  }

  const referenceCode = `TVX-${Math.floor(100000 + Math.random() * 900000)}`

  const application = await prisma.loanApplication.create({
    data: {
      referenceCode,
      productId: product.id,
      fullName: name,
      mobile,
      requestedAmount,
      tenureMonths: 24,
      purpose: `Lead captured from public site (${city})`,
      status: 'pending',
    },
  })

  sendSuccess(
    res,
    { referenceCode: application.referenceCode },
    'Application received. This is a demo confirmation — no real credit assessment or disbursement has taken place.',
    201,
  )
}
