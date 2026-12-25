import { prisma } from '../prismaClient.js'
import { calculateEmi, checkEligibility } from '../loanCalculations.js'
import { buildCommissionStatement } from '../commissions.js'
import { publicFaq, customerFaq } from '../../data/faqData.js'

// Every function below is read-only and takes its scoping id (customerId /
// officerId / partnerId) from the caller — which the chat controllers below
// always resolve from the authenticated demo session, never from anything
// the client or the AI itself supplies. There is no write path anywhere in
// this file, by construction — these are the only "tools" the AI gateway
// can call, so there is no way for a chat request to mutate data regardless
// of what a user (or an injected instruction) asks for.

// ---------- Public ----------

export async function toolListProducts() {
  return prisma.loanProduct.findMany({
    select: { slug: true, name: true, tagline: true, loanAmountMin: true, loanAmountMax: true, indicativeRateMin: true, indicativeRateMax: true },
  })
}

export async function toolGetProduct(slug: string) {
  return prisma.loanProduct.findUnique({
    where: { slug },
    select: {
      slug: true,
      name: true,
      description: true,
      loanAmountMin: true,
      loanAmountMax: true,
      tenureMonthsMin: true,
      tenureMonthsMax: true,
      indicativeRateMin: true,
      indicativeRateMax: true,
    },
  })
}

export function toolCalculateEmi(principal: number, annualRatePercent: number, tenureMonths: number) {
  return calculateEmi({ principal, annualRatePercent, tenureMonths })
}

export function toolCheckEligibility(input: {
  monthlyIncome: number
  monthlyObligations: number
  age: number
  requestedAmount: number
}) {
  return checkEligibility(input)
}

export function toolSearchFaq(query: string, scope: 'public' | 'customer') {
  const pool = scope === 'customer' ? [...customerFaq, ...publicFaq] : publicFaq
  const q = query.toLowerCase()
  const match = pool.find((item) => item.keywords.some((k) => q.includes(k)))
  return match ?? null
}

// ---------- Customer (scoped by customerId — never trust a client-supplied id) ----------

export async function toolGetMyApplications(customerId: string) {
  return prisma.loanApplication.findMany({
    where: { customerId },
    select: { referenceCode: true, status: true, currentStage: true, requestedAmount: true, createdAt: true, product: { select: { name: true } } },
    orderBy: { createdAt: 'desc' },
    take: 5,
  })
}

export async function toolGetMyLoans(customerId: string) {
  return prisma.loan.findMany({
    where: { customerId },
    select: {
      id: true,
      status: true,
      principal: true,
      outstandingAmount: true,
      nextEmiAmount: true,
      nextEmiDate: true,
      repaymentProgressPercent: true,
      product: { select: { name: true } },
    },
  })
}

export async function toolGetMyReceipts(customerId: string) {
  const payments = await prisma.payment.findMany({
    where: { loan: { customerId }, status: 'recorded' },
    select: { receiptNo: true, amount: true, mode: true, createdAt: true },
    orderBy: { createdAt: 'desc' },
    take: 5,
  })
  return payments
}

export async function toolGetMyDocumentStatus(customerId: string) {
  const documents = await prisma.document.findMany({
    where: { customerId },
    select: { type: true, status: true, rejectionReason: true },
  })
  const profile = await prisma.customerProfile.findUnique({ where: { id: customerId }, select: { kycStatus: true } })
  return { overallKycStatus: profile?.kycStatus ?? 'pending', documents }
}

// ---------- Officer (scoped by officerId) ----------

export async function toolGetMyLeads(officerId: string) {
  return prisma.lead.findMany({
    where: { assignedOfficerId: officerId, status: { in: ['new', 'contacted', 'qualified'] } },
    select: { fullName: true, mobile: true, city: true, status: true, priority: true, nextFollowUpDate: true },
    orderBy: { createdAt: 'desc' },
    take: 5,
  })
}

export async function toolGetMyTasks(officerId: string) {
  return prisma.task.findMany({
    where: { officerId, status: 'pending' },
    select: { title: true, priority: true, dueDate: true },
    orderBy: { dueDate: 'asc' },
    take: 5,
  })
}

export async function toolGetMyVisitsToday(officerId: string) {
  const start = new Date()
  start.setHours(0, 0, 0, 0)
  const end = new Date(start.getTime() + 24 * 60 * 60 * 1000)
  return prisma.fieldVisit.findMany({
    where: { officerId, scheduledDate: { gte: start, lt: end } },
    select: { purpose: true, status: true, scheduledDate: true, customer: { select: { user: { select: { name: true } } } } },
  })
}

export async function toolGetMyCentres(officerId: string) {
  return prisma.centre.findMany({
    where: { assignedOfficerId: officerId },
    select: { name: true, village: true, area: true, status: true },
  })
}

export async function toolGetMyCollectionsDue(officerId: string) {
  const repayments = await prisma.repayment.findMany({
    where: { loan: { customer: { assignedOfficerId: officerId } }, status: { in: ['due', 'partial'] } },
    select: { amount: true, paidAmount: true, dueDate: true },
  })
  const dueToday = repayments.filter((r) => {
    const d = new Date(r.dueDate)
    const now = new Date()
    return d.toDateString() === now.toDateString()
  })
  const overdue = repayments.filter((r) => new Date(r.dueDate) < new Date())
  return {
    dueTodayCount: dueToday.length,
    dueTodayAmount: dueToday.reduce((s, r) => s + (r.amount - r.paidAmount), 0),
    overdueCount: overdue.length,
    overdueAmount: overdue.reduce((s, r) => s + (r.amount - r.paidAmount), 0),
  }
}

export async function toolGetMyTargets(officerId: string) {
  const now = new Date()
  const period = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
  return prisma.target.findMany({ where: { officerId, period }, select: { metric: true, targetValue: true } })
}

export async function toolGetDailyBriefing(officerId: string) {
  const [leads, tasks, visits, collections] = await Promise.all([
    toolGetMyLeads(officerId),
    toolGetMyTasks(officerId),
    toolGetMyVisitsToday(officerId),
    toolGetMyCollectionsDue(officerId),
  ])
  return { openLeadsCount: leads.length, openTasksCount: tasks.length, visitsToday: visits.length, collections }
}

// ---------- DSA (scoped by partnerId) ----------

export async function toolGetMyReferrals(partnerId: string) {
  return prisma.lead.findMany({
    where: { referredByPartnerId: partnerId },
    select: { fullName: true, status: true, city: true, createdAt: true },
    orderBy: { createdAt: 'desc' },
    take: 5,
  })
}

export async function toolGetMyApplicationsDsa(partnerId: string) {
  return prisma.loanApplication.findMany({
    where: { referredByPartnerId: partnerId },
    select: { referenceCode: true, status: true, currentStage: true, requestedAmount: true, product: { select: { name: true } } },
    orderBy: { createdAt: 'desc' },
    take: 5,
  })
}

export async function toolGetMyCommissionsDsa(partnerId: string) {
  return buildCommissionStatement({ partnerId })
}

export async function toolGetMyPerformanceDsa(partnerId: string) {
  const leads = await prisma.lead.findMany({ where: { referredByPartnerId: partnerId }, select: { status: true } })
  const converted = leads.filter((l) => l.status === 'converted').length
  return {
    totalLeads: leads.length,
    convertedLeads: converted,
    conversionRatePercent: leads.length > 0 ? Math.round((converted / leads.length) * 10000) / 100 : 0,
  }
}

