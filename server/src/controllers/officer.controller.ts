import type { Request, Response } from 'express'
import { prisma } from '../services/prismaClient.js'
import { sendSuccess } from '../utils/apiResponse.js'
import { ApiError } from '../utils/ApiError.js'
import { checkEligibility } from '../services/loanCalculations.js'
import { assertStageTransition, recordTimelineEvent } from '../services/loanLifecycle.js'
import { recordPayment } from '../services/collections.js'
import { refreshKycStatus } from '../services/kyc.js'
import { assertNoDuplicateLead, convertLeadToApplication } from '../services/leads.js'
import { buildCommissionStatement } from '../services/commissions.js'
import { dispatchEventCommunication } from '../services/communication/events.js'

async function getOfficerProfileOrThrow(userId: string) {
  const profile = await prisma.officerProfile.findUnique({ where: { userId } })
  if (!profile) {
    throw ApiError.notFound('No officer profile found for this demo user.')
  }
  return profile
}

function logAudit(userId: string, action: string, details?: string) {
  return prisma.auditLog.create({ data: { userId, action, details } })
}

// ---------- Dashboard ----------

export async function getDashboard(req: Request, res: Response) {
  const officerId = req.demoUser!.id
  await getOfficerProfileOrThrow(officerId)

  const [leads, customers, applications, visitsToday, commissions] = await Promise.all([
    prisma.lead.findMany({ where: { assignedOfficerId: officerId } }),
    prisma.customerProfile.findMany({ where: { assignedOfficerId: officerId }, include: { documents: true } }),
    prisma.loanApplication.findMany({ where: { assignedOfficerId: officerId } }),
    prisma.fieldVisit.findMany({
      where: { officerId },
      orderBy: { scheduledDate: 'asc' },
    }),
    prisma.commission.findMany({ where: { officerId } }),
  ])

  const today = new Date()
  const isSameDay = (date: Date) =>
    date.getFullYear() === today.getFullYear() &&
    date.getMonth() === today.getMonth() &&
    date.getDate() === today.getDate()

  const collectionsDueToday = await prisma.repayment.findMany({
    where: { loan: { customer: { assignedOfficerId: officerId } }, status: 'due' },
  })

  const completedKycCount = customers.filter((c) => c.kycStatus === 'verified').length
  const monthKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`
  const monthlyCommission = commissions
    .filter((c) => c.month === monthKey)
    .reduce((sum, c) => sum + c.amount, 0)

  const [openTasks, targets, todayReport] = await Promise.all([
    prisma.task.findMany({ where: { officerId, status: 'pending' }, orderBy: { dueDate: 'asc' } }),
    prisma.target.findMany({ where: { officerId, period: monthKey } }),
    prisma.dailyWorkReport.findFirst({
      where: { officerId, reportDate: { gte: new Date(today.getFullYear(), today.getMonth(), today.getDate()) } },
    }),
  ])

  const collectedThisMonth = await prisma.payment.findMany({
    where: {
      recordedById: officerId,
      status: 'recorded',
      createdAt: { gte: new Date(today.getFullYear(), today.getMonth(), 1) },
    },
  })
  const actualsByMetric: Record<string, number> = {
    leads: leads.filter((l) => l.createdAt >= new Date(today.getFullYear(), today.getMonth(), 1)).length,
    visits: visitsToday.filter((v) => v.status === 'completed').length,
    collections: collectedThisMonth.reduce((s, p) => s + p.amount, 0),
    disbursement: 0,
  }
  const targetProgress = targets.map((t) => ({
    ...t,
    actualValue: actualsByMetric[t.metric] ?? 0,
    progressPercent:
      t.targetValue > 0 ? Math.min(100, Math.round(((actualsByMetric[t.metric] ?? 0) / t.targetValue) * 100)) : 0,
  }))

  sendSuccess(res, {
    assignedLeadsCount: leads.length,
    todaysVisitsCount: visitsToday.filter((v) => isSameDay(v.scheduledDate)).length,
    pendingApplicationsCount: applications.filter((a) => a.status === 'pending').length,
    collectionsDueTodayCount: collectionsDueToday.length,
    completedKycCount,
    monthlyCommission,
    todaysVisits: visitsToday.filter((v) => isSameDay(v.scheduledDate)),
    recentLeads: leads.slice(0, 5),
    openTasksCount: openTasks.length,
    openTasks: openTasks.slice(0, 5),
    targets: targetProgress,
    hasSubmittedTodayReport: Boolean(todayReport),
  })
}

// ---------- Leads ----------

export async function listLeads(req: Request, res: Response) {
  const officerId = req.demoUser!.id
  const { q, status } = req.query as { q?: string; status?: string }

  const leads = await prisma.lead.findMany({
    where: {
      assignedOfficerId: officerId,
      ...(status ? { status } : {}),
      ...(q
        ? {
            OR: [
              { fullName: { contains: q } },
              { mobile: { contains: q } },
              { city: { contains: q } },
            ],
          }
        : {}),
    },
    include: { product: true },
    orderBy: { createdAt: 'desc' },
  })
  sendSuccess(res, leads)
}

export async function getLeadById(req: Request, res: Response) {
  const officerId = req.demoUser!.id
  const id = req.params.id as string
  const lead = await prisma.lead.findFirst({
    where: { id, assignedOfficerId: officerId },
    include: { product: true },
  })
  if (!lead) throw ApiError.notFound(`No lead found with id "${id}".`)
  sendSuccess(res, lead)
}

export async function createLead(req: Request, res: Response) {
  const officerId = req.demoUser!.id
  const { productSlug, nextFollowUpDate, ...rest } = req.body as {
    fullName: string
    mobile: string
    email?: string
    productSlug?: string
    requestedAmount?: number
    city: string
    priority?: string
    notes?: string
    nextFollowUpDate?: string
  }

  let productId: string | undefined
  if (productSlug) {
    const product = await prisma.loanProduct.findUnique({ where: { slug: productSlug } })
    if (!product) {
      throw ApiError.badRequest('Invalid loan product selected.', { productSlug: 'Unknown product slug.' })
    }
    productId = product.id
  }

  await assertNoDuplicateLead(rest.mobile)

  const lead = await prisma.lead.create({
    data: {
      ...rest,
      assignedOfficerId: officerId,
      productId,
      source: 'officer',
      nextFollowUpDate: nextFollowUpDate ? new Date(nextFollowUpDate) : undefined,
    },
  })

  await logAudit(officerId, 'lead_created', `Lead ${lead.id} (${lead.fullName}) created.`)
  sendSuccess(res, lead, 'Lead created successfully.', 201)
}

export async function convertLead(req: Request, res: Response) {
  const officerId = req.demoUser!.id
  const id = req.params.id as string
  const { productSlug, requestedAmount, tenureMonths, purpose } = req.body as {
    productSlug: string
    requestedAmount: number
    tenureMonths: number
    purpose: string
  }

  const application = await convertLeadToApplication({
    leadId: id,
    officerId,
    productSlug,
    requestedAmount,
    tenureMonths,
    purpose,
  })

  await logAudit(officerId, 'lead_converted', `Lead ${id} converted to application ${application.id}.`)
  if (application.referredByPartnerId) {
    await dispatchEventCommunication({
      eventType: 'lead_converted',
      dedupSuffix: application.id,
      recipient: { partnerId: application.referredByPartnerId },
      variables: { referenceCode: application.referenceCode },
    })
  }
  sendSuccess(
    res,
    { id: application.id, referenceCode: application.referenceCode },
    'Lead converted to a loan application.',
    201,
  )
}

export async function updateLead(req: Request, res: Response) {
  const officerId = req.demoUser!.id
  const id = req.params.id as string
  const existing = await prisma.lead.findFirst({ where: { id, assignedOfficerId: officerId } })
  if (!existing) throw ApiError.notFound(`No lead found with id "${id}".`)

  const { nextFollowUpDate, ...rest } = req.body as {
    status?: string
    priority?: string
    notes?: string
    nextFollowUpDate?: string | null
  }

  const updated = await prisma.lead.update({
    where: { id },
    data: {
      ...rest,
      ...(nextFollowUpDate !== undefined
        ? { nextFollowUpDate: nextFollowUpDate ? new Date(nextFollowUpDate) : null }
        : {}),
    },
  })

  await logAudit(officerId, 'lead_updated', `Lead ${id} updated.`)
  sendSuccess(res, updated, 'Lead updated successfully.')
}

// ---------- Customers ----------

export async function listCustomers(req: Request, res: Response) {
  const officerId = req.demoUser!.id
  const customers = await prisma.customerProfile.findMany({
    where: { assignedOfficerId: officerId },
    include: { user: true, loans: true, documents: true },
  })
  sendSuccess(res, customers)
}

export async function getCustomerById(req: Request, res: Response) {
  const officerId = req.demoUser!.id
  const id = req.params.id as string
  const customer = await prisma.customerProfile.findFirst({
    where: { id, assignedOfficerId: officerId },
    include: {
      user: true,
      loans: { include: { product: true, repayments: true } },
      fieldVisits: { orderBy: { scheduledDate: 'desc' } },
      supportTickets: true,
      documents: true,
    },
  })
  if (!customer) throw ApiError.notFound(`No customer found with id "${id}" assigned to you.`)
  sendSuccess(res, customer)
}

// ---------- KYC / Document verification ----------

export async function verifyDocument(req: Request, res: Response) {
  const officerId = req.demoUser!.id
  const { customerId, docId } = req.params as { customerId: string; docId: string }
  const { status, reason } = req.body as { status: 'verified' | 'rejected'; reason?: string }

  const customer = await prisma.customerProfile.findFirst({
    where: { id: customerId, assignedOfficerId: officerId },
  })
  if (!customer) throw ApiError.notFound(`No customer found with id "${customerId}" assigned to you.`)

  const document = await prisma.document.findFirst({ where: { id: docId, customerId } })
  if (!document) throw ApiError.notFound(`No document found with id "${docId}" for this customer.`)
  if (document.status === status) {
    throw ApiError.badRequest(`Document is already marked "${status}".`)
  }

  const kycStatus = await prisma.$transaction(async (tx) => {
    await tx.document.update({
      where: { id: docId },
      data: {
        status,
        verifiedById: officerId,
        verifiedAt: new Date(),
        rejectionReason: status === 'rejected' ? (reason ?? null) : null,
      },
    })
    await recordTimelineEvent(tx, {
      customerId,
      actorId: officerId,
      actorRole: 'officer',
      eventType: status === 'verified' ? 'document_verified' : 'document_rejected',
      title: `${document.type} ${status}`,
      description: status === 'rejected' ? reason : undefined,
    })
    return refreshKycStatus(tx, customerId)
  })

  await logAudit(officerId, 'document_verification', `Document ${docId} (${document.type}) marked "${status}".`)

  await dispatchEventCommunication({
    eventType: 'kyc_status_update',
    dedupSuffix: docId,
    recipient: { customerId },
    variables: { documentType: document.type, status },
  })

  sendSuccess(res, { documentId: docId, status, customerKycStatus: kycStatus }, 'Document reviewed.')
}

// ---------- Field Visits ----------

export async function listVisits(req: Request, res: Response) {
  const officerId = req.demoUser!.id
  const visits = await prisma.fieldVisit.findMany({
    where: { officerId },
    include: { customer: { include: { user: true } }, documents: true },
    orderBy: { scheduledDate: 'asc' },
  })
  sendSuccess(res, visits)
}

export async function scheduleVisit(req: Request, res: Response) {
  const officerId = req.demoUser!.id
  const { customerId, purpose, scheduledDate } = req.body as {
    customerId: string
    purpose: string
    scheduledDate: string
  }

  const customer = await prisma.customerProfile.findFirst({ where: { id: customerId, assignedOfficerId: officerId } })
  if (!customer) throw ApiError.notFound(`No customer found with id "${customerId}" assigned to you.`)

  const visit = await prisma.fieldVisit.create({
    data: { officerId, customerId, purpose, scheduledDate: new Date(scheduledDate), status: 'scheduled' },
  })
  await logAudit(officerId, 'visit_scheduled', `Field visit ${visit.id} scheduled for customer ${customerId}.`)
  await dispatchEventCommunication({
    eventType: 'visit_scheduled',
    dedupSuffix: visit.id,
    recipient: { customerId },
    variables: { purpose, scheduledDate: new Date(scheduledDate).toLocaleDateString('en-IN') },
  })
  sendSuccess(res, visit, 'Field visit scheduled.', 201)
}

async function getOwnedVisit(officerId: string, id: string) {
  const visit = await prisma.fieldVisit.findFirst({ where: { id, officerId } })
  if (!visit) throw ApiError.notFound(`No field visit found with id "${id}".`)
  return visit
}

export async function checkInVisit(req: Request, res: Response) {
  const officerId = req.demoUser!.id
  const id = req.params.id as string
  await getOwnedVisit(officerId, id)
  const { gpsConsentGiven, gpsLat, gpsLng } = (req.body ?? {}) as {
    gpsConsentGiven?: boolean
    gpsLat?: number
    gpsLng?: number
  }

  // GPS is captured once, here, at check-in — never in the background — and
  // only when the officer records the customer's explicit consent.
  const updated = await prisma.fieldVisit.update({
    where: { id },
    data: {
      checkInAt: new Date(),
      gpsVerified: true,
      status: 'scheduled',
      gpsConsentGiven: Boolean(gpsConsentGiven),
      gpsLat: gpsConsentGiven ? gpsLat : null,
      gpsLng: gpsConsentGiven ? gpsLng : null,
    },
  })
  await logAudit(officerId, 'visit_check_in', `Checked in to visit ${id} (demo GPS, simulated).`)
  sendSuccess(res, updated, 'Checked in (demo GPS verification simulated).')
}

export async function checkOutVisit(req: Request, res: Response) {
  const officerId = req.demoUser!.id
  const id = req.params.id as string
  const visit = await getOwnedVisit(officerId, id)
  if (!visit.checkInAt) {
    throw ApiError.badRequest('Cannot check out before checking in.')
  }

  const updated = await prisma.fieldVisit.update({
    where: { id },
    data: { checkOutAt: new Date(), status: 'completed' },
  })
  await logAudit(officerId, 'visit_check_out', `Checked out of visit ${id}.`)
  sendSuccess(res, updated, 'Checked out successfully.')
}

export async function updateVisit(req: Request, res: Response) {
  const officerId = req.demoUser!.id
  const id = req.params.id as string
  await getOwnedVisit(officerId, id)

  const { nextFollowUpDate, ...rest } = req.body as {
    status?: string
    notes?: string
    nextFollowUpDate?: string | null
  }

  const updated = await prisma.fieldVisit.update({
    where: { id },
    data: {
      ...rest,
      ...(nextFollowUpDate !== undefined
        ? { nextFollowUpDate: nextFollowUpDate ? new Date(nextFollowUpDate) : null }
        : {}),
    },
  })
  await logAudit(officerId, 'visit_updated', `Visit ${id} updated.`)
  sendSuccess(res, updated, 'Visit updated successfully.')
}

export async function submitVisitSurvey(req: Request, res: Response) {
  const officerId = req.demoUser!.id
  const id = req.params.id as string
  await getOwnedVisit(officerId, id)

  const { surveyType, estimatedIncome, dwellingOrBusinessType, verificationReport } = req.body as {
    surveyType: 'household' | 'business'
    estimatedIncome?: number
    dwellingOrBusinessType?: string
    verificationReport?: string
  }

  const updated = await prisma.fieldVisit.update({
    where: { id },
    data: { surveyType, estimatedIncome, dwellingOrBusinessType, verificationReport },
  })
  await logAudit(officerId, 'visit_survey_submitted', `Survey/verification report submitted for visit ${id}.`)
  sendSuccess(res, updated, 'Survey and verification report saved.')
}

export async function addVisitDocument(req: Request, res: Response) {
  const officerId = req.demoUser!.id
  const id = req.params.id as string
  await getOwnedVisit(officerId, id)
  const { type, fileName } = req.body as { type: string; fileName?: string }

  const document = await prisma.fieldVisitDocument.create({
    data: { visitId: id, type, fileName },
  })
  await logAudit(officerId, 'visit_document_added', `Supporting document "${type}" added to visit ${id}.`)
  sendSuccess(res, document, 'Supporting document recorded (demo — metadata only, no real file stored).', 201)
}

// ---------- Tasks ----------

export async function listTasks(req: Request, res: Response) {
  const officerId = req.demoUser!.id
  const { status } = req.query as { status?: string }
  const tasks = await prisma.task.findMany({
    where: { officerId, ...(status ? { status } : {}) },
    orderBy: [{ status: 'asc' }, { dueDate: 'asc' }],
  })
  sendSuccess(res, tasks)
}

export async function createTask(req: Request, res: Response) {
  const officerId = req.demoUser!.id
  const { dueDate, ...rest } = req.body as {
    title: string
    description?: string
    dueDate?: string
    priority?: string
    relatedType?: string
    relatedId?: string
  }

  const task = await prisma.task.create({
    data: { ...rest, officerId, dueDate: dueDate ? new Date(dueDate) : undefined },
  })
  await logAudit(officerId, 'task_created', `Task ${task.id} (${task.title}) created.`)
  sendSuccess(res, task, 'Task created.', 201)
}

export async function updateTask(req: Request, res: Response) {
  const officerId = req.demoUser!.id
  const id = req.params.id as string
  const existing = await prisma.task.findFirst({ where: { id, officerId } })
  if (!existing) throw ApiError.notFound(`No task found with id "${id}".`)

  const { dueDate, status, ...rest } = req.body as {
    title?: string
    description?: string
    dueDate?: string | null
    priority?: string
    status?: 'pending' | 'completed' | 'cancelled'
  }

  const updated = await prisma.task.update({
    where: { id },
    data: {
      ...rest,
      ...(status ? { status, completedAt: status === 'completed' ? new Date() : null } : {}),
      ...(dueDate !== undefined ? { dueDate: dueDate ? new Date(dueDate) : null } : {}),
    },
  })
  await logAudit(officerId, 'task_updated', `Task ${id} updated.`)
  sendSuccess(res, updated, 'Task updated.')
}

// ---------- Daily work reports ----------

export async function listWorkReports(req: Request, res: Response) {
  const officerId = req.demoUser!.id
  const reports = await prisma.dailyWorkReport.findMany({
    where: { officerId },
    orderBy: { reportDate: 'desc' },
  })
  sendSuccess(res, reports)
}

export async function submitWorkReport(req: Request, res: Response) {
  const officerId = req.demoUser!.id
  const { reportDate, summary } = req.body as { reportDate: string; summary: string }

  const date = new Date(reportDate)
  const startOfDay = new Date(date.getFullYear(), date.getMonth(), date.getDate())
  const endOfDay = new Date(startOfDay.getTime() + 24 * 60 * 60 * 1000)

  const existing = await prisma.dailyWorkReport.findFirst({
    where: { officerId, reportDate: { gte: startOfDay, lt: endOfDay } },
  })
  if (existing) {
    throw ApiError.badRequest('A work report for this date has already been submitted.')
  }

  // Snapshot of the day's actual activity, computed server-side (never
  // trusted from client input) at the moment of submission.
  const [visitsCompleted, leadsContacted, applicationsHandled, collectionsPayments] = await Promise.all([
    prisma.fieldVisit.count({
      where: { officerId, status: 'completed', checkOutAt: { gte: startOfDay, lt: endOfDay } },
    }),
    prisma.lead.count({ where: { assignedOfficerId: officerId, updatedAt: { gte: startOfDay, lt: endOfDay } } }),
    prisma.applicationNote.count({
      where: { officerId, createdAt: { gte: startOfDay, lt: endOfDay } },
    }),
    prisma.payment.findMany({
      where: { recordedById: officerId, status: 'recorded', createdAt: { gte: startOfDay, lt: endOfDay } },
    }),
  ])

  const report = await prisma.dailyWorkReport.create({
    data: {
      officerId,
      reportDate: startOfDay,
      visitsCompleted,
      leadsContacted,
      applicationsHandled,
      collectionsAmount: collectionsPayments.reduce((s, p) => s + p.amount, 0),
      summary,
    },
  })
  await logAudit(officerId, 'work_report_submitted', `Daily work report submitted for ${reportDate}.`)
  sendSuccess(res, report, 'Daily work report submitted.', 201)
}

// ---------- Performance ----------

export async function getPerformance(req: Request, res: Response) {
  const officerId = req.demoUser!.id
  const { period } = req.query as { period?: string }
  const now = new Date()
  const resolvedPeriod = period ?? `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
  const [year, month] = resolvedPeriod.split('-').map(Number)
  const periodStart = new Date(year!, month! - 1, 1)
  const periodEnd = new Date(year!, month!, 1)

  const [targets, leadsCount, visitsCompleted, payments, disbursedLoans] = await Promise.all([
    prisma.target.findMany({ where: { officerId, period: resolvedPeriod } }),
    prisma.lead.count({ where: { assignedOfficerId: officerId, createdAt: { gte: periodStart, lt: periodEnd } } }),
    prisma.fieldVisit.count({
      where: { officerId, status: 'completed', checkOutAt: { gte: periodStart, lt: periodEnd } },
    }),
    prisma.payment.findMany({
      where: { recordedById: officerId, status: 'recorded', createdAt: { gte: periodStart, lt: periodEnd } },
    }),
    prisma.loan.count({
      where: { application: { assignedOfficerId: officerId }, disbursedAt: { gte: periodStart, lt: periodEnd } },
    }),
  ])

  const actualsByMetric: Record<string, number> = {
    leads: leadsCount,
    visits: visitsCompleted,
    collections: payments.reduce((s, p) => s + p.amount, 0),
    disbursement: disbursedLoans,
  }

  const targetProgress = targets.map((t) => ({
    ...t,
    actualValue: actualsByMetric[t.metric] ?? 0,
    progressPercent:
      t.targetValue > 0 ? Math.min(100, Math.round(((actualsByMetric[t.metric] ?? 0) / t.targetValue) * 100)) : 0,
  }))

  sendSuccess(res, { period: resolvedPeriod, actuals: actualsByMetric, targets: targetProgress })
}

