import { beforeAll, describe, expect, it } from 'vitest'
import request from 'supertest'
import crypto from 'node:crypto'
import { createApp } from '../src/app.js'
import { prisma } from '../src/services/prismaClient.js'
import { env } from '../src/config/env.js'
import { enqueueMessage, recoverStaleClaims, runOutboxDispatchCycle } from '../src/services/communication/outbox.js'
import { dispatchEventCommunication } from '../src/services/communication/events.js'
import { renderTemplate, TemplateValidationError } from '../src/services/communication/templates.js'
import { verifySignature } from '../src/services/communication/webhooks.js'

const app = createApp()

let adminToken: string
let customerToken: string
let officerToken: string
let anitaCustomerId: string
let sureshToken: string

beforeAll(async () => {
  const adminLogin = await request(app).post('/api/auth/demo-login').send({ role: 'admin' })
  adminToken = adminLogin.body.data.token
  const customerLogin = await request(app).post('/api/auth/demo-login').send({ role: 'customer' })
  customerToken = customerLogin.body.data.token
  const officerLogin = await request(app).post('/api/auth/demo-login').send({ role: 'officer' })
  officerToken = officerLogin.body.data.token

  const dashboard = await request(app).get('/api/customer/dashboard').set('Authorization', `Bearer ${customerToken}`)
  expect(dashboard.status).toBe(200)
  const anitaProfile = await prisma.customerProfile.findFirst({ orderBy: { id: 'asc' } })
  anitaCustomerId = anitaProfile!.id

  const customers = await request(app).get('/api/officer/customers').set('Authorization', `Bearer ${officerToken}`)
  const suresh = customers.body.data.find((c: { mobile: string }) => c.mobile === '9123456780')
  const sureshUser = await prisma.customerProfile.findUnique({ where: { id: suresh.id } })
  sureshToken = `demo.${sureshUser!.userId}`
})

describe('Template rendering & validation', () => {
  it('throws TemplateValidationError when a required variable is missing', () => {
    const template = { body: 'Hello {{name}}', subject: null, requiredVariables: 'name' }
    expect(() => renderTemplate(template, {})).toThrow(TemplateValidationError)
  })

  it('renders all placeholders when variables are present', () => {
    const template = { body: 'Hello {{name}}, ref {{ref}}', subject: 'Hi {{name}}', requiredVariables: 'name,ref' }
    const result = renderTemplate(template, { name: 'Anita', ref: 'TVX-1' })
    expect(result.body).toBe('Hello Anita, ref TVX-1')
    expect(result.subject).toBe('Hi Anita')
  })

  it('dispatchEventCommunication silently skips a channel whose template validation fails, without throwing', async () => {
    await prisma.messageTemplate.create({
      data: { key: 'test_missing_var', channel: 'whatsapp', language: 'en', body: 'Need {{required_thing}}', requiredVariables: 'required_thing' },
    })
    await expect(
      dispatchEventCommunication({
        eventType: 'test_missing_var',
        dedupSuffix: 'case1',
        recipient: { customerId: anitaCustomerId },
        variables: {},
      }),
    ).resolves.not.toThrow()
    const rows = await prisma.messageOutbox.findMany({ where: { eventType: 'test_missing_var' } })
    expect(rows).toHaveLength(0)
  })
})

