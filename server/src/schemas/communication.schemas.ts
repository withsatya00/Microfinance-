import { z } from 'zod'

// ---------- Phase 11: admin-only template configuration (fixture-tested only) ----------

export const createTemplateSchema = z.object({
  key: z.string().trim().min(1, 'Template key is required.').max(100),
  channel: z.enum(['whatsapp', 'sms', 'email', 'in_app'], {
    errorMap: () => ({ message: 'Channel must be one of: whatsapp, sms, email, in_app' }),
  }),
  language: z.enum(['en', 'hi', 'hinglish']).default('en'),
  category: z.enum(['transactional', 'promotional']).default('transactional'),
  subject: z.string().trim().max(200).optional(),
  body: z.string().trim().min(1, 'Template body is required.').max(2000),
  requiredVariables: z.array(z.string().trim().min(1)).max(20).default([]),
})

export const updateTemplateSchema = z
  .object({
    subject: z.string().trim().max(200).optional().nullable(),
    body: z.string().trim().min(1).max(2000).optional(),
    requiredVariables: z.array(z.string().trim().min(1)).max(20).optional(),
    category: z.enum(['transactional', 'promotional']).optional(),
    isActive: z.boolean().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, { message: 'No fields provided to update.' })

// ---------- Phase 11: customer/officer/dsa communication preferences ----------

export const updateCommunicationPreferenceSchema = z
  .object({
    whatsappEnabled: z.boolean().optional(),
    smsEnabled: z.boolean().optional(),
    emailEnabled: z.boolean().optional(),
    promotionalOptIn: z.boolean().optional(),
    quietHoursStart: z.number().int().min(0).max(23).optional(),
    quietHoursEnd: z.number().int().min(0).max(23).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, { message: 'No fields provided to update.' })

// ---------- Phase 11: webhook payloads (provider-shaped; verified via signature, not body schema) ----------

export const deliveryWebhookSchema = z.object({
  providerEventId: z.string().trim().min(1),
  providerMessageId: z.string().trim().min(1),
  status: z.enum(['sent', 'delivered', 'read', 'failed']),
  detail: z.string().trim().max(500).optional(),
})
