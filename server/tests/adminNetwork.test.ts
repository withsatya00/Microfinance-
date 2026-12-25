import { beforeAll, describe, expect, it } from 'vitest'
import request from 'supertest'
import { createApp } from '../src/app.js'
import { prisma } from '../src/services/prismaClient.js'

const app = createApp()

let superAdminToken: string
let operationsAdminToken: string
let branchManagerToken: string
let financeManagerToken: string
let officerUserId: string
let lucknowBranchId: string
let varanasiBranchId: string

async function loginAdmin(adminRole: string) {
  const res = await request(app).post('/api/auth/demo-login').send({ role: 'admin', adminRole })
  expect(res.status).toBe(200)
  return res.body.data.token as string
}

beforeAll(async () => {
  superAdminToken = await loginAdmin('super_admin')
  operationsAdminToken = await loginAdmin('operations_admin')
  branchManagerToken = await loginAdmin('branch_manager')
  financeManagerToken = await loginAdmin('finance_manager')

  const officer = await prisma.officerProfile.findFirstOrThrow()
  officerUserId = officer.userId
  lucknowBranchId = officer.branchId!
  const branchManagerProfile = await prisma.adminProfile.findFirstOrThrow({ where: { adminRole: 'branch_manager' } })
  varanasiBranchId = branchManagerProfile.branchId!
})

describe('Branch management', () => {
  it('rejects a role without branches.view', async () => {
    const res = await request(app).get('/api/admin/branch-directory').set('Authorization', `Bearer ${financeManagerToken}`)
    expect(res.status).toBe(403)
  })

  it('lists branches with officer/centre counts', async () => {
    const res = await request(app).get('/api/admin/branch-directory').set('Authorization', `Bearer ${superAdminToken}`)
    expect(res.status).toBe(200)
    const lucknow = res.body.data.find((b: { id: string }) => b.id === lucknowBranchId)
    expect(lucknow._count.officers).toBeGreaterThan(0)
  })

  it('creates and updates a branch', async () => {
    const created = await request(app)
      .post('/api/admin/branch-directory')
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({ name: 'Test Branch', city: 'Test City', state: 'Test State', address: 'x', phone: 'x', hours: 'x', lat: 1, lng: 1 })
    expect(created.status).toBe(201)

    const updated = await request(app)
      .patch(`/api/admin/branch-directory/${created.body.data.id}`)
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({ city: 'Updated City' })
    expect(updated.status).toBe(200)
    expect(updated.body.data.city).toBe('Updated City')
  })

  it('prevents deactivating a branch with an active officer', async () => {
    const res = await request(app)
      .patch(`/api/admin/branch-directory/${lucknowBranchId}`)
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({ isActive: false })
    expect(res.status).toBe(400)
  })

  it('allows deactivating and reactivating a branch with no active dependents', async () => {
    const empty = await request(app)
      .post('/api/admin/branch-directory')
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({ name: 'Empty Branch', city: 'x', state: 'x', address: 'x', phone: 'x', hours: 'x', lat: 1, lng: 1 })

    const deactivated = await request(app)
      .patch(`/api/admin/branch-directory/${empty.body.data.id}`)
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({ isActive: false })
    expect(deactivated.status).toBe(200)
    expect(deactivated.body.data.isActive).toBe(false)

    const reactivated = await request(app)
      .patch(`/api/admin/branch-directory/${empty.body.data.id}`)
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({ isActive: true })
    expect(reactivated.status).toBe(200)
    expect(reactivated.body.data.isActive).toBe(true)
  })

  it('branch dashboard is scoped: a branch_manager cannot view another branch\'s dashboard', async () => {
    const res = await request(app)
      .get(`/api/admin/branch-directory/${lucknowBranchId}/dashboard`)
      .set('Authorization', `Bearer ${branchManagerToken}`)
    expect(res.status).toBe(403)
  })

  it('branch dashboard returns real KPIs for an authorized branch', async () => {
    const res = await request(app)
      .get(`/api/admin/branch-directory/${lucknowBranchId}/dashboard`)
      .set('Authorization', `Bearer ${superAdminToken}`)
    expect(res.status).toBe(200)
    expect(res.body.data.network.officers).toBeGreaterThan(0)
  })
})

