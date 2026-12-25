import type { Response } from 'express'

/**
 * Lightweight in-process SSE hub. Each connected client registers under a
 * recipient key (`customer:<id>` / `officer:<id>` / `partner:<id>`) derived
 * the same way authorization already scopes every other endpoint, so a
 * client can only ever be pushed events for its own authenticated scope —
 * there is no separate "subscribe to any key" surface.
 */
const clients = new Map<string, Set<Response>>()

export function recipientKey(scope: { customerId?: string; officerId?: string; partnerId?: string }): string {
  if (scope.customerId) return `customer:${scope.customerId}`
  if (scope.officerId) return `officer:${scope.officerId}`
  if (scope.partnerId) return `partner:${scope.partnerId}`
  throw new Error('recipientKey requires exactly one scope id')
}

export function registerClient(key: string, res: Response): () => void {
  if (!clients.has(key)) clients.set(key, new Set())
  clients.get(key)!.add(res)
  return () => {
    clients.get(key)?.delete(res)
  }
}

export function publishToRecipient(key: string, event: string, data: unknown): void {
  const set = clients.get(key)
  if (!set || set.size === 0) return
  const payload = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`
  for (const res of set) {
    try {
      res.write(payload)
    } catch {
      set.delete(res)
    }
  }
}

/** Test-only: lets tests confirm no stale client registrations leak between runs. */
export function connectedClientCountForTests(key: string): number {
  return clients.get(key)?.size ?? 0
}