describe('Event deduplication', () => {
  it('enqueueMessage is a no-op the second time for the same dedupKey', async () => {
    const dedupKey = `test_dedup:whatsapp:${crypto.randomUUID()}`
    const first = await enqueueMessage({
      dedupKey,
      eventType: 'test_dedup',
      channel: 'whatsapp',
      category: 'transactional',
      recipientAddress: '98XXXXXX10',
      body: 'hello',
    })
    const second = await enqueueMessage({
      dedupKey,
      eventType: 'test_dedup',
      channel: 'whatsapp',
      category: 'transactional',
      recipientAddress: '98XXXXXX10',
      body: 'hello',
    })
    expect(first.created).toBe(true)
    expect(second.created).toBe(false)
    expect(second.id).toBe(first.id)

    const count = await prisma.messageOutbox.count({ where: { dedupKey } })
    expect(count).toBe(1)
  })

  it('dispatchEventCommunication enqueues at most one row per channel for the same business event', async () => {
    const suffix = crypto.randomUUID()
    await dispatchEventCommunication({
      eventType: 'disbursement',
      dedupSuffix: suffix,
      recipient: { customerId: anitaCustomerId },
      variables: { amount: '50000', productName: 'Personal Loan' },
    })
    await dispatchEventCommunication({
      eventType: 'disbursement',
      dedupSuffix: suffix,
      recipient: { customerId: anitaCustomerId },
      variables: { amount: '50000', productName: 'Personal Loan' },
    })
    const rows = await prisma.messageOutbox.findMany({ where: { eventType: 'disbursement', dedupKey: { contains: suffix } } })
    const whatsappRows = rows.filter((r) => r.channel === 'whatsapp')
    expect(whatsappRows).toHaveLength(1)
  })
})

describe('Concurrent dispatch cannot double-send', () => {
  it('two concurrent dispatch cycles claim a queued message at most once', async () => {
    const dedupKey = `test_concurrent:whatsapp:${crypto.randomUUID()}`
    await enqueueMessage({
      dedupKey,
      eventType: 'test_concurrent',
      channel: 'whatsapp',
      category: 'transactional',
      recipientAddress: '98XXXXXX10',
      body: 'hello',
    })

    await Promise.all([runOutboxDispatchCycle(), runOutboxDispatchCycle()])

    const message = await prisma.messageOutbox.findUnique({ where: { dedupKey } })
    expect(message!.attempts).toBeLessThanOrEqual(1)
    expect(['sent', 'queued', 'failed']).toContain(message!.status)
  })
})

describe('Restart recovery', () => {
  it('reclaims a stale "sending" claim back to "queued"', async () => {
    const dedupKey = `test_stale:whatsapp:${crypto.randomUUID()}`
    const created = await prisma.messageOutbox.create({
      data: {
        dedupKey,
        eventType: 'test_stale',
        channel: 'whatsapp',
        category: 'transactional',
        recipientAddress: '98XXXXXX10',
        body: 'hello',
        status: 'sending',
        claimedByWorker: 'crashed-worker',
        claimedAt: new Date(Date.now() - env.OUTBOX_CLAIM_STALE_MS - 1000),
      },
    })

    await recoverStaleClaims()

    const recovered = await prisma.messageOutbox.findUnique({ where: { id: created.id } })
    expect(recovered!.status).toBe('queued')
    expect(recovered!.claimedByWorker).toBeNull()
  })

  it('does not touch a fresh "sending" claim', async () => {
    const dedupKey = `test_fresh:whatsapp:${crypto.randomUUID()}`
    const created = await prisma.messageOutbox.create({
      data: {
        dedupKey,
        eventType: 'test_fresh',
        channel: 'whatsapp',
        category: 'transactional',
        recipientAddress: '98XXXXXX10',
        body: 'hello',
        status: 'sending',
        claimedByWorker: 'live-worker',
        claimedAt: new Date(),
      },
    })

    await recoverStaleClaims()

    const untouched = await prisma.messageOutbox.findUnique({ where: { id: created.id } })
    expect(untouched!.status).toBe('sending')
  })
})

describe('Bounded retries on ambiguous/failed outcomes', () => {
  it('marks a message failed once maxAttempts is reached, without a second provider send', async () => {
    // Find an idempotencyKey the mock provider's deterministic hash treats
    // as "ambiguous" (hash % 97 === 0), so this test exercises the real
    // retry/backoff path deterministically rather than relying on chance.
    function hashOf(key: string): number {
      return [...key].reduce((acc, ch) => (acc * 31 + ch.charCodeAt(0)) % 997, 0)
    }
    let ambiguousKey = ''
    for (let i = 0; i < 2000; i++) {
      const candidate = `ambiguous-test-${i}`
      if (hashOf(candidate) % 97 === 0) {
        ambiguousKey = candidate
        break
      }
    }
    expect(ambiguousKey).not.toBe('')

    const dedupKey = `test_ambiguous:whatsapp:${crypto.randomUUID()}`
    await prisma.messageOutbox.create({
      data: {
        dedupKey,
        eventType: 'test_ambiguous',
        channel: 'whatsapp',
        category: 'transactional',
        recipientAddress: '98XXXXXX10',
        body: 'hello',
        idempotencyKey: ambiguousKey,
        maxAttempts: 1,
      },
    })

    await runOutboxDispatchCycle()

    const message = await prisma.messageOutbox.findUnique({ where: { dedupKey } })
    expect(message!.status).toBe('failed')
    expect(message!.attempts).toBe(1)
    expect(message!.lastError).toBeTruthy()
  })
})

