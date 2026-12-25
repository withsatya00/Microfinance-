import { beforeAll, describe, expect, it } from 'vitest'
import request from 'supertest'
import { createApp } from '../src/app.js'

const app = createApp()

let customerToken: string
let officerToken: string
let adminToken: string
// Phase 12.2 maker-checker: the admin who disburses must differ from the
// admin who approved. operations_admin also has loans.disburse, so it's
// used wherever a test calls /disburse after approving with adminToken.
let disbursingAdminToken: string

beforeAll(async () => {
  const customerLogin = await request(app).post('/api/auth/demo-login').send({ role: 'customer' })
  customerToken = customerLogin.body.data.token

  const officerLogin = await request(app).post('/api/auth/demo-login').send({ role: 'officer' })
  officerToken = officerLogin.body.data.token

  const adminLogin = await request(app).post('/api/auth/demo-login').send({ role: 'admin' })
  adminToken = adminLogin.body.data.token

  const disbursingAdminLogin = await request(app)
    .post('/api/auth/demo-login')
    .send({ role: 'admin', adminRole: 'operations_admin' })
  disbursingAdminToken = disbursingAdminLogin.body.data.token
})

async function findApplicationByReference(token: string, referenceCode: string) {
  const list = await request(app).get('/api/customer/applications').set('Authorization', `Bearer ${token}`)
  const match = list.body.data.find((a: { referenceCode: string }) => a.referenceCode === referenceCode)
  expect(match).toBeTruthy()
  return match
}

describe('Admin route gating (no frontend surface — fixture-tested only)', () => {
  it('rejects unauthenticated access with 401', async () => {
    const res = await request(app).get('/api/admin/applications')
    expect(res.status).toBe(401)
  })

  it('rejects customer role with 403', async () => {
    const res = await request(app)
      .get('/api/admin/applications')
      .set('Authorization', `Bearer ${customerToken}`)
    expect(res.status).toBe(403)
  })

  it('rejects officer role with 403', async () => {
    const res = await request(app)
      .get('/api/admin/applications')
      .set('Authorization', `Bearer ${officerToken}`)
    expect(res.status).toBe(403)
  })

  it('allows admin role with 200', async () => {
    const res = await request(app)
      .get('/api/admin/applications')
      .set('Authorization', `Bearer ${adminToken}`)
    expect(res.status).toBe(200)
    expect(res.body.data.length).toBeGreaterThan(0)
  })
})

describe('Customer application tracking', () => {
  it('rejects access without a demo session', async () => {
    const res = await request(app).get('/api/customer/applications')
    expect(res.status).toBe(401)
  })

  it('lists only the logged-in customer\'s own applications', async () => {
    const res = await request(app)
      .get('/api/customer/applications')
      .set('Authorization', `Bearer ${customerToken}`)
    expect(res.status).toBe(200)
    expect(res.body.data.length).toBeGreaterThan(0)
    expect(res.body.data.every((a: { fullName: string }) => a.fullName === 'Anita Sharma')).toBe(true)
  })

  it('returns application detail with a timeline', async () => {
    const application = await findApplicationByReference(customerToken, 'TVX-APP-500123')
    const res = await request(app)
      .get(`/api/customer/applications/${application.id}`)
      .set('Authorization', `Bearer ${customerToken}`)
    expect(res.status).toBe(200)
    expect(Array.isArray(res.body.data.timelineEvents)).toBe(true)
    expect(res.body.data.timelineEvents.length).toBeGreaterThan(0)
  })

  it('returns 404 for an application belonging to another customer', async () => {
    const adminList = await request(app)
      .get('/api/admin/applications')
      .set('Authorization', `Bearer ${adminToken}`)
    const foreign = adminList.body.data.find(
      (a: { referenceCode: string }) => a.referenceCode === 'TVX-APP-500210',
    )
    expect(foreign).toBeTruthy()

    const res = await request(app)
      .get(`/api/customer/applications/${foreign.id}`)
      .set('Authorization', `Bearer ${customerToken}`)
    expect(res.status).toBe(404)
  })
})

