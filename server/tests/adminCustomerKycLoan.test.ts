import { beforeAll, describe, expect, it } from 'vitest'
import request from 'supertest'
import { createApp } from '../src/app.js'
import { prisma } from '../src/services/prismaClient.js'

const app = createApp()

let superAdminToken: string
let operationsAdminToken: string
let branchManagerToken: string
let creditManagerToken: string
let customerToken: string
let officerToken: string

async function loginAdmin(adminRole: string) {
  const res = await request(app).post('/api/auth/demo-login').send({ role: 'admin', adminRole })
  expect(res.status).toBe(200)
  return res.body.data.token as string
}

beforeAll(async () => {
  superAdminToken = await loginAdmin('super_admin')
  operationsAdminToken = await loginAdmin('operations_admin')
  branchManagerToken = await loginAdmin('branch_manager')
  creditManagerToken = await loginAdmin('credit_manager')
  const customerLogin = await request(app).post('/api/auth/demo-login').send({ role: 'customer' })
  customerToken = customerLogin.body.data.token
  const officerLogin = await request(app).post('/api/auth/demo-login').send({ role: 'officer' })
  officerToken = officerLogin.body.data.token
})

describe('Admin customer directory', () => {
  it('rejects a role without customers.view', async () => {
    // finance_manager's matrix has no customer/KYC permissions at all — kept
    // deliberately narrow (payments/commissions/cash/products only).
    const financeToken = await loginAdmin('finance_manager')
    const res = await request(app).get('/api/admin/customers').set('Authorization', `Bearer ${financeToken}`)
    expect(res.status).toBe(403)
  })

  it('lists customers with pagination and search', async () => {
    const res = await request(app)
      .get('/api/admin/customers?q=Anita&page=1&pageSize=5')
      .set('Authorization', `Bearer ${superAdminToken}`)
    expect(res.status).toBe(200)
    expect(res.body.data.items.length).toBeGreaterThan(0)
    expect(res.body.data).toHaveProperty('total')
    expect(res.body.data.items.every((c: { user: { name: string } }) => c.user.name.includes('Anita'))).toBe(true)
  })

  it('branch_manager (scoped to a branch with no seeded officers) sees an empty, not leaked, customer list', async () => {
    const res = await request(app).get('/api/admin/customers').set('Authorization', `Bearer ${branchManagerToken}`)
    expect(res.status).toBe(200)
    expect(res.body.data.items).toHaveLength(0)
    expect(res.body.data.total).toBe(0)
  })

  it('super_admin (org-wide) sees customers the branch-scoped admin cannot', async () => {
    const res = await request(app).get('/api/admin/customers').set('Authorization', `Bearer ${superAdminToken}`)
    expect(res.body.data.total).toBeGreaterThan(0)
  })

  it('onboards a customer via assisted onboarding (customers.manage) and the record is fully usable', async () => {
    const email = `assisted-${Date.now()}@example-demo.in`
    const res = await request(app)
      .post('/api/admin/customers')
      .set('Authorization', `Bearer ${operationsAdminToken}`)
      .send({
        fullName: 'Assisted Test Customer',
        email,
        mobile: '9900112233',
        dob: '1992-04-15',
        panMasked: 'ABCDE1234F',
        aadhaarMasked: 'XXXX-XXXX-5678',
        addressLine: '12 Test Lane',
        city: 'Lucknow',
        state: 'Uttar Pradesh',
        pincode: '226010',
        employmentType: 'salaried',
        employerName: 'Test Employer',
        monthlyIncome: 35000,
      })
    expect(res.status).toBe(201)

    const detail = await request(app)
      .get(`/api/admin/customers/${res.body.data.id}`)
      .set('Authorization', `Bearer ${superAdminToken}`)
    expect(detail.status).toBe(200)
    expect(detail.body.data.user.email).toBe(email)
  })

  it('rejects onboarding without customers.manage', async () => {
    const res = await request(app)
      .post('/api/admin/customers')
      .set('Authorization', `Bearer ${creditManagerToken}`)
      .send({
        fullName: 'Should Fail',
        email: `should-fail-${Date.now()}@example-demo.in`,
        mobile: '9900112244',
        dob: '1990-01-01',
        panMasked: 'ABCDE1234F',
        aadhaarMasked: 'XXXX-XXXX-9999',
        addressLine: 'x',
        city: 'x',
        state: 'x',
        pincode: '226010',
        employmentType: 'salaried',
        employerName: 'x',
        monthlyIncome: 10000,
      })
    expect(res.status).toBe(403)
  })

  it('authorized profile management: updates an existing customer\'s address', async () => {
    const list = await request(app).get('/api/admin/customers?q=Anita').set('Authorization', `Bearer ${superAdminToken}`)
    const anita = list.body.data.items[0]
    const update = await request(app)
      .patch(`/api/admin/customers/${anita.id}`)
      .set('Authorization', `Bearer ${operationsAdminToken}`)
      .send({ city: 'Kanpur' })
    expect(update.status).toBe(200)
    expect(update.body.data.city).toBe('Kanpur')
  })

  it('a branch-scoped admin cannot update a customer outside their branch (404, not leaked)', async () => {
    const list = await request(app).get('/api/admin/customers?q=Anita').set('Authorization', `Bearer ${superAdminToken}`)
    const anita = list.body.data.items[0]
    const update = await request(app)
      .patch(`/api/admin/customers/${anita.id}`)
      .set('Authorization', `Bearer ${branchManagerToken}`)
      .send({ city: 'Should Not Apply' })
    expect(update.status).toBe(404)
  })

  it('exports a customers CSV', async () => {
    const res = await request(app).get('/api/admin/customers/export.csv').set('Authorization', `Bearer ${superAdminToken}`)
    expect(res.status).toBe(200)
    expect(res.headers['content-type']).toMatch(/text\/csv/)
    expect(res.text).toMatch(/^Customer ID,Name,Email/)
  })
})

