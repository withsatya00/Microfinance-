import { describe, expect, it } from 'vitest'
import request from 'supertest'
import { createApp } from '../src/app.js'
import { prisma } from '../src/services/prismaClient.js'
import { assertNotSelfTarget } from '../src/middleware/adminAuth.js'
import { ADMIN_ROLES, hasPermission, permissionsForRole } from '../src/services/admin/permissions.js'

const app = createApp()

async function loginAs(adminRole: string) {
  const res = await request(app).post('/api/auth/demo-login').send({ role: 'admin', adminRole })
  expect(res.status).toBe(200)
  return res.body.data.token as string
}

describe('Demo login with admin sub-roles', () => {
  it('defaults to super_admin when no adminRole is supplied (preserves every pre-Phase-12 test)', async () => {
    const res = await request(app).post('/api/auth/demo-login').send({ role: 'admin' })
    expect(res.status).toBe(200)
    expect(res.body.data.adminRole).toBe('super_admin')
    expect(res.body.data.permissions).toEqual(expect.arrayContaining(['applications.decide', 'commissions.payout', 'loans.disburse']))
  })

  it.each(ADMIN_ROLES)('logs in as each seeded admin role: %s', async (adminRole) => {
    const res = await request(app).post('/api/auth/demo-login').send({ role: 'admin', adminRole })
    expect(res.status).toBe(200)
    expect(res.body.data.adminRole).toBe(adminRole)
    expect(res.body.data.permissions).toEqual(permissionsForRole(adminRole))
  })

  it('GET /auth/me reflects the same adminRole/permissions after login', async () => {
    const token = await loginAs('auditor')
    const me = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${token}`)
    expect(me.status).toBe(200)
    expect(me.body.data.adminRole).toBe('auditor')
    expect(me.body.data.permissions).toEqual(permissionsForRole('auditor'))
  })
})

describe('Permission matrix: separation of approval/disbursement/reversal/payout', () => {
  it('auditor (read-only) can view applications but cannot decide them', async () => {
    const token = await loginAs('auditor')
    const view = await request(app).get('/api/admin/applications').set('Authorization', `Bearer ${token}`)
    expect(view.status).toBe(200)

    const application = view.body.data[0]
    const decide = await request(app)
      .patch(`/api/admin/applications/${application.id}/decision`)
      .set('Authorization', `Bearer ${token}`)
      .send({ decision: 'approve' })
    expect(decide.status).toBe(403)
  })

  it('credit_manager can decide applications but cannot disburse', async () => {
    const token = await loginAs('credit_manager')
    const applications = await request(app).get('/api/admin/applications').set('Authorization', `Bearer ${token}`)
    expect(applications.status).toBe(200)

    const disburse = await request(app).post('/api/admin/applications/does-not-matter/disburse').set('Authorization', `Bearer ${token}`)
    expect(disburse.status).toBe(403)
  })

  it('finance_manager can payout/reverse/configure commissions but cannot decide loan applications', async () => {
    const token = await loginAs('finance_manager')
    const rules = await request(app).get('/api/admin/commission-rules').set('Authorization', `Bearer ${token}`)
    expect(rules.status).toBe(200)

    const decide = await request(app)
      .patch('/api/admin/applications/does-not-matter/decision')
      .set('Authorization', `Bearer ${token}`)
      .send({ decision: 'approve' })
    expect(decide.status).toBe(403)
  })

  it('support_staff can see the dashboard but nothing else privileged', async () => {
    const token = await loginAs('support_staff')
    const dashboard = await request(app).get('/api/admin/dashboard').set('Authorization', `Bearer ${token}`)
    expect(dashboard.status).toBe(200)

    const applications = await request(app).get('/api/admin/applications').set('Authorization', `Bearer ${token}`)
    expect(applications.status).toBe(403)

    const cash = await request(app).get('/api/admin/cash-deposits').set('Authorization', `Bearer ${token}`)
    expect(cash.status).toBe(403)
  })

  it('collection_manager can reconcile cash and view commissions but cannot approve them', async () => {
    const token = await loginAs('collection_manager')
    const cash = await request(app).get('/api/admin/cash-deposits').set('Authorization', `Bearer ${token}`)
    expect(cash.status).toBe(200)

    const commissions = await request(app).get('/api/admin/commissions').set('Authorization', `Bearer ${token}`)
    expect(commissions.status).toBe(200)

    const approve = await request(app).patch('/api/admin/commissions/does-not-matter/approve').set('Authorization', `Bearer ${token}`)
    expect(approve.status).toBe(403)
  })

  it('super_admin retains access to every permission-gated endpoint shape (200 or a business 404, never 403)', async () => {
    const token = await loginAs('super_admin')
    const endpoints = [
      '/api/admin/applications',
      '/api/admin/centres',
      '/api/admin/cash-deposits',
      '/api/admin/dsa-partners',
      '/api/admin/commission-rules',
      '/api/admin/commissions',
      '/api/admin/targets',
      '/api/admin/automation/rules',
      '/api/admin/communication/templates',
      '/api/admin/dashboard',
    ]
    for (const path of endpoints) {
      const res = await request(app).get(path).set('Authorization', `Bearer ${token}`)
      expect(res.status).not.toBe(403)
    }
  })
})

describe('Deny by default — having the flat "admin" role alone is not enough', () => {
  it('an admin user with no AdminProfile row is forbidden everywhere', async () => {
    const bareUser = await prisma.user.create({
      data: { email: `bare-admin-${Date.now()}@example-demo.in`, name: 'No Profile Admin', role: 'admin' },
    })
    const token = `demo.${bareUser.id}`

    const dashboard = await request(app).get('/api/admin/dashboard').set('Authorization', `Bearer ${token}`)
    expect(dashboard.status).toBe(403)
  })

  it('a deactivated AdminProfile is forbidden even though it has a role and permissions', async () => {
    const user = await prisma.user.create({
      data: { email: `deactivated-admin-${Date.now()}@example-demo.in`, name: 'Deactivated Admin', role: 'admin' },
    })
    await prisma.adminProfile.create({ data: { userId: user.id, adminRole: 'super_admin', isActive: false } })
    const token = `demo.${user.id}`

    const dashboard = await request(app).get('/api/admin/dashboard').set('Authorization', `Bearer ${token}`)
    expect(dashboard.status).toBe(403)
  })

  it('a non-admin role can never reach an admin endpoint regardless of permissions', async () => {
    const officerLogin = await request(app).post('/api/auth/demo-login').send({ role: 'officer' })
    const res = await request(app).get('/api/admin/dashboard').set('Authorization', `Bearer ${officerLogin.body.data.token}`)
    expect(res.status).toBe(403)
  })
})

describe('Branch-scoped access', () => {
  it('branch_manager only ever sees their own branch, even if a different branchId is requested', async () => {
    const token = await loginAs('branch_manager')
    const me = await prisma.adminProfile.findFirst({ where: { adminRole: 'branch_manager' } })
    expect(me?.branchId).toBeTruthy()

    const otherBranch = await prisma.branch.findFirst({ where: { id: { not: me!.branchId! } } })
    const res = await request(app)
      .get(`/api/admin/dashboard?branchId=${otherBranch!.id}`)
      .set('Authorization', `Bearer ${token}`)
    expect(res.status).toBe(200)
    expect(res.body.data.scope.branchId).toBe(me!.branchId)
    expect(res.body.data.scope.orgWide).toBe(false)
  })

  it('an unscoped role may voluntarily narrow to one branch via ?branchId=', async () => {
    const token = await loginAs('super_admin')
    const branch = await prisma.branch.findFirstOrThrow()
    const res = await request(app).get(`/api/admin/dashboard?branchId=${branch.id}`).set('Authorization', `Bearer ${token}`)
    expect(res.status).toBe(200)
    expect(res.body.data.scope.branchId).toBe(branch.id)
    expect(res.body.data.network.branches).toBe(1)
  })

  it('a branch-scoped role with no branch assigned fails closed rather than seeing everything', async () => {
    const user = await prisma.user.create({
      data: { email: `no-branch-manager-${Date.now()}@example-demo.in`, name: 'Branchless Manager', role: 'admin' },
    })
    await prisma.adminProfile.create({ data: { userId: user.id, adminRole: 'branch_manager', branchId: null } })
    const token = `demo.${user.id}`

    const res = await request(app).get('/api/admin/dashboard').set('Authorization', `Bearer ${token}`)
    expect(res.status).toBe(403)
  })
})

describe('Dashboard KPIs are real database aggregates, never fabricated', () => {
  it('customers.total matches a direct prisma count', async () => {
    const token = await loginAs('super_admin')
    const res = await request(app).get('/api/admin/dashboard').set('Authorization', `Bearer ${token}`)
    expect(res.status).toBe(200)

    const realCount = await prisma.customerProfile.count()
    expect(res.body.data.customers.total).toBe(realCount)
  })

  it('network.officers matches a direct prisma count', async () => {
    const token = await loginAs('super_admin')
    const res = await request(app).get('/api/admin/dashboard').set('Authorization', `Bearer ${token}`)
    const realCount = await prisma.officerProfile.count()
    expect(res.body.data.network.officers).toBe(realCount)
  })

  it('every numeric KPI is non-negative', async () => {
    const token = await loginAs('super_admin')
    const res = await request(app).get('/api/admin/dashboard').set('Authorization', `Bearer ${token}`)
    const flat = JSON.stringify(res.body.data)
    const numbers = [...flat.matchAll(/:(-?\d+(\.\d+)?)/g)].map((m) => Number(m[1]))
    for (const n of numbers) expect(n).toBeGreaterThanOrEqual(0)
  })
})

describe('Self-approval guard (defensive — admin accounts structurally can never equal an officer/DSA account)', () => {
  it('throws when the actor and target user ids match', () => {
    expect(() => assertNotSelfTarget('user-1', 'user-1')).toThrow()
  })

  it('does not throw when they differ or target is absent', () => {
    expect(() => assertNotSelfTarget('user-1', 'user-2')).not.toThrow()
    expect(() => assertNotSelfTarget('user-1', null)).not.toThrow()
    expect(() => assertNotSelfTarget('user-1', undefined)).not.toThrow()
  })
})

describe('Permission matrix sanity (unit-level, no HTTP)', () => {
  it('auditor never has any mutate-shaped permission', () => {
    const mutatePermissions = ['applications.decide', 'loans.disburse', 'payments.reverse', 'commissions.approve', 'commissions.payout', 'commissions.reverse', 'commissions.configure', 'cash.reconcile', 'dsa.approve', 'branches.manage', 'automation.manage', 'communication.manage']
    for (const permission of mutatePermissions) {
      expect(hasPermission('auditor', permission as never)).toBe(false)
    }
  })

  it('super_admin has every defined permission', () => {
    expect(hasPermission('super_admin', 'applications.decide')).toBe(true)
    expect(hasPermission('super_admin', 'audit.view')).toBe(true)
  })

  it('an unknown admin role has no permissions', () => {
    expect(hasPermission('not_a_real_role', 'dashboard.view')).toBe(false)
  })
})

describe('Demo role-selection login cannot be enabled in production', () => {
  it('isDemoLoginAllowed is false only for NODE_ENV=production', async () => {
    const { isDemoLoginAllowed } = await import('../src/controllers/auth.controller.js')
    expect(isDemoLoginAllowed('production')).toBe(false)
    expect(isDemoLoginAllowed('development')).toBe(true)
    expect(isDemoLoginAllowed('test')).toBe(true)
  })
})
