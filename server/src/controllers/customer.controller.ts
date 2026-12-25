import type { Request, Response } from 'express'
import { prisma } from '../services/prismaClient.js'
import { sendSuccess } from '../utils/apiResponse.js'
import { ApiError } from '../utils/ApiError.js'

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
  const { productSlug, fullName, mobile, email, requestedAmount, tenureMonths, purpose } =
    req.body as {
      productSlug: string
      fullName: string
      mobile: string
      email?: string
      requestedAmount: number
      tenureMonths: number
      purpose: string
    }

  const product = await prisma.loanProduct.findUnique({ where: { slug: productSlug } })
  if (!product) {
    throw ApiError.badRequest('Invalid loan product selected.', { productSlug: 'Unknown product slug.' })
  }

  const referenceCode = `TVX-APP-${Math.floor(100000 + Math.random() * 900000)}`

  const application = await prisma.loanApplication.create({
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
    },
  })

  sendSuccess(
    res,
    { referenceCode: application.referenceCode },
    'Loan application submitted. This is a demo confirmation — no real credit assessment, KYC or disbursement has taken place.',
    201,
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