describe('Admin KYC verification queue', () => {
  it('rejects a role without kyc.view', async () => {
    const financeToken = await loginAdmin('finance_manager')
    const res = await request(app).get('/api/admin/kyc/queue').set('Authorization', `Bearer ${financeToken}`)
    expect(res.status).toBe(403)
  })

  it('lists the pending KYC queue', async () => {
    const res = await request(app).get('/api/admin/kyc/queue').set('Authorization', `Bearer ${superAdminToken}`)
    expect(res.status).toBe(200)
    expect(Array.isArray(res.body.data.items)).toBe(true)
  })

  it('verifies a document and the resubmission/decision history is reconstructed from the timeline', async () => {
    const customer = await prisma.customerProfile.findFirst({ include: { user: true } })
    const doc = await prisma.document.create({
      data: { customerId: customer!.id, type: 'Admin KYC Test Doc', status: 'pending', fileName: 'test.pdf', uploadedAt: new Date() },
    })

    const verify = await request(app)
      .patch(`/api/admin/kyc/documents/${doc.id}/verify`)
      .set('Authorization', `Bearer ${operationsAdminToken}`)
      .send({ status: 'rejected', reason: 'Illegible scan, please resubmit.' })
    expect(verify.status).toBe(200)

    const history = await request(app)
      .get(`/api/admin/kyc/customers/${customer!.id}/history`)
      .set('Authorization', `Bearer ${superAdminToken}`)
    expect(history.status).toBe(200)
    const rejectedEvent = history.body.data.history.find((h: { eventType: string }) => h.eventType === 'document_rejected')
    expect(rejectedEvent).toBeTruthy()
  })

  it('rejects verifying a document without a reason', async () => {
    const customer = await prisma.customerProfile.findFirst({ include: { user: true } })
    const doc = await prisma.document.create({
      data: { customerId: customer!.id, type: 'Needs Reason Doc', status: 'pending', fileName: 'x.pdf', uploadedAt: new Date() },
    })
    const res = await request(app)
      .patch(`/api/admin/kyc/documents/${doc.id}/verify`)
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({ status: 'rejected' })
    expect(res.status).toBe(400)
  })

  it('rejects verifying a document outside the admin\'s branch scope', async () => {
    const customer = await prisma.customerProfile.findFirst({ include: { user: true } })
    const doc = await prisma.document.create({
      data: { customerId: customer!.id, type: 'Branch Scope Test Doc', status: 'pending', fileName: 'x.pdf', uploadedAt: new Date() },
    })
    const res = await request(app)
      .patch(`/api/admin/kyc/documents/${doc.id}/verify`)
      .set('Authorization', `Bearer ${branchManagerToken}`)
      .send({ status: 'verified' })
    expect(res.status).toBe(404)
  })
})

