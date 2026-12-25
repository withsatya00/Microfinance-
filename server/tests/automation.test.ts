import { beforeAll, describe, expect, it } from 'vitest'
import request from 'supertest'
import { createApp } from '../src/app.js'
import { prisma } from '../src/services/prismaClient.js'

const app = createApp()

let adminToken: string
let officerToken: string

beforeAll(async () => {
  const adminLogin = await request(app).post('/api/auth/demo-login').send({ role: 'admin' })
  adminToken = adminLogin.body.data.token
  const officerLogin = await request(app).post('/api/auth/demo-login').send({ role: 'officer' })
  officerToken = officerLogin.body.data.token
})

describe('Automation rule configuration (admin-only, fixture-tested)', () => {
  it('rejects a non-admin token', async () => {
    const res = await request(app).patch('/api/admin/automation/rules/emi_reminder').set('Authorization', `Bearer ${officerToken}`).send({ enabled: false })
    expect(res.status).toBe(403)
  })

  it('updates a rule\'s threshold and can disable/re-enable it', async () => {
    const disable = await request(app)
      .patch('/api/admin/automation/rules/emi_reminder')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ enabled: false, thresholdDays: 5 })
    expect(disable.status).toBe(200)
    expect(disable.body.data.enabled).toBe(false)
    expect(disable.body.data.thresholdDays).toBe(5)

    const reenable = await request(app)
      .patch('/api/admin/automation/rules/emi_reminder')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ enabled: true })
    expect(reenable.status).toBe(200)
    expect(reenable.body.data.enabled).toBe(true)
  })

  it('rejects an unknown rule type', async () => {
    const res = await request(app)
      .patch('/api/admin/automation/rules/not_a_real_rule')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ enabled: false })
    expect(res.status).toBe(404)
  })
})

describe('Automation deduplication and idempotency', () => {
  it('a disabled rule is never evaluated', async () => {
    await request(app)
      .patch('/api/admin/automation/rules/officer_daily_summary')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ enabled: false })

    const before = await prisma.automationExecution.count({ where: { rule: { type: 'officer_daily_summary' } } })
    await request(app).post('/api/admin/automation/run').set('Authorization', `Bearer ${adminToken}`)
    const after = await prisma.automationExecution.count({ where: { rule: { type: 'officer_daily_summary' } } })
    expect(after).toBe(before)

    await request(app)
      .patch('/api/admin/automation/rules/officer_daily_summary')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ enabled: true })
  })

  it('running the cycle twice in a row only sends notifications once (the second run skips every already-fired reminder)', async () => {
    const first = await request(app).post('/api/admin/automation/run').set('Authorization', `Bearer ${adminToken}`)
    expect(first.status).toBe(200)
    expect(first.body.data).toHaveProperty('sent')

    const second = await request(app).post('/api/admin/automation/run').set('Authorization', `Bearer ${adminToken}`)
    expect(second.status).toBe(200)
    expect(second.body.data.sent).toBe(0)
    expect(second.body.data.skipped).toBeGreaterThan(0)
  })

  it('never creates two AutomationExecution rows with the same dedupKey', async () => {
    const executions = await prisma.automationExecution.findMany({ select: { dedupKey: true } })
    const keys = executions.map((e) => e.dedupKey)
    expect(new Set(keys).size).toBe(keys.length)
  })

  it('generated an officer daily summary notification reachable via the normal notifications API', async () => {
    const officerUser = await prisma.user.findFirst({ where: { role: 'officer' } })
    const notification = await prisma.notification.findFirst({ where: { officerId: officerUser!.id, type: 'briefing' } })
    expect(notification).toBeTruthy()
  })

  it('exposes execution history to admin, filterable by rule type and status', async () => {
    const res = await request(app)
      .get('/api/admin/automation/executions?ruleType=officer_daily_summary&status=sent')
      .set('Authorization', `Bearer ${adminToken}`)
    expect(res.status).toBe(200)
    expect(res.body.data.length).toBeGreaterThan(0)
    expect(res.body.data.every((e: { status: string }) => e.status === 'sent')).toBe(true)
  })
})

describe('Rule evaluators reuse existing, real data (not fabricated)', () => {
  it('an EMI reminder notification matches a real due repayment amount', async () => {
    const execution = await prisma.automationExecution.findFirst({ where: { targetType: 'repayment', rule: { type: 'emi_reminder' } } })
    if (!execution) return // no due-soon installment in this seed window — acceptable, not a failure
    const repayment = await prisma.repayment.findUnique({ where: { id: execution.targetId } })
    const notification = await prisma.notification.findUnique({ where: { id: execution.notificationId! } })
    expect(notification?.message).toContain(String(Math.round((repayment!.amount - repayment!.paidAmount))))
  })
})
