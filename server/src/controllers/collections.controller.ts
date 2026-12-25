import type { Request, Response } from 'express'
import type { Prisma } from '@prisma/client'
import { prisma } from '../services/prismaClient.js'
import { sendSuccess } from '../utils/apiResponse.js'
import { ApiError } from '../utils/ApiError.js'
import {
  recordPayment,
  reversePayment,
  buildLoanLedger,
  computeLoanDpd,
  parBucketLabel,
  computeParSummary,
  computeCollectionEfficiency,
  applyLateCharge,
  waiveLateCharge,
  toCsv,
  type PaymentMode,
} from '../services/collections.js'
import { streamReceiptPdf } from '../services/receiptPdf.js'
import { dispatchEventCommunication } from '../services/communication/events.js'

function logAudit(userId: string, action: string, details?: string) {
  return prisma.auditLog.create({ data: { userId, action, details } })
}

async function getOwnedLoan(officerId: string, loanId: string) {
  const loan = await prisma.loan.findFirst({
    where: { id: loanId, customer: { assignedOfficerId: officerId } },
    include: { customer: { include: { user: true } }, product: true },
  })
  if (!loan) throw ApiError.notFound(`No loan found with id "${loanId}" assigned to you.`)
  return loan
}

async function getOwnedPayment(officerId: string, paymentId: string) {
  const payment = await prisma.payment.findFirst({
    where: { id: paymentId, loan: { customer: { assignedOfficerId: officerId } } },
    include: { loan: { include: { customer: { include: { user: true } }, product: true } } },
  })
  if (!payment) throw ApiError.notFound(`No payment found with id "${paymentId}" assigned to you.`)
  return payment
}

// ---------- Dashboard ----------

export async function getCollectionsDashboard(req: Request, res: Response) {
  const officerId = req.demoUser!.id
  const now = new Date()
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const endOfToday = new Date(startOfToday.getTime() + 24 * 60 * 60 * 1000)

  const repayments = await prisma.repayment.findMany({
    where: { loan: { customer: { assignedOfficerId: officerId }, status: 'active' } },
    include: { loan: { select: { id: true } } },
  })

  const dueToday = repayments.filter(
    (r) => r.status !== 'paid' && new Date(r.dueDate) >= startOfToday && new Date(r.dueDate) < endOfToday,
  )
  const overdue = repayments.filter((r) => r.status !== 'paid' && new Date(r.dueDate) < startOfToday)
  const pending = repayments.filter((r) => r.status !== 'paid')

  const collectedToday = await prisma.payment.findMany({
    where: {
      loan: { customer: { assignedOfficerId: officerId } },
      status: 'recorded',
      createdAt: { gte: startOfToday, lt: endOfToday },
    },
  })

  const upcoming = repayments
    .filter((r) => r.status !== 'paid' && new Date(r.dueDate) >= startOfToday)
    .sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime())

  const upcomingByDate = new Map<string, { date: string; count: number; amount: number }>()
  for (const r of upcoming) {
    const key = new Date(r.dueDate).toISOString().slice(0, 10)
    const entry = upcomingByDate.get(key) ?? { date: key, count: 0, amount: 0 }
    entry.count += 1
    entry.amount += r.amount - r.paidAmount
    upcomingByDate.set(key, entry)
  }

  sendSuccess(res, {
    dueTodayCount: dueToday.length,
    dueTodayAmount: dueToday.reduce((s, r) => s + (r.amount - r.paidAmount), 0),
    collectedTodayCount: collectedToday.length,
    collectedTodayAmount: collectedToday.reduce((s, p) => s + p.amount, 0),
    pendingCount: pending.length,
    pendingAmount: pending.reduce((s, r) => s + (r.amount - r.paidAmount), 0),
    overdueCount: overdue.length,
    overdueAmount: overdue.reduce((s, r) => s + (r.amount - r.paidAmount), 0),
    upcoming14Days: Array.from(upcomingByDate.values())
      .slice(0, 14)
      .sort((a, b) => a.date.localeCompare(b.date)),
  })
}

// ---------- Collection sheets (branch/centre/group/customer-wise) ----------

