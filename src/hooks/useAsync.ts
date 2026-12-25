import { useEffect, useState } from 'react'
import { ApiClientError } from '../lib/apiTypes'

export interface UseAsyncState<T> {
  data: T | null
  loading: boolean
  error: ApiClientError | null
  retry: () => void
}

interface AsyncState<T> {
  data: T | null
  loading: boolean
  error: ApiClientError | null
}

export function useAsync<T>(fetcher: () => Promise<T>, deps: unknown[]): UseAsyncState<T> {
  const [state, setState] = useState<AsyncState<T>>({ data: null, loading: true, error: null })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let cancelled = false

    fetcher()
      .then((result) => {
        if (!cancelled) setState({ data: result, loading: false, error: null })
      })
      .catch((err: unknown) => {
        if (cancelled) return
        const apiError =
          err instanceof ApiClientError
            ? err
            : new ApiClientError('server', 0, 'UNKNOWN_ERROR', 'Something went wrong.')
        setState({ data: null, loading: false, error: apiError })
      })

    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attempt, ...deps])

  const retry = () => {
    setState((s) => ({ ...s, loading: true, error: null }))
    setAttempt((a) => a + 1)
  }

  return { ...state, retry }
}
