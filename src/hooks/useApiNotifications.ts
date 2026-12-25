import { useEffect, useState } from 'react'
import { ApiClientError } from '../lib/apiTypes'
import { customerApi, type ApiNotification } from '../lib/customerApi'
import { createCommunicationApi, subscribeToNotificationStream } from '../lib/communicationApi'

const communicationApi = createCommunicationApi('customer')

export function useApiNotifications() {
  const [items, setItems] = useState<ApiNotification[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<ApiClientError | null>(null)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let cancelled = false

    customerApi
      .listNotifications()
      .then((result) => {
        if (!cancelled) {
          setItems(result)
          setLoading(false)
        }
      })
      .catch((err: unknown) => {
        if (cancelled) return
        setError(
          err instanceof ApiClientError
            ? err
            : new ApiClientError('server', 0, 'UNKNOWN_ERROR', 'Something went wrong.'),
        )
        setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [attempt])

  const retry = () => {
    setLoading(true)
    setError(null)
    setAttempt((a) => a + 1)
  }

  // Live updates: a new automation/business-event message for this customer
  // re-fetches the list. Falls back to whatever triggered the initial load
  // if SSE is unavailable — no polling loop is added here.
  useEffect(() => {
    const unsubscribe = subscribeToNotificationStream(communicationApi.streamUrl(), () => {
      customerApi.listNotifications().then(setItems).catch(() => undefined)
    })
    return unsubscribe
  }, [])

  const markAsRead = async (id: string) => {
    const updated = await customerApi.markNotificationRead(id)
    setItems((current) => current.map((n) => (n.id === id ? updated : n)))
  }

  const markAllAsRead = async () => {
    await customerApi.markAllNotificationsRead()
    setItems((current) => current.map((n) => ({ ...n, read: true })))
  }

  const unreadCount = items.filter((n) => !n.read).length

  return { items, loading, error, retry, markAsRead, markAllAsRead, unreadCount }
}
