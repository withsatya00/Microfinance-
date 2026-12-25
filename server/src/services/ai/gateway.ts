import { prisma } from '../prismaClient.js'
import { aiConfig } from './config.js'
import { checkRateLimit } from './guards.js'
import { detectLanguage, t, type ChatLanguage } from './i18n.js'
import { tryLocalResponse } from './localResponder.js'
import { callProvider } from './providers.js'

export type ChatRole = 'public' | 'customer' | 'officer' | 'dsa'

const MAX_MESSAGE_LENGTH = 1_000

const systemContextByRole: Record<ChatRole, string> = {
  public: 'You help visitors with loan products, EMI estimates, indicative eligibility, and how to apply. You never have access to any individual account.',
  customer: "You help a TechvUnex loan customer with general questions. You don't have this customer's live account data in this reply — point them to the suggested questions or their dashboard for specifics.",
  officer: "You help a TechvUnex field officer with general questions about their workflow. You don't have their live lead/task/collection data in this reply — point them to the suggested questions or their dashboard.",
  dsa: "You help a TechvUnex DSA partner with general questions about referrals and commissions. You don't have their live data in this reply — point them to the suggested questions or their dashboard.",
}

export const suggestedQuestions: Record<ChatRole, string[]> = {
  public: ['What loan products do you offer?', 'How is my EMI calculated?', 'Am I eligible for a loan?', 'How do I apply?'],
  customer: ["What's my application status?", "What's my outstanding balance?", 'When is my next EMI due?', 'What documents are pending?'],
  officer: ["Give me today's briefing", 'Show my open leads', 'What tasks do I have?', 'What collections are due today?'],
  dsa: ['Show my referrals', "What's my commission summary?", 'How is my conversion performance?', 'Any application status updates?'],
}

export interface HandleChatMessageInput {
  role: ChatRole
  userId: string | null
  scopeId: string | null
  sessionId?: string
  text: string
  language?: ChatLanguage
}

export interface HandleChatMessageResult {
  sessionId: string
  reply: string
  intent: string
  toolUsed: string
  provider: 'local' | 'mock' | 'gemini'
  tokensUsed: number
  suggestedQuestions: string[]
  rateLimited: boolean
}

async function getDailyTokensUsed(sessionUserId: string | null): Promise<number> {
  if (!sessionUserId) return 0
  const startOfDay = new Date()
  startOfDay.setHours(0, 0, 0, 0)
  const sessions = await prisma.chatSession.findMany({ where: { userId: sessionUserId }, select: { id: true } })
  const sessionIds = sessions.map((s) => s.id)
  if (sessionIds.length === 0) return 0
  const aggregate = await prisma.chatMessage.aggregate({
    where: { sessionId: { in: sessionIds }, sender: 'assistant', createdAt: { gte: startOfDay } },
    _sum: { tokensUsed: true },
  })
  return aggregate._sum.tokensUsed ?? 0
}

async function getOrCreateSession(input: HandleChatMessageInput): Promise<{ id: string; language: ChatLanguage }> {
  if (input.sessionId) {
    const existing = await prisma.chatSession.findUnique({ where: { id: input.sessionId } })
    // A session can only ever be continued by the same demo user (or, for
    // an anonymous public session, only from an unauthenticated request) —
    // this is the cross-user data-leakage guard for chat history.
    if (existing && existing.userId === input.userId && existing.role === input.role) {
      await prisma.chatSession.update({ where: { id: existing.id }, data: { lastActivityAt: new Date() } })
      return { id: existing.id, language: existing.language as ChatLanguage }
    }
  }
  const language = input.language ?? detectLanguage(input.text)
  const created = await prisma.chatSession.create({
    data: { role: input.role, userId: input.userId ?? undefined, language },
  })
  return { id: created.id, language }
}

