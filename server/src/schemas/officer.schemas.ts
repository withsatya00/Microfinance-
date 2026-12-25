import { z } from 'zod'

const mobilePattern = /^[6-9]\d{9}$/

export const listLeadsQuerySchema = z.object({
  q: z.string().trim().max(200).optional(),
  status: z.enum(['new', 'contacted', 'qualified', 'converted', 'lost']).optional(),
})

export const createLeadSchema = z.object({
  fullName: z.string().trim().min(1, 'Full name is required.'),
  mobile: z.string().trim().regex(mobilePattern, 'Enter a valid 10-digit Indian mobile number.'),
  email: z.string().trim().email('Enter a valid email address.').optional(),
  productSlug: z.string().trim().optional(),
  requestedAmount: z
    .number({ invalid_type_error: 'Requested amount must be a number.' })
    .positive('Requested amount must be greater than zero.')
    .max(50_00_000, 'Maximum supported amount is ₹50,00,000.')
    .optional(),
  city: z.string().trim().min(1, 'City is required.'),
  priority: z.enum(['low', 'medium', 'high']).optional(),
  notes: z.string().trim().max(2000).optional(),
  nextFollowUpDate: z.string().datetime().optional().or(z.string().date().optional()),
})

export const updateLeadSchema = z
  .object({
    status: z.enum(['new', 'contacted', 'qualified', 'converted', 'lost']).optional(),
    priority: z.enum(['low', 'medium', 'high']).optional(),
    notes: z.string().trim().max(2000).optional(),
    nextFollowUpDate: z.string().optional().nullable(),
  })
  .refine((data) => Object.keys(data).length > 0, { message: 'No fields provided to update.' })

export const updateVisitSchema = z
  .object({
    status: z.enum(['scheduled', 'completed', 'missed', 'rescheduled']).optional(),
    notes: z.string().trim().max(2000).optional(),
    nextFollowUpDate: z.string().optional().nullable(),
  })
  .refine((data) => Object.keys(data).length > 0, { message: 'No fields provided to update.' })

export const applicationNoteSchema = z.object({
  note: z.string().trim().min(1, 'Note cannot be empty.').max(2000, 'Note is too long.'),
})

export const recommendApplicationSchema = z
  .object({
    action: z.enum(['recommend', 'reject', 'return'], {
      errorMap: () => ({ message: 'Action must be one of: recommend, reject, return' }),
    }),
    reason: z.string().trim().max(2000).optional(),
  })
  .refine((data) => data.action === 'recommend' || Boolean(data.reason?.trim()), {
    message: 'A reason is required when rejecting or returning an application.',
    path: ['reason'],
  })
