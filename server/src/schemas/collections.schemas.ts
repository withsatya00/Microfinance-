import { z } from 'zod'

export const collectPaymentSchema = z.object({
  amount: z
    .number({ invalid_type_error: 'Amount must be a number.' })
    .positive('Amount must be greater than zero.')
    .max(50_00_000, 'Maximum supported amount is ₹50,00,000.'),
  mode: z.enum(['cash', 'upi', 'bank_transfer'], {
    errorMap: () => ({ message: 'Mode must be one of: cash, upi, bank_transfer' }),
  }),
  idempotencyKey: z.string().trim().min(1).max(100).optional(),
  notes: z.string().trim().max(500).optional(),
})

export const reversePaymentSchema = z.object({
  reason: z.string().trim().min(1, 'A reason is required to reverse a payment.').max(2000),
})

export const applyLateChargeSchema = z.object({
  repaymentId: z.string().trim().min(1).optional(),
  amount: z
    .number({ invalid_type_error: 'Amount must be a number.' })
    .positive('Late charge amount must be greater than zero.')
    .max(1_00_000, 'That late charge amount looks unrealistically high for this demo.'),
  reason: z.string().trim().min(1, 'A reason is required.').max(500),
})

export const waiveLateChargeSchema = z.object({
  waiverReason: z.string().trim().min(1, 'A reason is required to waive a late charge.').max(500),
})

export const createPromiseSchema = z.object({
  promisedDate: z.string().min(1, 'Promised date is required.'),
  promisedAmount: z
    .number({ invalid_type_error: 'Promised amount must be a number.' })
    .positive('Promised amount must be greater than zero.')
    .max(50_00_000),
  notes: z.string().trim().max(1000).optional(),
})

export const updatePromiseSchema = z.object({
  status: z.enum(['kept', 'broken', 'cancelled'], {
    errorMap: () => ({ message: 'Status must be one of: kept, broken, cancelled' }),
  }),
})

export const cashDepositSchema = z.object({
  depositDate: z.string().min(1, 'Deposit date is required.'),
  depositReference: z.string().trim().max(100).optional(),
  notes: z.string().trim().max(500).optional(),
})

export const reconcileCashDepositSchema = z.object({
  status: z.enum(['reconciled', 'discrepancy'], {
    errorMap: () => ({ message: 'Status must be one of: reconciled, discrepancy' }),
  }),
  notes: z.string().trim().max(500).optional(),
})

export const collectionSheetQuerySchema = z.object({
  scope: z.enum(['branch', 'centre', 'group', 'customer']).optional(),
  id: z.string().trim().min(1).optional(),
})

export const collectionReportsQuerySchema = z.object({
  from: z.string().optional(),
  to: z.string().optional(),
  format: z.enum(['json', 'csv']).optional(),
})