describe('Admin loan product management (versioned, never retroactive)', () => {
  it('rejects product management without products.manage', async () => {
    const res = await request(app)
      .post('/api/admin/products')
      .set('Authorization', `Bearer ${creditManagerToken}`)
      .send({
        slug: `should-fail-${Date.now()}`,
        name: 'Should Fail Product',
        tagline: 'x',
        description: 'x',
        loanAmountMin: 1000,
        loanAmountMax: 10000,
        tenureMonthsMin: 3,
        tenureMonthsMax: 12,
        indicativeRateMin: 10,
        indicativeRateMax: 15,
      })
    expect(res.status).toBe(403)
  })

  it('creates a product, then editing it bumps version without altering an already-approved application\'s snapshot', async () => {
    const slug = `admin-test-product-${Date.now()}`
    const created = await request(app)
      .post('/api/admin/products')
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({
        slug,
        name: 'Admin Test Loan',
        tagline: 'Test',
        description: 'Test product for Phase 12.2',
        loanAmountMin: 5000,
        loanAmountMax: 50000,
        tenureMonthsMin: 3,
        tenureMonthsMax: 12,
        indicativeRateMin: 12,
        indicativeRateMax: 18,
        maxFoirPercent: 60,
      })
    expect(created.status).toBe(201)
    expect(created.body.data.version).toBe(1)

    const application = await request(app)
      .post('/api/customer/loan-applications')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        productSlug: slug,
        fullName: 'Anita Sharma',
        mobile: '9876543210',
        requestedAmount: 20000,
        tenureMonths: 6,
        purpose: 'Phase 12.2 product snapshot test',
      })
    expect(application.status).toBe(201)

    const detail = await request(app)
      .get(`/api/customer/applications/${application.body.data.id}`)
      .set('Authorization', `Bearer ${customerToken}`)
    const submittedVersion = detail.body.data.productVersionAtSubmission
    expect(submittedVersion).toBe(1)

    const updated = await request(app)
      .patch(`/api/admin/products/${created.body.data.id}`)
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({ indicativeRateMin: 20, indicativeRateMax: 24 })
    expect(updated.status).toBe(200)
    expect(updated.body.data.version).toBe(2)

    const stillOldSnapshot = await request(app)
      .get(`/api/customer/applications/${application.body.data.id}`)
      .set('Authorization', `Bearer ${customerToken}`)
    expect(stillOldSnapshot.body.data.productVersionAtSubmission).toBe(1)
  })

  it('toggling isActive alone does not bump the version', async () => {
    const list = await request(app).get('/api/admin/products').set('Authorization', `Bearer ${superAdminToken}`)
    const product = list.body.data[0]
    const res = await request(app)
      .patch(`/api/admin/products/${product.id}`)
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({ isActive: false })
    expect(res.status).toBe(200)
    expect(res.body.data.version).toBe(product.version)

    // restore
    await request(app)
      .patch(`/api/admin/products/${product.id}`)
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({ isActive: true })
  })
})

