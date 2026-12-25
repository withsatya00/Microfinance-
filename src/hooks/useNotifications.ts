import { useEffect, useState } from 'react'
import { notifications as seedNotifications, type NotificationItem } from '../data/customerMockData'

const STORAGE_KEY = 'techvunex_demo_notifications'

function readStored(): NotificationItem[] {
  if (typeof window === 'undefined') return seedNotifications
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return seedNotifications
    return JSON.parse(raw) as NotificationItem[]
  } catch {
    return seedNotifications
  }
}

export function useNotifications() {
  const [items, setItems] = useState<NotificationItem[]>(readStored)

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items))
    } catch {
      // ignore - demo persistence only
    }
  }, [items])

  const markAsRead = (id: string) => {
    setItems((current) => current.map((n) => (n.id === id ? { ...n, read: true } : n)))
  }

  const markAllAsRead = () => {
    setItems((current) => current.map((n) => ({ ...n, read: true })))
  }

  const unreadCount = items.filter((n) => !n.read).length

  return { items, markAsRead, markAllAsRead, unreadCount }
}
