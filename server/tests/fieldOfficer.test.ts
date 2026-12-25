import { beforeAll, describe, expect, it } from 'vitest'
import request from 'supertest'
import { createApp } from '../src/app.js'

const app = createApp()

let officerToken: string
let customerToken: string

beforeAll(async () => {
  const officerLogin = await request(app).post('/api/auth/demo-login').send({ role: 'officer' })
  officerToken = officerLogin.body.data.token
  const customerLogin = await request(app).post('/api/auth/demo-login').send({ role: 'customer' })
  customerToken = customerLogin.body.data.token
})

describe('Officer dashboard: tasks, targets and reports summary', () => {
  it('includes open tasks and target progress alongside existing metrics', async () => {
    const res = await request(app)
      .get('/api/officer/dashboard')
      .set('Authorization', `Bearer ${officerToken}`)
    expect(res.status).toBe(200)
    expect(res.body.data).toHaveProperty('openTasksCount')
    expect(res.body.data).toHaveProperty('targets')
    expect(res.body.data).toHaveProperty('hasSubmittedTodayReport')
    expect(Array.isArray(res.body.data.openTasks)).toBe(true)
  })
})

describe('Lead duplicate detection and conversion', () => {
  const mobile = '9811199887'

  it('creates a lead and rejects a duplicate for the same mobile number', async () => {
    const first = await request(app)
      .post('/api/officer/leads')
      .set('Authorization', `Bearer ${officerToken}`)
      .send({ fullName: 'Duplicate Test Lead', mobile, city: 'Lucknow' })
    expect(first.status).toBe(201)

    const duplicate = await request(app)
      .post('/api/officer/leads')
      .set('Authorization', `Bearer ${officerToken}`)
      .send({ fullName: 'Duplicate Test Lead Again', mobile, city: 'Lucknow' })
    expect(duplicate.status).toBe(400)
    expect(duplicate.body.error.fields).toHaveProperty('mobile')
  })

  it('allows a new lead once the earlier one is lost', async () => {
    const list = await request(app)
      .get('/api/officer/leads')
      .set('Authorization', `Bearer ${officerToken}`)
    const lead = list.body.data.find((l: { mobile: string }) => l.mobile === mobile)
    expect(lead).toBeTruthy()

    await request(app)
      .patch(`/api/officer/leads/${lead.id}`)
      .set('Authorization', `Bearer ${officerToken}`)
      .send({ status: 'lost' })

    const retry = await request(app)
      .post('/api/officer/leads')
      .set('Authorization', `Bearer ${officerToken}`)
      .send({ fullName: 'Re-approached Lead', mobile, city: 'Lucknow' })
    expect(retry.status).toBe(201)
  })

  it('converts a lead directly into a loan application', async () => {
    const created = await request(app)
      .post('/api/officer/leads')
      .set('Authorization', `Bearer ${officerToken}`)
      .send({ fullName: 'Convertible Lead', mobile: '9811199888', city: 'Lucknow' })
    expect(created.status).toBe(201)
    const leadId = created.body.data.id

    const convert = await request(app)
      .post(`/api/officer/leads/${leadId}/convert`)
      .set('Authorization', `Bearer ${officerToken}`)
      .send({
        productSlug: 'personal-loan',
        requestedAmount: 50_000,
        tenureMonths: 12,
        purpose: 'Working capital',
      })
    expect(convert.status).toBe(201)
    expect(convert.body.data.referenceCode).toBeTruthy()

    const leadAfter = await request(app)
      .get(`/api/officer/leads/${leadId}`)
      .set('Authorization', `Bearer ${officerToken}`)
    expect(leadAfter.body.data.status).toBe('converted')

    const again = await request(app)
      .post(`/api/officer/leads/${leadId}/convert`)
      .set('Authorization', `Bearer ${officerToken}`)
      .send({ productSlug: 'personal-loan', requestedAmount: 50_000, tenureMonths: 12, purpose: 'x' })
    expect(again.status).toBe(400)
  })

  it('rejects conversion of a lead not assigned to this officer', async () => {
    const res = await request(app)
      .post('/api/officer/leads/not-a-real-id/convert')
      .set('Authorization', `Bearer ${officerToken}`)
      .send({ productSlug: 'personal-loan', requestedAmount: 10_000, tenureMonths: 6, purpose: 'x' })
    expect(res.status).toBe(404)
  })
})

