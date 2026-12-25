import { apiClient, getStoredToken } from './apiClient'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? '/api'

export interface ApiCommunicationPreference {
  id: string
  whatsappEnabled: boolean
  smsEnabled: boolean
  emailEnabled: boolean
  promotionalOptIn: boolean
  quietHoursStart: number
  quietHoursEnd: number
}

export type CommunicationPreferenceInput = Partial<
  Pick<
    ApiCommunicationPreference,
    'whatsappEnabled' | 'smsEnabled' | 'emailEnabled' | 'promotionalOptIn' | 'quietHoursStart' | 'quietHoursEnd'
  >
>

export interface ApiMessageHistoryItem {
  id: string
  eventType: string
  channel: 'whatsapp' | 'sms' | 'email'
  category: 'transactional' | 'promotional'
  status: string
  recipientAddress: string
  subject: string | null
  body: string
  sentAt: string | null
  deliveredAt: string | null
  createdAt: string
}

/** Shared by the customer/officer/dsa portals — same endpoints shape under each role prefix. */
export function createCommunicationApi(rolePrefix: 'customer' | 'officer' | 'dsa') {
  return {
    getPreferences: () => apiClient.get<ApiCommunicationPreference>(`/${rolePrefix}/communication-preferences`),
    updatePreferences: (input: CommunicationPreferenceInput) =>
      apiClient.patch<ApiCommunicationPreference>(`/${rolePrefix}/communication-preferences`, input),
    listMessageHistory: () => apiClient.get<ApiMessageHistoryItem[]>(`/${rolePrefix}/messages`),
    streamUrl: () => {
      const token = getStoredToken()
      const query = token ? `?token=${encodeURIComponent(token)}` : ''
      return `${API_BASE_URL}/${rolePrefix}/notifications/stream${query}`
    },
  }
}

/**
 * Opens an authenticated SSE connection and calls `onMessage` for every live
 * notification/delivery event, auto-reconnecting on drop. Returns a cleanup
 * function. Swallows connection errors — the caller's existing
 * polling/refresh behaviour is the fallback if SSE isn't available.
 */
export function subscribeToNotificationStream(url: string, onMessage: () => void): () => void {
  let source: EventSource | null = null
  let reconnectTimer: ReturnType<typeof setTimeout> | null = null
  let stopped = false

  function connect() {
    if (stopped) return
    try {
      source = new EventSource(url)
      source.addEventListener('message_sent', () => onMessage())
      source.addEventListener('error', () => {
        source?.close()
        if (!stopped) reconnectTimer = setTimeout(connect, 5000)
      })
    } catch {
      // EventSource unsupported or blocked — caller's polling fallback covers this.
    }
  }

  connect()

  return () => {
    stopped = true
    if (reconnectTimer) clearTimeout(reconnectTimer)
    source?.close()
  }
}
