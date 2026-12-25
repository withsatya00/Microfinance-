import { apiClient } from './apiClient'

export type ChatLanguage = 'en' | 'hi' | 'hinglish'
export type ChatProvider = 'local' | 'mock' | 'gemini'

export interface ChatSendResult {
  sessionId: string
  reply: string
  intent: string
  toolUsed: string
  provider: ChatProvider
  tokensUsed: number
  suggestedQuestions: string[]
  rateLimited: boolean
}

export interface ChatMessageRecord {
  id: string
  sessionId: string
  sender: 'user' | 'assistant'
  text: string
  intent: string | null
  toolUsed: string | null
  provider: string | null
  tokensUsed: number | null
  createdAt: string
}

export type ChatScope = 'public' | 'customer' | 'officer' | 'dsa'

function basePath(scope: ChatScope): string {
  return scope === 'public' ? '/chat/public' : `/${scope}/chat`
}

export function createChatApi(scope: ChatScope) {
  return {
    send: (text: string, sessionId?: string, language?: ChatLanguage) =>
      apiClient.post<ChatSendResult>(basePath(scope), { text, sessionId, language }),
    getSuggestions: () => apiClient.get<{ suggestedQuestions: string[] }>(`${basePath(scope)}/suggestions`),
    getHistory: (sessionId: string) => apiClient.get<ChatMessageRecord[]>(`${basePath(scope)}/${sessionId}`),
  }
}
