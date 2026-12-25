import { z } from 'zod'

export const createBranchSchema = z.object({
  name: z.string().trim().min(1, 'Branch name is required.'),
  city: z.string().trim().min(1, 'City is required.'),
  state: z.string().trim().min(1, 'State is required.'),
  address: z.string().trim().min(1, 'Address is required.'),
  phone: z.string().trim().min(1, 'Phone is required.'),
  hours: z.string().trim().min(1, 'Hours are required.'),
  lat: z.number(),
  lng: z.number(),
})

export const updateBranchSchema = z
  .object({
    name: z.string().trim().min(1).optional(),
    city: z.string().trim().min(1).optional(),
    state: z.string().trim().min(1).optional(),
    address: z.string().trim().min(1).optional(),
    phone: z.string().trim().min(1).optional(),
    hours: z.string().trim().min(1).optional(),
    lat: z.number().optional(),
    lng: z.number().optional(),
    isActive: z.boolean().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, { message: 'No fields provided to update.' })

export const transferMemberSchema = z.object({
  toGroupId: z.string().trim().min(1, 'Destination group is required.'),
})

export const updateOfficerSchema = z
  .object({
    assignedArea: z.string().trim().min(1).optional(),
    branchId: z.string().trim().min(1).optional(),
    isActive: z.boolean().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, { message: 'No fields provided to update.' })

export const assignTaskSchema = z.object({
  officerId: z.string().trim().min(1, 'Officer is required.'),
  title: z.string().trim().min(1, 'Title is required.'),
  description: z.string().trim().max(2000).optional(),
  dueDate: z.string().trim().optional(),
  priority: z.enum(['low', 'medium', 'high']).optional(),
})

export const reassignLeadSchema = z.object({
  officerId: z.string().trim().min(1, 'Officer is required.'),
})

const mobilePattern = /^[6-9]\d{9}$/

export const createAdminLeadSchema = z.object({
  fullName: z.string().trim().min(1, 'Full name is required.'),
  mobile: z.string().trim().regex(mobilePattern, 'Enter a valid 10-digit Indian mobile number.'),
  email: z.string().trim().email().optional(),
  productSlug: z.string().trim().optional(),
  requestedAmount: z.number().positive().optional(),
  city: z.string().trim().min(1, 'City is required.'),
  priority: z.enum(['low', 'medium', 'high']).optional(),
  notes: z.string().trim().max(2000).optional(),
  assignedOfficerId: z.string().trim().min(1, 'Officer is required.'),
})

export const suspendDsaPartnerSchema = z.object({
  reason: z.string().trim().max(2000).optional(),
})
