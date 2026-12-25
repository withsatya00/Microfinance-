export interface ApiSuccessEnvelope<T> {
  success: true
  data: T
  message?: string
}

export interface ApiErrorEnvelope {
  success: false
  error: {
    code: string
    message: string
    fields?: Record<string, string>
  }
}

export type ApiEnvelope<T> = ApiSuccessEnvelope<T> | ApiErrorEnvelope

export type ApiErrorKind =
  | 'validation'
  | 'unauthorized'
  | 'forbidden'
  | 'not_found'
  | 'network'
  | 'server'

export class ApiClientError extends Error {
  kind: ApiErrorKind
  code: string
  status: number
  fields?: Record<string, string>

  constructor(
    kind: ApiErrorKind,
    status: number,
    code: string,
    message: string,
    fields?: Record<string, string>,
  ) {
    super(message)
    this.kind = kind
    this.status = status
    this.code = code
    this.fields = fields
  }
}
