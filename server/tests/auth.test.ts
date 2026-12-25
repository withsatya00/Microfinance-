import { describe, expect, it } from 'vitest'
import request from 'supertest'
import { createApp } from '../src/app.js'

const app = createApp()

describe('POST /api/auth/demo-login', () => {
  it.each(['customer', 'officer', 'admin'] as const)(
    'logs in the seeded demo user for role "%s"',
    async (role) => {
      const res = await request(app).post('/api/auth/demo-login').send({ role })
      expect(res.status).toBe(200)
      expect(res.body.data.role).toBe(role)
      expect(res.body.data.demo).toBe(true)
      expect(res.body.data.token).toMatch(/^demo\./)
    },
  )

  it('rejects an invalid role', async () => {
    const res = await request(app).post('/api/auth/demo-login').send({ role: 'superadmin' })
    expect(res.status).toBe(400)
    expect(res.body.error.fields).toHaveProperty('role')
  })
})

describe('GET /api/auth/me', () => {
  it('returns 401 without a token', async () => {
    const res = await request(app).get('/api/auth/me')
    expect(res.status).toBe(401)
  })

  it('returns the current demo session with a valid token', async () => {
    const login = await request(app).post('/api/auth/demo-login').send({ role: 'customer' })
    const token = login.body.data.token

    const res = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${token}`)
    expect(res.status).toBe(200)
    expect(res.body.data.role).toBe('customer')
  })
})