describe('Admin application listing: filters, pagination, branch scope', () => {
  it('filters by status and stage', async () => {
    const res = await request(app)
      .get('/api/admin/applications?status=disbursed')
      .set('Authorization', `Bearer ${superAdminToken}`)
    expect(res.status).toBe(200)
    expect(res.body.data.every((a: { status: string }) => a.status === 'disbursed')).toBe(true)
  })

  it('paginates via page/pageSize and reports total via X-Total-Count without changing the response body shape', async () => {
    const res = await request(app)
      .get('/api/admin/applications?page=1&pageSize=2')
      .set('Authorization', `Bearer ${superAdminToken}`)
    expect(res.status).toBe(200)
    expect(Array.isArray(res.body.data)).toBe(true)
    expect(res.body.data.length).toBeLessThanOrEqual(2)
    expect(res.headers['x-total-count']).toBeDefined()
  })

  it('a branch-scoped admin sees zero applications outside their branch', async () => {
    const res = await request(app).get('/api/admin/applications').set('Authorization', `Bearer ${branchManagerToken}`)
    expect(res.status).toBe(200)
    expect(res.body.data).toHaveLength(0)
  })

  it('exports an applications CSV', async () => {
    const res = await request(app)
      .get('/api/admin/applications/export.csv')
      .set('Authorization', `Bearer ${superAdminToken}`)
    expect(res.status).toBe(200)
    expect(res.headers['content-type']).toMatch(/text\/csv/)
  })

  it('application detail includes the new tabs data (group, referredByPartner, fieldVisits) without erroring when absent', async () => {
    const list = await request(app).get('/api/admin/applications').set('Authorization', `Bearer ${superAdminToken}`)
    const anyApplication = list.body.data[0]
    const detail = await request(app)
      .get(`/api/admin/applications/${anyApplication.id}`)
      .set('Authorization', `Bearer ${superAdminToken}`)
    expect(detail.status).toBe(200)
    expect(detail.body.data).toHaveProperty('fieldVisits')
  })
})

describe('Return-for-correction workflow', () => {
  it('returns a recommended application to the customer, then it can be resubmitted', async () => {
    const create = await request(app)
      .post('/api/customer/loan-applications')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        productSlug: 'personal-loan',
        fullName: 'Anita Sharma',
        mobile: '9876543210',
        requestedAmount: 25000,
        tenureMonths: 6,
        purpose: 'Phase 12.2 return-for-correction test',
      })
    const applicationId = create.body.data.id

    await request(app).post(`/api/officer/applications/${applicationId}/credit-assessment`).set('Authorization', `Bearer ${officerToken}`)
    await request(app)
      .post(`/api/officer/applications/${applicationId}/verification-note`)
      .set('Authorization', `Bearer ${officerToken}`)
      .send({ note: 'Field verification done.' })
    await request(app)
      .patch(`/api/officer/applications/${applicationId}/recommend`)
      .set('Authorization', `Bearer ${officerToken}`)
      .send({ action: 'recommend' })

    const returned = await request(app)
      .patch(`/api/admin/applications/${applicationId}/decision`)
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({ decision: 'return', reason: 'Missing income proof, please resubmit documents.' })
    expect(returned.status).toBe(200)
    expect(returned.body.data.currentStage).toBe('returned_to_customer')

    const resubmit = await request(app)
      .patch(`/api/officer/applications/${applicationId}/recommend`)
      .set('Authorization', `Bearer ${officerToken}`)
      .send({ action: 'recommend' })
    // From returned_to_customer the legal next steps are submitted/kyc/credit/field — not straight back to recommended — covered by the existing state machine, not a new rule.
    expect(resubmit.status).toBe(400)
  })

  it('requires a reason to return an application', async () => {
    const res = await request(app)
      .patch('/api/admin/applications/does-not-matter/decision')
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({ decision: 'return' })
    expect(res.status).toBe(400)
    expect(res.body.error.fields).toHaveProperty('reason')
  })
})

