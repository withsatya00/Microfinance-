import { useEffect, useState } from 'react'
import { ApiClientError } from '../lib/apiTypes'
import { dsaApi, type ApiDsaNotification } from '../lib/dsaApi'
import { createCommunicationApi, subscribeToNotificationStream } from '../lib/communicationApi'

const communicationApi = createCommunicationApi('dsa')

export function useDsaNotifications() {
  const [items, setItems] = useState<ApiDsaNotification[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<ApiClientError | null>(null)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let cancelled = false

    dsaApi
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

  useEffect(() => {
    const unsubscribe = subscribeToNotificationStream(communicationApi.streamUrl(), () => {
      dsaApi.listNotifications().then(setItems).catch(() => undefined)
    })
    return unsubscribe
  }, [])

  const markAsRead = async (id: string) => {
    const updated = await dsaApi.markNotificationRead(id)
    setItems((current) => current.map((n) => (n.id === id ? updated : n)))
  }

  const markAllAsRead = async () => {
    await dsaApi.markAllNotificationsRead()
    setItems((current) => current.map((n) => ({ ...n, read: true })))
  }

  const unreadCount = items.filter((n) => !n.read).length

  return { items, loading, error, retry, markAsRead, markAllAsRead, unreadCount }
}
