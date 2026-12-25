export class ApiError extends Error {
  status: number
  code: string
  fields?: Record<string, string>

  constructor(status: number, code: string, message: string, fields?: Record<string, string>) {
    super(message)
    this.status = status
    this.code = code
    this.fields = fields
  }

  static badRequest(message: string, fields?: Record<string, string>) {
    return new ApiError(400, 'BAD_REQUEST', message, fields)
  }

  static notFound(message: string) {
    return new ApiError(404, 'NOT_FOUND', message)
  }

  static forbidden(message: string) {
    return new ApiError(403, 'FORBIDDEN', message)
  }

  static unauthorized(message: string) {
    return new ApiError(401, 'UNAUTHORIZED', message)
  }
}
