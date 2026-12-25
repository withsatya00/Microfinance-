import { z } from 'zod'

// ---------- Admin (privileged, fixture-tested only) ----------

export const createCentreSchema = z.object({
  name: z.string().trim().min(1, 'Centre name is required.'),
  branchId: z.string().trim().min(1, 'Branch is required.'),
  village: z.string().trim().min(1, 'Village is required.'),
  area: z.string().trim().min(1, 'Area is required.'),
  assignedOfficerId: z.string().trim().optional(),
})

export const assignOfficerSchema = z.object({
  officerId: z.string().trim().min(1, 'Officer id is required.'),
})

// ---------- Officer: groups ----------

export const createGroupSchema = z.object({
  centreId: z.string().trim().min(1, 'Centre is required.'),
  name: z.string().trim().min(1, 'Group name is required.'),
  type: z.enum(['JLG', 'SHG'], {
    errorMap: () => ({ message: 'Group type must be one of: JLG, SHG' }),
  }),
  minMembers: z
    .number({ invalid_type_error: 'Minimum members must be a number.' })
    .int()
    .min(2, 'A group needs at least 2 members.')
    .max(50)
    .optional(),
  maxMembers: z
    .number({ invalid_type_error: 'Maximum members must be a number.' })
    .int()
    .min(2)
    .max(50)
    .optional(),
})

export const updateGroupSchema = z
  .object({
    name: z.string().trim().min(1).optional(),
    status: z.enum(['forming', 'active', 'inactive', 'closed']).optional(),
    minMembers: z.number().int().min(2).max(50).optional(),
    maxMembers: z.number().int().min(2).max(50).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, { message: 'No fields provided to update.' })

export const enrollMemberSchema = z.object({
  customerId: z.string().trim().min(1, 'Customer is required.'),
  role: z.enum(['leader', 'member']).optional(),
})

export const verifyMemberSchema = z
  .object({
    status: z.enum(['active', 'rejected'], {
      errorMap: () => ({ message: 'Status must be one of: active, rejected' }),
    }),
    reason: z.string().trim().max(2000).optional(),
  })
  .refine((data) => data.status === 'active' || Boolean(data.reason?.trim()), {
    message: 'A reason is required when rejecting a member.',
    path: ['reason'],
  })

export const setMemberRoleSchema = z.object({
  role: z.enum(['leader', 'member'], {
    errorMap: () => ({ message: 'Role must be one of: leader, member' }),
  }),
})

export const exitMemberSchema = z.object({
  reason: z.string().trim().max(2000).optional(),
})

// ---------- Officer: meetings ----------

export const createMeetingSchema = z.object({
  scheduledDate: z.string().min(1, 'Scheduled date is required.'),
  agenda: z.string().trim().max(500).optional(),
})

export const updateMeetingSchema = z
  .object({
    status: z.enum(['scheduled', 'completed', 'cancelled']).optional(),
    scheduledDate: z.string().optional(),
    agenda: z.string().trim().max(500).optional(),
    notes: z.string().trim().max(2000).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, { message: 'No fields provided to update.' })

export const recordAttendanceSchema = z.object({
  records: z
    .array(
      z.object({
        customerId: z.string().trim().min(1),
        present: z.boolean(),
        note: z.string().trim().max(500).optional(),
      }),
    )
    .min(1, 'At least one attendance record is required.'),
})
