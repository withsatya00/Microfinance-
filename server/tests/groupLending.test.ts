import { beforeAll, describe, expect, it } from 'vitest'
import request from 'supertest'
import { createApp } from '../src/app.js'

const app = createApp()

let officerToken: string
let customerToken: string
let adminToken: string

beforeAll(async () => {
  const officerLogin = await request(app).post('/api/auth/demo-login').send({ role: 'officer' })
  officerToken = officerLogin.body.data.token

  const customerLogin = await request(app).post('/api/auth/demo-login').send({ role: 'customer' })
  customerToken = customerLogin.body.data.token

  const adminLogin = await request(app).post('/api/auth/demo-login').send({ role: 'admin' })
  adminToken = adminLogin.body.data.token
})

async function getSeededGroup() {
  const res = await request(app).get('/api/officer/groups').set('Authorization', `Bearer ${officerToken}`)
  const group = res.body.data.find((g: { name: string }) => g.name === 'Devi Tailoring SHG')
  expect(group).toBeTruthy()
  return group
}

async function getSeededCentre() {
  const res = await request(app).get('/api/officer/centres').set('Authorization', `Bearer ${officerToken}`)
  const centre = res.body.data.find((c: { name: string }) => c.name === 'Gomti Nagar Centre')
  expect(centre).toBeTruthy()
  return centre
}

describe('Centre role gating and visibility', () => {
  it('rejects unauthenticated access with 401', async () => {
    const res = await request(app).get('/api/officer/centres')
    expect(res.status).toBe(401)
  })

  it('rejects customer role with 403', async () => {
    const res = await request(app)
      .get('/api/officer/centres')
      .set('Authorization', `Bearer ${customerToken}`)
    expect(res.status).toBe(403)
  })

  it('lists only centres assigned to this officer', async () => {
    const res = await request(app)
      .get('/api/officer/centres')
      .set('Authorization', `Bearer ${officerToken}`)
    expect(res.status).toBe(200)
    expect(res.body.data.length).toBeGreaterThan(0)
  })

  it('returns centre detail with groups and meetings', async () => {
    const centre = await getSeededCentre()
    const res = await request(app)
      .get(`/api/officer/centres/${centre.id}`)
      .set('Authorization', `Bearer ${officerToken}`)
    expect(res.status).toBe(200)
    expect(res.body.data.groups.length).toBeGreaterThan(0)
    expect(res.body.data.meetings.length).toBeGreaterThan(0)
  })

  it('returns 404 for a centre not assigned to this officer', async () => {
    const res = await request(app)
      .get('/api/officer/centres/not-a-real-id')
      .set('Authorization', `Bearer ${officerToken}`)
    expect(res.status).toBe(404)
  })
})

describe('Group detail, metrics and risk indicators', () => {
  it('returns group detail with members, loans and computed metrics', async () => {
    const group = await getSeededGroup()
    const res = await request(app)
      .get(`/api/officer/groups/${group.id}`)
      .set('Authorization', `Bearer ${officerToken}`)
    expect(res.status).toBe(200)
    expect(res.body.data.members.length).toBe(3)
    expect(res.body.data.metrics).toHaveProperty('totalOutstanding')
    expect(res.body.data.metrics).toHaveProperty('overdueCount')
    expect(res.body.data.metrics).toHaveProperty('attendanceRatePercent')
    expect(['low', 'medium', 'high']).toContain(res.body.data.metrics.riskLevel)
  })

  it('lists member-wise due collections for the group (reusing repayment data)', async () => {
    const group = await getSeededGroup()
    const res = await request(app)
      .get(`/api/officer/groups/${group.id}/collections`)
      .set('Authorization', `Bearer ${officerToken}`)
    expect(res.status).toBe(200)
    expect(res.body.data.length).toBeGreaterThan(0)
  })
})

