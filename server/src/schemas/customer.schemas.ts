import { z } from 'zod'
import { REQUIRED_DOCUMENT_TYPES } from '../utils/documentTypes.js'

export const loanApplicationSchema = z.object({
  productSlug: z.string().trim().min(1, 'Please select a loan product.'),
  fullName: z.string().trim().min(1, 'Full name is required.'),
  mobile: z
    .string()
    .trim()
    .regex(/^[6-9]\d{9}$/, 'Enter a valid 10-digit Indian mobile number.'),
  email: z.string().trim().email('Enter a valid email address.').optional(),
  requestedAmount: z
    .number({ invalid_type_error: 'Requested amount must be a number.' })
    .positive('Requested amount must be greater than zero.')
    .max(50_00_000, 'Maximum supported amount is ₹50,00,000.'),
  tenureMonths: z
    .number({ invalid_type_error: 'Tenure must be a number.' })
    .int('Tenure must be a whole number of months.')
    .min(3, 'Minimum tenure is 3 months.')
    .max(360, 'Maximum tenure is 360 months.'),
  purpose: z.string().trim().min(1, 'Please describe the loan purpose.'),
  groupId: z.string().trim().min(1).optional(),
})

export const supportTicketSchema = z.object({
  subject: z.string().trim().min(1, 'Subject is required.'),
  category: z.string().trim().min(1, 'Please select a category.'),
  priority: z.enum(['low', 'medium', 'high'], {
    errorMap: () => ({ message: 'Priority must be one of: low, medium, high' }),
  }),
  description: z.string().trim().min(10, 'Description should be at least 10 characters.'),
})

export const ticketMessageSchema = z.object({
  text: z.string().trim().min(1, 'Message cannot be empty.').max(2000, 'Message is too long.'),
})

export const uploadDocumentSchema = z.object({
  type: z.enum(REQUIRED_DOCUMENT_TYPES, {
    errorMap: () => ({ message: `Document type must be one of: ${REQUIRED_DOCUMENT_TYPES.join(', ')}` }),
  }),
  fileName: z.string().trim().min(1).max(200).optional(),
})

export const signAgreementSchema = z.object({
  signedName: z.string().trim().min(2, 'Please type your full name to sign the agreement.').max(200),
})

export const payRepaymentSchema = z.preprocess(
  (value) => value ?? {},
  z.object({
    // Legacy field, kept for backward compatibility with existing callers.
    method: z.enum(['UPI (Demo)', 'Cash (Demo)', 'Card (Demo)', 'Bank Transfer (Demo)']).optional(),
    // Phase 8: preferred fields — explicit mode + an optional amount to
    // support partial/advance payment from the customer side, not just a
    // full installment.
    mode: z.enum(['cash', 'upi', 'bank_transfer']).optional(),
    amount: z
      .number({ invalid_type_error: 'Amount must be a number.' })
      .positive('Amount must be greater than zero.')
      .max(50_00_000)
      .optional(),
    idempotencyKey: z.string().trim().min(1).max(100).optional(),
  }),
)