export async function handleChatMessage(input: HandleChatMessageInput): Promise<HandleChatMessageResult> {
  const text = input.text.trim().slice(0, MAX_MESSAGE_LENGTH)
  const rateLimitKey = input.userId ?? input.sessionId ?? 'anonymous-public'
  const rateLimit = checkRateLimit(rateLimitKey)

  const { id: sessionId, language } = await getOrCreateSession(input)

  await prisma.chatMessage.create({ data: { sessionId, sender: 'user', text } })

  if (!rateLimit.allowed) {
    const reply = `You're sending messages a bit fast — please wait about ${Math.ceil((rateLimit.retryAfterMs ?? 1000) / 1000)}s and try again.`
    await prisma.chatMessage.create({ data: { sessionId, sender: 'assistant', text: reply, intent: 'rate_limited', provider: 'local', tokensUsed: 0 } })
    return { sessionId, reply, intent: 'rate_limited', toolUsed: 'none', provider: 'local', tokensUsed: 0, suggestedQuestions: suggestedQuestions[input.role], rateLimited: true }
  }

  if (!text) {
    const reply = t('greeting', language)
    await prisma.chatMessage.create({ data: { sessionId, sender: 'assistant', text: reply, intent: 'greeting', provider: 'local', tokensUsed: 0 } })
    return { sessionId, reply, intent: 'greeting', toolUsed: 'none', provider: 'local', tokensUsed: 0, suggestedQuestions: suggestedQuestions[input.role], rateLimited: false }
  }

  // 1) Deterministic local tools/intents first — no model call, no tokens.
  const local = await tryLocalResponse({ role: input.role, text, scopeId: input.scopeId, language })
  if (local) {
    await prisma.chatMessage.create({
      data: { sessionId, sender: 'assistant', text: local.reply, intent: local.intent, toolUsed: local.toolUsed, provider: 'local', tokensUsed: 0 },
    })
    return { sessionId, reply: local.reply, intent: local.intent, toolUsed: local.toolUsed, provider: 'local', tokensUsed: 0, suggestedQuestions: suggestedQuestions[input.role], rateLimited: false }
  }

  // 2) Token budget check before ever calling a provider (mock is free, but
  // the budget still caps mock usage deterministically so behaviour matches
  // what live Gemini would do once enabled).
  const usedToday = await getDailyTokensUsed(input.userId)
  if (usedToday >= aiConfig.dailyTokenBudgetPerUser) {
    const reply = t('noData', language)
    await prisma.chatMessage.create({ data: { sessionId, sender: 'assistant', text: reply, intent: 'budget_exceeded', provider: 'local', tokensUsed: 0 } })
    return { sessionId, reply, intent: 'budget_exceeded', toolUsed: 'none', provider: 'local', tokensUsed: 0, suggestedQuestions: suggestedQuestions[input.role], rateLimited: false }
  }

  // 3) Provider fallback (mock by default; Gemini only if explicitly
  // enabled, circuit closed, and reachable) — never given any per-user data.
  const providerResult = await callProvider({
    userText: text,
    systemContext: systemContextByRole[input.role],
    language,
    maxTokens: aiConfig.maxTokensPerRequest,
  })
  await prisma.chatMessage.create({
    data: {
      sessionId,
      sender: 'assistant',
      text: providerResult.text,
      intent: 'general',
      toolUsed: 'none',
      provider: providerResult.provider,
      tokensUsed: providerResult.tokensUsed,
    },
  })
  return {
    sessionId,
    reply: providerResult.text,
    intent: 'general',
    toolUsed: 'none',
    provider: providerResult.provider,
    tokensUsed: providerResult.tokensUsed,
    suggestedQuestions: suggestedQuestions[input.role],
    rateLimited: false,
  }
}

export async function getChatHistory(sessionId: string, userId: string | null, role: ChatRole) {
  const session = await prisma.chatSession.findUnique({ where: { id: sessionId } })
  if (!session || session.userId !== userId || session.role !== role) return null
  return prisma.chatMessage.findMany({ where: { sessionId }, orderBy: { createdAt: 'asc' } })
}