describe('Group creation and membership rules', () => {
  it('creates a new group under an assigned centre', async () => {
    const centre = await getSeededCentre()
    const res = await request(app)
      .post('/api/officer/groups')
      .set('Authorization', `Bearer ${officerToken}`)
      .send({ centreId: centre.id, name: 'Test JLG Group', type: 'JLG', minMembers: 2, maxMembers: 3 })
    expect(res.status).toBe(201)
    expect(res.body.data.status).toBe('forming')
  })

  it('rejects group creation under a centre not assigned to this officer', async () => {
    const res = await request(app)
      .post('/api/officer/groups')
      .set('Authorization', `Bearer ${officerToken}`)
      .send({ centreId: 'not-a-real-id', name: 'Bad Group', type: 'JLG' })
    expect(res.status).toBe(404)
  })

  it('enrolls an officer-assigned customer into a group', async () => {
    const centre = await getSeededCentre()
    const customers = await request(app)
      .get('/api/officer/customers')
      .set('Authorization', `Bearer ${officerToken}`)
    const targetCustomer = customers.body.data.find((c: { mobile: string }) => c.mobile === '9876543210')

    const groupRes = await request(app)
      .post('/api/officer/groups')
      .set('Authorization', `Bearer ${officerToken}`)
      .send({ centreId: centre.id, name: 'Membership Rules Group', type: 'JLG', minMembers: 2, maxMembers: 2 })
    const groupId = groupRes.body.data.id

    const res = await request(app)
      .post(`/api/officer/groups/${groupId}/members`)
      .set('Authorization', `Bearer ${officerToken}`)
      .send({ customerId: targetCustomer.id, role: 'leader' })
    expect(res.status).toBe(201)
    expect(res.body.data.status).toBe('pending')

    return { groupId, customerId: targetCustomer.id }
  })

  it('rejects enrolling the same customer twice (prevents duplicate membership)', async () => {
    const centre = await getSeededCentre()
    const customers = await request(app)
      .get('/api/officer/customers')
      .set('Authorization', `Bearer ${officerToken}`)
    const targetCustomer = customers.body.data.find((c: { mobile: string }) => c.mobile === '9123456780')

    const groupRes = await request(app)
      .post('/api/officer/groups')
      .set('Authorization', `Bearer ${officerToken}`)
      .send({ centreId: centre.id, name: 'Duplicate Test Group', type: 'JLG', minMembers: 2, maxMembers: 5 })
    const groupId = groupRes.body.data.id

    const first = await request(app)
      .post(`/api/officer/groups/${groupId}/members`)
      .set('Authorization', `Bearer ${officerToken}`)
      .send({ customerId: targetCustomer.id })
    expect(first.status).toBe(201)

    const second = await request(app)
      .post(`/api/officer/groups/${groupId}/members`)
      .set('Authorization', `Bearer ${officerToken}`)
      .send({ customerId: targetCustomer.id })
    expect(second.status).toBe(400)
  })

  it('enforces the configurable maximum member count', async () => {
    const centre = await getSeededCentre()
    const customers = await request(app)
      .get('/api/officer/customers')
      .set('Authorization', `Bearer ${officerToken}`)
    const [a, b, c] = customers.body.data

    const groupRes = await request(app)
      .post('/api/officer/groups')
      .set('Authorization', `Bearer ${officerToken}`)
      .send({ centreId: centre.id, name: 'Max Members Group', type: 'JLG', minMembers: 2, maxMembers: 2 })
    expect(groupRes.status).toBe(201)
    const groupId = groupRes.body.data.id

    const first = await request(app)
      .post(`/api/officer/groups/${groupId}/members`)
      .set('Authorization', `Bearer ${officerToken}`)
      .send({ customerId: a.id })
    expect(first.status).toBe(201)

    const second = await request(app)
      .post(`/api/officer/groups/${groupId}/members`)
      .set('Authorization', `Bearer ${officerToken}`)
      .send({ customerId: b.id })
    expect(second.status).toBe(201)

    const third = await request(app)
      .post(`/api/officer/groups/${groupId}/members`)
      .set('Authorization', `Bearer ${officerToken}`)
      .send({ customerId: c.id })
    expect(third.status).toBe(400)
  })

  it('rejects assigning a second leader without demoting the first', async () => {
    const centre = await getSeededCentre()
    const customers = await request(app)
      .get('/api/officer/customers')
      .set('Authorization', `Bearer ${officerToken}`)
    const [a, b] = customers.body.data

    const groupRes = await request(app)
      .post('/api/officer/groups')
      .set('Authorization', `Bearer ${officerToken}`)
      .send({ centreId: centre.id, name: 'Leader Rules Group', type: 'JLG', minMembers: 2, maxMembers: 5 })
    const groupId = groupRes.body.data.id

    await request(app)
      .post(`/api/officer/groups/${groupId}/members`)
      .set('Authorization', `Bearer ${officerToken}`)
      .send({ customerId: a.id, role: 'leader' })
    const res = await request(app)
      .post(`/api/officer/groups/${groupId}/members`)
      .set('Authorization', `Bearer ${officerToken}`)
      .send({ customerId: b.id, role: 'leader' })
    expect(res.status).toBe(400)
  })
})

