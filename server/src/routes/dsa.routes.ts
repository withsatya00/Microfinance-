import { Router } from 'express'
import {
  getDashboard,
  getProfile,
  updateProfile,
  getReferral,
  listLeads,
  submitLead,
  listApplications,
  listCommissions,
  getCommissionStatement,
  getPerformance,
  listNotifications,
  markNotificationRead,
  markAllNotificationsRead,
  listSupportTickets,
  createSupportTicket,
  addTicketMessage,
} from '../controllers/dsa.controller.js'
import { postDsaChat, getDsaChatSuggestions, getDsaChatHistory } from '../controllers/chat.controller.js'
import {
  getMyCommunicationPreference,
  updateMyCommunicationPreference,
  listMyMessageHistory,
  streamMyNotifications,
} from '../controllers/communication.controller.js'
import { updateCommunicationPreferenceSchema } from '../schemas/communication.schemas.js'
import { requireDemoRole } from '../middleware/demoAuth.js'
import { validateBody } from '../middleware/validate.js'
import {
  dsaSubmitLeadSchema,
  dsaUpdateProfileSchema,
  dsaSupportTicketSchema,
  dsaTicketMessageSchema,
} from '../schemas/dsa.schemas.js'
import { chatMessageSchema } from '../schemas/chat.schemas.js'

// DSA partner portal. Deliberately has NO access to loan approval,
// disbursement, field verification, or repayment collection — those live
// exclusively under /officer and /admin, gated by requireDemoRole, so a DSA
// token structurally cannot reach them regardless of anything below.
export const dsaRouter = Router()

dsaRouter.use('/dsa', requireDemoRole('dsa'))

dsaRouter.get('/dsa/dashboard', getDashboard)
dsaRouter.get('/dsa/profile', getProfile)
dsaRouter.patch('/dsa/profile', validateBody(dsaUpdateProfileSchema), updateProfile)
dsaRouter.get('/dsa/referral', getReferral)

dsaRouter.get('/dsa/leads', listLeads)
dsaRouter.post('/dsa/leads', validateBody(dsaSubmitLeadSchema), submitLead)

dsaRouter.get('/dsa/applications', listApplications)

dsaRouter.get('/dsa/commissions', listCommissions)
dsaRouter.get('/dsa/commissions/statement', getCommissionStatement)

dsaRouter.get('/dsa/performance', getPerformance)

dsaRouter.get('/dsa/notifications', listNotifications)
dsaRouter.patch('/dsa/notifications/read-all', markAllNotificationsRead)
dsaRouter.patch('/dsa/notifications/:id/read', markNotificationRead)

dsaRouter.get('/dsa/support-tickets', listSupportTickets)
dsaRouter.post('/dsa/support-tickets', validateBody(dsaSupportTicketSchema), createSupportTicket)
dsaRouter.post(
  '/dsa/support-tickets/:id/messages',
  validateBody(dsaTicketMessageSchema),
  addTicketMessage,
)

// Phase 10: AI assistant, scoped to this partner's own referrals only.
dsaRouter.post('/dsa/chat', validateBody(chatMessageSchema), postDsaChat)
dsaRouter.get('/dsa/chat/suggestions', getDsaChatSuggestions)
dsaRouter.get('/dsa/chat/:sessionId', getDsaChatHistory)

// ---------- Phase 11: Communication preferences & real-time notifications ----------

dsaRouter.get('/dsa/notifications/stream', streamMyNotifications)
dsaRouter.get('/dsa/communication-preferences', getMyCommunicationPreference)
dsaRouter.patch(
  '/dsa/communication-preferences',
  validateBody(updateCommunicationPreferenceSchema),
  updateMyCommunicationPreference,
)
dsaRouter.get('/dsa/messages', listMyMessageHistory)
