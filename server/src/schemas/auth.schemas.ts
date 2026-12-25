import { z } from 'zod'
import { ADMIN_ROLES } from '../services/admin/permissions.js'

export const demoLoginSchema = z.object({
  role: z.enum(['customer', 'officer', 'admin', 'dsa'], {
    errorMap: () => ({ message: 'Role must be one of: customer, officer, admin, dsa' }),
  }),
  // Admin-only, optional: which of the eight seeded admin demo accounts to
  // sign in as. Defaults to "super_admin" so every pre-Phase-12 test that
  // sends only {role:'admin'} keeps logging into the same, all-permissions
  // account it always has.
  adminRole: z.enum(ADMIN_ROLES).optional(),
})
