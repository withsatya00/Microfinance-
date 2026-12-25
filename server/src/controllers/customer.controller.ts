import type { Request, Response } from 'express'
import { prisma } from '../services/prismaClient.js'
import { sendSuccess } from '../utils/apiResponse.js'
import { ApiError } from '../utils/ApiError.js'
import { recordTimelineEvent } from '../services/loanLifecycle.js'
import { recordPayment, buildLoanLedger } from '../services/collections.js'
import { streamReceiptPdf } from '../services/receiptPdf.js'
import { dispatchEventCommunication } from '../services/communication/events.js'

async function getCustomerProfileOrThrow(userId: string) {
  const profile = await prisma.customerProfile.findUnique({ where: { userId } })
  if (!profile) {
    throw ApiError.notFound('No customer profile found for this demo user.')
  }
  return profile
}

export async function getDashboard(req: Request, res: Response) {
  const profile = await getCustomerProfileOrThrow(req.demoUser!.id)

  const loans = await prisma.loan.findMany({
    where: { customerId: profile.id },
    include: { product: true },
  })
  const notifications = await prisma.notification.findMany({
    where: { customerId: profile.id },
    orderBy: { createdAt: 'desc' },
    take: 5,
  })

  const activeLoan = loans.find((loan) => loan.status === 'active') ?? null
  const totalOutstanding = loans
    .filter((loan) => loan.status === 'active')
    .reduce((sum, loan) => sum + loan.outstandingAmount, 0)

  sendSuccess(res, {
    profile: {
      name: req.demoUser!.name,
      kycStatus: profile.kycStatus,
    },
    activeLoan,
    totalOutstanding,
    activeLoanCount: loans.filter((l) => l.status === 'active').length,
    recentNotifications: notifications,
  })
}

export async function listLoans(req: Request, res: Response) {
  const profile = await getCustomerProfileOrThrow(req.demoUser!.id)
  const loans = await prisma.loan.findMany({
    where: { customerId: profile.id },
    include: { product: true },
  })
  sendSuccess(res, loans)
}

export async function getLoanById(req: Request, res: Response) {
  const profile = await getCustomerProfileOrThrow(req.demoUser!.id)
  const id = req.params.id as string

  const loan = await prisma.loan.findFirst({
    where: { id, customerId: profile.id },
    include: { product: true, repayments: { orderBy: { installmentNo: 'asc' } } },
  })

  if (!loan) {
    throw ApiError.notFound(`No loan found with id "${id}" for this customer.`)
  }

  sendSuccess(res, loan)
}

export async function listRepayments(req: Request, res: Response) {
  const profile = await getCustomerProfileOrThrow(req.demoUser!.id)
  const repayments = await prisma.repayment.findMany({
    where: { loan: { customerId: profile.id } },
    orderBy: { dueDate: 'desc' },
    include: { loan: { select: { id: true, product: { select: { name: true } } } } },
  })
  sendSuccess(res, repayments)
}

export async function listDocuments(req: Request, res: Response) {
  const profile = await getCustomerProfileOrThrow(req.demoUser!.id)
  const documents = await prisma.document.findMany({ where: { customerId: profile.id } })
  sendSuccess(res, documents)
}

