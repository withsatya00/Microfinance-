import type { Request, Response } from 'express'
import { prisma } from '../services/prismaClient.js'
import { sendSuccess } from '../utils/apiResponse.js'
import { ApiError } from '../utils/ApiError.js'
import { assertNoDuplicateLead } from '../services/leads.js'
import { buildCommissionStatement } from '../services/commissions.js'
import { dispatchEventCommunication } from '../services/communication/events.js'

function logAudit(userId: string, action: string, details?: string) {
  return prisma.auditLog.create({ data: { userId, action, details } })
}

async function getPartnerProfileOrThrow(userId: string) {
  const profile = await prisma.dsaPartnerProfile.findUnique({ where: { userId } })
  if (!profile) throw ApiError.notFound('No DSA partner profile found for this demo user.')
  return profile
}

async function getApprovedPartnerOrThrow(userId: string) {
  const profile = await getPartnerProfileOrThrow(userId)
  if (profile.status !== 'approved') {
    throw ApiError.forbidden(
      `Your partner application is "${profile.status}". This action requires an approved partner account.`,
    )
  }
  return profile
}

// ---------- Public registration ----------

export async function registerDsaPartner(req: Request, res: Response) {
  const { fullName, email, mobile, panMasked, aadhaarMasked, addressLine, city, state, pincode, firmName } =
    req.body as {
      fullName: string
      email: string
      mobile: string
      panMasked: string
      aadhaarMasked: string
      addressLine: string
      city: string
      state: string
      pincode: string
      firmName?: string
    }

  const existingEmail = await prisma.user.findUnique({ where: { email } })
  if (existingEmail) {
    throw ApiError.badRequest('An account with this email already exists.', { email: 'Email already registered.' })
  }

  const referralCode = `DSA-${Math.random().toString(36).slice(2, 8).toUpperCase()}`

  const { user, partner } = await prisma.$transaction(async (tx) => {
    const createdUser = await tx.user.create({ data: { email, name: fullName, role: 'dsa' } })
    const createdPartner = await tx.dsaPartnerProfile.create({
      data: {
        userId: createdUser.id,
        mobile,
        panMasked,
        aadhaarMasked,
        addressLine,
        city,
        state,
        pincode,
        firmName,
        referralCode,
        status: 'pending',
      },
    })
    return { user: createdUser, partner: createdPartner }
  })

  await logAudit(user.id, 'dsa_partner_registered', `DSA partner ${partner.id} (${fullName}) registered — pending approval.`)
  await dispatchEventCommunication({
    eventType: 'registration',
    dedupSuffix: partner.id,
    recipient: { partnerId: partner.id },
    variables: { name: fullName, referralCode: partner.referralCode },
  })
  sendSuccess(
    res,
    { id: partner.id, userId: user.id, referralCode: partner.referralCode, status: partner.status },
    'Registration received. Your partner account is pending approval — this is a demo review, not a real KYC check.',
    201,
  )
}

// ---------- Dashboard & profile ----------

export async function getDashboard(req: Request, res: Response) {
  const partner = await getPartnerProfileOrThrow(req.demoUser!.id)

  const [leads, applications, statement] = await Promise.all([
    prisma.lead.findMany({ where: { referredByPartnerId: partner.id } }),
    prisma.loanApplication.findMany({ where: { referredByPartnerId: partner.id } }),
    buildCommissionStatement({ partnerId: partner.id }),
  ])

  sendSuccess(res, {
    status: partner.status,
    referralCode: partner.referralCode,
    totalLeads: leads.length,
    convertedLeads: leads.filter((l) => l.status === 'converted').length,
    pendingLeads: leads.filter((l) => ['new', 'contacted', 'qualified'].includes(l.status)).length,
    totalApplications: applications.length,
    disbursedApplications: applications.filter((a) => a.status === 'disbursed').length,
    commissionTotals: statement.totals,
    netPayableCommission: statement.netPayable,
    recentLeads: leads.slice(0, 5),
  })
}

export async function getProfile(req: Request, res: Response) {
  const partner = await getPartnerProfileOrThrow(req.demoUser!.id)
  sendSuccess(res, { ...partner, name: req.demoUser!.name, email: req.demoUser!.email })
}