export async function getCollectionSheet(req: Request, res: Response) {
  const officerId = req.demoUser!.id
  const { scope, id } = req.query as { scope?: string; id?: string }

  const loanFilter: Prisma.LoanWhereInput =
    scope === 'customer' && id
      ? { customer: { assignedOfficerId: officerId, id } }
      : scope === 'group' && id
        ? { customer: { assignedOfficerId: officerId }, groupId: id }
        : scope === 'centre' && id
          ? { customer: { assignedOfficerId: officerId }, group: { centreId: id } }
          : scope === 'branch' && id
            ? { customer: { assignedOfficerId: officerId }, group: { centre: { branchId: id } } }
            : { customer: { assignedOfficerId: officerId } }

  const where: Prisma.RepaymentWhereInput = {
    status: { in: ['due', 'partial'] },
    loan: loanFilter,
  }

  const repayments = await prisma.repayment.findMany({
    where,
    include: {
      loan: {
        include: {
          customer: { include: { user: true } },
          product: true,
          group: { include: { centre: { include: { branch: true } } } },
        },
      },
    },
    orderBy: { dueDate: 'asc' },
  })

  const rows = repayments.map((r) => ({
    repaymentId: r.id,
    installmentNo: r.installmentNo,
    dueDate: r.dueDate,
    amount: r.amount,
    paidAmount: r.paidAmount,
    outstandingOnInstallment: r.amount - r.paidAmount,
    status: r.status,
    dpd: computeLoanDpd([r]),
    customerName: r.loan.customer.user.name,
    customerId: r.loan.customer.id,
    loanId: r.loan.id,
    productName: r.loan.product.name,
    groupName: r.loan.group?.name ?? null,
    centreName: r.loan.group?.centre.name ?? null,
    branchName: r.loan.group?.centre.branch.name ?? null,
  }))

  sendSuccess(res, rows)
}

// ---------- Collecting a payment ----------

export async function collectPayment(req: Request, res: Response) {
  const officerId = req.demoUser!.id
  const loanId = req.params.loanId as string
  const { amount, mode, idempotencyKey, notes } = req.body as {
    amount: number
    mode: PaymentMode
    idempotencyKey?: string
    notes?: string
  }

  await getOwnedLoan(officerId, loanId)

  const { payment, loan, idempotentReplay } = await recordPayment({
    loanId,
    amount,
    mode,
    recordedById: officerId,
    recordedByRole: 'officer',
    idempotencyKey,
    notes,
  })

  if (!idempotentReplay) {
    await logAudit(
      officerId,
      'payment_collected',
      `Collected ₹${payment.amount} (${payment.type}, ${payment.mode}) for loan ${loanId}, receipt ${payment.receiptNo}.`,
    )
    await dispatchEventCommunication({
      eventType: 'repayment_received',
      dedupSuffix: payment.id,
      recipient: { customerId: loan.customerId },
      variables: { amount: String(payment.amount), receiptNo: payment.receiptNo },
    })
    if (loan.status === 'closed') {
      await dispatchEventCommunication({
        eventType: 'loan_closed',
        dedupSuffix: loan.id,
        recipient: { customerId: loan.customerId },
        variables: { nocCertificateNo: loan.nocCertificateNo ?? '' },
      })
    }
  }

  sendSuccess(
    res,
    { payment, loan },
    idempotentReplay
      ? 'This payment was already recorded (duplicate request ignored).'
      : 'Demo collection recorded successfully. No real payment was processed.',
    idempotentReplay ? 200 : 201,
  )
}

export async function reverseOfficerPayment(req: Request, res: Response) {
  const officerId = req.demoUser!.id
  const paymentId = req.params.paymentId as string
  const { reason } = req.body as { reason: string }

  await getOwnedPayment(officerId, paymentId)
  const result = await reversePayment(paymentId, officerId, reason)

  await logAudit(officerId, 'payment_reversed', `Payment ${paymentId} reversed — ${reason}`)
  sendSuccess(res, result, 'Payment reversed successfully.')
}

export async function getOfficerLoanLedger(req: Request, res: Response) {
  const officerId = req.demoUser!.id
  const loanId = req.params.loanId as string
  await getOwnedLoan(officerId, loanId)
  const ledger = await buildLoanLedger(loanId)
  sendSuccess(res, ledger)
}

