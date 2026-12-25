import { z } from 'zod'

export const applicationDecisionSchema = z
  .object({
    decision: z.enum(['approve', 'reject', 'return'], {
      errorMap: () => ({ message: 'Decision must be one of: approve, reject, return' }),
    }),
    reason: z.string().trim().max(2000).optional(),
    approvedAmount: z
      .number({ invalid_type_error: 'Approved amount must be a number.' })
      .positive('Approved amount must be greater than zero.')
      .max(50_00_000, 'Maximum supported amount is ₹50,00,000.')
      .optional(),
    approvedTenureMonths: z
      .number({ invalid_type_error: 'Approved tenure must be a number.' })
      .int('Approved tenure must be a whole number of months.')
      .min(3)
      .max(360)
      .optional(),
    approvedRate: z
      .number({ invalid_type_error: 'Approved rate must be a number.' })
      .positive('Approved rate must be greater than zero.')
      .max(60, 'Approved rate looks unrealistically high.')
      .optional(),
  })
  .refine((data) => data.decision === 'approve' || Boolean(data.reason?.trim()), {
    message: 'A reason is required when rejecting or returning an application.',
    path: ['reason'],
  })

// ---------- Phase 9: DSA partner approval (admin-only, fixture-tested) ----------

export const dsaDecisionSchema = z
  .object({
    decision: z.enum(['approve', 'reject'], {
      errorMap: () => ({ message: 'Decision must be one of: approve, reject' }),
    }),
    reason: z.string().trim().max(2000).optional(),
  })
  .refine((data) => data.decision === 'approve' || Boolean(data.reason?.trim()), {
    message: 'A reason is required when rejecting a partner application.',
    path: ['reason'],
  })

// ---------- Phase 9: Commission rules & ledger (admin-only, fixture-tested) ----------

export const createCommissionRuleSchema = z
  .object({
    name: z.string().trim().min(1, 'Rule name is required.'),
    earnerType: z.enum(['officer', 'dsa'], {
      errorMap: () => ({ message: 'Earner type must be one of: officer, dsa' }),
    }),
    productId: z.string().trim().min(1).optional(),
    calcType: z.enum(['fixed', 'percentage'], {
      errorMap: () => ({ message: 'Calculation type must be one of: fixed, percentage' }),
    }),
    fixedAmount: z.number().positive().max(10_00_000).optional(),
    ratePercent: z.number().positive().max(100).optional(),
    eligibilityEvent: z.string().trim().min(1).max(100).optional(),
    effectiveFrom: z.string().min(1, 'Effective-from date is required.'),
    effectiveTo: z.string().optional().nullable(),
  })
  .refine((data) => (data.calcType === 'fixed' ? data.fixedAmount != null : data.ratePercent != null), {
    message: 'fixedAmount is required for a fixed rule, ratePercent for a percentage rule.',
    path: ['calcType'],
  })

export const updateCommissionRuleSchema = z
  .object({
    status: z.enum(['active', 'inactive']).optional(),
    effectiveTo: z.string().optional().nullable(),
  })
  .refine((data) => Object.keys(data).length > 0, { message: 'No fields provided to update.' })

export const reverseCommissionSchema = z.object({
  reason: z.string().trim().min(1, 'A reason is required to reverse a commission.').max(2000),
})

export const adjustCommissionSchema = z.object({
  amount: z
    .number({ invalid_type_error: 'Amount must be a number.' })
    .refine((v) => v !== 0, 'Adjustment amount must not be zero.')
    .refine((v) => Math.abs(v) <= 10_00_000, 'Adjustment amount looks unrealistically high.'),
  reason: z.string().trim().min(1, 'A reason is required for an adjustment.').max(2000),
})

export const payoutCommissionSchema = z.preprocess(
  (value) => value ?? {},
  z.object({
    payoutReference: z.string().trim().max(100).optional(),
    idempotencyKey: z.string().trim().min(1).max(100).optional(),
  }),
)

// ---------- Phase 10: automation rule configuration (admin-only, fixture-tested) ----------

export const updateAutomationRuleSchema = z
  .object({
    enabled: z.boolean().optional(),
    intervalMinutes: z.number().int().positive().max(10_080).optional(),
    thresholdDays: z.number().int().min(0).max(90).optional().nullable(),
    maxRetries: z.number().int().min(1).max(20).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, { message: 'No fields provided to update.' })

export const createTargetSchema = z.object({
  officerId: z.string().trim().min(1, 'Officer id is required.'),
  period: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}$/, 'Period must be in YYYY-MM format.'),
  metric: z.enum(['leads', 'visits', 'collections', 'disbursement'], {
    errorMap: () => ({ message: 'Metric must be one of: leads, visits, collections, disbursement' }),
  }),
  targetValue: z
    .number({ invalid_type_error: 'Target value must be a number.' })
    .positive('Target value must be greater than zero.')
    .max(1_00_00_000),
})
