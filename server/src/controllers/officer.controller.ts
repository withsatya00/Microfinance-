import type { Request, Response } from 'express'
import { prisma } from '../services/prismaClient.js'
import { sendSuccess } from '../utils/apiResponse.js'
import { ApiError } from '../utils/ApiError.js'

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

  sendSuccess(res, {
    assignedLeadsCount: leads.length,
    todaysVisitsCount: visitsToday.filter((v) => isSameDay(v.scheduledDate)).length,
    pendingApplicationsCount: applications.filter((a) => a.status === 'pending').length,
    collectionsDueTodayCount: collectionsDueToday.length,
    completedKycCount,
    monthlyCommission,
    todaysVisits: visitsToday.filter((v) => isSameDay(v.scheduledDate)),
    recentLeads: leads.slice(0, 5),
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

  const lead = await prisma.lead.create({
    data: {
      ...rest,
      assignedOfficerId: officerId,
      productId,
      nextFollowUpDate: nextFollowUpDate ? new Date(nextFollowUpDate) : undefined,
    },
  })

  await logAudit(officerId, 'lead_created', `Lead ${lead.id} (${lead.fullName}) created.`)
  sendSuccess(res, lead, 'Lead created successfully.', 201)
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
    include: { user: true, loans: true },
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
    },
  })
  if (!customer) throw ApiError.notFound(`No customer found with id "${id}" assigned to you.`)
  sendSuccess(res, customer)
}

// ---------- Field Visits ----------

export async function listVisits(req: Request, res: Response) {
  const officerId = req.demoUser!.id
  const visits = await prisma.fieldVisit.findMany({
    where: { officerId },
    include: { customer: { include: { user: true } } },
    orderBy: { scheduledDate: 'asc' },
  })
  sendSuccess(res, visits)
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

  const updated = await prisma.fieldVisit.update({
    where: { id },
    data: { checkInAt: new Date(), gpsVerified: true, status: 'scheduled' },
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

// ---------- Collections ----------

export async function listCollections(req: Request, res: Response) {
  const officerId = req.demoUser!.id
  const collections = await prisma.repayment.findMany({
    where: { loan: { customer: { assignedOfficerId: officerId } }, status: 'due' },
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

  const receiptNo = `RCPT-FO-${Math.floor(10000 + Math.random() * 90000)}`

  const [updatedRepayment] = await prisma.$transaction([
    prisma.repayment.update({
      where: { id },
      data: { status: 'paid', paidDate: new Date(), receiptNo, method: 'Cash (Demo)' },
    }),
    prisma.loan.update({
      where: { id: repayment.loanId },
      data: {
        paidAmount: { increment: repayment.amount },
        outstandingAmount: { decrement: repayment.amount },
      },
    }),
  ])

  await logAudit(
    officerId,
    'collection_simulated',
    `Collected ${repayment.amount} for repayment ${id} (demo payment, no real transaction).`,
  )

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

  await prisma.applicationNote.create({ data: { applicationId: id, officerId, note } })
  await logAudit(officerId, 'application_note_added', `Note added to application ${id}.`)

  const updated = await prisma.loanApplication.findUnique({
    where: { id },
    include: { notes: { orderBy: { createdAt: 'desc' } } },
  })
  sendSuccess(res, updated, 'Verification note added.')
}

export async function recommendApplication(req: Request, res: Response) {
  const officerId = req.demoUser!.id
  const id = req.params.id as string
  const { action, reason } = req.body as { action: 'recommend' | 'reject' | 'return'; reason?: string }

  const application = await prisma.loanApplication.findFirst({
    where: { id, assignedOfficerId: officerId },
  })
  if (!application) throw ApiError.notFound(`No application found with id "${id}" assigned to you.`)

  const stageMap: Record<string, string> = {
    recommend: 'recommended_for_review',
    reject: 'rejected',
    return: 'returned_to_customer',
  }

  const updated = await prisma.loanApplication.update({
    where: { id },
    data: {
      currentStage: stageMap[action],
      recommendationStatus: action,
      recommendationReason: reason ?? null,
      status: action === 'reject' ? 'rejected' : application.status,
    },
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

// ---------- Profile ----------

export async function getProfile(req: Request, res: Response) {
  const officerId = req.demoUser!.id
  const profile = await getOfficerProfileOrThrow(officerId)
  sendSuccess(res, { ...profile, name: req.demoUser!.name, email: req.demoUser!.email })
}
