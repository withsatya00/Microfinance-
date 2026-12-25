import { Router } from 'express'
import { listProducts, getProductBySlug } from '../controllers/products.controller.js'
import { listBranches } from '../controllers/branches.controller.js'
import { createLeadApplication } from '../controllers/leads.controller.js'
import { postEmiCalculator, postEligibilityCalculator } from '../controllers/calculators.controller.js'
import { validateBody } from '../middleware/validate.js'
import {
  leadApplicationSchema,
  emiCalculatorSchema,
  eligibilityCalculatorSchema,
} from '../schemas/public.schemas.js'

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
