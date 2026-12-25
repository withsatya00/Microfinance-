import { describe, expect, it } from 'vitest'
import request from 'supertest'
import { createApp } from '../src/app.js'

const app = createApp()

describe('POST /api/calculators/emi', () => {
  it('calculates EMI for a valid payload', async () => {
    const res = await request(app)
      .post('/api/calculators/emi')
      .send({ principal: 500000, annualRatePercent: 18, tenureMonths: 24 })
    expect(res.status).toBe(200)
    expect(res.body.data.emi).toBeGreaterThan(0)
  })

  it('rejects a negative principal with a validation error', async () => {
    const res = await request(app)
      .post('/api/calculators/emi')
      .send({ principal: -1000, annualRatePercent: 18, tenureMonths: 24 })
    expect(res.status).toBe(400)
    expect(res.body.success).toBe(false)
    expect(res.body.error.fields).toHaveProperty('principal')
  })

  it('rejects an empty request body', async () => {
    const res = await request(app).post('/api/calculators/emi').send({})
    expect(res.status).toBe(400)
    expect(res.body.error.code).toBe('BAD_REQUEST')
  })
})

describe('POST /api/calculators/eligibility', () => {
  it('returns an eligibility result for a valid payload', async () => {
    const res = await request(app)
      .post('/api/calculators/eligibility')
      .send({ monthlyIncome: 30000, monthlyObligations: 2000, age: 30, requestedAmount: 100000 })
    expect(res.status).toBe(200)
    expect(res.body.data).toHaveProperty('eligible')
    expect(res.body.data).toHaveProperty('estimatedMaxLoan')
  })

  it('rejects an invalid age', async () => {
    const res = await request(app)
      .post('/api/calculators/eligibility')
      .send({ monthlyIncome: 30000, monthlyObligations: 2000, age: 15, requestedAmount: 100000 })
    expect(res.status).toBe(400)
    expect(res.body.error.fields).toHaveProperty('age')
  })
})
