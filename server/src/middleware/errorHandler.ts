import type { NextFunction, Request, Response } from 'express'
import { ApiError } from '../utils/ApiError.js'
import { sendError } from '../utils/apiResponse.js'
import { logger } from '../config/logger.js'

export function notFoundHandler(req: Request, res: Response) {
  sendError(res, 404, 'ROUTE_NOT_FOUND', `No API route found for ${req.method} ${req.originalUrl}`)
}

export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction) {
  if (err instanceof ApiError) {
    sendError(res, err.status, err.code, err.message, err.fields)
    return
  }

  logger.error({ err }, 'Unhandled error')
  sendError(res, 500, 'INTERNAL_SERVER_ERROR', 'Something went wrong. Please try again later.')
}