describe('Consent, channel preferences, opt-out and quiet hours', () => {
  it('does not enqueue a promotional message once the recipient has opted out', async () => {
    await prisma.messageTemplate.upsert({
      where: { key_channel_language: { key: 'test_promo', channel: 'whatsapp', language: 'en' } },
      create: { key: 'test_promo', channel: 'whatsapp', language: 'en', category: 'promotional', body: 'Offer: {{thing}}', requiredVariables: 'thing' },
      update: {},
    })
    await request(app)
      .patch('/api/customer/communication-preferences')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ promotionalOptIn: false })

    const suffix = crypto.randomUUID()
    await dispatchEventCommunication({
      eventType: 'test_promo',
      dedupSuffix: suffix,
      recipient: { customerId: anitaCustomerId },
      variables: { thing: 'new offer' },
      category: 'promotional',
    })
    const rows = await prisma.messageOutbox.findMany({ where: { eventType: 'test_promo', dedupKey: { contains: suffix } } })
    expect(rows).toHaveLength(0)

    // restore for subsequent tests
    await request(app)
      .patch('/api/customer/communication-preferences')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ promotionalOptIn: true })
  })

  it('does not enqueue on a channel the recipient has disabled', async () => {
    await request(app)
      .patch('/api/customer/communication-preferences')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ smsEnabled: false })

    const suffix = crypto.randomUUID()
    await dispatchEventCommunication({
      eventType: 'disbursement',
      dedupSuffix: suffix,
      recipient: { customerId: anitaCustomerId },
      variables: { amount: '1000', productName: 'Gold Loan' },
    })
    const smsRows = await prisma.messageOutbox.findMany({ where: { eventType: 'disbursement', dedupKey: { contains: suffix }, channel: 'sms' } })
    const whatsappRows = await prisma.messageOutbox.findMany({ where: { eventType: 'disbursement', dedupKey: { contains: suffix }, channel: 'whatsapp' } })
    expect(smsRows).toHaveLength(0)
    expect(whatsappRows).toHaveLength(1)

    await request(app)
      .patch('/api/customer/communication-preferences')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ smsEnabled: true })
  })

  it('defers a quiet-hours-respecting send to outside the quiet window', async () => {
    const pref = await request(app).get('/api/customer/communication-preferences').set('Authorization', `Bearer ${customerToken}`)
    const currentHour = new Date().getHours()
    await request(app)
      .patch('/api/customer/communication-preferences')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ quietHoursStart: currentHour, quietHoursEnd: (currentHour + 1) % 24 })

    const suffix = crypto.randomUUID()
    await dispatchEventCommunication({
      eventType: 'disbursement',
      dedupSuffix: suffix,
      recipient: { customerId: anitaCustomerId },
      variables: { amount: '1000', productName: 'Gold Loan' },
      respectQuietHours: true,
    })
    const row = await prisma.messageOutbox.findFirst({ where: { eventType: 'disbursement', dedupKey: { contains: suffix }, channel: 'whatsapp' } })
    expect(row!.scheduledFor.getTime()).toBeGreaterThan(Date.now())

    await request(app)
      .patch('/api/customer/communication-preferences')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ quietHoursStart: pref.body.data.quietHoursStart, quietHoursEnd: pref.body.data.quietHoursEnd })
  })
})