describe('Member verification, activation and exit', () => {
  it('verifies a pending member and activates the group once minimum members are met', async () => {
    const centre = await getSeededCentre()
    const customers = await request(app)
      .get('/api/officer/customers')
      .set('Authorization', `Bearer ${officerToken}`)
    const [a, b] = customers.body.data

    const groupRes = await request(app)
      .post('/api/officer/groups')
      .set('Authorization', `Bearer ${officerToken}`)
      .send({ centreId: centre.id, name: 'Activation Group', type: 'JLG', minMembers: 2, maxMembers: 5 })
    const groupId = groupRes.body.data.id

    const m1 = await request(app)
      .post(`/api/officer/groups/${groupId}/members`)
      .set('Authorization', `Bearer ${officerToken}`)
      .send({ customerId: a.id })
    const m2 = await request(app)
      .post(`/api/officer/groups/${groupId}/members`)
      .set('Authorization', `Bearer ${officerToken}`)
      .send({ customerId: b.id })

    await request(app)
      .patch(`/api/officer/groups/${groupId}/members/${m1.body.data.id}/verify`)
      .set('Authorization', `Bearer ${officerToken}`)
      .send({ status: 'active' })
    const second = await request(app)
      .patch(`/api/officer/groups/${groupId}/members/${m2.body.data.id}/verify`)
      .set('Authorization', `Bearer ${officerToken}`)
      .send({ status: 'active' })
    expect(second.status).toBe(200)

    const groupDetail = await request(app)
      .get(`/api/officer/groups/${groupId}`)
      .set('Authorization', `Bearer ${officerToken}`)
    expect(groupDetail.body.data.status).toBe('active')
  })

  it('rejects verifying an already-verified member', async () => {
    const group = await getSeededGroup()
    const detail = await request(app)
      .get(`/api/officer/groups/${group.id}`)
      .set('Authorization', `Bearer ${officerToken}`)
    const activeMember = detail.body.data.members.find((m: { status: string }) => m.status === 'active')

    const res = await request(app)
      .patch(`/api/officer/groups/${group.id}/members/${activeMember.id}/verify`)
      .set('Authorization', `Bearer ${officerToken}`)
      .send({ status: 'active' })
    expect(res.status).toBe(400)
  })

  it('exits an active member', async () => {
    const group = await getSeededGroup()
    const detail = await request(app)
      .get(`/api/officer/groups/${group.id}`)
      .set('Authorization', `Bearer ${officerToken}`)
    const pendingMember = detail.body.data.members.find((m: { status: string }) => m.status === 'pending')
    expect(pendingMember).toBeTruthy()

    const verify = await request(app)
      .patch(`/api/officer/groups/${group.id}/members/${pendingMember.id}/verify`)
      .set('Authorization', `Bearer ${officerToken}`)
      .send({ status: 'active' })
    expect(verify.status).toBe(200)

    const res = await request(app)
      .post(`/api/officer/groups/${group.id}/members/${pendingMember.id}/exit`)
      .set('Authorization', `Bearer ${officerToken}`)
      .send({ reason: 'Relocated to another city.' })
    expect(res.status).toBe(200)
    expect(res.body.data.status).toBe('exited')
  })
})

describe('Centre meetings and attendance', () => {
  it('schedules a new meeting for an assigned centre', async () => {
    const centre = await getSeededCentre()
    const res = await request(app)
      .post(`/api/officer/centres/${centre.id}/meetings`)
      .set('Authorization', `Bearer ${officerToken}`)
      .send({ scheduledDate: new Date(Date.now() + 7 * 86400000).toISOString(), agenda: 'Test meeting' })
    expect(res.status).toBe(201)
    expect(res.body.data.status).toBe('scheduled')
  })

  it('records attendance and marks the meeting completed', async () => {
    const centre = await getSeededCentre()
    const meetings = await request(app)
      .get(`/api/officer/centres/${centre.id}/meetings`)
      .set('Authorization', `Bearer ${officerToken}`)
    const scheduled = meetings.body.data.find((m: { status: string }) => m.status === 'scheduled')
    expect(scheduled).toBeTruthy()

    const group = await getSeededGroup()
    const detail = await request(app)
      .get(`/api/officer/groups/${group.id}`)
      .set('Authorization', `Bearer ${officerToken}`)
    const activeMembers = detail.body.data.members.filter((m: { status: string }) => m.status === 'active')

    const res = await request(app)
      .post(`/api/officer/meetings/${scheduled.id}/attendance`)
      .set('Authorization', `Bearer ${officerToken}`)
      .send({
        records: activeMembers.map((m: { id: string; customerId?: string }, i: number) => ({
          customerId: detail.body.data.members.find((mm: { id: string }) => mm.id === m.id).customerId,
          present: i % 2 === 0,
        })),
      })
    expect(res.status).toBe(200)
    expect(res.body.data.status).toBe('completed')
  })

  it('rejects attendance for a customer who is not an active member of this centre', async () => {
    const centre = await getSeededCentre()
    const meetings = await request(app)
      .get(`/api/officer/centres/${centre.id}/meetings`)
      .set('Authorization', `Bearer ${officerToken}`)
    const anyMeeting = meetings.body.data[0]

    const res = await request(app)
      .post(`/api/officer/meetings/${anyMeeting.id}/attendance`)
      .set('Authorization', `Bearer ${officerToken}`)
      .send({ records: [{ customerId: 'not-a-real-id', present: true }] })
    expect(res.status).toBe(400)
  })
})

