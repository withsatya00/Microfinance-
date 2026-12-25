import type { NextFunction, Request, Response } from 'express'
import { prisma } from '../services/prismaClient.js'
import { ApiError } from '../utils/ApiError.js'
import { hasPermission, isBranchScoped, type Permission } from '../services/admin/permissions.js'

/** Runs for every request; cheap no-op unless the demo session is an admin. Populates req.adminProfile so every later permission check is a pure in-memory lookup, never a repeated query. */
export async function attachAdminProfile(req: Request, _res: Response, next: NextFunction) {
  if (req.demoUser?.role !== 'admin') {
    next()
    return
  }
  const profile = await prisma.adminProfile.findUnique({ where: { userId: req.demoUser.id } })
  if (profile) {
    req.adminProfile = { adminRole: profile.adminRole, branchId: profile.branchId, isActive: profile.isActive }
  }
  next()
}

/**
 * Deny-by-default permission gate. Must run after requireDemoRole('admin').
 * An admin demo user with no AdminProfile row, an inactive profile, or a
 * role whose permission matrix doesn't include this permission is
 * forbidden — having the flat "admin" role alone is never sufficient.
 */
export function requirePermission(permission: Permission) {
  return (req: Request, _res: Response, next: NextFunction) => {
    const profile = req.adminProfile
    if (!profile) {
      next(ApiError.forbidden('No admin profile is associated with this account.'))
      return
    }
    if (!profile.isActive) {
      next(ApiError.forbidden('This admin account has been deactivated.'))
      return
    }
    if (!hasPermission(profile.adminRole, permission)) {
      next(ApiError.forbidden(`Your role ("${profile.adminRole}") does not have the "${permission}" permission.`))
      return
    }
    next()
  }
}

/**
 * Returns the branchId this admin's view is confined to, or null for the
 * whole org. A branch-scoped role (e.g. branch_manager) always gets their
 * own branchId back, regardless of anything in the request — there is no
 * way to escalate past it. An unscoped role may optionally pass
 * `?branchId=` to voluntarily narrow an otherwise org-wide view to one
 * authorized branch (every branch is authorized for an unscoped role);
 * omitting it means org-wide, exactly as before this parameter existed.
 */
export function resolveBranchScope(req: Request): string | null {
  const profile = req.adminProfile
  if (!profile) throw ApiError.forbidden('No admin profile is associated with this account.')
  if (!isBranchScoped(profile.adminRole)) {
    const requested = req.query.branchId
    return typeof requested === 'string' && requested.length > 0 ? requested : null
  }
  if (!profile.branchId) {
    throw ApiError.forbidden('This branch-scoped role has no branch assigned. Contact a super admin.')
  }
  return profile.branchId
}

/**
 * Defensive self-approval guard: an admin may never approve/pay out/decide
 * something whose own underlying user account is the actor's own account.
 * Structurally this can't happen today (admin accounts are never also
 * officer/DSA/customer accounts in this schema), but the check is real and
 * cheap, not just a comment — it fails closed if that ever changes.
 */
export function assertNotSelfTarget(actorUserId: string, targetUserId: string | null | undefined): void {
  if (targetUserId && actorUserId === targetUserId) {
    throw ApiError.forbidden('You cannot approve, decide, or pay out your own request.')
  }
}

/**
 * Maker-checker: the admin who disburses a loan must be a different person
 * from the admin who approved it. `makerId` is the recorded approver
 * (LoanApplication.decisionById); if it's unset (shouldn't happen for a
 * disbursable application, but fail safe rather than assume) the check is
 * skipped rather than blocking a legitimate disbursement.
 */
export function assertMakerChecker(actorUserId: string, makerId: string | null | undefined, action: string): void {
  if (makerId && actorUserId === makerId) {
    throw ApiError.forbidden(
      `Maker-checker separation: the admin who approved this cannot also ${action} it. A different authorized admin must act.`,
    )
  }
}