// ---------- Collections ----------

export async function listCollections(req: Request, res: Response) {
  const officerId = req.demoUser!.id
  const collections = await prisma.repayment.findMany({
    where: { loan: { customer: { assignedOfficerId: officerId } }, status: { in: ['due', 'partial'] } },
    include: { loan: { include: { customer: { include: { user: true } }, product: true } } },
    orderBy: { dueDate: 'asc' },
  })
  sendSuccess(res, collections)
}

export async function simulateCollection(req: Request, res: Response) {
  const officerId = req.demoUser!.id
  const id = req.params.id as string

  const repayment = await prisma.repayment.findFirst({
    where: { id, loan: { customer: { assignedOfficerId: officerId } } },
    include: { loan: true },
  })
  if (!repayment) throw ApiError.notFound(`No due collection found with id "${id}".`)
  if (repayment.status === 'paid') {
    throw ApiError.badRequest('This collection has already been recorded as paid.')
  }

  // Delegates to the shared payment-allocation engine (src/services/collections.ts)
  // introduced in Phase 8 — the single source of truth for every repayment,
  // whether a full legacy "simulate" collection like this one, or the newer
  // full/partial/advance flows exposed via /officer/loans/:loanId/collect.
  const { payment, loan } = await recordPayment({
    loanId: repayment.loanId,
    amount: repayment.amount - repayment.paidAmount,
    mode: 'cash',
    recordedById: officerId,
    recordedByRole: 'officer',
  })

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

  await logAudit(
    officerId,
    'collection_simulated',
    `Collected ${repayment.amount} for repayment ${id} (demo payment, no real transaction).`,
  )

  const updatedRepayment = await prisma.repayment.findUniqueOrThrow({ where: { id } })

  sendSuccess(
    res,
    updatedRepayment,
    'Demo collection recorded successfully. No real payment was processed.',
  )
}

