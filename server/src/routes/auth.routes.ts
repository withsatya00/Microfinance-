import { Router } from 'express'
import { demoLogin, demoLogout, getMe } from '../controllers/auth.controller.js'
import { validateBody } from '../middleware/validate.js'
import { demoLoginSchema } from '../schemas/auth.schemas.js'

export const authRouter = Router()

authRouter.post('/auth/demo-login', validateBody(demoLoginSchema), demoLogin)
authRouter.post('/auth/logout', demoLogout)
authRouter.get('/auth/me', getMe)
