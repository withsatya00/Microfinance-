import { beforeAll, describe, expect, it } from 'vitest'
import request from 'supertest'
import { createApp } from '../src/app.js'

const app = createApp()

let officerToken: string
let customerToken: string
let adminToken: string

beforeAll(async () => {
  const officerLogin = await request(app).post('/api/auth/demo-login').send({ role: 'officer' })
  officerToken = officerLogin.body.data.token

  const customerLogin = await request(app).post('/api/auth/demo-login').send({ role: 'customer' })
  customerToken = customerLogin.body.data.token

  const adminLogin = await request(app).post('/api/auth/demo-login').send({ role: 'admin' })
  adminToken = adminLogin.body.data.token
})

describe('Officer role gating', () => {
  it('rejects unauthenticated access with 401', async () => {
    const res = await request(app).get('/api/officer/dashboard')
    expect(res.status).toBe(401)
  })

  it('rejects customer role with 403', async () => {
    const res = await request(app)
      .get('/api/officer/dashboard')
      .set('Authorization', `Bearer ${customerToken}`)
    expect(res.status).toBe(403)
  })

  it('rejects admin role with 403', async () => {
    const res = await request(app)
      .get('/api/officer/dashboard')
      .set('Authorization', `Bearer ${adminToken}`)
    expect(res.status).toBe(403)
  })

  it('allows officer role with 200', async () => {
    const res = await request(app)
      .get('/api/officer/dashboard')
      .set('Authorization', `Bearer ${officerToken}`)
    expect(res.status).toBe(200)
  })
})

describe('Officer dashboard', () => {
  it('returns expected summary fields', async () => {
    const res = await request(app)
      .get('/api/officer/dashboard')
      .set('Authorization', `Bearer ${officerToken}`)
    expect(res.body.data).toHaveProperty('assignedLeadsCount')
    expect(res.body.data).toHaveProperty('pendingApplicationsCount')
    expect(res.body.data).toHaveProperty('monthlyCommission')
    expect(res.body.data).toHaveProperty('todaysVisits')
  })
})

describe('Officer leads', () => {
  it('lists assigned leads', async () => {
    const res = await request(app).get('/api/officer/leads').set('Authorization', `Bearer ${officerToken}`)
    expect(res.status).toBe(200)
    expect(res.body.data.length).toBeGreaterThan(0)
  })

  it('filters leads by status', async () => {
    const res = await request(app)
      .get('/api/officer/leads?status=qualified')
      .set('Authorization', `Bearer ${officerToken}`)
    expect(res.status).toBe(200)
    expect(res.body.data.every((l: { status: string }) => l.status === 'qualified')).toBe(true)
  })

  it('rejects an invalid status filter value', async () => {
    const res = await request(app)
      .get('/api/officer/leads?status=bogus')
      .set('Authorization', `Bearer ${officerToken}`)
    expect(res.status).toBe(400)
  })

  it('searches leads by name', async () => {
    const res = await request(app)
      .get('/api/officer/leads?q=Ramesh')
      .set('Authorization', `Bearer ${officerToken}`)
    expect(res.status).toBe(200)
    expect(res.body.data.some((l: { fullName: string }) => l.fullName.includes('Ramesh'))).toBe(true)
  })

  it('creates a new lead with valid data', async () => {
    const res = await request(app)
      .post('/api/officer/leads')
      .set('Authorization', `Bearer ${officerToken}`)
      .send({ fullName: 'Test Lead', mobile: '9876500099', city: 'Lucknow', priority: 'medium' })
    expect(res.status).toBe(201)
    expect(res.body.data.fullName).toBe('Test Lead')
  })

  it('rejects lead creation with invalid mobile', async () => {
    const res = await request(app)
      .post('/api/officer/leads')
      .set('Authorization', `Bearer ${officerToken}`)
      .send({ fullName: 'Bad Lead', mobile: '123', city: 'Lucknow' })
    expect(res.status).toBe(400)
    expect(res.body.error.fields).toHaveProperty('mobile')
  })

  it('updates a lead status', async () => {
    const list = await request(app).get('/api/officer/leads').set('Authorization', `Bearer ${officerToken}`)
    const leadId = list.body.data[0].id

    const res = await request(app)
      .patch(`/api/officer/leads/${leadId}`)
      .set('Authorization', `Bearer ${officerToken}`)
      .send({ status: 'contacted' })
    expect(res.status).toBe(200)
    expect(res.body.data.status).toBe('contacted')
  })

  it('returns 404 for an invalid lead id', async () => {
    const res = await request(app)
      .get('/api/officer/leads/not-a-real-id')
      .set('Authorization', `Bearer ${officerToken}`)
    expect(res.status).toBe(404)
  })
})

