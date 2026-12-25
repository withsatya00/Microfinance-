import type { NextFunction, Request, Response } from 'express'
import type { ZodSchema } from 'zod'
import { ApiError } from '../utils/ApiError.js'

export function validateBody(schema: ZodSchema) {
  return (req: Request, _res: Response, next: NextFunction) => {
    const result = schema.safeParse(req.body)
    if (!result.success) {
      const fields: Record<string, string> = {}
      for (const issue of result.error.issues) {
        const key = issue.path.join('.') || 'body'
        if (!fields[key]) fields[key] = issue.message
      }
      next(ApiError.badRequest('Validation failed', fields))
      return
    }
    req.body = result.data
    next()
  }
}