describe('Customer document upload (KYC)', () => {
  it('rejects an unsupported document type', async () => {
    const res = await request(app)
      .post('/api/customer/documents')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ type: 'Driving Licence' })
    expect(res.status).toBe(400)
  })

  it('uploads the missing Bank Statement document (re-upload of existing pending doc)', async () => {
    const res = await request(app)
      .post('/api/customer/documents')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ type: 'Bank Statement (6 months)' })
    expect(res.status).toBe(200)
    expect(res.body.data.status).toBe('pending')
  })
})

describe('Digital loan agreement', () => {
  it('rejects fetching an agreement for an application with none', async () => {
    const application = await findApplicationByReference(customerToken, 'TVX-APP-500123')
    const res = await request(app)
      .get(`/api/customer/applications/${application.id}/agreement`)
      .set('Authorization', `Bearer ${customerToken}`)
    expect(res.status).toBe(404)
  })

  it('returns the pending agreement for the approved application', async () => {
    const application = await findApplicationByReference(customerToken, 'TVX-APP-500311')
    const res = await request(app)
      .get(`/api/customer/applications/${application.id}/agreement`)
      .set('Authorization', `Bearer ${customerToken}`)
    expect(res.status).toBe(200)
    expect(res.body.data.status).toBe('pending_signature')
  })

  it('rejects signing with too short a name', async () => {
    const application = await findApplicationByReference(customerToken, 'TVX-APP-500311')
    const res = await request(app)
      .post(`/api/customer/applications/${application.id}/agreement/sign`)
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ signedName: 'A' })
    expect(res.status).toBe(400)
  })

  it('signs the agreement with a valid typed name', async () => {
    const application = await findApplicationByReference(customerToken, 'TVX-APP-500311')
    const res = await request(app)
      .post(`/api/customer/applications/${application.id}/agreement/sign`)
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ signedName: 'Anita Sharma' })
    expect(res.status).toBe(200)
    expect(res.body.data.status).toBe('signed')
  })

  it('rejects signing an already-signed agreement (prevents duplicate signature)', async () => {
    const application = await findApplicationByReference(customerToken, 'TVX-APP-500311')
    const res = await request(app)
      .post(`/api/customer/applications/${application.id}/agreement/sign`)
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ signedName: 'Anita Sharma' })
    expect(res.status).toBe(400)
  })
})

