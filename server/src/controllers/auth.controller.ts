import type { Request, Response } from 'express'
import { prisma } from '../services/prismaClient.js'
import { sendSuccess } from '../utils/apiResponse.js'
import { ApiError } from '../utils/ApiError.js'
import { env } from '../config/env.js'
import type { AdminRole } from '../services/admin/permissions.js'
import { permissionsForRole } from '../services/admin/permissions.js'

/** Pure so it's directly unit-testable without needing to flip process.env (NODE_ENV is pinned to "test" for the whole suite by the guarded test runner). */
export function isDemoLoginAllowed(nodeEnv: string): boolean {
  return nodeEnv !== 'production'
}

export async function demoLogin(req: Request, res: Response) {
  // Hard, structural guard — not just a UI convention: this entire
  // role-selection login mechanism (type any mobile/password pattern, pick
  // a role, and optionally an admin sub-role) only exists for this demo.
  // It is refused outright whenever NODE_ENV is "production", regardless
  // of any other configuration, so it can never be the live auth path.
  if (!isDemoLoginAllowed(env.NODE_ENV)) {
    throw ApiError.forbidden('Demo role-selection login is disabled in production.')
  }

  const { role, adminRole } = req.body as { role: 'customer' | 'officer' | 'admin' | 'dsa'; adminRole?: AdminRole }

  let user
  let adminProfile: { adminRole: string; branchId: string | null } | null = null

  if (role === 'admin') {
    const profile = await prisma.adminProfile.findFirst({
      where: { adminRole: adminRole ?? 'super_admin' },
      include: { user: true },
    })
    if (!profile) {
      throw ApiError.notFound(`No demo admin account found for admin role "${adminRole ?? 'super_admin'}".`)
    }
    user = profile.user
    adminProfile = { adminRole: profile.adminRole, branchId: profile.branchId }
  } else {
    user = await prisma.user.findFirst({ where: { role } })
  }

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
      ...(adminProfile
        ? { adminRole: adminProfile.adminRole, branchId: adminProfile.branchId, permissions: permissionsForRole(adminProfile.adminRole) }
        : {}),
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
  const admin = req.adminProfile
  sendSuccess(
    res,
    {
      ...req.demoUser,
      demo: true,
      ...(admin ? { adminRole: admin.adminRole, branchId: admin.branchId, permissions: permissionsForRole(admin.adminRole) } : {}),
    },
    'Current demo session',
  )
}