describe('Field visit scheduling, GPS consent, survey and supporting documents', () => {
  let visitId: string

  beforeAll(async () => {
    const customers = await request(app).get('/api/officer/customers').set('Authorization', `Bearer ${officerToken}`)
    const customerId = customers.body.data[0].id

    const scheduled = await request(app)
      .post('/api/officer/visits')
      .set('Authorization', `Bearer ${officerToken}`)
      .send({
        customerId,
        purpose: 'Phase 9 test visit',
        scheduledDate: new Date(Date.now() + 86_400_000).toISOString(),
      })
    expect(scheduled.status).toBe(201)
    expect(scheduled.body.data.status).toBe('scheduled')
    visitId = scheduled.body.data.id
  })

  it('rejects scheduling a visit for a customer not assigned to this officer', async () => {
    const res = await request(app)
      .post('/api/officer/visits')
      .set('Authorization', `Bearer ${officerToken}`)
      .send({ customerId: 'not-a-real-id', purpose: 'x', scheduledDate: new Date().toISOString() })
    expect(res.status).toBe(404)
  })

  it('rejects GPS coordinates without explicit consent', async () => {
    const res = await request(app)
      .post(`/api/officer/visits/${visitId}/check-in`)
      .set('Authorization', `Bearer ${officerToken}`)
      .send({ gpsLat: 26.8, gpsLng: 80.9 })
    expect(res.status).toBe(400)
  })

  it('checks in with consent-based GPS capture', async () => {
    const res = await request(app)
      .post(`/api/officer/visits/${visitId}/check-in`)
      .set('Authorization', `Bearer ${officerToken}`)
      .send({ gpsConsentGiven: true, gpsLat: 26.8467, gpsLng: 80.9462 })
    expect(res.status).toBe(200)
    expect(res.body.data.gpsConsentGiven).toBe(true)
    expect(res.body.data.gpsLat).toBeCloseTo(26.8467)
  })

  it('checks in without any GPS payload at all (backward compatible)', async () => {
    const customers = await request(app).get('/api/officer/customers').set('Authorization', `Bearer ${officerToken}`)
    const customerId = customers.body.data[0].id
    const another = await request(app)
      .post('/api/officer/visits')
      .set('Authorization', `Bearer ${officerToken}`)
      .send({ customerId, purpose: 'No-GPS check-in test', scheduledDate: new Date().toISOString() })

    const res = await request(app)
      .post(`/api/officer/visits/${another.body.data.id}/check-in`)
      .set('Authorization', `Bearer ${officerToken}`)
    expect(res.status).toBe(200)
  })

  it('submits a household survey and verification report', async () => {
    const res = await request(app)
      .post(`/api/officer/visits/${visitId}/survey`)
      .set('Authorization', `Bearer ${officerToken}`)
      .send({
        surveyType: 'household',
        estimatedIncome: 30000,
        dwellingOrBusinessType: 'Rented flat',
        verificationReport: 'Verified in person, matches application.',
      })
    expect(res.status).toBe(200)
    expect(res.body.data.surveyType).toBe('household')
  })

  it('records a supporting document for the visit', async () => {
    const res = await request(app)
      .post(`/api/officer/visits/${visitId}/documents`)
      .set('Authorization', `Bearer ${officerToken}`)
      .send({ type: 'Shop Photograph', fileName: 'shop.jpg' })
    expect(res.status).toBe(201)
    expect(res.body.data.type).toBe('Shop Photograph')
  })

  it('rejects acting on a visit not assigned to this officer', async () => {
    const res = await request(app)
      .post('/api/officer/visits/not-a-real-id/survey')
      .set('Authorization', `Bearer ${officerToken}`)
      .send({ surveyType: 'household' })
    expect(res.status).toBe(404)
  })
})

describe('Tasks', () => {
  it('creates, lists and completes a task', async () => {
    const create = await request(app)
      .post('/api/officer/tasks')
      .set('Authorization', `Bearer ${officerToken}`)
      .send({ title: 'Call back lead', priority: 'high' })
    expect(create.status).toBe(201)
    const taskId = create.body.data.id

    const list = await request(app)
      .get('/api/officer/tasks?status=pending')
      .set('Authorization', `Bearer ${officerToken}`)
    expect(list.status).toBe(200)
    expect(list.body.data.some((t: { id: string }) => t.id === taskId)).toBe(true)

    const complete = await request(app)
      .patch(`/api/officer/tasks/${taskId}`)
      .set('Authorization', `Bearer ${officerToken}`)
      .send({ status: 'completed' })
    expect(complete.status).toBe(200)
    expect(complete.body.data.status).toBe('completed')
    expect(complete.body.data.completedAt).toBeTruthy()
  })

  it('rejects updating a task not owned by this officer', async () => {
    const res = await request(app)
      .patch('/api/officer/tasks/not-a-real-id')
      .set('Authorization', `Bearer ${officerToken}`)
      .send({ status: 'completed' })
    expect(res.status).toBe(404)
  })
})

describe('Daily work reports', () => {
  it('submits a report for today and rejects a duplicate same-day submission', async () => {
    const today = new Date().toISOString()
    const first = await request(app)
      .post('/api/officer/work-reports')
      .set('Authorization', `Bearer ${officerToken}`)
      .send({ reportDate: today, summary: 'Visited two customers, collected one EMI.' })
    expect(first.status).toBe(201)
    expect(first.body.data).toHaveProperty('visitsCompleted')

    const duplicate = await request(app)
      .post('/api/officer/work-reports')
      .set('Authorization', `Bearer ${officerToken}`)
      .send({ reportDate: today, summary: 'Trying again.' })
    expect(duplicate.status).toBe(400)
  })

  it('lists work report history', async () => {
    const res = await request(app)
      .get('/api/officer/work-reports')
      .set('Authorization', `Bearer ${officerToken}`)
    expect(res.status).toBe(200)
    expect(res.body.data.length).toBeGreaterThan(0)
  })
})

describe('Performance and targets', () => {
  it('returns actuals against configured targets for the current period', async () => {
    const res = await request(app)
      .get('/api/officer/performance')
      .set('Authorization', `Bearer ${officerToken}`)
    expect(res.status).toBe(200)
    expect(res.body.data).toHaveProperty('actuals')
    expect(Array.isArray(res.body.data.targets)).toBe(true)
  })

  it('rejects a customer token on officer-only endpoints', async () => {
    const res = await request(app).get('/api/officer/performance').set('Authorization', `Bearer ${customerToken}`)
    expect(res.status).toBe(403)
  })
})

describe('Phase 8 completion: commission statement endpoint', () => {
  it('returns a ledger statement with status totals', async () => {
    const res = await request(app)
      .get('/api/officer/commissions/statement')
      .set('Authorization', `Bearer ${officerToken}`)
    expect(res.status).toBe(200)
    expect(res.body.data.totals).toHaveProperty('pending')
    expect(res.body.data.totals).toHaveProperty('paid')
    expect(Array.isArray(res.body.data.entries)).toBe(true)
  })
})