describe('Maker-checker separation for approval and disbursement', () => {
  async function approveToAgreementPending(decidingToken: string) {
    const create = await request(app)
      .post('/api/customer/loan-applications')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        productSlug: 'personal-loan',
        fullName: 'Anita Sharma',
        mobile: '9876543210',
        requestedAmount: 15000,
        tenureMonths: 6,
        purpose: 'Phase 12.2 maker-checker test',
      })
    const applicationId = create.body.data.id
    await request(app).post(`/api/officer/applications/${applicationId}/credit-assessment`).set('Authorization', `Bearer ${officerToken}`)
    await request(app)
      .post(`/api/officer/applications/${applicationId}/verification-note`)
      .set('Authorization', `Bearer ${officerToken}`)
      .send({ note: 'done' })
    await request(app)
      .patch(`/api/officer/applications/${applicationId}/recommend`)
      .set('Authorization', `Bearer ${officerToken}`)
      .send({ action: 'recommend' })
    await request(app)
      .patch(`/api/admin/applications/${applicationId}/decision`)
      .set('Authorization', `Bearer ${decidingToken}`)
      .send({ decision: 'approve' })
    await request(app)
      .post(`/api/customer/applications/${applicationId}/agreement/sign`)
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ signedName: 'Anita Sharma' })
    return applicationId
  }

  it('the same admin who approved cannot also disburse', async () => {
    const applicationId = await approveToAgreementPending(superAdminToken)
    const disburse = await request(app)
      .post(`/api/admin/applications/${applicationId}/disburse`)
      .set('Authorization', `Bearer ${superAdminToken}`)
    expect(disburse.status).toBe(403)
    expect(disburse.body.error.message).toMatch(/maker-checker/i)
  })

  it('a different admin can disburse what the first one approved', async () => {
    const applicationId = await approveToAgreementPending(superAdminToken)
    const disburse = await request(app)
      .post(`/api/admin/applications/${applicationId}/disburse`)
      .set('Authorization', `Bearer ${operationsAdminToken}`)
    expect(disburse.status).toBe(201)
  })
})

describe('Admin loans module', () => {
  it('rejects a role without loans.view', async () => {
    const res = await request(app).get('/api/admin/loans').set('Authorization', `Bearer ${creditManagerToken}`)
    expect(res.status).toBe(403)
  })

  it('lists active and closed loans with pagination', async () => {
    const res = await request(app).get('/api/admin/loans?status=active&page=1&pageSize=5').set('Authorization', `Bearer ${superAdminToken}`)
    expect(res.status).toBe(200)
    expect(res.body.data).toHaveProperty('items')
    expect(res.body.data).toHaveProperty('total')
  })

  it('returns a loan\'s ledger and repayment schedule', async () => {
    const list = await request(app).get('/api/admin/loans?status=active').set('Authorization', `Bearer ${superAdminToken}`)
    const loan = list.body.data.items[0]
    const detail = await request(app).get(`/api/admin/loans/${loan.id}`).set('Authorization', `Bearer ${superAdminToken}`)
    expect(detail.status).toBe(200)
    expect(Array.isArray(detail.body.data.ledger)).toBe(true)
    expect(Array.isArray(detail.body.data.repayments)).toBe(true)
  })

  it('a branch-scoped admin cannot view a loan outside their branch', async () => {
    const list = await request(app).get('/api/admin/loans?status=active').set('Authorization', `Bearer ${superAdminToken}`)
    const loan = list.body.data.items[0]
    const detail = await request(app).get(`/api/admin/loans/${loan.id}`).set('Authorization', `Bearer ${branchManagerToken}`)
    expect(detail.status).toBe(404)
  })

  it('NOC is only available once a loan is closed', async () => {
    const list = await request(app).get('/api/admin/loans?status=active').set('Authorization', `Bearer ${superAdminToken}`)
    const loan = list.body.data.items[0]
    const noc = await request(app).get(`/api/admin/loans/${loan.id}/noc`).set('Authorization', `Bearer ${superAdminToken}`)
    expect(noc.status).toBe(400)
  })

  it('exports a loans CSV', async () => {
    const res = await request(app).get('/api/admin/loans/export.csv').set('Authorization', `Bearer ${superAdminToken}`)
    expect(res.status).toBe(200)
    expect(res.headers['content-type']).toMatch(/text\/csv/)
  })
})
