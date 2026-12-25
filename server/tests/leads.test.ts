import { describe, expect, it } from 'vitest'
import request from 'supertest'
import { createApp } from '../src/app.js'

const app = createApp()

describe('POST /api/lead-applications', () => {
  it('creates a lead application for a valid payload', async () => {
    const res = await request(app).post('/api/lead-applications').send({
      name: 'Test Lead',
      mobile: '9876543210',
      productSlug: 'personal-loan',
      requestedAmount: 50000,
      city: 'Lucknow',
    })
    expect(res.status).toBe(201)
    expect(res.body.success).toBe(true)
    expect(res.body.data.referenceCode).toMatch(/^TVX-/)
  })

  it('rejects an invalid mobile number', async () => {
    const res = await request(app).post('/api/lead-applications').send({
      name: 'Test Lead',
      mobile: '12345',
      productSlug: 'personal-loan',
      requestedAmount: 50000,
      city: 'Lucknow',
    })
    expect(res.status).toBe(400)
    expect(res.body.error.fields).toHaveProperty('mobile')
  })
})
