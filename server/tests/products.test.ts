import { describe, expect, it } from 'vitest'
import request from 'supertest'
import { createApp } from '../src/app.js'

const app = createApp()

describe('Products API', () => {
  it('lists all 5 seeded loan products', async () => {
    const res = await request(app).get('/api/products')
    expect(res.status).toBe(200)
    expect(res.body.success).toBe(true)
    expect(res.body.data).toHaveLength(5)
  })

  it('returns a single product by valid slug', async () => {
    const res = await request(app).get('/api/products/gold-loan')
    expect(res.status).toBe(200)
    expect(res.body.data.slug).toBe('gold-loan')
  })

  it('returns a 404 error envelope for an invalid product slug', async () => {
    const res = await request(app).get('/api/products/not-a-real-product')
    expect(res.status).toBe(404)
    expect(res.body.success).toBe(false)
    expect(res.body.error.code).toBe('NOT_FOUND')
  })
})

describe('Branches API', () => {
  it('lists seeded branches', async () => {
    const res = await request(app).get('/api/branches')
    expect(res.status).toBe(200)
    expect(res.body.data.length).toBeGreaterThan(0)
  })
})