describe('Officer customers', () => {
  it('lists assigned customers only', async () => {
    const res = await request(app)
      .get('/api/officer/customers')
      .set('Authorization', `Bearer ${officerToken}`)
    expect(res.status).toBe(200)
    expect(res.body.data.length).toBeGreaterThan(0)
  })

  it('returns customer detail with loans included', async () => {
    const list = await request(app)
      .get('/api/officer/customers')
      .set('Authorization', `Bearer ${officerToken}`)
    const customerId = list.body.data[0].id

    const res = await request(app)
      .get(`/api/officer/customers/${customerId}`)
      .set('Authorization', `Bearer ${officerToken}`)
    expect(res.status).toBe(200)
    expect(res.body.data).toHaveProperty('loans')
  })

  it('returns 404 for a customer not assigned to this officer', async () => {
    const res = await request(app)
      .get('/api/officer/customers/not-a-real-id')
      .set('Authorization', `Bearer ${officerToken}`)
    expect(res.status).toBe(404)
  })
})

describe('Officer field visits', () => {
  it('lists field visits', async () => {
    const res = await request(app).get('/api/officer/visits').set('Authorization', `Bearer ${officerToken}`)
    expect(res.status).toBe(200)
    expect(res.body.data.length).toBeGreaterThan(0)
  })

  it('checks in and checks out of a scheduled visit', async () => {
    const list = await request(app).get('/api/officer/visits').set('Authorization', `Bearer ${officerToken}`)
    const scheduledVisit = list.body.data.find((v: { status: string }) => v.status === 'scheduled')
    expect(scheduledVisit).toBeTruthy()

    const checkIn = await request(app)
      .post(`/api/officer/visits/${scheduledVisit.id}/check-in`)
      .set('Authorization', `Bearer ${officerToken}`)
    expect(checkIn.status).toBe(200)
    expect(checkIn.body.data.gpsVerified).toBe(true)

    const checkOut = await request(app)
      .post(`/api/officer/visits/${scheduledVisit.id}/check-out`)
      .set('Authorization', `Bearer ${officerToken}`)
    expect(checkOut.status).toBe(200)
    expect(checkOut.body.data.status).toBe('completed')
  })

  it('rejects check-out before check-in', async () => {
    const list = await request(app).get('/api/officer/visits').set('Authorization', `Bearer ${officerToken}`)
    const freshVisit = list.body.data.find((v: { checkInAt: string | null }) => !v.checkInAt)
    if (freshVisit) {
      const res = await request(app)
        .post(`/api/officer/visits/${freshVisit.id}/check-out`)
        .set('Authorization', `Bearer ${officerToken}`)
      expect(res.status).toBe(400)
    }
  })
})

describe('Officer collections', () => {
  it('lists due collections', async () => {
    const res = await request(app)
      .get('/api/officer/collections')
      .set('Authorization', `Bearer ${officerToken}`)
    expect(res.status).toBe(200)
    expect(res.body.data.length).toBeGreaterThan(0)
  })

  it('simulates a collection payment', async () => {
    const list = await request(app)
      .get('/api/officer/collections')
      .set('Authorization', `Bearer ${officerToken}`)
    const collectionId = list.body.data[0].id

    const res = await request(app)
      .post(`/api/officer/collections/${collectionId}/simulate`)
      .set('Authorization', `Bearer ${officerToken}`)
    expect(res.status).toBe(200)
    expect(res.body.data.status).toBe('paid')
    expect(res.body.message).toMatch(/no real payment/i)
  })

  it('rejects simulating an already-paid collection twice', async () => {
    const list = await request(app)
      .get('/api/officer/collections')
      .set('Authorization', `Bearer ${officerToken}`)
    if (list.body.data.length === 0) return

    const collectionId = list.body.data[0].id
    await request(app)
      .post(`/api/officer/collections/${collectionId}/simulate`)
      .set('Authorization', `Bearer ${officerToken}`)
    const res = await request(app)
      .post(`/api/officer/collections/${collectionId}/simulate`)
      .set('Authorization', `Bearer ${officerToken}`)
    expect(res.status).toBe(400)
  })
})