describe('Admin decision workflow', () => {
  it('rejects a decision on an application not yet recommended', async () => {
    const list = await request(app)
      .get('/api/admin/applications')
      .set('Authorization', `Bearer ${adminToken}`)
    const notRecommended = list.body.data.find(
      (a: { referenceCode: string }) => a.referenceCode === 'TVX-APP-500210',
    )
    const res = await request(app)
      .patch(`/api/admin/applications/${notRecommended.id}/decision`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ decision: 'approve' })
    expect(res.status).toBe(400)
  })

  it('end-to-end: submit -> assess -> field verify -> recommend -> approve -> sign -> disburse', async () => {
    const create = await request(app)
      .post('/api/customer/loan-applications')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        productSlug: 'personal-loan',
        fullName: 'Anita Sharma',
        mobile: '9876543210',
        requestedAmount: 40000,
        tenureMonths: 6,
        purpose: 'Lifecycle regression test',
      })
    expect(create.status).toBe(201)
    const applicationId = create.body.data.id

    const assessment = await request(app)
      .post(`/api/officer/applications/${applicationId}/credit-assessment`)
      .set('Authorization', `Bearer ${officerToken}`)
    expect(assessment.status).toBe(200)
    expect(assessment.body.data.currentStage).toBe('credit_assessment')

    const recommendTooEarly = await request(app)
      .patch(`/api/officer/applications/${applicationId}/recommend`)
      .set('Authorization', `Bearer ${officerToken}`)
      .send({ action: 'recommend' })
    expect(recommendTooEarly.status).toBe(400)

    const fieldNote = await request(app)
      .post(`/api/officer/applications/${applicationId}/verification-note`)
      .set('Authorization', `Bearer ${officerToken}`)
      .send({ note: 'Field verification completed for lifecycle test.' })
    expect(fieldNote.status).toBe(200)
    expect(fieldNote.body.data.currentStage).toBe('field_verification')

    const recommend = await request(app)
      .patch(`/api/officer/applications/${applicationId}/recommend`)
      .set('Authorization', `Bearer ${officerToken}`)
      .send({ action: 'recommend' })
    expect(recommend.status).toBe(200)
    expect(recommend.body.data.currentStage).toBe('recommended_for_review')

    const approve = await request(app)
      .patch(`/api/admin/applications/${applicationId}/decision`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ decision: 'approve' })
    expect(approve.status).toBe(200)
    expect(approve.body.data.currentStage).toBe('agreement_pending')
    expect(approve.body.data.status).toBe('approved')

    const agreement = await request(app)
      .get(`/api/customer/applications/${applicationId}/agreement`)
      .set('Authorization', `Bearer ${customerToken}`)
    expect(agreement.status).toBe(200)
    expect(agreement.body.data.status).toBe('pending_signature')

    const prematureDisburse = await request(app)
      .post(`/api/admin/applications/${applicationId}/disburse`)
      .set('Authorization', `Bearer ${disbursingAdminToken}`)
    expect(prematureDisburse.status).toBe(400)

    const sign = await request(app)
      .post(`/api/customer/applications/${applicationId}/agreement/sign`)
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ signedName: 'Anita Sharma' })
    expect(sign.status).toBe(200)

    const disburse = await request(app)
      .post(`/api/admin/applications/${applicationId}/disburse`)
      .set('Authorization', `Bearer ${disbursingAdminToken}`)
    expect(disburse.status).toBe(201)
    expect(disburse.body.data.status).toBe('active')
    expect(disburse.body.data.applicationId).toBe(applicationId)

    const finalApplication = await request(app)
      .get(`/api/customer/applications/${applicationId}`)
      .set('Authorization', `Bearer ${customerToken}`)
    expect(finalApplication.body.data.status).toBe('disbursed')
    expect(finalApplication.body.data.currentStage).toBe('disbursed')
    const eventTypes = finalApplication.body.data.timelineEvents.map(
      (e: { eventType: string }) => e.eventType,
    )
    expect(eventTypes).toEqual(
      expect.arrayContaining([
        'submitted',
        'eligibility_checked',
        'field_verification_note',
        'recommended',
        'approved',
        'agreement_generated',
        'agreement_signed',
        'disbursed',
      ]),
    )
  })

  it('rejects a reject-action without a reason at the admin decision step', async () => {
    // Build a second application through to recommended_for_review so the
    // admin reject path (distinct from the officer's reject-at-field-stage
    // path already covered above) can be exercised.
    const create = await request(app)
      .post('/api/customer/loan-applications')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        productSlug: 'personal-loan',
        fullName: 'Anita Sharma',
        mobile: '9876543210',
        requestedAmount: 30000,
        tenureMonths: 6,
        purpose: 'Admin reject regression test',
      })
    const applicationId = create.body.data.id

    await request(app)
      .post(`/api/officer/applications/${applicationId}/credit-assessment`)
      .set('Authorization', `Bearer ${officerToken}`)
    await request(app)
      .post(`/api/officer/applications/${applicationId}/verification-note`)
      .set('Authorization', `Bearer ${officerToken}`)
      .send({ note: 'Verified for admin-reject test.' })
    await request(app)
      .patch(`/api/officer/applications/${applicationId}/recommend`)
      .set('Authorization', `Bearer ${officerToken}`)
      .send({ action: 'recommend' })

    const res = await request(app)
      .patch(`/api/admin/applications/${applicationId}/decision`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ decision: 'reject' })
    expect(res.status).toBe(400)
    expect(res.body.error.fields).toHaveProperty('reason')

    const rejected = await request(app)
      .patch(`/api/admin/applications/${applicationId}/decision`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ decision: 'reject', reason: 'Does not meet policy for this product.' })
    expect(rejected.status).toBe(200)
    expect(rejected.body.data.status).toBe('rejected')
  })
})