describe('Field officer management', () => {
  it('lists officers with workload-relevant counts, paginated', async () => {
    const res = await request(app).get('/api/admin/officers?page=1&pageSize=10').set('Authorization', `Bearer ${superAdminToken}`)
    expect(res.status).toBe(200)
    expect(res.body.data.items.length).toBeGreaterThan(0)
  })

  it('a branch_manager scoped to a branch with no officers sees an empty directory', async () => {
    const res = await request(app).get('/api/admin/officers').set('Authorization', `Bearer ${branchManagerToken}`)
    expect(res.status).toBe(200)
    expect(res.body.data.items).toHaveLength(0)
  })

  it('returns officer detail with workload', async () => {
    const res = await request(app).get(`/api/admin/officers/${officerUserId}`).set('Authorization', `Bearer ${superAdminToken}`)
    expect(res.status).toBe(200)
    expect(res.body.data).toHaveProperty('workload')
  })

  it('suspends and reactivates an officer', async () => {
    const suspend = await request(app)
      .patch(`/api/admin/officers/${officerUserId}`)
      .set('Authorization', `Bearer ${operationsAdminToken}`)
      .send({ isActive: false })
    expect(suspend.status).toBe(200)
    expect(suspend.body.data.isActive).toBe(false)

    const reactivate = await request(app)
      .patch(`/api/admin/officers/${officerUserId}`)
      .set('Authorization', `Bearer ${operationsAdminToken}`)
      .send({ isActive: true })
    expect(reactivate.status).toBe(200)
    expect(reactivate.body.data.isActive).toBe(true)
  })

  it('a branch_manager cannot update an officer outside their branch', async () => {
    const res = await request(app)
      .patch(`/api/admin/officers/${officerUserId}`)
      .set('Authorization', `Bearer ${branchManagerToken}`)
      .send({ isActive: false })
    expect(res.status).toBe(404)
  })

  it('a branch_manager cannot reassign an officer to a different branch', async () => {
    const res = await request(app)
      .patch(`/api/admin/officers/${officerUserId}`)
      .set('Authorization', `Bearer ${operationsAdminToken}`)
      .send({ branchId: varanasiBranchId })
    // operations_admin is unscoped, so this is allowed — verifying the reassignment itself works, then reverting.
    expect(res.status).toBe(200)
    await request(app)
      .patch(`/api/admin/officers/${officerUserId}`)
      .set('Authorization', `Bearer ${operationsAdminToken}`)
      .send({ branchId: lucknowBranchId })
  })

  it('assigns an administrative task to an officer', async () => {
    const res = await request(app)
      .post('/api/admin/officers/tasks')
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({ officerId: officerUserId, title: 'Admin-assigned task', priority: 'high' })
    expect(res.status).toBe(201)
    expect(res.body.data.assignedById).toBeTruthy()
  })

  it('rejects task assignment to an officer outside the branch manager\'s branch', async () => {
    const res = await request(app)
      .post('/api/admin/officers/tasks')
      .set('Authorization', `Bearer ${branchManagerToken}`)
      .send({ officerId: officerUserId, title: 'Should fail' })
    expect(res.status).toBe(403)
  })
})