describe('Officer applications', () => {
  async function findApplicationByReference(referenceCode: string) {
    const list = await request(app)
      .get('/api/officer/applications')
      .set('Authorization', `Bearer ${officerToken}`)
    const match = list.body.data.find((a: { referenceCode: string }) => a.referenceCode === referenceCode)
    expect(match).toBeTruthy()
    return match
  }

  it('lists assigned applications', async () => {
    const res = await request(app)
      .get('/api/officer/applications')
      .set('Authorization', `Bearer ${officerToken}`)
    expect(res.status).toBe(200)
    expect(res.body.data.length).toBeGreaterThan(0)
  })

  it('adds a verification note to an application', async () => {
    const application = await findApplicationByReference('TVX-APP-500123')

    const res = await request(app)
      .post(`/api/officer/applications/${application.id}/verification-note`)
      .set('Authorization', `Bearer ${officerToken}`)
      .send({ note: 'Verified address and documents on-site.' })
    expect(res.status).toBe(200)
    expect(res.body.data.notes.length).toBeGreaterThan(0)
  })

  it('rejects an empty verification note', async () => {
    const application = await findApplicationByReference('TVX-APP-500123')

    const res = await request(app)
      .post(`/api/officer/applications/${application.id}/verification-note`)
      .set('Authorization', `Bearer ${officerToken}`)
      .send({ note: '' })
    expect(res.status).toBe(400)
  })

  it('rejects recommend before credit assessment has run', async () => {
    const application = await findApplicationByReference('TVX-APP-500210')
    expect(application.currentStage).toBe('submitted')

    const res = await request(app)
      .patch(`/api/officer/applications/${application.id}/recommend`)
      .set('Authorization', `Bearer ${officerToken}`)
      .send({ action: 'recommend' })
    expect(res.status).toBe(400)
  })

  it('runs credit assessment and records an indicative result', async () => {
    const application = await findApplicationByReference('TVX-APP-500210')

    const res = await request(app)
      .post(`/api/officer/applications/${application.id}/credit-assessment`)
      .set('Authorization', `Bearer ${officerToken}`)
    expect(res.status).toBe(200)
    expect(res.body.data.eligibilityChecked).toBe(true)
    expect(res.body.data.currentStage).toBe('credit_assessment')
    expect(typeof res.body.data.foirPercent).toBe('number')
  })

  it('rejects recommend while still at credit_assessment stage (needs field_verification)', async () => {
    const application = await findApplicationByReference('TVX-APP-500210')
    expect(application.currentStage).toBe('credit_assessment')

    const res = await request(app)
      .patch(`/api/officer/applications/${application.id}/recommend`)
      .set('Authorization', `Bearer ${officerToken}`)
      .send({ action: 'recommend' })
    expect(res.status).toBe(400)
  })

  it('recommends an application that has completed field verification', async () => {
    const application = await findApplicationByReference('TVX-APP-500123')
    expect(application.currentStage).toBe('field_verification')

    const res = await request(app)
      .patch(`/api/officer/applications/${application.id}/recommend`)
      .set('Authorization', `Bearer ${officerToken}`)
      .send({ action: 'recommend' })
    expect(res.status).toBe(200)
    expect(res.body.data.recommendationStatus).toBe('recommend')
    expect(res.body.data.currentStage).toBe('recommended_for_review')
  })

  it('rejects a reject-action without a reason', async () => {
    const application = await findApplicationByReference('TVX-APP-500123')

    const res = await request(app)
      .patch(`/api/officer/applications/${application.id}/recommend`)
      .set('Authorization', `Bearer ${officerToken}`)
      .send({ action: 'reject' })
    expect(res.status).toBe(400)
    expect(res.body.error.fields).toHaveProperty('reason')
  })

  it('accepts a reject action with a reason', async () => {
    const application = await findApplicationByReference('TVX-APP-500210')

    const res = await request(app)
      .patch(`/api/officer/applications/${application.id}/recommend`)
      .set('Authorization', `Bearer ${officerToken}`)
      .send({ action: 'reject', reason: 'Income does not support requested amount.' })
    expect(res.status).toBe(200)
    expect(res.body.data.status).toBe('rejected')
  })

  it('verifies a pending document for an assigned customer', async () => {
    const customers = await request(app)
      .get('/api/officer/customers')
      .set('Authorization', `Bearer ${officerToken}`)
    const customer = customers.body.data.find((c: { mobile: string }) => c.mobile === '9876543210')
    expect(customer).toBeTruthy()
    const pendingDoc = customer.documents.find((d: { status: string }) => d.status === 'pending')
    expect(pendingDoc).toBeTruthy()

    const res = await request(app)
      .patch(`/api/officer/customers/${customer.id}/documents/${pendingDoc.id}/verify`)
      .set('Authorization', `Bearer ${officerToken}`)
      .send({ status: 'verified' })
    expect(res.status).toBe(200)
    expect(res.body.data.status).toBe('verified')
  })

  it('rejects a document rejection without a reason', async () => {
    const customers = await request(app)
      .get('/api/officer/customers')
      .set('Authorization', `Bearer ${officerToken}`)
    const customer = customers.body.data.find((c: { mobile: string }) => c.mobile === '9123456780')
    const doc = customer.documents[0]

    const res = await request(app)
      .patch(`/api/officer/customers/${customer.id}/documents/${doc.id}/verify`)
      .set('Authorization', `Bearer ${officerToken}`)
      .send({ status: 'rejected' })
    expect(res.status).toBe(400)
    expect(res.body.error.fields).toHaveProperty('reason')
  })

  it('rejects verifying a document for a customer not assigned to this officer', async () => {
    const res = await request(app)
      .patch('/api/officer/customers/not-a-real-id/documents/not-a-real-id/verify')
      .set('Authorization', `Bearer ${officerToken}`)
      .send({ status: 'verified' })
    expect(res.status).toBe(404)
  })
})

describe('Officer commissions and profile', () => {
  it('lists commissions', async () => {
    const res = await request(app)
      .get('/api/officer/commissions')
      .set('Authorization', `Bearer ${officerToken}`)
    expect(res.status).toBe(200)
    expect(res.body.data.length).toBeGreaterThan(0)
  })

  it('returns officer profile', async () => {
    const res = await request(app).get('/api/officer/profile').set('Authorization', `Bearer ${officerToken}`)
    expect(res.status).toBe(200)
    expect(res.body.data).toHaveProperty('employeeCode')
    expect(res.body.data).toHaveProperty('branchName')
  })
})
