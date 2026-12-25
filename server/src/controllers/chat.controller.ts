import type { Request, Response } from 'express'
import { prisma } from '../services/prismaClient.js'
import { sendSuccess } from '../utils/apiResponse.js'
import { ApiError } from '../utils/ApiError.js'
import { handleChatMessage, getChatHistory, suggestedQuestions, type ChatRole } from '../services/ai/gateway.js'

interface ChatBody {
  text: string
  sessionId?: string
  language?: 'en' | 'hi' | 'hinglish'
}

async function resolveScopeId(role: ChatRole, userId: string | null): Promise<string | null> {
  if (!userId) return null
  if (role === 'customer') {
    const profile = await prisma.customerProfile.findUnique({ where: { userId } })
    return profile?.id ?? null
  }
  if (role === 'officer') {
    return userId
  }
  if (role === 'dsa') {
    const profile = await prisma.dsaPartnerProfile.findUnique({ where: { userId } })
    return profile?.id ?? null
  }
  return null
}

async function postChat(req: Request, res: Response, role: ChatRole) {
  const { text, sessionId, language } = req.body as ChatBody
  const userId = req.demoUser?.id ?? null
  const scopeId = await resolveScopeId(role, userId)

  const result = await handleChatMessage({ role, userId, scopeId, sessionId, text, language })
  sendSuccess(res, result)
}

export const postPublicChat = (req: Request, res: Response) => postChat(req, res, 'public')
export const postCustomerChat = (req: Request, res: Response) => postChat(req, res, 'customer')
export const postOfficerChat = (req: Request, res: Response) => postChat(req, res, 'officer')
export const postDsaChat = (req: Request, res: Response) => postChat(req, res, 'dsa')

function getSuggestions(role: ChatRole) {
  return (_req: Request, res: Response) => sendSuccess(res, { suggestedQuestions: suggestedQuestions[role] })
}
export const getPublicChatSuggestions = getSuggestions('public')
export const getCustomerChatSuggestions = getSuggestions('customer')
export const getOfficerChatSuggestions = getSuggestions('officer')
export const getDsaChatSuggestions = getSuggestions('dsa')

function getHistory(role: ChatRole) {
  return async (req: Request, res: Response) => {
    const sessionId = req.params.sessionId as string
    const userId = req.demoUser?.id ?? null
    const history = await getChatHistory(sessionId, userId, role)
    if (!history) throw ApiError.notFound(`No chat session found with id "${sessionId}" for this account.`)
    sendSuccess(res, history)
  }
}
export const getPublicChatHistory = getHistory('public')
export const getCustomerChatHistory = getHistory('customer')
export const getOfficerChatHistory = getHistory('officer')
export const getDsaChatHistory = getHistory('dsa')
