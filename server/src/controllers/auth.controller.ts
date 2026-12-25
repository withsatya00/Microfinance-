import type { Request, Response } from 'express'
import { prisma } from '../services/prismaClient.js'
import { sendSuccess } from '../utils/apiResponse.js'
import { ApiError } from '../utils/ApiError.js'

export async function demoLogin(req: Request, res: Response) {
  const { role } = req.body as { role: 'customer' | 'officer' | 'admin' }

  const user = await prisma.user.findFirst({ where: { role } })
  if (!user) {
    throw ApiError.notFound(`No demo user found for role "${role}".`)
  }

  sendSuccess(
    res,
    {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      demo: true,
      token: `demo.${user.id}`,
    },
    'Demo login successful. This is a demo session — no real authentication was performed.',
  )
}

export function demoLogout(_req: Request, res: Response) {
  sendSuccess(res, { demo: true }, 'Demo logout successful.')
}

export function getMe(req: Request, res: Response) {
  if (!req.demoUser) {
    throw ApiError.unauthorized('No active demo session. Please log in first.')
  }
  sendSuccess(res, { ...req.demoUser, demo: true }, 'Current demo session')
}
