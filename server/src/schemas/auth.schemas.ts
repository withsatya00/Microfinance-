import { z } from 'zod'

export const demoLoginSchema = z.object({
  role: z.enum(['customer', 'officer', 'admin'], {
    errorMap: () => ({ message: 'Role must be one of: customer, officer, admin' }),
  }),
})
