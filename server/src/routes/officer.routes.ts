import { Router } from 'express'
import {
  getDashboard,
  listLeads,
  getLeadById,
  createLead,
  updateLead,
  listCustomers,
  getCustomerById,
  verifyDocument,
  listVisits,
  scheduleVisit,
  checkInVisit,
  checkOutVisit,
  updateVisit,
  listCollections,
  simulateCollection,
  listApplications,
  getApplicationById,
  addApplicationNote,
  runCreditAssessment,
  recommendApplication,
  listCommissions,
  getProfile,
  convertLead,
  submitVisitSurvey,
  addVisitDocument,
  listTasks,
  createTask,
  updateTask,
  listWorkReports,
  submitWorkReport,
  getPerformance,
  getCommissionStatement,
  listNotifications,
  markNotificationRead,
  markAllNotificationsRead,
} from '../controllers/officer.controller.js'
import {
  getMyCommunicationPreference,
  updateMyCommunicationPreference,
  listMyMessageHistory,
  streamMyNotifications,
} from '../controllers/communication.controller.js'
import { updateCommunicationPreferenceSchema } from '../schemas/communication.schemas.js'
import { postOfficerChat, getOfficerChatSuggestions, getOfficerChatHistory } from '../controllers/chat.controller.js'
import { chatMessageSchema } from '../schemas/chat.schemas.js'
import {
  listCentres,
  getCentreById,
  listGroups,
  createGroup,
  getGroupById,
  updateGroup,
  enrollMember,
  verifyMember,
  setMemberRole,
  exitMember,
  listGroupCollections,
  listCentreMeetings,
  createMeeting,
  getMeetingById,
  updateMeeting,
  recordAttendance,
} from '../controllers/group.controller.js'
import { requireDemoRole } from '../middleware/demoAuth.js'
import { validateBody } from '../middleware/validate.js'
import { validateQuery } from '../middleware/validateQuery.js'
import {
  createLeadSchema,
  updateLeadSchema,
  scheduleVisitSchema,
  updateVisitSchema,
  applicationNoteSchema,
  verifyDocumentSchema,
  recommendApplicationSchema,
  listLeadsQuerySchema,
  convertLeadSchema,
  checkInVisitSchema,
  visitSurveySchema,
  visitDocumentSchema,
  createTaskSchema,
  updateTaskSchema,
  submitWorkReportSchema,
} from '../schemas/officer.schemas.js'
import {
  createGroupSchema,
  updateGroupSchema,
  enrollMemberSchema,
  verifyMemberSchema,
  setMemberRoleSchema,
  exitMemberSchema,
  createMeetingSchema,
  updateMeetingSchema,
  recordAttendanceSchema,
} from '../schemas/group.schemas.js'
import {
  getCollectionsDashboard,
  getCollectionSheet,
  collectPayment,
  reverseOfficerPayment,
  getOfficerLoanLedger,
  downloadOfficerReceipt,
  postLateCharge,
  patchWaiveLateCharge,
  listPromises,
  createPromise,
  updatePromise,
  listCashDeposits,
  createCashDeposit,
  getCollectionReports,
} from '../controllers/collections.controller.js'
import {
  collectPaymentSchema,
  reversePaymentSchema,
  applyLateChargeSchema,
  waiveLateChargeSchema,
  createPromiseSchema,
  updatePromiseSchema,
  cashDepositSchema,
  collectionSheetQuerySchema,
  collectionReportsQuerySchema,
} from '../schemas/collections.schemas.js'

export const officerRouter = Router()

officerRouter.use('/officer', requireDemoRole('officer'))

officerRouter.get('/officer/dashboard', getDashboard)

officerRouter.get('/officer/leads', validateQuery(listLeadsQuerySchema), listLeads)
officerRouter.get('/officer/leads/:id', getLeadById)
officerRouter.post('/officer/leads', validateBody(createLeadSchema), createLead)
officerRouter.patch('/officer/leads/:id', validateBody(updateLeadSchema), updateLead)
officerRouter.post('/officer/leads/:id/convert', validateBody(convertLeadSchema), convertLead)

officerRouter.get('/officer/customers', listCustomers)
officerRouter.get('/officer/customers/:id', getCustomerById)
officerRouter.patch(
  '/officer/customers/:customerId/documents/:docId/verify',
  validateBody(verifyDocumentSchema),
  verifyDocument,
)

officerRouter.get('/officer/visits', listVisits)
officerRouter.post('/officer/visits', validateBody(scheduleVisitSchema), scheduleVisit)
officerRouter.post('/officer/visits/:id/check-in', validateBody(checkInVisitSchema), checkInVisit)
officerRouter.post('/officer/visits/:id/check-out', checkOutVisit)
officerRouter.patch('/officer/visits/:id', validateBody(updateVisitSchema), updateVisit)
officerRouter.post('/officer/visits/:id/survey', validateBody(visitSurveySchema), submitVisitSurvey)
officerRouter.post('/officer/visits/:id/documents', validateBody(visitDocumentSchema), addVisitDocument)

officerRouter.get('/officer/collections', listCollections)
officerRouter.post('/officer/collections/:id/simulate', simulateCollection)

