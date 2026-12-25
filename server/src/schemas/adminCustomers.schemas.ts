import { z } from 'zod'

const mobilePattern = /^[6-9]\d{9}$/

export const createCustomerSchema = z.object({
  fullName: z.string().trim().min(1, 'Full name is required.'),
  email: z.string().trim().email('Enter a valid email address.'),
  mobile: z.string().trim().regex(mobilePattern, 'Enter a valid 10-digit Indian mobile number.'),
  dob: z.string().trim().min(1, 'Date of birth is required.'),
  panMasked: z.string().trim().min(1, 'PAN is required.').max(20),
  aadhaarMasked: z.string().trim().min(1, 'Aadhaar is required.').max(20),
  addressLine: z.string().trim().min(1, 'Address is required.'),
  city: z.string().trim().min(1, 'City is required.'),
  state: z.string().trim().min(1, 'State is required.'),
  pincode: z.string().trim().regex(/^\d{6}$/, 'Enter a valid 6-digit pincode.'),
  employmentType: z.string().trim().min(1, 'Employment type is required.'),
  employerName: z.string().trim().min(1, 'Employer/business name is required.'),
  monthlyIncome: z.number({ invalid_type_error: 'Monthly income must be a number.' }).positive().max(1_00_00_000),
  assignedOfficerId: z.string().trim().min(1).optional(),
})

export const updateCustomerSchema = z
  .object({
    addressLine: z.string().trim().min(1).optional(),
    city: z.string().trim().min(1).optional(),
    state: z.string().trim().min(1).optional(),
    pincode: z
      .string()
      .trim()
      .regex(/^\d{6}$/, 'Enter a valid 6-digit pincode.')
      .optional(),
    employmentType: z.string().trim().min(1).optional(),
    employerName: z.string().trim().min(1).optional(),
    monthlyIncome: z.number().positive().max(1_00_00_000).optional(),
    assignedOfficerId: z.string().trim().min(1).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, { message: 'No fields provided to update.' })

export const verifyKycDocumentSchema = z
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

export const createLoanProductSchema = z.object({
  slug: z
    .string()
    .trim()
    .min(1, 'Slug is required.')
    .regex(/^[a-z0-9-]+$/, 'Slug may only contain lowercase letters, numbers and hyphens.'),
  name: z.string().trim().min(1, 'Name is required.'),
  tagline: z.string().trim().min(1, 'Tagline is required.'),
  description: z.string().trim().min(1, 'Description is required.'),
  loanAmountMin: z.number().positive(),
  loanAmountMax: z.number().positive(),
  tenureMonthsMin: z.number().int().positive(),
  tenureMonthsMax: z.number().int().positive(),
  indicativeRateMin: z.number().positive().max(60),
  indicativeRateMax: z.number().positive().max(60),
  repaymentFrequency: z.enum(['monthly', 'weekly']).optional(),
  processingFeePercent: z.number().min(0).max(20).optional(),
  maxFoirPercent: z.number().int().min(1).max(100).optional(),
  lateChargeRatePercent: z.number().min(0).max(20).optional(),
  lateChargeGraceDays: z.number().int().min(0).max(60).optional(),
})

export const updateLoanProductSchema = z
  .object({
    name: z.string().trim().min(1).optional(),
    tagline: z.string().trim().min(1).optional(),
    description: z.string().trim().min(1).optional(),
    loanAmountMin: z.number().positive().optional(),
    loanAmountMax: z.number().positive().optional(),
    tenureMonthsMin: z.number().int().positive().optional(),
    tenureMonthsMax: z.number().int().positive().optional(),
    indicativeRateMin: z.number().positive().max(60).optional(),
    indicativeRateMax: z.number().positive().max(60).optional(),
    repaymentFrequency: z.enum(['monthly', 'weekly']).optional(),
    processingFeePercent: z.number().min(0).max(20).optional(),
    maxFoirPercent: z.number().int().min(1).max(100).optional(),
    lateChargeRatePercent: z.number().min(0).max(20).optional(),
    lateChargeGraceDays: z.number().int().min(0).max(60).optional(),
    isActive: z.boolean().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, { message: 'No fields provided to update.' })