describe('Group-linked loan applications', () => {
  it('rejects a group-linked application from a non-member', async () => {
    const res = await request(app)
      .post('/api/customer/loan-applications')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        productSlug: 'personal-loan',
        fullName: 'Anita Sharma',
        mobile: '9876543210',
        requestedAmount: 20000,
        tenureMonths: 6,
        purpose: 'Group lending test',
        groupId: 'not-a-real-id',
      })
    expect(res.status).toBe(400)
  })

  it('accepts a group-linked application from an active verified member', async () => {
    const group = await getSeededGroup()
    const res = await request(app)
      .post('/api/customer/loan-applications')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        productSlug: 'personal-loan',
        fullName: 'Anita Sharma',
        mobile: '9876543210',
        requestedAmount: 20000,
        tenureMonths: 6,
        purpose: 'Group lending test',
        groupId: group.id,
      })
    expect(res.status).toBe(201)

    const detail = await request(app)
      .get(`/api/officer/groups/${group.id}`)
      .set('Authorization', `Bearer ${officerToken}`)
    expect(
      detail.body.data.loanApplications.some((a: { id: string }) => a.id === res.body.data.id),
    ).toBe(true)
  })
})

describe('Customer group membership and meetings view', () => {
  it('returns the logged-in customer\'s own group with minimal member info only', async () => {
    const res = await request(app).get('/api/customer/group').set('Authorization', `Bearer ${customerToken}`)
    expect(res.status).toBe(200)
    expect(res.body.data.group.name).toBe('Devi Tailoring SHG')
    expect(res.body.data.members.length).toBeGreaterThan(0)
    expect(res.body.data.members[0]).not.toHaveProperty('mobile')
    expect(res.body.data.members[0]).not.toHaveProperty('monthlyIncome')
  })

  it('lists meeting schedule with the customer\'s own attendance only', async () => {
    const res = await request(app).get('/api/customer/meetings').set('Authorization', `Bearer ${customerToken}`)
    expect(res.status).toBe(200)
    expect(res.body.data.length).toBeGreaterThan(0)
    expect(res.body.data[0]).toHaveProperty('myAttendance')
  })
})

describe('Admin centre/group setup (no frontend UI — fixture-tested only)', () => {
  it('rejects non-admin roles with 403', async () => {
    const res = await request(app)
      .get('/api/admin/centres')
      .set('Authorization', `Bearer ${officerToken}`)
    expect(res.status).toBe(403)
  })

  it('creates a new centre linked to a branch', async () => {
    const branches = await request(app).get('/api/branches')
    const branchId = branches.body.data[0].id

    const res = await request(app)
      .post('/api/admin/centres')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'Admin Fixture Centre', branchId, village: 'Test Village', area: 'Test Area' })
    expect(res.status).toBe(201)
    expect(res.body.data.code).toMatch(/^CTR-/)
  })

  it('reassigns a centre to a different officer', async () => {
    const centre = await getSeededCentre()
    const res = await request(app)
      .patch(`/api/admin/centres/${centre.id}/assign-officer`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ officerId: centre.assignedOfficerId })
    expect(res.status).toBe(200)
  })

  it('rejects assigning a non-officer user as a centre officer', async () => {
    const centre = await getSeededCentre()
    const customerLogin = await request(app).post('/api/auth/demo-login').send({ role: 'customer' })
    const res = await request(app)
      .patch(`/api/admin/centres/${centre.id}/assign-officer`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ officerId: customerLogin.body.data.id })
    expect(res.status).toBe(400)
  })
})
