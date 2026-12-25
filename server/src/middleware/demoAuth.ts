import type { NextFunction, Request, Response } from 'express'
import type { DemoRole } from '../types/demoRole.js'
import { prisma } from '../services/prismaClient.js'
import { ApiError } from '../utils/ApiError.js'

const DEMO_TOKEN_PREFIX = 'demo.'

export function extractDemoUserId(authHeader: string | undefined): string | null {
  if (!authHeader?.startsWith('Bearer ')) return null
  const token = authHeader.slice('Bearer '.length).trim()
  if (!token.startsWith(DEMO_TOKEN_PREFIX)) return null
  return token.slice(DEMO_TOKEN_PREFIX.length)
}

function extractDemoUserIdFromToken(token: string | undefined): string | null {
  if (!token?.startsWith(DEMO_TOKEN_PREFIX)) return null
  return token.slice(DEMO_TOKEN_PREFIX.length)
}

export async function attachDemoUser(req: Request, _res: Response, next: NextFunction) {
  // EventSource (used for the Phase 11 live-notification stream) cannot set
  // an Authorization header, so that one route class also accepts the demo
  // token via ?token= — safe here only because this demo token is a bare
  // user id with no real secret value, never a production auth pattern.
  const userId =
    extractDemoUserId(req.headers.authorization) ?? extractDemoUserIdFromToken(req.query.token as string | undefined)
  if (!userId) {
    next()
    return
  }
  const user = await prisma.user.findUnique({ where: { id: userId } })
  if (user) {
    req.demoUser = {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role as DemoRole,
    }
  }
  next()
}

export function requireDemoRole(role: DemoRole) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.demoUser) {
      next(ApiError.unauthorized('Demo authentication required. Please log in first.'))
      return
    }
    if (req.demoUser.role !== role) {
      next(ApiError.forbidden(`This endpoint requires the "${role}" demo role.`))
      return
    }
    next()
  }
}
