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

function depsKey(deps: unknown[]): string {
  try {
    return JSON.stringify(deps)
  } catch {
    return String(deps.length)
  }
}

export function useAsync<T>(fetcher: () => Promise<T>, deps: unknown[]): UseAsyncState<T> {
  const [state, setState] = useState<AsyncState<T>>({ data: null, loading: true, error: null })
  const [attempt, setAttempt] = useState(0)

  // When the caller's deps change (e.g. a route param like a product slug),
  // reset to a loading state immediately during render so stale data from the
  // previous deps is never shown while the new fetch is in flight. This is
  // React's documented "storing information from previous renders" pattern —
  // comparing against state (not a ref) during render, calling setState
  // conditionally. It is not an effect, so it does not trigger the
  // set-state-in-effect lint rule, and it avoids touching refs during render.
  const key = depsKey(deps)
  const [prevKey, setPrevKey] = useState(key)
  if (prevKey !== key) {
    setPrevKey(key)
    setState({ data: null, loading: true, error: null })
  }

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
  }, [attempt, key])

  const retry = () => {
    setState((s) => ({ ...s, loading: true, error: null }))
    setAttempt((a) => a + 1)
  }

  return { ...state, retry }
}