export async function createLoanApplication(req: Request, res: Response) {
  const profile = await getCustomerProfileOrThrow(req.demoUser!.id)
  const { productSlug, fullName, mobile, email, requestedAmount, tenureMonths, purpose, groupId } =
    req.body as {
      productSlug: string
      fullName: string
      mobile: string
      email?: string
      requestedAmount: number
      tenureMonths: number
      purpose: string
      groupId?: string
    }

  const product = await prisma.loanProduct.findUnique({ where: { slug: productSlug } })
  if (!product) {
    throw ApiError.badRequest('Invalid loan product selected.', { productSlug: 'Unknown product slug.' })
  }

  if (groupId) {
    const membership = await prisma.groupMember.findUnique({
      where: { groupId_customerId: { groupId, customerId: profile.id } },
    })
    if (!membership || membership.status !== 'active') {
      throw ApiError.badRequest(
        'You must be an active, verified member of this group to submit a group-linked application.',
        { groupId: 'Not an active member of this group.' },
      )
    }
  }

  const referenceCode = `TVX-APP-${Math.floor(100000 + Math.random() * 900000)}`

  const application = await prisma.$transaction(async (tx) => {
    const created = await tx.loanApplication.create({
      data: {
        referenceCode,
        customerId: profile.id,
        productId: product.id,
        fullName,
        mobile,
        email,
        requestedAmount,
        tenureMonths,
        purpose,
        status: 'pending',
        currentStage: 'submitted',
        assignedOfficerId: profile.assignedOfficerId,
        groupId,
        productVersionAtSubmission: product.version,
      },
    })
    await recordTimelineEvent(tx, {
      applicationId: created.id,
      customerId: profile.id,
      actorId: req.demoUser!.id,
      actorRole: 'customer',
      eventType: 'submitted',
      title: 'Application submitted',
      description: `Requested ${requestedAmount} for ${tenureMonths} months (${product.name}).`,
    })
    return created
  })

  await dispatchEventCommunication({
    eventType: 'application_submitted',
    dedupSuffix: application.id,
    recipient: { customerId: profile.id },
    variables: { referenceCode: application.referenceCode, amount: String(requestedAmount), productName: product.name },
  })

  sendSuccess(
    res,
    { id: application.id, referenceCode: application.referenceCode },
    'Loan application submitted. This is a demo confirmation — no real credit assessment, KYC or disbursement has taken place.',
    201,
  )
}

export async function listApplications(req: Request, res: Response) {
  const profile = await getCustomerProfileOrThrow(req.demoUser!.id)
  const applications = await prisma.loanApplication.findMany({
    where: { customerId: profile.id },
    include: { product: true },
    orderBy: { createdAt: 'desc' },
  })
  sendSuccess(res, applications)
}

export async function getApplicationById(req: Request, res: Response) {
  const profile = await getCustomerProfileOrThrow(req.demoUser!.id)
  const id = req.params.id as string

  const application = await prisma.loanApplication.findFirst({
    where: { id, customerId: profile.id },
    include: {
      product: true,
      agreement: true,
      timelineEvents: { orderBy: { createdAt: 'asc' } },
    },
  })
  if (!application) {
    throw ApiError.notFound(`No application found with id "${id}" for this customer.`)
  }
  sendSuccess(res, application)
}

export async function uploadDocument(req: Request, res: Response) {
  const profile = await getCustomerProfileOrThrow(req.demoUser!.id)
  const { type, fileName } = req.body as { type: string; fileName?: string }

  const existing = await prisma.document.findFirst({ where: { customerId: profile.id, type } })

  const document = existing
    ? await prisma.document.update({
        where: { id: existing.id },
        data: {
          status: 'pending',
          fileName: fileName ?? `${type.toLowerCase().replace(/\s+/g, '-')}.pdf`,
          uploadedAt: new Date(),
          verifiedById: null,
          verifiedAt: null,
          rejectionReason: null,
        },
      })
    : await prisma.document.create({
        data: {
          customerId: profile.id,
          type,
          status: 'pending',
          fileName: fileName ?? `${type.toLowerCase().replace(/\s+/g, '-')}.pdf`,
          uploadedAt: new Date(),
        },
      })

  await recordTimelineEvent(prisma, {
    customerId: profile.id,
    actorId: req.demoUser!.id,
    actorRole: 'customer',
    eventType: 'document_uploaded',
    title: `${type} uploaded`,
    description: 'Simulated upload — no real file was stored or scanned.',
  })

  sendSuccess(
    res,
    document,
    'Document uploaded (demo). It will be reviewed by your assigned field officer.',
    existing ? 200 : 201,
  )
}

