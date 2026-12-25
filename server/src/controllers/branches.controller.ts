import type { Request, Response } from 'express'
import { prisma } from '../services/prismaClient.js'
import { sendSuccess } from '../utils/apiResponse.js'

export async function listBranches(_req: Request, res: Response) {
  const branches = await prisma.branch.findMany({ orderBy: { city: 'asc' } })
  sendSuccess(res, branches)
}
