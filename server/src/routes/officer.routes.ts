import { Router } from 'express'
import {
  getDashboard,
  listLeads,
  getLeadById,
  createLead,
  updateLead,
  listCustomers,
  getCustomerById,
  listVisits,
  checkInVisit,
  checkOutVisit,
  updateVisit,
  listCollections,
  simulateCollection,
  listApplications,
  getApplicationById,
  addApplicationNote,
  recommendApplication,
  listCommissions,
  getProfile,
} from '../controllers/officer.controller.js'
import { requireDemoRole } from '../middleware/demoAuth.js'
import { validateBody } from '../middleware/validate.js'
import { validateQuery } from '../middleware/validateQuery.js'
import {
  createLeadSchema,
  updateLeadSchema,
  updateVisitSchema,
  applicationNoteSchema,
  recommendApplicationSchema,
  listLeadsQuerySchema,
} from '../schemas/officer.schemas.js'

export const officerRouter = Router()

officerRouter.use('/officer', requireDemoRole('officer'))

officerRouter.get('/officer/dashboard', getDashboard)

officerRouter.get('/officer/leads', validateQuery(listLeadsQuerySchema), listLeads)
officerRouter.get('/officer/leads/:id', getLeadById)
officerRouter.post('/officer/leads', validateBody(createLeadSchema), createLead)
officerRouter.patch('/officer/leads/:id', validateBody(updateLeadSchema), updateLead)

officerRouter.get('/officer/customers', listCustomers)
officerRouter.get('/officer/customers/:id', getCustomerById)

officerRouter.get('/officer/visits', listVisits)
officerRouter.post('/officer/visits/:id/check-in', checkInVisit)
officerRouter.post('/officer/visits/:id/check-out', checkOutVisit)
officerRouter.patch('/officer/visits/:id', validateBody(updateVisitSchema), updateVisit)

officerRouter.get('/officer/collections', listCollections)
officerRouter.post('/officer/collections/:id/simulate', simulateCollection)

officerRouter.get('/officer/applications', listApplications)
officerRouter.get('/officer/applications/:id', getApplicationById)
officerRouter.post(
  '/officer/applications/:id/verification-note',
  validateBody(applicationNoteSchema),
  addApplicationNote,
)
officerRouter.patch(
  '/officer/applications/:id/recommend',
  validateBody(recommendApplicationSchema),
  recommendApplication,
)

officerRouter.get('/officer/commissions', listCommissions)
officerRouter.get('/officer/profile', getProfile)
