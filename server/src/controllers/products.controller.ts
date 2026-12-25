import type { Request, Response } from 'express'
import { prisma } from '../services/prismaClient.js'
import { sendSuccess } from '../utils/apiResponse.js'
import { ApiError } from '../utils/ApiError.js'

export async function listProducts(_req: Request, res: Response) {
  const products = await prisma.loanProduct.findMany({ orderBy: { name: 'asc' } })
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
