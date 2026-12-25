import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Bot, Languages, Send, User, X, MessageCircle } from 'lucide-react'
import { createChatApi, type ChatLanguage, type ChatProvider, type ChatScope } from '../../lib/chatApi'
import { ApiClientError } from '../../lib/apiTypes'
import { cn } from '../../utils/cn'

interface DisplayMessage {
  id: string
  sender: 'user' | 'assistant'
  text: string
  provider?: ChatProvider
}

interface ChatWidgetProps {
  scope: ChatScope
  title: string
}

const languageLabels: Record<ChatLanguage, string> = { en: 'English', hi: 'हिंदी', hinglish: 'Hinglish' }

export function ChatWidget({ scope, title }: ChatWidgetProps) {
  const [api] = useState(() => createChatApi(scope))
  const [isOpen, setIsOpen] = useState(false)
  const [messages, setMessages] = useState<DisplayMessage[]>([])
  const [input, setInput] = useState('')
  const [isSending, setIsSending] = useState(false)
  const [sessionId, setSessionId] = useState<string | undefined>(undefined)
  const [language, setLanguage] = useState<ChatLanguage>('en')
  const [suggestions, setSuggestions] = useState<string[]>([])
  const scrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!isOpen || suggestions.length > 0) return
    api
      .getSuggestions()
      .then((res) => setSuggestions(res.suggestedQuestions))
      .catch(() => {})
  }, [isOpen, api, suggestions.length])

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' })
  }, [messages, isSending])

  const send = async (text: string) => {
    const trimmed = text.trim()
    if (!trimmed || isSending) return
    setMessages((m) => [...m, { id: `u-${Date.now()}`, sender: 'user', text: trimmed }])
    setInput('')
    setIsSending(true)
    try {
      const result = await api.send(trimmed, sessionId, language)
      setSessionId(result.sessionId)
      if (result.suggestedQuestions?.length) setSuggestions(result.suggestedQuestions)
      setMessages((m) => [...m, { id: `a-${Date.now()}`, sender: 'assistant', text: result.reply, provider: result.provider }])
    } catch (err) {
      const message = err instanceof ApiClientError ? err.message : 'Sorry, something went wrong. Please try again.'
      setMessages((m) => [...m, { id: `a-${Date.now()}`, sender: 'assistant', text: message }])
    } finally {
      setIsSending(false)
    }
  }

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    void send(input)
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen((o) => !o)}
        aria-label={isOpen ? 'Close assistant' : 'Open assistant'}
        className="fixed bottom-20 right-4 z-40 flex size-14 items-center justify-center rounded-full bg-primary-700 text-white shadow-floating transition-transform hover:scale-105 active:scale-95 cursor-pointer sm:bottom-6 sm:right-6"
      >
        {isOpen ? <X className="size-6" /> : <MessageCircle className="size-6" />}
      </button>

      {isOpen && (
        <div
          role="dialog"
          aria-label={title}
          className="fixed inset-x-3 bottom-36 top-16 z-40 flex flex-col overflow-hidden rounded-2xl border border-charcoal-100 bg-white shadow-floating sm:inset-auto sm:bottom-24 sm:right-6 sm:h-[32rem] sm:w-96 sm:top-auto"
        >
          <div className="flex items-center justify-between gap-2 border-b border-charcoal-100 bg-primary-700 px-4 py-3 text-white">
            <div className="flex items-center gap-2">
              <Bot className="size-5" aria-hidden="true" />
              <div>
                <p className="font-heading text-sm font-semibold">{title}</p>
                <p className="text-[11px] text-primary-100">Demo assistant — no real financial decisions are made here.</p>
              </div>
            </div>
            <div className="relative">
              <select
                aria-label="Language"
                value={language}
                onChange={(e) => setLanguage(e.target.value as ChatLanguage)}
                className="rounded-lg bg-white/10 px-2 py-1 text-xs text-white"
              >
                {(Object.keys(languageLabels) as ChatLanguage[]).map((lang) => (
                  <option key={lang} value={lang} className="text-charcoal-900">
                    {languageLabels[lang]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto bg-ivory-50 p-3">
            {messages.length === 0 && (
              <p className="px-2 py-4 text-center text-xs text-charcoal-500">
                Ask me about products, EMI, eligibility, or (once logged in) your own account.
              </p>
            )}
            {messages.map((m) => (
              <div key={m.id} className={cn('flex items-end gap-2', m.sender === 'user' ? 'justify-end' : 'justify-start')}>
                {m.sender === 'assistant' && (
                  <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary-100 text-primary-700">
                    <Bot className="size-3.5" />
                  </span>
                )}
                <div
                  className={cn(
                    'max-w-[80%] rounded-2xl px-3 py-2 text-sm',
                    m.sender === 'user' ? 'bg-primary-700 text-white' : 'bg-white text-charcoal-900 shadow-soft',
                  )}
                >
                  {m.text}
                </div>
                {m.sender === 'user' && (
                  <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-charcoal-100 text-charcoal-600">
                    <User className="size-3.5" />
                  </span>
                )}
              </div>
            ))}
            {isSending && <p className="px-2 text-xs text-charcoal-400">Typing…</p>}
          </div>

          {suggestions.length > 0 && (
            <div className="flex flex-wrap gap-1.5 border-t border-charcoal-100 bg-white px-3 py-2">
              {suggestions.slice(0, 4).map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => void send(q)}
                  className="rounded-full border border-charcoal-100 px-2.5 py-1 text-[11px] text-charcoal-600 hover:bg-ivory-100 cursor-pointer"
                >
                  {q}
                </button>
              ))}
            </div>
          )}

          <form onSubmit={handleSubmit} className="flex items-center gap-2 border-t border-charcoal-100 bg-white p-3">
            <Languages className="hidden size-4 shrink-0 text-charcoal-300 sm:block" aria-hidden="true" />
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Type your message…"
              maxLength={1000}
              className="flex-1 rounded-full border border-charcoal-100 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-200"
            />
            <button
              type="submit"
              disabled={isSending || !input.trim()}
              aria-label="Send"
              className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary-700 text-white disabled:opacity-40 cursor-pointer"
            >
              <Send className="size-4" />
            </button>
          </form>
        </div>
      )}
    </>
  )
}