export async function downloadOfficerReceipt(req: Request, res: Response) {
  const officerId = req.demoUser!.id
  const paymentId = req.params.paymentId as string
  const payment = await getOwnedPayment(officerId, paymentId)

  streamReceiptPdf(res, {
    receiptNo: payment.receiptNo,
    amount: payment.amount,
    mode: payment.mode,
    type: payment.type,
    status: payment.status,
    createdAt: payment.createdAt,
    customerName: payment.loan.customer.user.name,
    loanProductName: payment.loan.product.name,
    loanId: payment.loanId,
  })
}

// ---------- Late charges ----------

export async function postLateCharge(req: Request, res: Response) {
  const officerId = req.demoUser!.id
  const loanId = req.params.loanId as string
  const { repaymentId, amount, reason } = req.body as {
    repaymentId?: string
    amount: number
    reason: string
  }
  await getOwnedLoan(officerId, loanId)

  const charge = await prisma.$transaction((tx) =>
    applyLateCharge(tx, { loanId, repaymentId, amount, reason, appliedById: officerId }),
  )
  await logAudit(officerId, 'late_charge_applied', `Late charge ₹${amount} applied to loan ${loanId}.`)
  sendSuccess(res, charge, 'Late charge applied.', 201)
}

export async function patchWaiveLateCharge(req: Request, res: Response) {
  const officerId = req.demoUser!.id
  const id = req.params.id as string
  const { waiverReason } = req.body as { waiverReason: string }

  const existing = await prisma.lateCharge.findFirst({
    where: { id, loan: { customer: { assignedOfficerId: officerId } } },
  })
  if (!existing) throw ApiError.notFound(`No late charge found with id "${id}" assigned to you.`)

  const updated = await prisma.$transaction((tx) =>
    waiveLateCharge(tx, { lateChargeId: id, waivedById: officerId, waiverReason }),
  )
  await logAudit(officerId, 'late_charge_waived', `Late charge ${id} waived — ${waiverReason}`)
  sendSuccess(res, updated, 'Late charge waived.')
}

// ---------- Promise to pay ----------

export async function listPromises(req: Request, res: Response) {
  const officerId = req.demoUser!.id
  const { status } = req.query as { status?: string }
  const promises = await prisma.promiseToPay.findMany({
    where: {
      officerId,
      ...(status ? { status } : {}),
    },
    include: { loan: { include: { customer: { include: { user: true } }, product: true } } },
    orderBy: { promisedDate: 'asc' },
  })
  sendSuccess(res, promises)
}

export async function createPromise(req: Request, res: Response) {
  const officerId = req.demoUser!.id
  const loanId = req.params.loanId as string
  const { promisedDate, promisedAmount, notes } = req.body as {
    promisedDate: string
    promisedAmount: number
    notes?: string
  }
  await getOwnedLoan(officerId, loanId)

  const promise = await prisma.promiseToPay.create({
    data: {
      loanId,
      officerId,
      promisedDate: new Date(promisedDate),
      promisedAmount,
      notes,
      status: 'pending',
    },
  })
  await logAudit(officerId, 'promise_to_pay_created', `Promise to pay ₹${promisedAmount} recorded for loan ${loanId}.`)
  sendSuccess(res, promise, 'Promise to pay recorded.', 201)
}

export async function updatePromise(req: Request, res: Response) {
  const officerId = req.demoUser!.id
  const id = req.params.id as string
  const { status } = req.body as { status: 'kept' | 'broken' | 'cancelled' }

  const existing = await prisma.promiseToPay.findFirst({ where: { id, officerId } })
  if (!existing) throw ApiError.notFound(`No promise found with id "${id}" assigned to you.`)
  if (existing.status !== 'pending') {
    throw ApiError.badRequest(`This promise is already marked "${existing.status}".`)
  }

  const updated = await prisma.promiseToPay.update({
    where: { id },
    data: { status, resolvedAt: new Date() },
  })
  await logAudit(officerId, 'promise_to_pay_updated', `Promise ${id} marked "${status}".`)
  sendSuccess(res, updated, 'Promise to pay updated.')
}

// ---------- Cash deposits (daily closing) ----------

export async function listCashDeposits(req: Request, res: Response) {
  const officerId = req.demoUser!.id
  const deposits = await prisma.cashDeposit.findMany({
    where: { officerId },
    orderBy: { depositDate: 'desc' },
  })
  sendSuccess(res, deposits)
}

