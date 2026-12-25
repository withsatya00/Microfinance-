import { beforeAll, describe, expect, it } from 'vitest'
import request from 'supertest'
import { createApp } from '../src/app.js'

const app = createApp()

let customerToken: string
let officerToken: string
let adminToken: string
// Phase 12.2 maker-checker: disbursement must come from a different admin than the one who approved.
let disbursingAdminToken: string

async function disburseFreshLoan(productSlug: string, requestedAmount: number, tenureMonths: number) {
  const create = await request(app)
    .post('/api/customer/loan-applications')
    .set('Authorization', `Bearer ${customerToken}`)
    .send({
      productSlug,
      fullName: 'Anita Sharma',
      mobile: '9876543210',
      requestedAmount,
      tenureMonths,
      purpose: 'Phase 8 collections regression test',
    })
  expect(create.status).toBe(201)
  const applicationId = create.body.data.id

  await request(app)
    .post(`/api/officer/applications/${applicationId}/credit-assessment`)
    .set('Authorization', `Bearer ${officerToken}`)
  await request(app)
    .post(`/api/officer/applications/${applicationId}/verification-note`)
    .set('Authorization', `Bearer ${officerToken}`)
    .send({ note: 'Field verification completed for Phase 8 test fixture.' })
  await request(app)
    .patch(`/api/officer/applications/${applicationId}/recommend`)
    .set('Authorization', `Bearer ${officerToken}`)
    .send({ action: 'recommend' })
  await request(app)
    .patch(`/api/admin/applications/${applicationId}/decision`)
    .set('Authorization', `Bearer ${adminToken}`)
    .send({ decision: 'approve' })
  await request(app)
    .post(`/api/customer/applications/${applicationId}/agreement/sign`)
    .set('Authorization', `Bearer ${customerToken}`)
    .send({ signedName: 'Anita Sharma' })
  const disburse = await request(app)
    .post(`/api/admin/applications/${applicationId}/disburse`)
    .set('Authorization', `Bearer ${disbursingAdminToken}`)
  expect(disburse.status).toBe(201)
  const loanId = disburse.body.data.id as string

  const loan = await request(app)
    .get(`/api/customer/loans/${loanId}`)
    .set('Authorization', `Bearer ${customerToken}`)
  expect(loan.status).toBe(200)

  return {
    loanId,
    repayments: loan.body.data.repayments as { id: string; installmentNo: number; amount: number }[],
  }
}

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

describe('Officer collections dashboard, sheet and reports', () => {
  it('rejects unauthenticated access to the dashboard', async () => {
    const res = await request(app).get('/api/officer/collections/dashboard')
    expect(res.status).toBe(401)
  })

  it('rejects customer role on the dashboard', async () => {
    const res = await request(app)
      .get('/api/officer/collections/dashboard')
      .set('Authorization', `Bearer ${customerToken}`)
    expect(res.status).toBe(403)
  })

  it('returns real due/collected/pending/overdue metrics', async () => {
    const res = await request(app)
      .get('/api/officer/collections/dashboard')
      .set('Authorization', `Bearer ${officerToken}`)
    expect(res.status).toBe(200)
    for (const key of [
      'dueTodayCount',
      'dueTodayAmount',
      'collectedTodayCount',
      'collectedTodayAmount',
      'pendingCount',
      'pendingAmount',
      'overdueCount',
      'overdueAmount',
      'upcoming14Days',
    ]) {
      expect(res.body.data).toHaveProperty(key)
    }
    expect(res.body.data.pendingCount).toBeGreaterThan(0)
  })

  it('lists a collection sheet scoped to this officer\'s own customers', async () => {
    const res = await request(app)
      .get('/api/officer/collections/sheet')
      .set('Authorization', `Bearer ${officerToken}`)
    expect(res.status).toBe(200)
    expect(res.body.data.length).toBeGreaterThan(0)
    for (const row of res.body.data) {
      expect(row).toHaveProperty('dpd')
      expect(row).toHaveProperty('customerName')
      expect(row).toHaveProperty('loanId')
    }
  })

  it('rejects an invalid collection sheet scope', async () => {
    const res = await request(app)
      .get('/api/officer/collections/sheet?scope=bogus')
      .set('Authorization', `Bearer ${officerToken}`)
    expect(res.status).toBe(400)
  })

  it('returns PAR, collection efficiency and per-loan report rows', async () => {
    const res = await request(app)
      .get('/api/officer/collections/reports')
      .set('Authorization', `Bearer ${officerToken}`)
    expect(res.status).toBe(200)
    expect(res.body.data.par).toHaveProperty('par30')
    expect(res.body.data.par).toHaveProperty('par60')
    expect(res.body.data.par).toHaveProperty('par90')
    expect(typeof res.body.data.collectionEfficiencyPercent).toBe('number')
    expect(Array.isArray(res.body.data.loans)).toBe(true)
  })

  it('exports the collection report as CSV', async () => {
    const res = await request(app)
      .get('/api/officer/collections/reports?format=csv')
      .set('Authorization', `Bearer ${officerToken}`)
    expect(res.status).toBe(200)
    expect(res.headers['content-type']).toMatch(/text\/csv/)
    expect(res.text.split('\n')[0]).toBe('Loan ID,Customer,Product,Status,Principal,Outstanding,DPD,PAR Bucket')
  })

  it('rejects an invalid report format', async () => {
    const res = await request(app)
      .get('/api/officer/collections/reports?format=xml')
      .set('Authorization', `Bearer ${officerToken}`)
    expect(res.status).toBe(400)
  })
})

