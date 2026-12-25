import type { Response } from 'express'

export function sendSuccess<T>(res: Response, data: T, message = 'Success', status = 200) {
  return res.status(status).json({ success: true, data, message })
}

export function sendError(
  res: Response,
  status: number,
  code: string,
  message: string,
  fields?: Record<string, string>,
) {
  return res.status(status).json({
    success: false,
    error: { code, message, ...(fields ? { fields } : {}) },
  })
}