export async function getAgreement(req: Request, res: Response) {
  const profile = await getCustomerProfileOrThrow(req.demoUser!.id)
  const id = req.params.id as string

  const application = await prisma.loanApplication.findFirst({
    where: { id, customerId: profile.id },
    include: { agreement: true, product: true },
  })
  if (!application) {
    throw ApiError.notFound(`No application found with id "${id}" for this customer.`)
  }
  if (!application.agreement) {
    throw ApiError.notFound('No loan agreement has been generated for this application yet.')
  }
  sendSuccess(res, application.agreement)
}

export async function signAgreement(req: Request, res: Response) {
  const profile = await getCustomerProfileOrThrow(req.demoUser!.id)
  const id = req.params.id as string
  const { signedName } = req.body as { signedName: string }

  const application = await prisma.loanApplication.findFirst({
    where: { id, customerId: profile.id },
    include: { agreement: true },
  })
  if (!application) {
    throw ApiError.notFound(`No application found with id "${id}" for this customer.`)
  }
  if (!application.agreement) {
    throw ApiError.notFound('No loan agreement has been generated for this application yet.')
  }
  if (application.agreement.status !== 'pending_signature') {
    throw ApiError.badRequest(
      `This agreement cannot be signed — it is already "${application.agreement.status}".`,
    )
  }

  const [updatedAgreement] = await prisma.$transaction([
    prisma.loanAgreement.update({
      where: { id: application.agreement.id },
      data: { status: 'signed', signedAt: new Date(), signedName },
    }),
    prisma.loanApplication.update({
      where: { id },
      data: { currentStage: 'agreement_signed' },
    }),
  ])
  await recordTimelineEvent(prisma, {
    applicationId: id,
    customerId: profile.id,
    actorId: req.demoUser!.id,
    actorRole: 'customer',
    eventType: 'agreement_signed',
    title: 'Loan agreement signed',
    description: `Signed by ${signedName} (demo e-sign — typed confirmation, not a legal signature).`,
  })

  sendSuccess(res, updatedAgreement, 'Agreement signed (demo). Your loan is ready for disbursement.')
}

const LEGACY_METHOD_TO_MODE: Record<string, 'cash' | 'upi' | 'bank_transfer'> = {
  'Cash (Demo)': 'cash',
  'UPI (Demo)': 'upi',
  'Card (Demo)': 'upi',
  'Bank Transfer (Demo)': 'bank_transfer',
}

export async function payRepayment(req: Request, res: Response) {
  const profile = await getCustomerProfileOrThrow(req.demoUser!.id)
  const loanId = req.params.loanId as string
  const repaymentId = req.params.repaymentId as string
  const body = (req.body ?? {}) as {
    method?: string
    mode?: 'cash' | 'upi' | 'bank_transfer'
    amount?: number
    idempotencyKey?: string
  }

  const repayment = await prisma.repayment.findFirst({
    where: { id: repaymentId, loanId, loan: { customerId: profile.id } },
  })
  if (!repayment) {
    throw ApiError.notFound(`No repayment found with id "${repaymentId}" for this loan.`)
  }
  if (repayment.status === 'paid') {
    throw ApiError.badRequest('This installment has already been paid.')
  }

  const mode = body.mode ?? (body.method ? LEGACY_METHOD_TO_MODE[body.method] : undefined) ?? 'upi'
  const amount = body.amount ?? repayment.amount - repayment.paidAmount

  // Delegates to the shared payment-allocation engine (src/services/collections.ts)
  // — the single source of truth reused by officer collections too.
  const { payment, loan } = await recordPayment({
    loanId,
    amount,
    mode,
    recordedById: req.demoUser!.id,
    recordedByRole: 'customer',
    idempotencyKey: body.idempotencyKey,
  })

  await dispatchEventCommunication({
    eventType: 'repayment_received',
    dedupSuffix: payment.id,
    recipient: { customerId: profile.id },
    variables: { amount: String(payment.amount), receiptNo: payment.receiptNo },
  })
  if (loan.status === 'closed') {
    await dispatchEventCommunication({
      eventType: 'loan_closed',
      dedupSuffix: loan.id,
      recipient: { customerId: profile.id },
      variables: { nocCertificateNo: loan.nocCertificateNo ?? '' },
    })
  }

  sendSuccess(
    res,
    { receiptNo: payment.receiptNo, method: payment.mode, payment, loan },
    'Demo payment recorded successfully. No real transaction was processed.',
  )
}

