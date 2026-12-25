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

export const scheduleVisitSchema = z.object({
  customerId: z.string().trim().min(1, 'Customer is required.'),
  purpose: z.string().trim().min(1, 'Purpose is required.').max(500),
  scheduledDate: z.string().min(1, 'Scheduled date is required.'),
})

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

export const verifyDocumentSchema = z
  .object({
    status: z.enum(['verified', 'rejected'], {
      errorMap: () => ({ message: 'Status must be one of: verified, rejected' }),
    }),
    reason: z.string().trim().max(2000).optional(),
  })
  .refine((data) => data.status === 'verified' || Boolean(data.reason?.trim()), {
    message: 'A reason is required when rejecting a document.',
    path: ['reason'],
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

// ---------- Phase 9: lead conversion ----------

export const convertLeadSchema = z.object({
  productSlug: z.string().trim().min(1, 'Please select a loan product.'),
  requestedAmount: z
    .number({ invalid_type_error: 'Requested amount must be a number.' })
    .positive('Requested amount must be greater than zero.')
    .max(50_00_000, 'Maximum supported amount is ₹50,00,000.'),
  tenureMonths: z
    .number({ invalid_type_error: 'Tenure must be a number.' })
    .int('Tenure must be a whole number of months.')
    .min(3)
    .max(360),
  purpose: z.string().trim().min(1, 'Please describe the loan purpose.'),
})

// ---------- Phase 9: field visit GPS consent, survey and verification report ----------

export const checkInVisitSchema = z.preprocess(
  (value) => value ?? {},
  z
    .object({
      gpsConsentGiven: z.boolean().optional(),
      gpsLat: z.number().min(-90).max(90).optional(),
      gpsLng: z.number().min(-180).max(180).optional(),
    })
    .refine((data) => !(data.gpsLat !== undefined) || data.gpsConsentGiven, {
      message: 'GPS coordinates require explicit consent.',
      path: ['gpsConsentGiven'],
    }),
)

export const visitSurveySchema = z.object({
  surveyType: z.enum(['household', 'business'], {
    errorMap: () => ({ message: 'Survey type must be one of: household, business' }),
  }),
  estimatedIncome: z.number().nonnegative().max(1_00_00_000).optional(),
  dwellingOrBusinessType: z.string().trim().max(200).optional(),
  verificationReport: z.string().trim().max(5000).optional(),
})

export const visitDocumentSchema = z.object({
  type: z.string().trim().min(1, 'Document type is required.').max(100),
  fileName: z.string().trim().max(200).optional(),
})

// ---------- Phase 9: tasks ----------

export const createTaskSchema = z.object({
  title: z.string().trim().min(1, 'Task title is required.').max(200),
  description: z.string().trim().max(2000).optional(),
  dueDate: z.string().optional(),
  priority: z.enum(['low', 'medium', 'high']).optional(),
  relatedType: z.enum(['lead', 'visit', 'application', 'customer']).optional(),
  relatedId: z.string().trim().optional(),
})

export const updateTaskSchema = z
  .object({
    title: z.string().trim().min(1).max(200).optional(),
    description: z.string().trim().max(2000).optional(),
    dueDate: z.string().optional().nullable(),
    priority: z.enum(['low', 'medium', 'high']).optional(),
    status: z.enum(['pending', 'completed', 'cancelled']).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, { message: 'No fields provided to update.' })

// ---------- Phase 9: daily work reports ----------

export const submitWorkReportSchema = z.object({
  reportDate: z.string().min(1, 'Report date is required.'),
  summary: z.string().trim().min(1, 'A brief summary is required.').max(5000),
})
