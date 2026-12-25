import { useEffect, useState } from 'react'
import { supportTickets as seedTickets, type SupportTicket } from '../data/customerMockData'

const STORAGE_KEY = 'techvunex_demo_support_tickets'

function readStoredTickets(): SupportTicket[] {
  if (typeof window === 'undefined') return seedTickets
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return seedTickets
    return JSON.parse(raw) as SupportTicket[]
  } catch {
    return seedTickets
  }
}

export function useSupportTickets() {
  const [tickets, setTickets] = useState<SupportTicket[]>(readStoredTickets)

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(tickets))
    } catch {
      // ignore - demo persistence only
    }
  }, [tickets])

  const addTicket = (ticket: SupportTicket) => {
    setTickets((current) => [ticket, ...current])
  }

  const getTicketById = (id: string) => tickets.find((t) => t.id === id)

  const addReply = (id: string, text: string) => {
    setTickets((current) =>
      current.map((t) =>
        t.id === id
          ? {
              ...t,
              messages: [
                ...t.messages,
                { from: 'customer', text, date: new Date().toISOString().slice(0, 10) },
              ],
            }
          : t,
      ),
    )
  }

  return { tickets, addTicket, getTicketById, addReply }
}