export async function updateProfile(req: Request, res: Response) {
  const partner = await getPartnerProfileOrThrow(req.demoUser!.id)
  const updated = await prisma.dsaPartnerProfile.update({ where: { id: partner.id }, data: req.body })
  sendSuccess(res, updated, 'Profile updated.')
}

export async function getReferral(req: Request, res: Response) {
  const partner = await getPartnerProfileOrThrow(req.demoUser!.id)
  sendSuccess(res, {
    referralCode: partner.referralCode,
    referralPath: `/apply?ref=${partner.referralCode}`,
    status: partner.status,
  })
}

// ---------- Leads (own referrals only) ----------

export async function listLeads(req: Request, res: Response) {
  const partner = await getPartnerProfileOrThrow(req.demoUser!.id)
  const { status } = req.query as { status?: string }
  const leads = await prisma.lead.findMany({
    where: { referredByPartnerId: partner.id, ...(status ? { status } : {}) },
    include: { product: true },
    orderBy: { createdAt: 'desc' },
  })
  sendSuccess(res, leads)
}

export async function submitLead(req: Request, res: Response) {
  const partner = await getApprovedPartnerOrThrow(req.demoUser!.id)
  const { productSlug, ...rest } = req.body as {
    fullName: string
    mobile: string
    email?: string
    productSlug?: string
    requestedAmount?: number
    city: string
    notes?: string
  }

  let productId: string | undefined
  if (productSlug) {
    const product = await prisma.loanProduct.findUnique({ where: { slug: productSlug } })
    if (!product) throw ApiError.badRequest('Invalid loan product selected.', { productSlug: 'Unknown product slug.' })
    productId = product.id
  }

  await assertNoDuplicateLead(rest.mobile)

  // Referred leads land with the same pool-assignment officer as any other
  // new lead would — the least-loaded officer, so DSA referrals don't all
  // pile onto one officer. Falls back to the first officer if none exist
  // with leads yet (seed-data edge case only).
  const officerLoad = await prisma.lead.groupBy({ by: ['assignedOfficerId'], _count: true })
  const officers = await prisma.user.findMany({ where: { role: 'officer' } })
  if (officers.length === 0) throw ApiError.badRequest('No field officer is available to assign this lead to.')
  const loadByOfficer = new Map(officerLoad.map((row) => [row.assignedOfficerId, row._count]))
  const leastLoadedOfficer = officers.reduce((min, o) =>
    (loadByOfficer.get(o.id) ?? 0) < (loadByOfficer.get(min.id) ?? 0) ? o : min,
  )

  const lead = await prisma.lead.create({
    data: {
      ...rest,
      productId,
      assignedOfficerId: leastLoadedOfficer.id,
      source: 'dsa',
      referredByPartnerId: partner.id,
    },
  })

  await logAudit(partner.userId, 'dsa_lead_submitted', `DSA partner ${partner.id} referred lead ${lead.id}.`)
  sendSuccess(res, lead, 'Referral submitted. Your assigned officer will follow up.', 201)
}

// ---------- Applications (limited, non-financial fields only) ----------

export async function listApplications(req: Request, res: Response) {
  const partner = await getPartnerProfileOrThrow(req.demoUser!.id)
  const applications = await prisma.loanApplication.findMany({
    where: { referredByPartnerId: partner.id },
    select: {
      id: true,
      referenceCode: true,
      fullName: true,
      requestedAmount: true,
      tenureMonths: true,
      status: true,
      currentStage: true,
      createdAt: true,
      product: { select: { name: true, slug: true } },
    },
    orderBy: { createdAt: 'desc' },
  })
  sendSuccess(res, applications)
}

// ---------- Commissions ----------

export async function listCommissions(req: Request, res: Response) {
  const partner = await getPartnerProfileOrThrow(req.demoUser!.id)
  const commissions = await prisma.commission.findMany({
    where: { partnerId: partner.id },
    orderBy: { createdAt: 'desc' },
  })
  sendSuccess(res, commissions)
}

