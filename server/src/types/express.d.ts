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
    }
  }
}

export {}
