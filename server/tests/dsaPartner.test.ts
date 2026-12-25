import { beforeAll, describe, expect, it } from 'vitest'
import request from 'supertest'
import { createApp } from '../src/app.js'

const app = createApp()

let dsaToken: string
let officerToken: string
let customerToken: string
let adminToken: string

beforeAll(async () => {
  const dsaLogin = await request(app).post('/api/auth/demo-login').send({ role: 'dsa' })
  dsaToken = dsaLogin.body.data.token
  const officerLogin = await request(app).post('/api/auth/demo-login').send({ role: 'officer' })
  officerToken = officerLogin.body.data.token
  const customerLogin = await request(app).post('/api/auth/demo-login').send({ role: 'customer' })
  customerToken = customerLogin.body.data.token
  const adminLogin = await request(app).post('/api/auth/demo-login').send({ role: 'admin' })
  adminToken = adminLogin.body.data.token
})

describe('Public DSA partner registration', () => {
  it('registers a new partner in pending status', async () => {
    const res = await request(app).post('/api/dsa-partners/register').send({
      fullName: 'Test Partner One',
      email: 'test.partner.one@example-demo.in',
      mobile: '9988001122',
      panMasked: 'ABCPT1234D',
      aadhaarMasked: 'XXXX XXXX 1234',
      addressLine: '1 Test Street',
      city: 'Lucknow',
      state: 'Uttar Pradesh',
      pincode: '226001',
    })
    expect(res.status).toBe(201)
    expect(res.body.data.status).toBe('pending')
    expect(res.body.data.referralCode).toMatch(/^DSA-/)
  })

  it('rejects a duplicate email registration', async () => {
    const res = await request(app).post('/api/dsa-partners/register').send({
      fullName: 'Test Partner Duplicate',
      email: 'test.partner.one@example-demo.in',
      mobile: '9988001133',
      panMasked: 'ABCPT1234D',
      aadhaarMasked: 'XXXX XXXX 1234',
      addressLine: '1 Test Street',
      city: 'Lucknow',
      state: 'Uttar Pradesh',
      pincode: '226001',
    })
    expect(res.status).toBe(400)
  })

  it('rejects registration with an invalid mobile number', async () => {
    const res = await request(app).post('/api/dsa-partners/register').send({
      fullName: 'Bad Mobile Partner',
      email: 'bad.mobile@example-demo.in',
      mobile: '12345',
      panMasked: 'ABCPT1234D',
      aadhaarMasked: 'XXXX XXXX 1234',
      addressLine: '1 Test Street',
      city: 'Lucknow',
      state: 'Uttar Pradesh',
      pincode: '226001',
    })
    expect(res.status).toBe(400)
  })
})

describe('Pending-partner gating', () => {
  let pendingUserId: string

  beforeAll(async () => {
    const res = await request(app).post('/api/dsa-partners/register').send({
      fullName: 'Pending Gating Partner',
      email: 'pending.gating@example-demo.in',
      mobile: '9988002244',
      panMasked: 'ABCPT5678D',
      aadhaarMasked: 'XXXX XXXX 5678',
      addressLine: '2 Test Street',
      city: 'Lucknow',
      state: 'Uttar Pradesh',
      pincode: '226001',
    })
    pendingUserId = res.body.data.userId
  })

  it('allows a pending partner to see their own profile and status', async () => {
    const res = await request(app)
      .get('/api/dsa/profile')
      .set('Authorization', `Bearer demo.${pendingUserId}`)
    expect(res.status).toBe(200)
    expect(res.body.data.status).toBe('pending')
  })

  it('blocks a pending partner from submitting a referral lead', async () => {
    const res = await request(app)
      .post('/api/dsa/leads')
      .set('Authorization', `Bearer demo.${pendingUserId}`)
      .send({ fullName: 'Referred Prospect', mobile: '9988003355', city: 'Lucknow' })
    expect(res.status).toBe(403)
  })

  it('admin approves the pending partner, unblocking referral submission', async () => {
    const list = await request(app)
      .get('/api/admin/dsa-partners?status=pending')
      .set('Authorization', `Bearer ${adminToken}`)
    const partner = list.body.data.find((p: { user: { id: string } }) => p.user.id === pendingUserId)
    expect(partner).toBeTruthy()

    const decide = await request(app)
      .patch(`/api/admin/dsa-partners/${partner.id}/decision`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ decision: 'approve' })
    expect(decide.status).toBe(200)
    expect(decide.body.data.status).toBe('approved')

    const again = await request(app)
      .patch(`/api/admin/dsa-partners/${partner.id}/decision`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ decision: 'approve' })
    expect(again.status).toBe(400)

    const submit = await request(app)
      .post('/api/dsa/leads')
      .set('Authorization', `Bearer demo.${pendingUserId}`)
      .send({ fullName: 'Referred Prospect', mobile: '9988003355', city: 'Lucknow' })
    expect(submit.status).toBe(201)
  })
})

