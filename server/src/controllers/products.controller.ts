import type { Request, Response } from 'express'
import { prisma } from '../services/prismaClient.js'
import { sendSuccess } from '../utils/apiResponse.js'
import { ApiError } from '../utils/ApiError.js'

export async function listProducts(_req: Request, res: Response) {
  // Phase 12.2: a product an admin has deactivated no longer appears in
  // the public catalog, but existing applications/loans against it are
  // completely unaffected — isActive only gates new interest.
  const products = await prisma.loanProduct.findMany({ where: { isActive: true }, orderBy: { name: 'asc' } })
  sendSuccess(res, products)
}

export async function getProductBySlug(req: Request, res: Response) {
  const slug = req.params.slug as string
  const product = await prisma.loanProduct.findUnique({ where: { slug } })
  if (!product) {
    throw ApiError.notFound(`No loan product found with slug "${slug}".`)
  }
  sendSuccess(res, product)
}
