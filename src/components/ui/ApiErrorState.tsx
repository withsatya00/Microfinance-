import { ApiClientError } from '../../lib/apiTypes'
import { ErrorState } from './StateViews'

const kindCopy: Record<ApiClientError['kind'], { title: string; description: string }> = {
  network: {
    title: 'Connection problem',
    description: 'We could not reach the server. Check your connection and try again.',
  },
  unauthorized: {
    title: 'Session expired',
    description: 'Your demo session has expired. Please log in again.',
  },
  forbidden: {
    title: 'Access denied',
    description: 'You do not have access to this information.',
  },
  not_found: {
    title: 'Not found',
    description: 'The information you are looking for could not be found.',
  },
  validation: {
    title: 'Something needs your attention',
    description: 'Please check the submitted details and try again.',
  },
  server: {
    title: 'Something went wrong',
    description: 'An unexpected error occurred. Please try again in a moment.',
  },
}

export function ApiErrorState({ error, onRetry }: { error: ApiClientError; onRetry?: () => void }) {
  const copy = kindCopy[error.kind]
  return <ErrorState title={copy.title} description={error.message || copy.description} onRetry={onRetry} />
}