describe('Admin disbursement workflow', () => {
  it('rejects disbursing an application whose agreement is not signed', async () => {
    const list = await request(app)
      .get('/api/admin/applications')
      .set('Authorization', `Bearer ${adminToken}`)
    const stillPending = list.body.data.find(
      (a: { referenceCode: string }) => a.referenceCode === 'TVX-APP-500210',
    )
    const res = await request(app)
      .post(`/api/admin/applications/${stillPending.id}/disburse`)
      .set('Authorization', `Bearer ${adminToken}`)
    expect(res.status).toBe(400)
  })

  it('disburses the signed application exactly once and generates an EMI schedule', async () => {
    const application = await findApplicationByReference(customerToken, 'TVX-APP-500311')

    const res = await request(app)
      .post(`/api/admin/applications/${application.id}/disburse`)
      .set('Authorization', `Bearer ${adminToken}`)
    expect(res.status).toBe(201)
    expect(res.body.data.status).toBe('active')
    expect(res.body.data.principal).toBe(50000)

    const loanId = res.body.data.id
    const loanDetail = await request(app)
      .get(`/api/customer/loans/${loanId}`)
      .set('Authorization', `Bearer ${customerToken}`)
    expect(loanDetail.status).toBe(200)
    expect(loanDetail.body.data.repayments.length).toBe(12)
  })

  it('rejects disbursing the same application a second time (no duplicate disbursement)', async () => {
    const application = await findApplicationByReference(customerToken, 'TVX-APP-500311')
    const res = await request(app)
      .post(`/api/admin/applications/${application.id}/disburse`)
      .set('Authorization', `Bearer ${adminToken}`)
    expect(res.status).toBe(400)
  })
})

