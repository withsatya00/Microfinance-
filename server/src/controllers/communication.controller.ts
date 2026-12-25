import type { Request, Response } from 'express'
import { prisma } from '../services/prismaClient.js'
import { sendSuccess } from '../utils/apiResponse.js'
import { ApiError } from '../utils/ApiError.js'
import { env } from '../config/env.js'
import { verifySignature, applyDeliveryEvent } from '../services/communication/webhooks.js'
import { runOutboxDispatchCycle } from '../services/communication/outbox.js'
import { getOrCreatePreference } from '../services/communication/preferences.js'
import { registerClient, recipientKey } from '../services/communication/realtime.js'
import type { RecipientScope } from '../services/communication/events.js'

function logAudit(userId: string, action: string, details?: string) {
  return prisma.auditLog.create({ data: { userId, action, details } })
}

// ---------- Admin: template configuration (fixture-tested only, no UI) ----------

export async function listTemplates(_req: Request, res: Response) {
  const templates = await prisma.messageTemplate.findMany({ orderBy: [{ key: 'asc' }, { channel: 'asc' }, { language: 'asc' }] })
  sendSuccess(res, templates)
}

export async function createTemplate(req: Request, res: Response) {
  const adminId = req.demoUser!.id
  const { key, channel, language, category, subject, body, requiredVariables } = req.body as {
    key: string
    channel: string
    language: string
    category: string
    subject?: string
    body: string
    requiredVariables: string[]
  }

  const template = await prisma.messageTemplate.create({
    data: {
      key,
      channel,
      language,
      category,
      subject,
      body,
      requiredVariables: requiredVariables.join(','),
      updatedById: adminId,
    },
  })
  await logAudit(adminId, 'template_created', `Template "${key}" (${channel}/${language}) created.`)
  sendSuccess(res, template, 'Template created.', 201)
}

export async function updateTemplate(req: Request, res: Response) {
  const adminId = req.demoUser!.id
  const id = req.params.id as string
  const existing = await prisma.messageTemplate.findUnique({ where: { id } })
  if (!existing) throw ApiError.notFound(`No template found with id "${id}".`)

  const patch = req.body as {
    subject?: string | null
    body?: string
    requiredVariables?: string[]
    category?: string
    isActive?: boolean
  }

  // Content edits bump the version — in-flight MessageOutbox rows already
  // snapshot the version+rendered body they were enqueued with, so editing
  // a template here never changes a message already queued or sent.
  const contentChanged = patch.body !== undefined || patch.requiredVariables !== undefined || patch.subject !== undefined

  const updated = await prisma.messageTemplate.update({
    where: { id },
    data: {
      subject: patch.subject,
      body: patch.body,
      requiredVariables: patch.requiredVariables ? patch.requiredVariables.join(',') : undefined,
      category: patch.category,
      isActive: patch.isActive,
      version: contentChanged ? { increment: 1 } : undefined,
      updatedById: adminId,
    },
  })
  await logAudit(adminId, 'template_updated', `Template ${id} updated (version ${updated.version}).`)
  sendSuccess(res, updated, 'Template updated.')
}

// ---------- Admin: outbox visibility, manual dispatch, usage counters ----------

export async function listOutboxMessages(req: Request, res: Response) {
  const { status, channel } = req.query as { status?: string; channel?: string }
  const messages = await prisma.messageOutbox.findMany({
    where: { status: status || undefined, channel: channel || undefined },
    orderBy: { createdAt: 'desc' },
    take: 200,
  })
  sendSuccess(res, messages)
}

export async function postRunOutboxDispatch(_req: Request, res: Response) {
  const result = await runOutboxDispatchCycle()
  sendSuccess(res, result, 'Outbox dispatch cycle executed.')
}

export async function getOutboxUsage(_req: Request, res: Response) {
  const grouped = await prisma.messageOutbox.groupBy({
    by: ['channel', 'status'],
    _count: { _all: true },
  })
  const limits = {
    whatsapp: env.OUTBOX_MAX_PER_TICK_PER_CHANNEL,
    sms: env.OUTBOX_MAX_PER_TICK_PER_CHANNEL,
    email: env.OUTBOX_MAX_PER_TICK_PER_CHANNEL,
  }
  sendSuccess(res, { counters: grouped, maxPerTickPerChannel: limits })
}

// ---------- Shared, per-portal: communication preferences ----------

async function scopeFromRole(req: Request): Promise<RecipientScope> {
  const demoUser = req.demoUser!
  if (demoUser.role === 'customer') {
    const profile = await prisma.customerProfile.findUnique({ where: { userId: demoUser.id } })
    if (!profile) throw ApiError.notFound('No customer profile found for this demo user.')
    return { customerId: profile.id }
  }
  if (demoUser.role === 'officer') return { officerId: demoUser.id }
  if (demoUser.role === 'dsa') {
    const profile = await prisma.dsaPartnerProfile.findUnique({ where: { userId: demoUser.id } })
    if (!profile) throw ApiError.notFound('No DSA partner profile found for this demo user.')
    return { partnerId: profile.id }
  }
  throw ApiError.forbidden('Communication preferences are only available to customer, officer, and dsa roles.')
}

export async function getMyCommunicationPreference(req: Request, res: Response) {
  const pref = await getOrCreatePreference(await scopeFromRole(req))
  sendSuccess(res, pref)
}

export async function updateMyCommunicationPreference(req: Request, res: Response) {
  const scope = await scopeFromRole(req)
  const pref = await getOrCreatePreference(scope)
  const updated = await prisma.communicationPreference.update({ where: { id: pref.id }, data: req.body })
  sendSuccess(res, updated, 'Communication preferences updated.')
}

export async function listMyMessageHistory(req: Request, res: Response) {
  const scope = await scopeFromRole(req)
  const messages = await prisma.messageOutbox.findMany({
    where: scope,
    orderBy: { createdAt: 'desc' },
    take: 100,
    select: {
      id: true,
      eventType: true,
      channel: true,
      category: true,
      status: true,
      recipientAddress: true,
      subject: true,
      body: true,
      sentAt: true,
      deliveredAt: true,
      createdAt: true,
    },
  })
  sendSuccess(res, messages)
}

// ---------- Shared, per-portal: SSE live notification stream ----------

export async function streamMyNotifications(req: Request, res: Response) {
  const scope = await scopeFromRole(req)
  const key = recipientKey(scope)

  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    Connection: 'keep-alive',
  })
  res.write('event: connected\ndata: {}\n\n')

  const unregister = registerClient(key, res)
  const heartbeat = setInterval(() => res.write(': heartbeat\n\n'), 25_000)

  req.on('close', () => {
    clearInterval(heartbeat)
    unregister()
  })
}

// ---------- Webhooks: verified + replay-protected delivery callbacks ----------

export async function postWhatsAppWebhook(req: Request, res: Response) {
  const signature = req.headers['x-signature'] as string | undefined
  const raw = JSON.stringify(req.body)
  if (!verifySignature(raw, signature, env.WHATSAPP_WEBHOOK_SECRET)) {
    throw ApiError.unauthorized('Invalid webhook signature.')
  }
  const result = await applyDeliveryEvent(req.body)
  sendSuccess(res, { result })
}

export async function postSmsWebhook(req: Request, res: Response) {
  const signature = req.headers['x-signature'] as string | undefined
  const raw = JSON.stringify(req.body)
  if (!verifySignature(raw, signature, env.SMS_WEBHOOK_SECRET)) {
    throw ApiError.unauthorized('Invalid webhook signature.')
  }
  const result = await applyDeliveryEvent(req.body)
  sendSuccess(res, { result })
}