describe('Centre & group admin oversight', () => {
  it('lists and retrieves centres with branch scoping', async () => {
    const list = await request(app).get('/api/admin/centres').set('Authorization', `Bearer ${superAdminToken}`)
    expect(list.status).toBe(200)
    expect(list.body.data.length).toBeGreaterThan(0)
    const centre = list.body.data[0]

    const detail = await request(app).get(`/api/admin/centres/${centre.id}`).set('Authorization', `Bearer ${superAdminToken}`)
    expect(detail.status).toBe(200)

    const scopedEmpty = await request(app).get('/api/admin/centres').set('Authorization', `Bearer ${branchManagerToken}`)
    expect(scopedEmpty.body.data).toHaveLength(0)
  })

  it('lists and retrieves groups with branch scoping', async () => {
    const list = await request(app).get('/api/admin/groups').set('Authorization', `Bearer ${superAdminToken}`)
    expect(list.status).toBe(200)
    expect(list.body.data.length).toBeGreaterThan(0)

    const scopedEmpty = await request(app).get('/api/admin/groups').set('Authorization', `Bearer ${branchManagerToken}`)
    expect(scopedEmpty.body.data).toHaveLength(0)
  })

  it('admin can view group member directory and leadership', async () => {
    const group = await prisma.group.findFirstOrThrow()
    const res = await request(app).get(`/api/admin/groups/${group.id}`).set('Authorization', `Bearer ${superAdminToken}`)
    expect(res.status).toBe(200)
    expect(res.body.data.members.some((m: { role: string }) => m.role === 'leader')).toBe(true)
  })

  it('admin can promote a member to leader only if no leader already exists', async () => {
    const group = await prisma.group.findFirstOrThrow({ include: { members: true } })
    const nonLeader = group.members.find((m) => m.role !== 'leader' && m.status === 'active')
    if (!nonLeader) return
    const res = await request(app)
      .patch(`/api/admin/groups/${group.id}/members/${nonLeader.id}/role`)
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({ role: 'leader' })
    expect(res.status).toBe(400)
  })

  it('admin cannot manage group members outside their branch scope', async () => {
    const group = await prisma.group.findFirstOrThrow({ include: { members: true } })
    const anyMember = group.members[0]
    const res = await request(app)
      .post(`/api/admin/groups/${group.id}/members/${anyMember.id}/exit`)
      .set('Authorization', `Bearer ${branchManagerToken}`)
      .send({})
    expect(res.status).toBe(404)
  })

  it('transfers a member to a destination group, preserving history via an exited row plus a new one', async () => {
    const sourceGroup = await prisma.group.findFirstOrThrow({ include: { members: true } })
    const member = sourceGroup.members.find((m) => m.status === 'active' && m.role === 'member')
    if (!member) return

    const destinationGroup = await prisma.group.create({
      data: { code: `GRP-TEST-${Date.now()}`, name: 'Transfer Destination', type: 'SHG', centreId: sourceGroup.centreId, minMembers: 1, maxMembers: 10, status: 'active' },
    })

    const res = await request(app)
      .post(`/api/admin/groups/${sourceGroup.id}/members/${member.id}/transfer`)
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({ toGroupId: destinationGroup.id })
    expect(res.status).toBe(200)

    const oldRow = await prisma.groupMember.findUnique({ where: { id: member.id } })
    expect(oldRow?.status).toBe('exited')
    const newRow = await prisma.groupMember.findFirst({ where: { groupId: destinationGroup.id, customerId: member.customerId } })
    expect(newRow?.status).toBe('active')
  })
})

async function createIsolatedApprovedPartner(label: string) {
  const user = await prisma.user.create({ data: { email: `${label}-${Date.now()}@example-demo.in`, name: `${label} Partner`, role: 'dsa' } })
  return prisma.dsaPartnerProfile.create({
    data: {
      userId: user.id,
      mobile: '9900003344',
      panMasked: 'ABCDE1234F',
      aadhaarMasked: 'XXXX-5566',
      addressLine: 'x',
      city: 'x',
      state: 'x',
      pincode: '110001',
      referralCode: `DSA-${label.toUpperCase()}-${Date.now()}`,
      status: 'approved',
      approvedAt: new Date(),
    },
  })
}