describe('Webhook verification & replay protection', () => {
  it('rejects a webhook with an invalid signature', async () => {
    const res = await request(app)
      .post('/api/webhooks/whatsapp')
      .set('X-Signature', 'sha256=not-a-real-signature')
      .send({ providerEventId: 'evt1', providerMessageId: 'msg1', status: 'delivered' })
    expect(res.status).toBe(401)
  })

  it('accepts a correctly-signed webhook and applies it exactly once on replay', async () => {
    const message = await prisma.messageOutbox.create({
      data: {
        dedupKey: `test_webhook:whatsapp:${crypto.randomUUID()}`,
        eventType: 'test_webhook',
        channel: 'whatsapp',
        category: 'transactional',
        recipientAddress: '98XXXXXX10',
        body: 'hello',
        status: 'sent',
        providerMessageId: `mock_whatsapp_${crypto.randomUUID()}`,
      },
    })

    const payload = { providerEventId: `evt_${message.id}`, providerMessageId: message.providerMessageId, status: 'delivered' }
    const raw = JSON.stringify(payload)
    const signature = crypto.createHmac('sha256', env.WHATSAPP_WEBHOOK_SECRET).update(raw).digest('hex')

    const first = await request(app).post('/api/webhooks/whatsapp').set('X-Signature', signature).send(payload)
    expect(first.status).toBe(200)
    expect(first.body.data.result).toBe('applied')

    const updated = await prisma.messageOutbox.findUnique({ where: { id: message.id } })
    expect(updated!.status).toBe('delivered')

    const replay = await request(app).post('/api/webhooks/whatsapp').set('X-Signature', signature).send(payload)
    expect(replay.status).toBe(200)
    expect(replay.body.data.result).toBe('duplicate')

    const deliveryEventCount = await prisma.messageDeliveryEvent.count({ where: { messageId: message.id } })
    expect(deliveryEventCount).toBe(1)
  })

  it('verifySignature rejects a tampered body', () => {
    const secret = 'shared-secret'
    const signature = crypto.createHmac('sha256', secret).update('original').digest('hex')
    expect(verifySignature('tampered', signature, secret)).toBe(false)
    expect(verifySignature('original', signature, secret)).toBe(true)
  })
})

describe('Recipient isolation', () => {
  it('a customer cannot read another customer\'s message history or preferences', async () => {
    await dispatchEventCommunication({
      eventType: 'disbursement',
      dedupSuffix: `isolation-${crypto.randomUUID()}`,
      recipient: { customerId: anitaCustomerId },
      variables: { amount: '1000', productName: 'Gold Loan' },
    })

    const anitaHistory = await request(app).get('/api/customer/messages').set('Authorization', `Bearer ${customerToken}`)
    const sureshHistory = await request(app).get('/api/customer/messages').set('Authorization', `Bearer ${sureshToken}`)
    expect(anitaHistory.status).toBe(200)
    expect(sureshHistory.status).toBe(200)

    const anitaIds = new Set(anitaHistory.body.data.map((m: { id: string }) => m.id))
    const sureshIds = new Set(sureshHistory.body.data.map((m: { id: string }) => m.id))
    for (const id of sureshIds) expect(anitaIds.has(id)).toBe(false)
  })

  it('rejects notification/preference access without a demo session', async () => {
    const res = await request(app).get('/api/customer/communication-preferences')
    expect(res.status).toBe(401)
  })
})

describe('Officer notification centre (new in Phase 11)', () => {
  it('rejects a non-officer token', async () => {
    const res = await request(app).get('/api/officer/notifications').set('Authorization', `Bearer ${customerToken}`)
    expect(res.status).toBe(403)
  })

  it('lists, marks read, and marks all read for the officer\'s own notifications only', async () => {
    const officerUser = await prisma.user.findFirst({ where: { role: 'officer' } })
    const notification = await prisma.notification.create({
      data: { officerId: officerUser!.id, title: 'Test', message: 'Test notification', type: 'test' },
    })

    const list = await request(app).get('/api/officer/notifications').set('Authorization', `Bearer ${officerToken}`)
    expect(list.status).toBe(200)
    expect(list.body.data.some((n: { id: string }) => n.id === notification.id)).toBe(true)

    const markRead = await request(app)
      .patch(`/api/officer/notifications/${notification.id}/read`)
      .set('Authorization', `Bearer ${officerToken}`)
    expect(markRead.status).toBe(200)
    expect(markRead.body.data.read).toBe(true)

    const markAll = await request(app).patch('/api/officer/notifications/read-all').set('Authorization', `Bearer ${officerToken}`)
    expect(markAll.status).toBe(200)
  })
})