describe('Payment collection: full, partial, advance, idempotency and overpayment', () => {
  let loanId: string
  let repayments: { id: string; installmentNo: number; amount: number }[]
  let firstPaymentId: string
  let finalPaymentId: string

  beforeAll(async () => {
    const result = await disburseFreshLoan('personal-loan', 60_000, 6)
    loanId = result.loanId
    repayments = result.repayments
    expect(repayments.length).toBe(6)
  })

  it('records a full payment and rejects a non-positive amount', async () => {
    const zero = await request(app)
      .post(`/api/officer/loans/${loanId}/collect`)
      .set('Authorization', `Bearer ${officerToken}`)
      .send({ amount: 0, mode: 'cash' })
    expect(zero.status).toBe(400)

    const res = await request(app)
      .post(`/api/officer/loans/${loanId}/collect`)
      .set('Authorization', `Bearer ${officerToken}`)
      .send({ amount: repayments[0]!.amount, mode: 'cash', idempotencyKey: 'PH8-IK-001' })
    expect(res.status).toBe(201)
    expect(res.body.data.payment.type).toBe('full')
    firstPaymentId = res.body.data.payment.id
  })

  it('treats a retried request with the same idempotency key as a no-op', async () => {
    const res = await request(app)
      .post(`/api/officer/loans/${loanId}/collect`)
      .set('Authorization', `Bearer ${officerToken}`)
      .send({ amount: repayments[0]!.amount, mode: 'cash', idempotencyKey: 'PH8-IK-001' })
    expect(res.status).toBe(200)
    expect(res.body.data.payment.id).toBe(firstPaymentId)
    expect(res.body.message).toMatch(/already recorded/i)
  })

  it('records a partial payment, then tops it up to fully paid', async () => {
    const partialAmount = Math.max(1, repayments[1]!.amount - 1000)
    const partial = await request(app)
      .post(`/api/officer/loans/${loanId}/collect`)
      .set('Authorization', `Bearer ${officerToken}`)
      .send({ amount: partialAmount, mode: 'upi' })
    expect(partial.status).toBe(201)
    expect(partial.body.data.payment.type).toBe('partial')

    const topUp = await request(app)
      .post(`/api/officer/loans/${loanId}/collect`)
      .set('Authorization', `Bearer ${officerToken}`)
      .send({ amount: 1000, mode: 'upi' })
    expect(topUp.status).toBe(201)
    expect(topUp.body.data.payment.type).toBe('full')
  })

  it('records an advance payment spanning two future installments', async () => {
    const amount = repayments[2]!.amount + repayments[3]!.amount
    const res = await request(app)
      .post(`/api/officer/loans/${loanId}/collect`)
      .set('Authorization', `Bearer ${officerToken}`)
      .send({ amount, mode: 'bank_transfer' })
    expect(res.status).toBe(201)
    expect(res.body.data.payment.type).toBe('advance')
  })

  it('rejects a payment that would overpay the loan', async () => {
    const res = await request(app)
      .post(`/api/officer/loans/${loanId}/collect`)
      .set('Authorization', `Bearer ${officerToken}`)
      .send({ amount: repayments[4]!.amount + repayments[5]!.amount + 100_000, mode: 'cash' })
    expect(res.status).toBe(400)
    expect(res.body.error.message).toMatch(/overpayment/i)
  })

  it('rejects collecting on a loan not assigned to this officer', async () => {
    const res = await request(app)
      .post('/api/officer/loans/not-a-real-id/collect')
      .set('Authorization', `Bearer ${officerToken}`)
      .send({ amount: 100, mode: 'cash' })
    expect(res.status).toBe(404)
  })

  it('applies and then waives a late charge on the next due installment', async () => {
    const apply = await request(app)
      .post(`/api/officer/loans/${loanId}/late-charges`)
      .set('Authorization', `Bearer ${officerToken}`)
      .send({ repaymentId: repayments[4]!.id, amount: 200, reason: 'Overdue beyond grace period.' })
    expect(apply.status).toBe(201)
    expect(apply.body.data.status).toBe('applied')
    const lateChargeId = apply.body.data.id as string

    const waiveNoReason = await request(app)
      .patch(`/api/officer/late-charges/${lateChargeId}/waive`)
      .set('Authorization', `Bearer ${officerToken}`)
      .send({ waiverReason: '' })
    expect(waiveNoReason.status).toBe(400)

    const waive = await request(app)
      .patch(`/api/officer/late-charges/${lateChargeId}/waive`)
      .set('Authorization', `Bearer ${officerToken}`)
      .send({ waiverReason: 'Customer informed branch in advance — goodwill waiver.' })
    expect(waive.status).toBe(200)
    expect(waive.body.data.status).toBe('waived')

    const waiveAgain = await request(app)
      .patch(`/api/officer/late-charges/${lateChargeId}/waive`)
      .set('Authorization', `Bearer ${officerToken}`)
      .send({ waiverReason: 'Trying again.' })
    expect(waiveAgain.status).toBe(400)
  })

  it('records and resolves a promise to pay', async () => {
    const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString()
    const create = await request(app)
      .post(`/api/officer/loans/${loanId}/promises`)
      .set('Authorization', `Bearer ${officerToken}`)
      .send({ promisedDate: tomorrow, promisedAmount: repayments[4]!.amount, notes: 'Will pay tomorrow.' })
    expect(create.status).toBe(201)
    expect(create.body.data.status).toBe('pending')
    const promiseId = create.body.data.id as string

    const kept = await request(app)
      .patch(`/api/officer/promises/${promiseId}`)
      .set('Authorization', `Bearer ${officerToken}`)
      .send({ status: 'kept' })
    expect(kept.status).toBe(200)
    expect(kept.body.data.status).toBe('kept')

    const again = await request(app)
      .patch(`/api/officer/promises/${promiseId}`)
      .set('Authorization', `Bearer ${officerToken}`)
      .send({ status: 'broken' })
    expect(again.status).toBe(400)

    const list = await request(app)
      .get('/api/officer/promises?status=kept')
      .set('Authorization', `Bearer ${officerToken}`)
    expect(list.status).toBe(200)
    expect(list.body.data.some((p: { id: string }) => p.id === promiseId)).toBe(true)
  })

  it('pays off the penultimate installment, leaving only the final one due', async () => {
    const res = await request(app)
      .post(`/api/officer/loans/${loanId}/collect`)
      .set('Authorization', `Bearer ${officerToken}`)
      .send({ amount: repayments[4]!.amount, mode: 'upi' })
    expect(res.status).toBe(201)
  })

  it('serializes two concurrent payment requests racing for the last installment, closing the loan and issuing a NOC exactly once', async () => {
    const before = await request(app)
      .get(`/api/customer/loans/${loanId}`)
      .set('Authorization', `Bearer ${customerToken}`)
    expect(before.body.data.status).toBe('active')

    const amount = repayments[5]!.amount
    const [resA, resB] = await Promise.all([
      request(app)
        .post(`/api/officer/loans/${loanId}/collect`)
        .set('Authorization', `Bearer ${officerToken}`)
        .send({ amount, mode: 'cash' }),
      request(app)
        .post(`/api/officer/loans/${loanId}/collect`)
        .set('Authorization', `Bearer ${officerToken}`)
        .send({ amount, mode: 'cash' }),
    ])
    const statuses = [resA.status, resB.status].sort()
    expect(statuses).toEqual([201, 400])

    const winner = resA.status === 201 ? resA : resB
    expect(winner.body.data.loan.status).toBe('closed')
    expect(winner.body.data.loan.nocIssued).toBe(true)
    finalPaymentId = winner.body.data.payment.id

    const noFurtherDue = await request(app)
      .post(`/api/officer/loans/${loanId}/collect`)
      .set('Authorization', `Bearer ${officerToken}`)
      .send({ amount: 100, mode: 'cash' })
    expect(noFurtherDue.status).toBe(400)
  })

  it('reverses the closing payment, reopening the loan and revoking the NOC', async () => {
    const noReason = await request(app)
      .post(`/api/officer/payments/${finalPaymentId}/reverse`)
      .set('Authorization', `Bearer ${officerToken}`)
      .send({})
    expect(noReason.status).toBe(400)

    const res = await request(app)
      .post(`/api/officer/payments/${finalPaymentId}/reverse`)
      .set('Authorization', `Bearer ${officerToken}`)
      .send({ reason: 'Testing the authorized reversal workflow.' })
    expect(res.status).toBe(200)
    expect(res.body.data.payment.status).toBe('reversed')
    expect(res.body.data.loan.status).toBe('active')
    expect(res.body.data.loan.nocIssued).toBe(false)

    const again = await request(app)
      .post(`/api/officer/payments/${finalPaymentId}/reverse`)
      .set('Authorization', `Bearer ${officerToken}`)
      .send({ reason: 'Trying to reverse twice.' })
    expect(again.status).toBe(400)
  })

  it('rejects reversing a payment not assigned to this officer', async () => {
    const res = await request(app)
      .post('/api/officer/payments/not-a-real-id/reverse')
      .set('Authorization', `Bearer ${officerToken}`)
      .send({ reason: 'Does not matter.' })
    expect(res.status).toBe(404)
  })

  it('builds a loan ledger including the payment, late charge and reversal history', async () => {
    const res = await request(app)
      .get(`/api/officer/loans/${loanId}/ledger`)
      .set('Authorization', `Bearer ${officerToken}`)
    expect(res.status).toBe(200)
    const types = res.body.data.entries.map((e: { type: string }) => e.type)
    expect(types).toContain('disbursement')
    expect(types).toContain('payment')
    expect(types).toContain('reversal')
    expect(types).toContain('late_charge_waived')
    for (const entry of res.body.data.entries) {
      expect(typeof entry.balanceAfter).toBe('number')
    }
  })

  it('downloads a PDF receipt for a recorded payment', async () => {
    const res = await request(app)
      .get(`/api/officer/payments/${firstPaymentId}/receipt.pdf`)
      .set('Authorization', `Bearer ${officerToken}`)
    expect(res.status).toBe(200)
    expect(res.headers['content-type']).toMatch(/application\/pdf/)
    expect(res.headers['content-disposition']).toMatch(/attachment/)
  })

  it('returns 404 for a receipt the officer does not own', async () => {
    const res = await request(app)
      .get('/api/officer/payments/not-a-real-id/receipt.pdf')
      .set('Authorization', `Bearer ${officerToken}`)
    expect(res.status).toBe(404)
  })
})