// ---------- Applications ----------

export async function listApplications(req: Request, res: Response) {
  const officerId = req.demoUser!.id
  const applications = await prisma.loanApplication.findMany({
    where: { assignedOfficerId: officerId },
    include: { product: true, customer: { include: { user: true } } },
    orderBy: { createdAt: 'desc' },
  })
  sendSuccess(res, applications)
}

export async function getApplicationById(req: Request, res: Response) {
  const officerId = req.demoUser!.id
  const id = req.params.id as string
  const application = await prisma.loanApplication.findFirst({
    where: { id, assignedOfficerId: officerId },
    include: {
      product: true,
      customer: { include: { user: true, documents: true } },
      notes: { orderBy: { createdAt: 'desc' } },
      agreement: true,
      timelineEvents: { orderBy: { createdAt: 'asc' } },
    },
  })
  if (!application) throw ApiError.notFound(`No application found with id "${id}" assigned to you.`)
  sendSuccess(res, application)
}

export async function addApplicationNote(req: Request, res: Response) {
  const officerId = req.demoUser!.id
  const id = req.params.id as string
  const { note } = req.body as { note: string }

  const application = await prisma.loanApplication.findFirst({
    where: { id, assignedOfficerId: officerId },
  })
  if (!application) throw ApiError.notFound(`No application found with id "${id}" assigned to you.`)

  // Adding a field verification note is how the field-visit step of the
  // lifecycle is recorded, so it also advances the application from
  // "credit_assessment" into "field_verification" the first time an officer
  // files one. Already-later stages are left untouched (notes may be added
  // at any point for context without re-triggering a transition).
  const canAdvanceToFieldVerification = application.currentStage === 'credit_assessment'

  await prisma.$transaction(async (tx) => {
    await tx.applicationNote.create({ data: { applicationId: id, officerId, note } })
    if (canAdvanceToFieldVerification) {
      await tx.loanApplication.update({
        where: { id },
        data: { currentStage: 'field_verification' },
      })
    }
    await recordTimelineEvent(tx, {
      applicationId: id,
      actorId: officerId,
      actorRole: 'officer',
      eventType: 'field_verification_note',
      title: 'Field verification note added',
      description: note,
    })
  })
  await logAudit(officerId, 'application_note_added', `Note added to application ${id}.`)

  const updated = await prisma.loanApplication.findUnique({
    where: { id },
    include: { notes: { orderBy: { createdAt: 'desc' } } },
  })
  sendSuccess(res, updated, 'Verification note added.')
}