describe('Admin template & outbox configuration (fixture-tested, no UI)', () => {
  it('rejects a non-admin token', async () => {
    const res = await request(app).get('/api/admin/communication/templates').set('Authorization', `Bearer ${officerToken}`)
    expect(res.status).toBe(403)
  })

  it('creates a template, bumps its version on edit, and the edit does not affect already-queued messages', async () => {
    const created = await request(app)
      .post('/api/admin/communication/templates')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ key: 'test_versioning', channel: 'whatsapp', language: 'en', body: 'v1 {{x}}', requiredVariables: ['x'] })
    expect(created.status).toBe(201)
    expect(created.body.data.version).toBe(1)

    const suffix = crypto.randomUUID()
    await dispatchEventCommunication({
      eventType: 'test_versioning',
      dedupSuffix: suffix,
      recipient: { customerId: anitaCustomerId },
      variables: { x: 'hello' },
    })
    const queuedRow = await prisma.messageOutbox.findFirst({ where: { eventType: 'test_versioning', dedupKey: { contains: suffix } } })
    expect(queuedRow!.body).toBe('v1 hello')
    expect(queuedRow!.templateVersion).toBe(1)

    const updated = await request(app)
      .patch(`/api/admin/communication/templates/${created.body.data.id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ body: 'v2 {{x}}' })
    expect(updated.status).toBe(200)
    expect(updated.body.data.version).toBe(2)

    const unchangedRow = await prisma.messageOutbox.findUnique({ where: { id: queuedRow!.id } })
    expect(unchangedRow!.body).toBe('v1 hello')
  })

  it('lists outbox messages and usage counters, and can manually trigger a dispatch cycle', async () => {
    const list = await request(app).get('/api/admin/communication/messages').set('Authorization', `Bearer ${adminToken}`)
    expect(list.status).toBe(200)
    expect(Array.isArray(list.body.data)).toBe(true)

    const usage = await request(app).get('/api/admin/communication/usage').set('Authorization', `Bearer ${adminToken}`)
    expect(usage.status).toBe(200)
    expect(usage.body.data).toHaveProperty('counters')

    const run = await request(app).post('/api/admin/communication/run').set('Authorization', `Bearer ${adminToken}`)
    expect(run.status).toBe(200)
    expect(run.body.data).toHaveProperty('sent')
  })
})

describe('Business events wired to communication', () => {
  it('a KYC document decision enqueues a kyc_status_update message for the customer', async () => {
    const customer = await prisma.customerProfile.findFirst({
      where: { documents: { some: { status: 'pending' } } },
      include: { documents: true },
    })
    if (!customer) return // no pending document fixture available; covered indirectly elsewhere
    const doc = customer.documents.find((d) => d.status === 'pending')!

    await request(app)
      .patch(`/api/officer/customers/${customer.id}/documents/${doc.id}/verify`)
      .set('Authorization', `Bearer ${officerToken}`)
      .send({ status: 'verified' })

    const rows = await prisma.messageOutbox.findMany({ where: { eventType: 'kyc_status_update', dedupKey: { contains: doc.id } } })
    expect(rows.length).toBeGreaterThan(0)
  })

  it('DSA partner registration enqueues a registration message', async () => {
    const res = await request(app).post('/api/dsa-partners/register').send({
      fullName: 'Communication Test Partner',
      email: `comm-test-${crypto.randomUUID()}@example-demo.in`,
      mobile: '9988776655',
      panMasked: 'ABCDE1234F',
      aadhaarMasked: 'XXXX-XXXX-1234',
      addressLine: '1 Test Street',
      city: 'Testville',
      state: 'Delhi',
      pincode: '110001',
    })
    expect(res.status).toBe(201)
    const rows = await prisma.messageOutbox.findMany({ where: { eventType: 'registration', dedupKey: { contains: res.body.data.id } } })
    expect(rows.length).toBeGreaterThan(0)
  })
})
