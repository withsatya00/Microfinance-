import type { DemoRole } from './demoRole.js'

declare global {
  namespace Express {
    interface Request {
      demoUser?: {
        id: string
        name: string
        email: string
        role: DemoRole
      }
      // Populated only when demoUser.role === 'admin' (see middleware/adminAuth.ts).
      adminProfile?: {
        adminRole: string
        branchId: string | null
        isActive: boolean
      }
    }
  }
}

export {}