export async function runCreditAssessment(req: Request, res: Response) {
  const officerId = req.demoUser!.id
  const id = req.params.id as string

  const application = await prisma.loanApplication.findFirst({
    where: { id, assignedOfficerId: officerId },
    include: { customer: { include: { loans: true } }, product: true },
  })
  if (!application) throw ApiError.notFound(`No application found with id "${id}" assigned to you.`)
  if (!application.customer) {
    throw ApiError.badRequest('Credit assessment requires a registered customer profile on this application.')
  }

  assertStageTransition(application.currentStage, 'credit_assessment')

  const monthlyObligations = application.customer.loans
    .filter((loan) => loan.status === 'active')
    .reduce((sum, loan) => sum + loan.emi, 0)

  const ageYears = Math.max(
    0,
    Math.floor((Date.now() - new Date(application.customer.dob).getTime()) / (365.25 * 24 * 60 * 60 * 1000)),
  )

  const result = checkEligibility({
    monthlyIncome: application.customer.monthlyIncome,
    monthlyObligations,
    age: ageYears,
    requestedAmount: application.requestedAmount,
    // Phase 12.2: a product can configure its own FOIR ceiling; falls back
    // to the global default exactly as before when unset.
    maxFoirPercentOverride: application.product.maxFoirPercent,
  })

  const updated = await prisma.$transaction(async (tx) => {
    const next = await tx.loanApplication.update({
      where: { id },
      data: {
        currentStage: 'credit_assessment',
        eligibilityChecked: true,
        eligibleAtAssessment: result.eligible,
        estimatedMaxLoan: result.estimatedMaxLoan,
        foirPercent: result.foirPercent,
      },
    })
    await recordTimelineEvent(tx, {
      applicationId: id,
      actorId: officerId,
      actorRole: 'officer',
      eventType: 'eligibility_checked',
      title: result.eligible ? 'Credit assessment passed (indicative)' : 'Credit assessment flagged (indicative)',
      description: `Estimated max eligible loan ₹${result.estimatedMaxLoan}, FOIR ${result.foirPercent}%.${
        result.reasons.length ? ` ${result.reasons.join(' ')}` : ''
      }`,
    })
    return next
  })

  await logAudit(officerId, 'application_credit_assessment', `Credit assessment run for application ${id}.`)

  sendSuccess(res, updated, 'Credit assessment completed (indicative, demo calculation only).')
}

