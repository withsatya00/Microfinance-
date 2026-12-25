import { z } from 'zod'

const mobilePattern = /^[6-9]\d{9}$/

export const dsaRegisterSchema = z.object({
  fullName: z.string().trim().min(1, 'Full name is required.'),
  email: z.string().trim().email('Enter a valid email address.'),
  mobile: z.string().trim().regex(mobilePattern, 'Enter a valid 10-digit Indian mobile number.'),
  panMasked: z.string().trim().min(1, 'PAN is required.').max(20),
  aadhaarMasked: z.string().trim().min(1, 'Aadhaar is required.').max(20),
  addressLine: z.string().trim().min(1, 'Address is required.'),
  city: z.string().trim().min(1, 'City is required.'),
  state: z.string().trim().min(1, 'State is required.'),
  pincode: z
    .string()
    .trim()
    .regex(/^\d{6}$/, 'Enter a valid 6-digit pincode.'),
  firmName: z.string().trim().max(200).optional(),
})

export const dsaSubmitLeadSchema = z.object({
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
  notes: z.string().trim().max(2000).optional(),
})

export const dsaUpdateProfileSchema = z
  .object({
    addressLine: z.string().trim().min(1).optional(),
    city: z.string().trim().min(1).optional(),
    state: z.string().trim().min(1).optional(),
    pincode: z
      .string()
      .trim()
      .regex(/^\d{6}$/, 'Enter a valid 6-digit pincode.')
      .optional(),
    firmName: z.string().trim().max(200).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, { message: 'No fields provided to update.' })

export const dsaSupportTicketSchema = z.object({
  subject: z.string().trim().min(1, 'Subject is required.').max(200),
  category: z.string().trim().min(1, 'Category is required.').max(100),
  priority: z.enum(['low', 'medium', 'high']),
  description: z.string().trim().min(1, 'Description is required.').max(5000),
})

export const dsaTicketMessageSchema = z.object({
  text: z.string().trim().min(1, 'Message cannot be empty.').max(2000),
})