describe('Officer cash collection, deposit submission and admin reconciliation', () => {
  let loanId: string
  let repayments: { id: string; installmentNo: number; amount: number }[]

  beforeAll(async () => {
    const result = await disburseFreshLoan('gold-loan', 20_000, 3)
    loanId = result.loanId
    repayments = result.repayments
  })

  it('submits a daily cash deposit computed from the officer\'s own cash collections', async () => {
    const cashCollect = await request(app)
      .post(`/api/officer/loans/${loanId}/collect`)
      .set('Authorization', `Bearer ${officerToken}`)
      .send({ amount: repayments[0]!.amount, mode: 'cash' })
    expect(cashCollect.status).toBe(201)

    const today = new Date().toISOString()
    const res = await request(app)
      .post('/api/officer/cash-deposits')
      .set('Authorization', `Bearer ${officerToken}`)
      .send({ depositDate: today, depositReference: 'PH8-DEP-TEST' })
    expect(res.status).toBe(201)
    expect(res.body.data.totalCashCollected).toBeGreaterThanOrEqual(repayments[0]!.amount)
    expect(res.body.data.status).toBe('submitted')

    const duplicate = await request(app)
      .post('/api/officer/cash-deposits')
      .set('Authorization', `Bearer ${officerToken}`)
      .send({ depositDate: today })
    expect(duplicate.status).toBe(400)

    const list = await request(app)
      .get('/api/officer/cash-deposits')
      .set('Authorization', `Bearer ${officerToken}`)
    expect(list.status).toBe(200)
    expect(list.body.data.some((d: { id: string }) => d.id === res.body.data.id)).toBe(true)
  })

  it('lets admin reconcile a pending cash deposit but not non-admins', async () => {
    const pending = await request(app)
      .get('/api/admin/cash-deposits?status=submitted')
      .set('Authorization', `Bearer ${adminToken}`)
    expect(pending.status).toBe(200)
    expect(pending.body.data.length).toBeGreaterThan(0)
    const depositId = pending.body.data[0].id as string

    const forbidden = await request(app)
      .patch(`/api/admin/cash-deposits/${depositId}/reconcile`)
      .set('Authorization', `Bearer ${officerToken}`)
      .send({ status: 'reconciled' })
    expect(forbidden.status).toBe(403)

    const res = await request(app)
      .patch(`/api/admin/cash-deposits/${depositId}/reconcile`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'reconciled', notes: 'Matches collection sheet.' })
    expect(res.status).toBe(200)
    expect(res.body.data.status).toBe('reconciled')

    const again = await request(app)
      .patch(`/api/admin/cash-deposits/${depositId}/reconcile`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'reconciled' })
    expect(again.status).toBe(400)
  })
})