export async function createCashDeposit(req: Request, res: Response) {
  const officerId = req.demoUser!.id
  const { depositDate, depositReference, notes } = req.body as {
    depositDate: string
    depositReference?: string
    notes?: string
  }

  const date = new Date(depositDate)
  const startOfDay = new Date(date.getFullYear(), date.getMonth(), date.getDate())
  const endOfDay = new Date(startOfDay.getTime() + 24 * 60 * 60 * 1000)

  const existing = await prisma.cashDeposit.findFirst({
    where: { officerId, depositDate: { gte: startOfDay, lt: endOfDay } },
  })
  if (existing) {
    throw ApiError.badRequest('A cash deposit for this date has already been submitted.')
  }

  // The collected total is computed from the officer's own recorded cash
  // payments for that day — never trusted from client input — so the
  // deposit submission can't silently overstate or understate collections.
  const cashPayments = await prisma.payment.findMany({
    where: {
      recordedById: officerId,
      mode: 'cash',
      status: 'recorded',
      createdAt: { gte: startOfDay, lt: endOfDay },
    },
  })
  const totalCashCollected = cashPayments.reduce((s, p) => s + p.amount, 0)

  const deposit = await prisma.cashDeposit.create({
    data: {
      officerId,
      depositDate: startOfDay,
      totalCashCollected,
      depositReference,
      notes,
      status: 'submitted',
    },
  })

  await logAudit(officerId, 'cash_deposit_submitted', `Cash deposit of ₹${totalCashCollected} submitted for ${depositDate}.`)
  sendSuccess(res, deposit, 'Daily cash closing submitted for reconciliation.', 201)
}

// ---------- Reports ----------

export async function getCollectionReports(req: Request, res: Response) {
  const officerId = req.demoUser!.id
  const { from, to, format } = req.query as { from?: string; to?: string; format?: string }

  const fromDate = from ? new Date(from) : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
  const toDate = to ? new Date(to) : new Date()

  const loans = await prisma.loan.findMany({
    where: { customer: { assignedOfficerId: officerId }, status: { in: ['active', 'closed'] } },
    include: { repayments: true, customer: { include: { user: true } }, product: true },
  })

  const loansWithDpd = loans.map((l) => ({
    ...l,
    dpd: computeLoanDpd(l.repayments),
  }))
  const parSummary = computeParSummary(loansWithDpd.filter((l) => l.status === 'active'))

  const duePayments = loans.flatMap((l) =>
    l.repayments.filter((r) => new Date(r.dueDate) >= fromDate && new Date(r.dueDate) <= toDate),
  )
  const dueInPeriod = duePayments.reduce((s, r) => s + r.amount, 0)

  const collectedInPeriod = await prisma.payment.findMany({
    where: {
      loan: { customer: { assignedOfficerId: officerId } },
      status: 'recorded',
      createdAt: { gte: fromDate, lte: toDate },
    },
  })
  const collectedAmount = collectedInPeriod.reduce((s, p) => s + p.amount, 0)
  const collectionEfficiency = computeCollectionEfficiency(dueInPeriod, collectedAmount)

  const rows = loansWithDpd.map((l) => ({
    loanId: l.id,
    customerName: l.customer.user.name,
    productName: l.product.name,
    status: l.status,
    principal: l.principal,
    outstandingAmount: l.outstandingAmount,
    dpd: l.dpd,
    parBucket: parBucketLabel(l.dpd),
  }))

  if (format === 'csv') {
    const csv = toCsv(rows, [
      { key: 'loanId', header: 'Loan ID' },
      { key: 'customerName', header: 'Customer' },
      { key: 'productName', header: 'Product' },
      { key: 'status', header: 'Status' },
      { key: 'principal', header: 'Principal' },
      { key: 'outstandingAmount', header: 'Outstanding' },
      { key: 'dpd', header: 'DPD' },
      { key: 'parBucket', header: 'PAR Bucket' },
    ])
    res.setHeader('Content-Type', 'text/csv')
    res.setHeader('Content-Disposition', 'attachment; filename="collection-report.csv"')
    res.send(csv)
    return
  }

  sendSuccess(res, {
    period: { from: fromDate, to: toDate },
    par: parSummary,
    collectionEfficiencyPercent: collectionEfficiency,
    dueInPeriod,
    collectedInPeriod: collectedAmount,
    loans: rows,
  })
}