export async function recommendApplication(req: Request, res: Response) {
  const officerId = req.demoUser!.id
  const id = req.params.id as string
  const { action, reason } = req.body as { action: 'recommend' | 'reject' | 'return'; reason?: string }

  const application = await prisma.loanApplication.findFirst({
    where: { id, assignedOfficerId: officerId },
  })
  if (!application) throw ApiError.notFound(`No application found with id "${id}" assigned to you.`)

  if (!application.eligibilityChecked && action !== 'reject') {
    throw ApiError.badRequest('Run credit assessment before recommending or returning this application.')
  }

  const stageMap: Record<string, 'recommended_for_review' | 'rejected' | 'returned_to_customer'> = {
    recommend: 'recommended_for_review',
    reject: 'rejected',
    return: 'returned_to_customer',
  }
  const nextStage = stageMap[action]!
  assertStageTransition(application.currentStage, nextStage)

  const updated = await prisma.$transaction(async (tx) => {
    const next = await tx.loanApplication.update({
      where: { id },
      data: {
        currentStage: nextStage,
        recommendationStatus: action,
        recommendationReason: reason ?? null,
        status: action === 'reject' ? 'rejected' : application.status,
      },
    })
    await recordTimelineEvent(tx, {
      applicationId: id,
      actorId: officerId,
      actorRole: 'officer',
      eventType: action === 'recommend' ? 'recommended' : action === 'reject' ? 'rejected' : 'returned',
      title:
        action === 'recommend'
          ? 'Recommended for review'
          : action === 'reject'
            ? 'Rejected by field officer'
            : 'Returned to customer',
      description: reason,
    })
    return next
  })

  await logAudit(
    officerId,
    `application_${action}`,
    `Application ${id} marked "${action}"${reason ? ` — ${reason}` : ''}.`,
  )

  sendSuccess(res, updated, `Application ${action === 'recommend' ? 'recommended for review' : action}ed.`)
}