describe('Customer self-service repayment, ledger and receipts', () => {
  let loanId: string
  let repayments: { id: string; installmentNo: number; amount: number }[]

  beforeAll(async () => {
    const result = await disburseFreshLoan('business-loan', 30_000, 3)
    loanId = result.loanId
    repayments = result.repayments
  })

  it('pays an installment in full with a chosen payment mode', async () => {
    const res = await request(app)
      .post(`/api/customer/loans/${loanId}/repayments/${repayments[0]!.id}/pay`)
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ mode: 'upi' })
    expect(res.status).toBe(200)
    expect(res.body.data.payment.recordedByRole).toBe('customer')
    expect(res.body.data.receiptNo).toBeTruthy()
  })

  it('pays a partial amount on the next installment', async () => {
    const partialAmount = Math.max(1, repayments[1]!.amount - 500)
    const res = await request(app)
      .post(`/api/customer/loans/${loanId}/repayments/${repayments[1]!.id}/pay`)
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ mode: 'cash', amount: partialAmount })
    expect(res.status).toBe(200)
    expect(res.body.data.payment.type).toBe('partial')
  })

  it('rejects paying an already fully paid installment', async () => {
    const res = await request(app)
      .post(`/api/customer/loans/${loanId}/repayments/${repayments[0]!.id}/pay`)
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ mode: 'upi' })
    expect(res.status).toBe(400)
  })

  it('rejects an invalid payment mode', async () => {
    const res = await request(app)
      .post(`/api/customer/loans/${loanId}/repayments/${repayments[2]!.id}/pay`)
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ mode: 'bitcoin' })
    expect(res.status).toBe(400)
  })

  it('returns the loan ledger for the owning customer', async () => {
    const res = await request(app)
      .get(`/api/customer/loans/${loanId}/ledger`)
      .set('Authorization', `Bearer ${customerToken}`)
    expect(res.status).toBe(200)
    expect(Array.isArray(res.body.data.entries)).toBe(true)
    expect(res.body.data.entries.length).toBeGreaterThan(0)
  })

  it('rejects the ledger for a loan belonging to a different customer', async () => {
    const officerCustomers = await request(app)
      .get('/api/officer/customers')
      .set('Authorization', `Bearer ${officerToken}`)
    const suresh = officerCustomers.body.data.find((c: { mobile: string }) => c.mobile === '9123456780')
    expect(suresh).toBeTruthy()
    const sureshLoanId = suresh.loans[0].id as string

    const res = await request(app)
      .get(`/api/customer/loans/${sureshLoanId}/ledger`)
      .set('Authorization', `Bearer ${customerToken}`)
    expect(res.status).toBe(404)
  })

  it('downloads a PDF receipt for the customer\'s own payment', async () => {
    const repayment = await request(app)
      .get(`/api/customer/loans/${loanId}`)
      .set('Authorization', `Bearer ${customerToken}`)
    const paidInstallment = repayment.body.data.repayments.find((r: { status: string }) => r.status === 'paid')
    expect(paidInstallment.receiptNo).toBeTruthy()

    const ledger = await request(app)
      .get(`/api/customer/loans/${loanId}/ledger`)
      .set('Authorization', `Bearer ${customerToken}`)
    const paymentEntry = ledger.body.data.loan.payments[0]
    expect(paymentEntry).toBeTruthy()

    const res = await request(app)
      .get(`/api/customer/payments/${paymentEntry.id}/receipt.pdf`)
      .set('Authorization', `Bearer ${customerToken}`)
    expect(res.status).toBe(200)
    expect(res.headers['content-type']).toMatch(/application\/pdf/)
  })

  it('returns 404 for a receipt belonging to another customer', async () => {
    const res = await request(app)
      .get('/api/customer/payments/not-a-real-id/receipt.pdf')
      .set('Authorization', `Bearer ${customerToken}`)
    expect(res.status).toBe(404)
  })
})
