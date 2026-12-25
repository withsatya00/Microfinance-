import { Router } from 'express'
import {
  getDashboard,
  listLoans,
  getLoanById,
  listRepayments,
  listDocuments,
  createLoanApplication,
  listNotifications,
  markNotificationRead,
  markAllNotificationsRead,
  listSupportTickets,
  createSupportTicket,
  addTicketMessage,
} from '../controllers/customer.controller.js'
import { requireDemoRole } from '../middleware/demoAuth.js'
import { validateBody } from '../middleware/validate.js'
import {
  loanApplicationSchema,
  supportTicketSchema,
  ticketMessageSchema,
} from '../schemas/customer.schemas.js'

export const customerRouter = Router()

customerRouter.use('/customer', requireDemoRole('customer'))

customerRouter.get('/customer/dashboard', getDashboard)
customerRouter.get('/customer/loans', listLoans)
customerRouter.get('/customer/loans/:id', getLoanById)
customerRouter.get('/customer/repayments', listRepayments)
customerRouter.get('/customer/documents', listDocuments)
customerRouter.post(
  '/customer/loan-applications',
  validateBody(loanApplicationSchema),
  createLoanApplication,
)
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