officerRouter.get('/officer/applications', listApplications)
officerRouter.get('/officer/applications/:id', getApplicationById)
officerRouter.post(
  '/officer/applications/:id/verification-note',
  validateBody(applicationNoteSchema),
  addApplicationNote,
)
officerRouter.post('/officer/applications/:id/credit-assessment', runCreditAssessment)
officerRouter.patch(
  '/officer/applications/:id/recommend',
  validateBody(recommendApplicationSchema),
  recommendApplication,
)

officerRouter.get('/officer/commissions', listCommissions)
officerRouter.get('/officer/profile', getProfile)

// ---------- Phase 7: Group Lending & Centre Management ----------

officerRouter.get('/officer/centres', listCentres)
officerRouter.get('/officer/centres/:id', getCentreById)
officerRouter.get('/officer/centres/:id/meetings', listCentreMeetings)
officerRouter.post(
  '/officer/centres/:id/meetings',
  validateBody(createMeetingSchema),
  createMeeting,
)

officerRouter.get('/officer/groups', listGroups)
officerRouter.post('/officer/groups', validateBody(createGroupSchema), createGroup)
officerRouter.get('/officer/groups/:id', getGroupById)
officerRouter.patch('/officer/groups/:id', validateBody(updateGroupSchema), updateGroup)
officerRouter.get('/officer/groups/:id/collections', listGroupCollections)

officerRouter.post(
  '/officer/groups/:id/members',
  validateBody(enrollMemberSchema),
  enrollMember,
)
officerRouter.patch(
  '/officer/groups/:id/members/:memberId/verify',
  validateBody(verifyMemberSchema),
  verifyMember,
)
officerRouter.patch(
  '/officer/groups/:id/members/:memberId/role',
  validateBody(setMemberRoleSchema),
  setMemberRole,
)
officerRouter.post(
  '/officer/groups/:id/members/:memberId/exit',
  validateBody(exitMemberSchema),
  exitMember,
)

officerRouter.get('/officer/meetings/:id', getMeetingById)
officerRouter.patch('/officer/meetings/:id', validateBody(updateMeetingSchema), updateMeeting)
officerRouter.post(
  '/officer/meetings/:id/attendance',
  validateBody(recordAttendanceSchema),
  recordAttendance,
)

// ---------- Phase 8: Advanced Collection & Repayment Management ----------

officerRouter.get('/officer/collections/dashboard', getCollectionsDashboard)
officerRouter.get(
  '/officer/collections/sheet',
  validateQuery(collectionSheetQuerySchema),
  getCollectionSheet,
)
officerRouter.get(
  '/officer/collections/reports',
  validateQuery(collectionReportsQuerySchema),
  getCollectionReports,
)

officerRouter.post(
  '/officer/loans/:loanId/collect',
  validateBody(collectPaymentSchema),
  collectPayment,
)
officerRouter.get('/officer/loans/:loanId/ledger', getOfficerLoanLedger)
officerRouter.post(
  '/officer/loans/:loanId/late-charges',
  validateBody(applyLateChargeSchema),
  postLateCharge,
)
officerRouter.post(
  '/officer/loans/:loanId/promises',
  validateBody(createPromiseSchema),
  createPromise,
)

officerRouter.post(
  '/officer/payments/:paymentId/reverse',
  validateBody(reversePaymentSchema),
  reverseOfficerPayment,
)
officerRouter.get('/officer/payments/:paymentId/receipt.pdf', downloadOfficerReceipt)

officerRouter.patch(
  '/officer/late-charges/:id/waive',
  validateBody(waiveLateChargeSchema),
  patchWaiveLateCharge,
)

officerRouter.get('/officer/promises', listPromises)
officerRouter.patch('/officer/promises/:id', validateBody(updatePromiseSchema), updatePromise)

officerRouter.get('/officer/cash-deposits', listCashDeposits)
officerRouter.post(
  '/officer/cash-deposits',
  validateBody(cashDepositSchema),
  createCashDeposit,
)

officerRouter.get('/officer/commissions/statement', getCommissionStatement)

// ---------- Phase 9: Field Officer Operations ----------

officerRouter.get('/officer/tasks', listTasks)
officerRouter.post('/officer/tasks', validateBody(createTaskSchema), createTask)
officerRouter.patch('/officer/tasks/:id', validateBody(updateTaskSchema), updateTask)

officerRouter.get('/officer/work-reports', listWorkReports)
officerRouter.post('/officer/work-reports', validateBody(submitWorkReportSchema), submitWorkReport)

officerRouter.get('/officer/performance', getPerformance)

// Phase 10: AI assistant, scoped to this officer's own assignments only.
officerRouter.post('/officer/chat', validateBody(chatMessageSchema), postOfficerChat)
officerRouter.get('/officer/chat/suggestions', getOfficerChatSuggestions)
officerRouter.get('/officer/chat/:sessionId', getOfficerChatHistory)

// ---------- Phase 11: Notifications & Communication ----------

officerRouter.get('/officer/notifications', listNotifications)
officerRouter.patch('/officer/notifications/read-all', markAllNotificationsRead)
officerRouter.patch('/officer/notifications/:id/read', markNotificationRead)
officerRouter.get('/officer/notifications/stream', streamMyNotifications)

officerRouter.get('/officer/communication-preferences', getMyCommunicationPreference)
officerRouter.patch(
  '/officer/communication-preferences',
  validateBody(updateCommunicationPreferenceSchema),
  updateMyCommunicationPreference,
)
officerRouter.get('/officer/messages', listMyMessageHistory)
