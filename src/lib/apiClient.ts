import { ApiClientError, type ApiEnvelope, type ApiErrorKind } from './apiTypes'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? '/api'
const TOKEN_STORAGE_KEY = 'techvunex_demo_token'

export function getStoredToken(): string | null {
  try {
    return window.localStorage.getItem(TOKEN_STORAGE_KEY)
  } catch {
    return null
  }
}

export function setStoredToken(token: string | null): void {
  try {
    if (token) {
      window.localStorage.setItem(TOKEN_STORAGE_KEY, token)
    } else {
      window.localStorage.removeItem(TOKEN_STORAGE_KEY)
    }
  } catch {
    // localStorage unavailable - demo session simply won't persist across reloads
  }
}

function statusToKind(status: number): ApiErrorKind {
  if (status === 401) return 'unauthorized'
  if (status === 403) return 'forbidden'
  if (status === 404) return 'not_found'
  if (status === 400 || status === 422) return 'validation'
  return 'server'
}

async function request<T>(method: 'GET' | 'POST' | 'PATCH', path: string, body?: unknown): Promise<T> {
  const token = getStoredToken()

  let response: Response
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    })
  } catch {
    throw new ApiClientError(
      'network',
      0,
      'NETWORK_ERROR',
      'Unable to reach the server. Please check your connection and try again.',
    )
  }

  let parsed: unknown = null
  try {
    parsed = await response.json()
  } catch {
    parsed = null
  }

  if (!parsed || typeof parsed !== 'object') {
    throw new ApiClientError(
      'server',
      response.status,
      'INVALID_RESPONSE',
      'Received an unexpected response from the server.',
    )
  }

  const envelope = parsed as ApiEnvelope<T>

  if (envelope.success === false) {
    throw new ApiClientError(
      statusToKind(response.status),
      response.status,
      envelope.error.code,
      envelope.error.message,
      envelope.error.fields,
    )
  }

  return envelope.data
}

export const apiClient = {
  get: <T>(path: string) => request<T>('GET', path),
  post: <T>(path: string, body?: unknown) => request<T>('POST', path, body),
  patch: <T>(path: string, body?: unknown) => request<T>('PATCH', path, body),
}