export async function getNoc(req: Request, res: Response) {
  const profile = await getCustomerProfileOrThrow(req.demoUser!.id)
  const id = req.params.id as string

  const loan = await prisma.loan.findFirst({
    where: { id, customerId: profile.id },
    include: { product: true },
  })
  if (!loan) {
    throw ApiError.notFound(`No loan found with id "${id}" for this customer.`)
  }
  if (!loan.nocIssued) {
    throw ApiError.badRequest('No Objection Certificate is only available once this loan is fully closed.')
  }

  sendSuccess(res, {
    certificateNo: loan.nocCertificateNo,
    issuedAt: loan.nocIssuedAt,
    loanId: loan.id,
    product: loan.product.name,
    principal: loan.principal,
    closedAt: loan.closedAt,
    disclaimer: 'Demo document for presentation purposes only — not a legally valid NOC.',
  })
}

// ---------- Phase 8: Loan ledger & receipts ----------

export async function getCustomerLoanLedger(req: Request, res: Response) {
  const profile = await getCustomerProfileOrThrow(req.demoUser!.id)
  const id = req.params.id as string

  const loan = await prisma.loan.findFirst({ where: { id, customerId: profile.id } })
  if (!loan) throw ApiError.notFound(`No loan found with id "${id}" for this customer.`)

  const ledger = await buildLoanLedger(id)
  sendSuccess(res, ledger)
}

export async function downloadCustomerReceipt(req: Request, res: Response) {
  const profile = await getCustomerProfileOrThrow(req.demoUser!.id)
  const paymentId = req.params.paymentId as string

  const payment = await prisma.payment.findFirst({
    where: { id: paymentId, loan: { customerId: profile.id } },
    include: { loan: { include: { product: true } } },
  })
  if (!payment) throw ApiError.notFound(`No payment found with id "${paymentId}" for this customer.`)

  streamReceiptPdf(res, {
    receiptNo: payment.receiptNo,
    amount: payment.amount,
    mode: payment.mode,
    type: payment.type,
    status: payment.status,
    createdAt: payment.createdAt,
    customerName: req.demoUser!.name,
    loanProductName: payment.loan.product.name,
    loanId: payment.loanId,
  })
}

// ---------- Phase 7: Group membership & meetings ----------

export async function getMyGroup(req: Request, res: Response) {
  const profile = await getCustomerProfileOrThrow(req.demoUser!.id)

  const membership = await prisma.groupMember.findFirst({
    where: { customerId: profile.id, status: { in: ['active', 'pending'] } },
    include: {
      group: {
        include: {
          centre: { select: { id: true, name: true, code: true, village: true, area: true } },
        },
      },
    },
  })
  if (!membership) {
    throw ApiError.notFound('You are not currently part of any lending group.')
  }

  // Fellow members are shown with minimal, non-sensitive fields only — a
  // customer never sees another member's mobile, income, PAN/Aadhaar, etc.
  const members = await prisma.groupMember.findMany({
    where: { groupId: membership.groupId, status: { not: 'rejected' } },
    select: {
      id: true,
      role: true,
      status: true,
      joinedAt: true,
      customerId: true,
      customer: { select: { user: { select: { name: true } } } },
    },
    orderBy: { joinedAt: 'asc' },
  })

  sendSuccess(res, {
    membershipId: membership.id,
    myRole: membership.role,
    myStatus: membership.status,
    group: membership.group,
    members: members.map((m) => ({
      id: m.id,
      name: m.customer.user.name,
      role: m.role,
      status: m.status,
      joinedAt: m.joinedAt,
      isMe: m.customerId === profile.id,
    })),
  })
}

