import { Router } from 'express'
import { listProducts, getProductBySlug } from '../controllers/products.controller.js'
import { listBranches } from '../controllers/branches.controller.js'
import { createLeadApplication } from '../controllers/leads.controller.js'
import { postEmiCalculator, postEligibilityCalculator } from '../controllers/calculators.controller.js'
import { registerDsaPartner } from '../controllers/dsa.controller.js'
import { postPublicChat, getPublicChatSuggestions, getPublicChatHistory } from '../controllers/chat.controller.js'
import { postWhatsAppWebhook, postSmsWebhook } from '../controllers/communication.controller.js'
import { validateBody } from '../middleware/validate.js'
import {
  leadApplicationSchema,
  emiCalculatorSchema,
  eligibilityCalculatorSchema,
} from '../schemas/public.schemas.js'
import { dsaRegisterSchema } from '../schemas/dsa.schemas.js'
import { chatMessageSchema } from '../schemas/chat.schemas.js'

export const publicRouter = Router()

publicRouter.get('/products', listProducts)
publicRouter.get('/products/:slug', getProductBySlug)
publicRouter.get('/branches', listBranches)
publicRouter.post('/lead-applications', validateBody(leadApplicationSchema), createLeadApplication)
publicRouter.post('/calculators/emi', validateBody(emiCalculatorSchema), postEmiCalculator)
publicRouter.post(
  '/calculators/eligibility',
  validateBody(eligibilityCalculatorSchema),
  postEligibilityCalculator,
)

// Phase 9: public DSA partner registration — no auth required to apply;
// the resulting account starts "pending" and only gains portal access
// (requireDemoRole('dsa')) after a successful demo login, same as every
// other role.
publicRouter.post('/dsa-partners/register', validateBody(dsaRegisterSchema), registerDsaPartner)

// Phase 10: public AI assistant — no auth required, deterministic/local by
// default, no account data ever involved on this path.
publicRouter.post('/chat/public', validateBody(chatMessageSchema), postPublicChat)
publicRouter.get('/chat/public/suggestions', getPublicChatSuggestions)
publicRouter.get('/chat/public/:sessionId', getPublicChatHistory)

// Phase 11: provider delivery-status webhooks. No demo-auth header is sent
// by a real provider, so these are verified by HMAC signature instead
// (see services/communication/webhooks.ts) with replay protection via a
// unique providerEventId — never trust an unverified or replayed callback.
publicRouter.post('/webhooks/whatsapp', postWhatsAppWebhook)
publicRouter.post('/webhooks/sms', postSmsWebhook)
