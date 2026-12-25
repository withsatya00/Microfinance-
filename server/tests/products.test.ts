import { describe, expect, it } from 'vitest'
import request from 'supertest'
import { createApp } from '../src/app.js'

const app = createApp()

describe('Products API', () => {
  it('lists at least the 5 seeded loan products', async () => {
    // >= rather than === : Phase 12.2 added admin product management, so
    // the catalog is no longer a fixed-size set once other test files in
    // the same run create additional products via that endpoint.
    const res = await request(app).get('/api/products')
    expect(res.status).toBe(200)
    expect(res.body.success).toBe(true)
    expect(res.body.data.length).toBeGreaterThanOrEqual(5)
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
