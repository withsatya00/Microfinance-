import { describe, expect, it } from 'vitest'
import request from 'supertest'
import { createApp } from '../src/app.js'

const app = createApp()

describe('Global error handling', () => {
  it('returns a consistent 404 envelope for unknown API routes', async () => {
    const res = await request(app).get('/api/this-route-does-not-exist')
    expect(res.status).toBe(404)
    expect(res.body.success).toBe(false)
    expect(res.body.error.code).toBe('ROUTE_NOT_FOUND')
  })

  it('never exposes a stack trace in error responses', async () => {
    const res = await request(app).get('/api/this-route-does-not-exist')
    expect(res.body.error.stack).toBeUndefined()
    expect(JSON.stringify(res.body)).not.toContain('at Object.')
  })
})
