import { Router } from 'express'
import {
  getDashboard,
  listLoans,
  getLoanById,
  listRepayments,
  listDocuments,
  createLoanApplication,
  listApplications,
  getApplicationById,
  uploadDocument,
  getAgreement,
  signAgreement,
  payRepayment,
  getNoc,
  getCustomerLoanLedger,
  downloadCustomerReceipt,
  getMyGroup,
  listMyMeetings,
  listNotifications,
  markNotificationRead,
  markAllNotificationsRead,
  listSupportTickets,
  createSupportTicket,
  addTicketMessage,
} from '../controllers/customer.controller.js'
import { postCustomerChat, getCustomerChatSuggestions, getCustomerChatHistory } from '../controllers/chat.controller.js'
import { chatMessageSchema } from '../schemas/chat.schemas.js'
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
  loanApplicationSchema,
  supportTicketSchema,
  ticketMessageSchema,
  uploadDocumentSchema,
  signAgreementSchema,
  payRepaymentSchema,
} from '../schemas/customer.schemas.js'

export const customerRouter = Router()

customerRouter.use('/customer', requireDemoRole('customer'))

customerRouter.get('/customer/dashboard', getDashboard)
customerRouter.get('/customer/loans', listLoans)
customerRouter.get('/customer/loans/:id', getLoanById)
customerRouter.get('/customer/repayments', listRepayments)
customerRouter.post(
  '/customer/loans/:loanId/repayments/:repaymentId/pay',
  validateBody(payRepaymentSchema),
  payRepayment,
)
customerRouter.get('/customer/loans/:id/noc', getNoc)
customerRouter.get('/customer/loans/:id/ledger', getCustomerLoanLedger)
customerRouter.get('/customer/payments/:paymentId/receipt.pdf', downloadCustomerReceipt)

customerRouter.get('/customer/documents', listDocuments)
customerRouter.post('/customer/documents', validateBody(uploadDocumentSchema), uploadDocument)

customerRouter.post(
  '/customer/loan-applications',
  validateBody(loanApplicationSchema),
  createLoanApplication,
)
customerRouter.get('/customer/applications', listApplications)
customerRouter.get('/customer/applications/:id', getApplicationById)
customerRouter.get('/customer/applications/:id/agreement', getAgreement)
customerRouter.post(
  '/customer/applications/:id/agreement/sign',
  validateBody(signAgreementSchema),
  signAgreement,
)

customerRouter.get('/customer/group', getMyGroup)
customerRouter.get('/customer/meetings', listMyMeetings)

customerRouter.get('/customer/notifications', listNotifications)
customerRouter.patch('/customer/notifications/read-all', markAllNotificationsRead)
customerRouter.patch('/customer/notifications/:id/read', markNotificationRead)
customerRouter.get('/customer/support-tickets', listSupportTickets)
customerRouter.post(
  '/customer/support-tickets',
  validateBody(supportTicketSchema),
  createSupportTicket,
)
customerRouter.post(
  '/customer/support-tickets/:id/messages',
  validateBody(ticketMessageSchema),
  addTicketMessage,
)

// Phase 10: AI assistant, scoped to this customer's own account only.
customerRouter.post('/customer/chat', validateBody(chatMessageSchema), postCustomerChat)
customerRouter.get('/customer/chat/suggestions', getCustomerChatSuggestions)
customerRouter.get('/customer/chat/:sessionId', getCustomerChatHistory)

// ---------- Phase 11: Communication preferences & real-time notifications ----------

customerRouter.get('/customer/notifications/stream', streamMyNotifications)
customerRouter.get('/customer/communication-preferences', getMyCommunicationPreference)
customerRouter.patch(
  '/customer/communication-preferences',
  validateBody(updateCommunicationPreferenceSchema),
  updateMyCommunicationPreference,
)
customerRouter.get('/customer/messages', listMyMessageHistory)