describe('Referral attribution and duplicate-lead prevention', () => {
  it('submits a referral lead attributed to the logged-in partner', async () => {
    const res = await request(app)
      .post('/api/dsa/leads')
      .set('Authorization', `Bearer ${dsaToken}`)
      .send({ fullName: 'Attributed Prospect', mobile: '9988004466', city: 'Lucknow' })
    expect(res.status).toBe(201)
    expect(res.body.data.source).toBe('dsa')
    expect(res.body.data.referredByPartnerId).toBeTruthy()

    const list = await request(app).get('/api/dsa/leads').set('Authorization', `Bearer ${dsaToken}`)
    expect(list.body.data.some((l: { mobile: string }) => l.mobile === '9988004466')).toBe(true)
  })

  it('rejects a duplicate referral for a mobile number already an open lead', async () => {
    const res = await request(app)
      .post('/api/dsa/leads')
      .set('Authorization', `Bearer ${dsaToken}`)
      .send({ fullName: 'Attributed Prospect Again', mobile: '9988004466', city: 'Lucknow' })
    expect(res.status).toBe(400)
  })

  it('rejects an officer-created lead duplicating an existing DSA referral', async () => {
    const res = await request(app)
      .post('/api/officer/leads')
      .set('Authorization', `Bearer ${officerToken}`)
      .send({ fullName: 'Attributed Prospect Officer Side', mobile: '9988004466', city: 'Lucknow' })
    expect(res.status).toBe(400)
  })

  it('a DSA-referred lead that converts and disburses becomes visible in the partner application list', async () => {
    const applications = await request(app)
      .get('/api/dsa/applications')
      .set('Authorization', `Bearer ${dsaToken}`)
    expect(applications.status).toBe(200)
    expect(applications.body.data.length).toBeGreaterThan(0)
    const seeded = applications.body.data.find((a: { referenceCode: string }) => a.referenceCode === 'TVX-APP-500420')
    expect(seeded).toBeTruthy()
    expect(seeded.status).toBe('disbursed')
  })
})

describe('DSA permission boundaries and data isolation', () => {
  it('excludes customer financial/KYC fields from the DSA application view', async () => {
    const res = await request(app).get('/api/dsa/applications').set('Authorization', `Bearer ${dsaToken}`)
    expect(res.status).toBe(200)
    for (const application of res.body.data) {
      expect(application).not.toHaveProperty('customer')
      expect(application).not.toHaveProperty('approvedAmount')
      expect(application).not.toHaveProperty('foirPercent')
    }
  })

  it('rejects a DSA token on officer-only endpoints', async () => {
    const res = await request(app).get('/api/officer/dashboard').set('Authorization', `Bearer ${dsaToken}`)
    expect(res.status).toBe(403)
  })

  it('rejects a DSA token on admin-only endpoints', async () => {
    const res = await request(app).get('/api/admin/applications').set('Authorization', `Bearer ${dsaToken}`)
    expect(res.status).toBe(403)
  })

  it('rejects a DSA token attempting to collect a payment', async () => {
    const res = await request(app)
      .post('/api/officer/loans/not-a-real-id/collect')
      .set('Authorization', `Bearer ${dsaToken}`)
      .send({ amount: 100, mode: 'cash' })
    expect(res.status).toBe(403)
  })

  it('rejects a customer or officer token on DSA-only endpoints', async () => {
    const asCustomer = await request(app).get('/api/dsa/dashboard').set('Authorization', `Bearer ${customerToken}`)
    expect(asCustomer.status).toBe(403)
    const asOfficer = await request(app).get('/api/dsa/dashboard').set('Authorization', `Bearer ${officerToken}`)
    expect(asOfficer.status).toBe(403)
  })
})

describe('DSA dashboard, referral centre, notifications and support', () => {
  it('returns dashboard metrics including commission totals', async () => {
    const res = await request(app).get('/api/dsa/dashboard').set('Authorization', `Bearer ${dsaToken}`)
    expect(res.status).toBe(200)
    expect(res.body.data).toHaveProperty('commissionTotals')
    expect(res.body.data).toHaveProperty('referralCode')
  })

  it('returns a referral code and link', async () => {
    const res = await request(app).get('/api/dsa/referral').set('Authorization', `Bearer ${dsaToken}`)
    expect(res.status).toBe(200)
    expect(res.body.data.referralCode).toMatch(/^DSA-/)
    expect(res.body.data.referralPath).toContain(res.body.data.referralCode)
  })

  it('lists and marks notifications read', async () => {
    const list = await request(app).get('/api/dsa/notifications').set('Authorization', `Bearer ${dsaToken}`)
    expect(list.status).toBe(200)
    if (list.body.data.length > 0) {
      const id = list.body.data[0].id
      const marked = await request(app)
        .patch(`/api/dsa/notifications/${id}/read`)
        .set('Authorization', `Bearer ${dsaToken}`)
      expect(marked.status).toBe(200)
      expect(marked.body.data.read).toBe(true)
    }
  })

  it('creates a support ticket and adds a reply', async () => {
    const create = await request(app)
      .post('/api/dsa/support-tickets')
      .set('Authorization', `Bearer ${dsaToken}`)
      .send({ subject: 'Payout query', category: 'Commissions', priority: 'medium', description: 'When is my payout?' })
    expect(create.status).toBe(201)
    const reply = await request(app)
      .post(`/api/dsa/support-tickets/${create.body.data.id}/messages`)
      .set('Authorization', `Bearer ${dsaToken}`)
      .send({ text: 'Following up on this.' })
    expect(reply.status).toBe(200)
    expect(reply.body.data.messages.length).toBeGreaterThanOrEqual(2)
  })

  it('updates own profile fields', async () => {
    const res = await request(app)
      .patch('/api/dsa/profile')
      .set('Authorization', `Bearer ${dsaToken}`)
      .send({ city: 'Kanpur' })
    expect(res.status).toBe(200)
    expect(res.body.data.city).toBe('Kanpur')
  })
})