export async function getCommissionStatement(req: Request, res: Response) {
  const partner = await getPartnerProfileOrThrow(req.demoUser!.id)
  const statement = await buildCommissionStatement({ partnerId: partner.id })
  sendSuccess(res, statement)
}

// ---------- Performance ----------

export async function getPerformance(req: Request, res: Response) {
  const partner = await getPartnerProfileOrThrow(req.demoUser!.id)
  const [leads, applications] = await Promise.all([
    prisma.lead.findMany({ where: { referredByPartnerId: partner.id } }),
    prisma.loanApplication.findMany({ where: { referredByPartnerId: partner.id } }),
  ])
  const conversionRate = leads.length > 0 ? Math.round((leads.filter((l) => l.status === 'converted').length / leads.length) * 10000) / 100 : 0
  sendSuccess(res, {
    totalLeads: leads.length,
    convertedLeads: leads.filter((l) => l.status === 'converted').length,
    lostLeads: leads.filter((l) => l.status === 'lost').length,
    conversionRatePercent: conversionRate,
    totalApplications: applications.length,
    disbursedApplications: applications.filter((a) => a.status === 'disbursed').length,
  })
}

// ---------- Notifications ----------

export async function listNotifications(req: Request, res: Response) {
  const partner = await getPartnerProfileOrThrow(req.demoUser!.id)
  const notifications = await prisma.notification.findMany({
    where: { partnerId: partner.id },
    orderBy: { createdAt: 'desc' },
  })
  sendSuccess(res, notifications)
}

export async function markNotificationRead(req: Request, res: Response) {
  const partner = await getPartnerProfileOrThrow(req.demoUser!.id)
  const id = req.params.id as string
  const notification = await prisma.notification.findFirst({ where: { id, partnerId: partner.id } })
  if (!notification) throw ApiError.notFound(`No notification found with id "${id}".`)
  const updated = await prisma.notification.update({ where: { id }, data: { read: true } })
  sendSuccess(res, updated, 'Notification marked as read.')
}

export async function markAllNotificationsRead(req: Request, res: Response) {
  const partner = await getPartnerProfileOrThrow(req.demoUser!.id)
  const result = await prisma.notification.updateMany({
    where: { partnerId: partner.id, read: false },
    data: { read: true },
  })
  sendSuccess(res, { updatedCount: result.count }, 'All notifications marked as read.')
}

// ---------- Support ----------

export async function listSupportTickets(req: Request, res: Response) {
  const partner = await getPartnerProfileOrThrow(req.demoUser!.id)
  const tickets = await prisma.supportTicket.findMany({
    where: { partnerId: partner.id },
    orderBy: { createdAt: 'desc' },
    include: { messages: { orderBy: { sentAt: 'asc' } } },
  })
  sendSuccess(res, tickets)
}

export async function createSupportTicket(req: Request, res: Response) {
  const partner = await getPartnerProfileOrThrow(req.demoUser!.id)
  const { subject, category, priority, description } = req.body as {
    subject: string
    category: string
    priority: 'low' | 'medium' | 'high'
    description: string
  }
  const ticketCode = `TVX-PTK-${Math.floor(1000 + Math.random() * 9000)}`
  const ticket = await prisma.supportTicket.create({
    data: {
      ticketCode,
      partnerId: partner.id,
      subject,
      category,
      priority,
      status: 'open',
      messages: { create: { sender: 'partner', text: description } },
    },
    include: { messages: true },
  })
  sendSuccess(res, ticket, 'Support ticket created.', 201)
}

export async function addTicketMessage(req: Request, res: Response) {
  const partner = await getPartnerProfileOrThrow(req.demoUser!.id)
  const id = req.params.id as string
  const { text } = req.body as { text: string }
  const ticket = await prisma.supportTicket.findFirst({ where: { id, partnerId: partner.id } })
  if (!ticket) throw ApiError.notFound(`No support ticket found with id "${id}".`)
  await prisma.ticketMessage.create({ data: { ticketId: ticket.id, sender: 'partner', text } })
  const updated = await prisma.supportTicket.findUnique({
    where: { id: ticket.id },
    include: { messages: { orderBy: { sentAt: 'asc' } } },
  })
  sendSuccess(res, updated, 'Reply sent.')
}
