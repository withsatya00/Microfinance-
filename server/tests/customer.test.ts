import { beforeAll, describe, expect, it } from 'vitest'
import request from 'supertest'
import { createApp } from '../src/app.js'

const app = createApp()

let customerToken: string
let officerToken: string

beforeAll(async () => {
  const customerLogin = await request(app).post('/api/auth/demo-login').send({ role: 'customer' })
  customerToken = customerLogin.body.data.token

  const officerLogin = await request(app).post('/api/auth/demo-login').send({ role: 'officer' })
  officerToken = officerLogin.body.data.token
})

describe('Customer dashboard', () => {
  it('rejects access without a demo session', async () => {
    const res = await request(app).get('/api/customer/dashboard')
    expect(res.status).toBe(401)
  })

  it('rejects access from a non-customer role', async () => {
    const res = await request(app)
      .get('/api/customer/dashboard')
      .set('Authorization', `Bearer ${officerToken}`)
    expect(res.status).toBe(403)
  })

  it('returns dashboard data for a logged-in customer', async () => {
    const res = await request(app)
      .get('/api/customer/dashboard')
      .set('Authorization', `Bearer ${customerToken}`)
    expect(res.status).toBe(200)
    expect(res.body.data).toHaveProperty('activeLoan')
    expect(res.body.data).toHaveProperty('profile')
  })
})

describe('Customer loans', () => {
  it('lists loans for the logged-in customer', async () => {
    const res = await request(app)
      .get('/api/customer/loans')
      .set('Authorization', `Bearer ${customerToken}`)
    expect(res.status).toBe(200)
    expect(res.body.data.length).toBeGreaterThan(0)
  })

  it('returns 404 for an invalid loan id', async () => {
    const res = await request(app)
      .get('/api/customer/loans/not-a-real-id')
      .set('Authorization', `Bearer ${customerToken}`)
    expect(res.status).toBe(404)
  })
})

describe('Customer loan application', () => {
  it('rejects a loan application with missing required fields', async () => {
    const res = await request(app)
      .post('/api/customer/loan-applications')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({})
    expect(res.status).toBe(400)
    expect(Object.keys(res.body.error.fields).length).toBeGreaterThan(0)
  })

  it('creates a loan application with valid data', async () => {
    const res = await request(app)
      .post('/api/customer/loan-applications')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        productSlug: 'agriculture-loan',
        fullName: 'Anita Sharma',
        mobile: '9876543210',
        requestedAmount: 75000,
        tenureMonths: 12,
        purpose: 'Seed purchase',
      })
    expect(res.status).toBe(201)
    expect(res.body.data.referenceCode).toMatch(/^TVX-APP-/)
  })
})

describe('Customer support tickets', () => {
  it('creates a support ticket with valid data', async () => {
    const res = await request(app)
      .post('/api/customer/support-tickets')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        subject: 'Test ticket',
        category: 'Payments',
        priority: 'high',
        description: 'This is a sufficiently long description for the ticket.',
      })
    expect(res.status).toBe(201)
    expect(res.body.data.ticketCode).toMatch(/^TVX-TCK-/)
  })
})

describe('Customer notifications', () => {
  it('lists notifications and marks one as read', async () => {
    const listRes = await request(app)
      .get('/api/customer/notifications')
      .set('Authorization', `Bearer ${customerToken}`)
    expect(listRes.status).toBe(200)
    expect(listRes.body.data.length).toBeGreaterThan(0)

    const notificationId = listRes.body.data[0].id
    const patchRes = await request(app)
      .patch(`/api/customer/notifications/${notificationId}/read`)
      .set('Authorization', `Bearer ${customerToken}`)
    expect(patchRes.status).toBe(200)
    expect(patchRes.body.data.read).toBe(true)
  })

  it('returns 404 for marking an invalid notification id as read', async () => {
    const res = await request(app)
      .patch('/api/customer/notifications/not-a-real-id/read')
      .set('Authorization', `Bearer ${customerToken}`)
    expect(res.status).toBe(404)
  })

  it('marks all notifications as read', async () => {
    const res = await request(app)
      .patch('/api/customer/notifications/read-all')
      .set('Authorization', `Bearer ${customerToken}`)
    expect(res.status).toBe(200)
    expect(res.body.data).toHaveProperty('updatedCount')

    const listRes = await request(app)
      .get('/api/customer/notifications')
      .set('Authorization', `Bearer ${customerToken}`)
    expect(listRes.body.data.every((n: { read: boolean }) => n.read)).toBe(true)
  })
})

describe('Support ticket replies', () => {
  it('adds a reply message to an existing ticket', async () => {
    const listRes = await request(app)
      .get('/api/customer/support-tickets')
      .set('Authorization', `Bearer ${customerToken}`)
    const ticketId = listRes.body.data[0].id

    const res = await request(app)
      .post(`/api/customer/support-tickets/${ticketId}/messages`)
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ text: 'Following up on this issue.' })

    expect(res.status).toBe(200)
    expect(
      res.body.data.messages.some((m: { text: string }) => m.text === 'Following up on this issue.'),
    ).toBe(true)
  })

  it('rejects an empty reply message', async () => {
    const listRes = await request(app)
      .get('/api/customer/support-tickets')
      .set('Authorization', `Bearer ${customerToken}`)
    const ticketId = listRes.body.data[0].id

    const res = await request(app)
      .post(`/api/customer/support-tickets/${ticketId}/messages`)
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ text: '' })
    expect(res.status).toBe(400)
  })

  it('returns 404 for a reply to a non-existent ticket', async () => {
    const res = await request(app)
      .post('/api/customer/support-tickets/not-a-real-id/messages')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ text: 'Hello' })
    expect(res.status).toBe(404)
  })
})
