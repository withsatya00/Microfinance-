import { Router } from 'express'
import { healthRouter } from './health.routes.js'
import { authRouter } from './auth.routes.js'
import { publicRouter } from './public.routes.js'
import { customerRouter } from './customer.routes.js'
import { officerRouter } from './officer.routes.js'

export const apiRouter = Router()

apiRouter.use(healthRouter)
apiRouter.use(authRouter)
apiRouter.use(publicRouter)
apiRouter.use(customerRouter)
apiRouter.use(officerRouter)