export async function listMyMeetings(req: Request, res: Response) {
  const profile = await getCustomerProfileOrThrow(req.demoUser!.id)

  const membership = await prisma.groupMember.findFirst({
    where: { customerId: profile.id, status: { in: ['active', 'pending'] } },
    select: { groupId: true },
  })
  if (!membership) {
    sendSuccess(res, [])
    return
  }

  const group = await prisma.group.findUnique({ where: { id: membership.groupId } })
  const meetings = await prisma.centreMeeting.findMany({
    where: { centreId: group!.centreId },
    include: { attendance: { where: { customerId: profile.id } } },
    orderBy: { scheduledDate: 'desc' },
  })

  sendSuccess(
    res,
    meetings.map((m) => ({
      id: m.id,
      scheduledDate: m.scheduledDate,
      status: m.status,
      agenda: m.agenda,
      myAttendance: m.attendance[0] ? { present: m.attendance[0].present, note: m.attendance[0].note } : null,
    })),
  )
}

export async function listNotifications(req: Request, res: Response) {
  const profile = await getCustomerProfileOrThrow(req.demoUser!.id)
  const notifications = await prisma.notification.findMany({
    where: { customerId: profile.id },
    orderBy: { createdAt: 'desc' },
  })
  sendSuccess(res, notifications)
}

export async function markNotificationRead(req: Request, res: Response) {
  const profile = await getCustomerProfileOrThrow(req.demoUser!.id)
  const id = req.params.id as string

  const notification = await prisma.notification.findFirst({ where: { id, customerId: profile.id } })
  if (!notification) {
    throw ApiError.notFound(`No notification found with id "${id}" for this customer.`)
  }

  const updated = await prisma.notification.update({ where: { id }, data: { read: true } })
  sendSuccess(res, updated, 'Notification marked as read.')
}

export async function listSupportTickets(req: Request, res: Response) {
  const profile = await getCustomerProfileOrThrow(req.demoUser!.id)
  const tickets = await prisma.supportTicket.findMany({
    where: { customerId: profile.id },
    orderBy: { createdAt: 'desc' },
    include: { messages: { orderBy: { sentAt: 'asc' } } },
  })
  sendSuccess(res, tickets)
}

export async function createSupportTicket(req: Request, res: Response) {
  const profile = await getCustomerProfileOrThrow(req.demoUser!.id)
  const { subject, category, priority, description } = req.body as {
    subject: string
    category: string
    priority: 'low' | 'medium' | 'high'
    description: string
  }

  const ticketCode = `TVX-TCK-${Math.floor(1000 + Math.random() * 9000)}`

  const ticket = await prisma.supportTicket.create({
    data: {
      ticketCode,
      customerId: profile.id,
      subject,
      category,
      priority,
      status: 'open',
      messages: { create: { sender: 'customer', text: description } },
    },
    include: { messages: true },
  })

  sendSuccess(res, ticket, `Support ticket ${ticket.ticketCode} raised successfully.`, 201)
}

export async function addTicketMessage(req: Request, res: Response) {
  const profile = await getCustomerProfileOrThrow(req.demoUser!.id)
  const id = req.params.id as string
  const { text } = req.body as { text: string }

  const ticket = await prisma.supportTicket.findFirst({ where: { id, customerId: profile.id } })
  if (!ticket) {
    throw ApiError.notFound(`No support ticket found with id "${id}" for this customer.`)
  }

  await prisma.ticketMessage.create({ data: { ticketId: ticket.id, sender: 'customer', text } })

  const updated = await prisma.supportTicket.findUnique({
    where: { id: ticket.id },
    include: { messages: { orderBy: { sentAt: 'asc' } } },
  })

  sendSuccess(res, updated, 'Reply sent.')
}

export async function markAllNotificationsRead(req: Request, res: Response) {
  const profile = await getCustomerProfileOrThrow(req.demoUser!.id)
  const result = await prisma.notification.updateMany({
    where: { customerId: profile.id, read: false },
    data: { read: true },
  })
  sendSuccess(res, { updatedCount: result.count }, 'All notifications marked as read.')
}
