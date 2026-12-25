import { z } from 'zod'

export const chatMessageSchema = z.object({
  text: z.string().trim().min(1, 'Message cannot be empty.').max(1000, 'Message is too long (max 1000 characters).'),
  sessionId: z.string().trim().min(1).optional(),
  language: z.enum(['en', 'hi', 'hinglish']).optional(),
})