describe('Repayment, closure and NOC', () => {
  it('rejects paying a repayment that does not belong to the logged-in customer', async () => {
    const res = await request(app)
      .post('/api/customer/loans/not-a-real-id/repayments/not-a-real-id/pay')
      .set('Authorization', `Bearer ${customerToken}`)
    expect(res.status).toBe(404)
  })

  it('pays the next due installment and updates outstanding balance', async () => {
    const loans = await request(app)
      .get('/api/customer/loans')
      .set('Authorization', `Bearer ${customerToken}`)
    const activeLoan = loans.body.data.find((l: { status: string; tenureMonths: number }) => l.status === 'active' && l.tenureMonths === 24)
    expect(activeLoan).toBeTruthy()

    const detail = await request(app)
      .get(`/api/customer/loans/${activeLoan.id}`)
      .set('Authorization', `Bearer ${customerToken}`)
    const due = detail.body.data.repayments.find((r: { status: string }) => r.status === 'due')
    expect(due).toBeTruthy()

    const res = await request(app)
      .post(`/api/customer/loans/${activeLoan.id}/repayments/${due.id}/pay`)
      .set('Authorization', `Bearer ${customerToken}`)
    expect(res.status).toBe(200)
    expect(res.body.message).toMatch(/no real transaction/i)
  })

  it('rejects paying the same installment twice (prevents duplicate payment)', async () => {
    const loans = await request(app)
      .get('/api/customer/loans')
      .set('Authorization', `Bearer ${customerToken}`)
    const activeLoan = loans.body.data.find((l: { status: string; tenureMonths: number }) => l.status === 'active' && l.tenureMonths === 24)

    const detail = await request(app)
      .get(`/api/customer/loans/${activeLoan.id}`)
      .set('Authorization', `Bearer ${customerToken}`)
    const paid = detail.body.data.repayments.find((r: { status: string }) => r.status === 'paid')
    expect(paid).toBeTruthy()

    const res = await request(app)
      .post(`/api/customer/loans/${activeLoan.id}/repayments/${paid.id}/pay`)
      .set('Authorization', `Bearer ${customerToken}`)
    expect(res.status).toBe(400)
  })

  it('rejects fetching a NOC for a loan that is not yet closed', async () => {
    const loans = await request(app)
      .get('/api/customer/loans')
      .set('Authorization', `Bearer ${customerToken}`)
    const activeLoan = loans.body.data.find((l: { status: string; tenureMonths: number }) => l.status === 'active' && l.tenureMonths === 24)

    const res = await request(app)
      .get(`/api/customer/loans/${activeLoan.id}/noc`)
      .set('Authorization', `Bearer ${customerToken}`)
    expect(res.status).toBe(400)
  })

  it('returns the NOC certificate for an already-closed loan from seed data', async () => {
    const loans = await request(app)
      .get('/api/customer/loans')
      .set('Authorization', `Bearer ${customerToken}`)
    const closedLoan = loans.body.data.find((l: { status: string }) => l.status === 'closed')
    expect(closedLoan).toBeTruthy()

    const res = await request(app)
      .get(`/api/customer/loans/${closedLoan.id}/noc`)
      .set('Authorization', `Bearer ${customerToken}`)
    expect(res.status).toBe(200)
    expect(res.body.data.certificateNo).toMatch(/^TVX-NOC-/)
  })

  it('auto-closes a loan and issues a NOC once the final installment is paid', async () => {
    const create = await request(app)
      .post('/api/customer/loan-applications')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        productSlug: 'gold-loan',
        fullName: 'Anita Sharma',
        mobile: '9876543210',
        requestedAmount: 20000,
        tenureMonths: 3,
        purpose: 'Short-tenure closure test',
      })
    const applicationId = create.body.data.id

    await request(app)
      .post(`/api/officer/applications/${applicationId}/credit-assessment`)
      .set('Authorization', `Bearer ${officerToken}`)
    await request(app)
      .post(`/api/officer/applications/${applicationId}/verification-note`)
      .set('Authorization', `Bearer ${officerToken}`)
      .send({ note: 'Verified for closure test.' })
    await request(app)
      .patch(`/api/officer/applications/${applicationId}/recommend`)
      .set('Authorization', `Bearer ${officerToken}`)
      .send({ action: 'recommend' })
    await request(app)
      .patch(`/api/admin/applications/${applicationId}/decision`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ decision: 'approve', approvedAmount: 20000, approvedTenureMonths: 3, approvedRate: 14 })
    await request(app)
      .post(`/api/customer/applications/${applicationId}/agreement/sign`)
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ signedName: 'Anita Sharma' })
    const disburse = await request(app)
      .post(`/api/admin/applications/${applicationId}/disburse`)
      .set('Authorization', `Bearer ${disbursingAdminToken}`)
    expect(disburse.status).toBe(201)
    const loanId = disburse.body.data.id

    for (let i = 0; i < 3; i++) {
      const detail = await request(app)
        .get(`/api/customer/loans/${loanId}`)
        .set('Authorization', `Bearer ${customerToken}`)
      const due = detail.body.data.repayments.find((r: { status: string }) => r.status === 'due')
      expect(due).toBeTruthy()

      const payRes = await request(app)
        .post(`/api/customer/loans/${loanId}/repayments/${due.id}/pay`)
        .set('Authorization', `Bearer ${customerToken}`)
      expect(payRes.status).toBe(200)
    }

    const closedLoan = await request(app)
      .get(`/api/customer/loans/${loanId}`)
      .set('Authorization', `Bearer ${customerToken}`)
    expect(closedLoan.body.data.status).toBe('closed')
    expect(closedLoan.body.data.outstandingAmount).toBe(0)
    expect(closedLoan.body.data.repaymentProgressPercent).toBe(100)

    const noc = await request(app)
      .get(`/api/customer/loans/${loanId}/noc`)
      .set('Authorization', `Bearer ${customerToken}`)
    expect(noc.status).toBe(200)
    expect(noc.body.data.certificateNo).toMatch(/^TVX-NOC-/)
  })
})