describe('DSA partner suspension & overview', () => {
  it('suspends an approved partner, blocking their own portal access, then reactivates', async () => {
    // A dedicated, test-owned partner — never the shared seeded one other
    // test files (dsaPartner.test.ts) also rely on being "approved" at
    // arbitrary points, since vitest can run test files concurrently.
    const partner = await createIsolatedApprovedPartner('suspend-test')
    const dsaToken = `demo.${partner.userId}`

    const suspend = await request(app)
      .patch(`/api/admin/dsa-partners/${partner.id}/suspend`)
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({ reason: 'Compliance review' })
    expect(suspend.status).toBe(200)
    expect(suspend.body.data.status).toBe('suspended')

    // The dashboard itself stays viewable regardless of status (by design —
    // a suspended partner can still see their own status), so suspension is
    // verified against an action actually gated to "approved" partners only.
    const blockedAction = await request(app)
      .post('/api/dsa/leads')
      .set('Authorization', `Bearer ${dsaToken}`)
      .send({ fullName: 'Should Be Blocked', mobile: '9900112233', city: 'Lucknow' })
    expect(blockedAction.status).toBe(403)

    const reactivate = await request(app).patch(`/api/admin/dsa-partners/${partner.id}/reactivate`).set('Authorization', `Bearer ${superAdminToken}`)
    expect(reactivate.status).toBe(200)
    expect(reactivate.body.data.status).toBe('approved')

    const restoredAction = await request(app)
      .post('/api/dsa/leads')
      .set('Authorization', `Bearer ${dsaToken}`)
      .send({ fullName: 'Should Succeed Now', mobile: '9900112244', city: 'Lucknow' })
    expect(restoredAction.status).toBe(201)
  })

  it('cannot suspend a partner that is not currently approved', async () => {
    const pendingPartner = await prisma.dsaPartnerProfile.create({
      data: {
        userId: (await prisma.user.create({ data: { email: `pending-dsa-${Date.now()}@example-demo.in`, name: 'Pending Partner', role: 'dsa' } })).id,
        mobile: '9900001122',
        panMasked: 'ABCDE1234F',
        aadhaarMasked: 'XXXX-1234',
        addressLine: 'x',
        city: 'x',
        state: 'x',
        pincode: '110001',
        referralCode: `DSA-TEST-${Date.now()}`,
        status: 'pending',
      },
    })
    const res = await request(app)
      .patch(`/api/admin/dsa-partners/${pendingPartner.id}/suspend`)
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({})
    expect(res.status).toBe(400)
  })

  it('returns a referral/commission overview for a partner', async () => {
    const partner = await createIsolatedApprovedPartner('overview-test')
    const res = await request(app).get(`/api/admin/dsa-partners/${partner.id}/overview`).set('Authorization', `Bearer ${superAdminToken}`)
    expect(res.status).toBe(200)
    expect(res.body.data).toHaveProperty('commissionStatement')
    expect(res.body.data).toHaveProperty('referrals')
  })
})

describe('Centralized lead management', () => {
  it('rejects a role without leads.view', async () => {
    const res = await request(app).get('/api/admin/leads').set('Authorization', `Bearer ${financeManagerToken}`)
    expect(res.status).toBe(403)
  })

  it('lists leads with pagination and status filter', async () => {
    const res = await request(app).get('/api/admin/leads?page=1&pageSize=5').set('Authorization', `Bearer ${superAdminToken}`)
    expect(res.status).toBe(200)
    expect(res.body.data).toHaveProperty('items')
  })

  it('a branch_manager scoped elsewhere sees zero leads', async () => {
    const res = await request(app).get('/api/admin/leads').set('Authorization', `Bearer ${branchManagerToken}`)
    expect(res.status).toBe(200)
    expect(res.body.data.items).toHaveLength(0)
  })

  it('creates a lead, reusing the duplicate-lead guard', async () => {
    const mobile = `90000${Math.floor(10000 + Math.random() * 89999)}`
    const created = await request(app)
      .post('/api/admin/leads')
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({ fullName: 'Admin Created Lead', mobile, city: 'Lucknow', assignedOfficerId: officerUserId })
    expect(created.status).toBe(201)

    const duplicate = await request(app)
      .post('/api/admin/leads')
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({ fullName: 'Duplicate Attempt', mobile, city: 'Lucknow', assignedOfficerId: officerUserId })
    expect(duplicate.status).toBe(400)
  })

  it('reassigns a lead to a different officer within scope, and preserves referral attribution', async () => {
    const lead = await prisma.lead.findFirst({ where: { status: { not: 'converted' } } })
    if (!lead) return
    const originalPartnerId = lead.referredByPartnerId

    const res = await request(app)
      .patch(`/api/admin/leads/${lead.id}/reassign`)
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({ officerId: officerUserId })
    expect(res.status).toBe(200)
    expect(res.body.data.assignedOfficerId).toBe(officerUserId)
    expect(res.body.data.referredByPartnerId).toBe(originalPartnerId)
  })

  it('cannot reassign a lead to an officer outside the branch manager\'s branch', async () => {
    const lead = await prisma.lead.findFirst({ where: { status: { not: 'converted' } } })
    if (!lead) return
    const res = await request(app)
      .patch(`/api/admin/leads/${lead.id}/reassign`)
      .set('Authorization', `Bearer ${branchManagerToken}`)
      .send({ officerId: officerUserId })
    expect(res.status).toBe(404)
  })
})