// ---------- Commissions ----------

export async function listCommissions(req: Request, res: Response) {
  const officerId = req.demoUser!.id
  const commissions = await prisma.commission.findMany({
    where: { officerId },
    orderBy: { month: 'desc' },
  })
  sendSuccess(res, commissions)
}

export async function getCommissionStatement(req: Request, res: Response) {
  const officerId = req.demoUser!.id
  const statement = await buildCommissionStatement({ officerId })
  sendSuccess(res, statement)
}

// ---------- Profile ----------

export async function getProfile(req: Request, res: Response) {
  const officerId = req.demoUser!.id
  const profile = await getOfficerProfileOrThrow(officerId)
  sendSuccess(res, { ...profile, name: req.demoUser!.name, email: req.demoUser!.email })
}

// ---------- Phase 11: Notifications (officer had none before — Notification.officerId has existed since Phase 10) ----------

export async function listNotifications(req: Request, res: Response) {
  const officerId = req.demoUser!.id
  const notifications = await prisma.notification.findMany({
    where: { officerId },
    orderBy: { createdAt: 'desc' },
  })
  sendSuccess(res, notifications)
}

export async function markNotificationRead(req: Request, res: Response) {
  const officerId = req.demoUser!.id
  const id = req.params.id as string
  const notification = await prisma.notification.findFirst({ where: { id, officerId } })
  if (!notification) throw ApiError.notFound(`No notification found with id "${id}".`)
  const updated = await prisma.notification.update({ where: { id }, data: { read: true } })
  sendSuccess(res, updated, 'Notification marked as read.')
}

export async function markAllNotificationsRead(req: Request, res: Response) {
  const officerId = req.demoUser!.id
  const result = await prisma.notification.updateMany({
    where: { officerId, read: false },
    data: { read: true },
  })
  sendSuccess(res, { updatedCount: result.count }, 'All notifications marked as read.')
}
