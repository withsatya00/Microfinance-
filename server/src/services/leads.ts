import type { Prisma } from '@prisma/client'
import { prisma } from './prismaClient.js'
import { ApiError } from '../utils/ApiError.js'
import { recordTimelineEvent } from './loanLifecycle.js'

const OPEN_LEAD_STATUSES = ['new', 'contacted', 'qualified']

/**
 * Hard duplicate-lead guard, shared by the officer-created and DSA-referred
 * lead creation paths: if any *open* lead (not yet lost or converted) already
 * exists for this mobile number — regardless of which officer or partner it
 * belongs to — creation is rejected rather than silently creating a second
 * lead for the same prospect. Lost/converted leads don't block a fresh one
 * (a previously-lost prospect can legitimately be re-approached).
 */
export async function assertNoDuplicateLead(mobile: string) {
  const existing = await prisma.lead.findFirst({
    where: { mobile, status: { in: OPEN_LEAD_STATUSES } },
  })
  if (existing) {
    throw ApiError.badRequest(
      `A lead for mobile number ${mobile} already exists (status "${existing.status}", id ${existing.id}). Duplicate leads are not allowed.`,
      { mobile: 'An open lead already exists for this mobile number.' },
    )
  }
}

export interface ConvertLeadInput {
  leadId: string
  officerId: string
  productSlug: string
  requestedAmount: number
  tenureMonths: number
  purpose: string
}

/**
 * Converts a lead directly into a LoanApplication — the walk-in/field-sourced
 * equivalent of the customer self-service `createLoanApplication` endpoint.
 * LoanApplication.customerId is intentionally nullable (see schema) to
 * support exactly this: an application with no backing customer portal
 * account yet. Referral attribution (source/referredByPartnerId) is carried
 * forward from the lead onto the application so the commission engine can
 * find it later at disbursement.
 */
export async function convertLeadToApplication(input: ConvertLeadInput) {
  return prisma.$transaction(async (tx: Prisma.TransactionClient) => {
    const lead = await tx.lead.findFirst({ where: { id: input.leadId, assignedOfficerId: input.officerId } })
    if (!lead) throw ApiError.notFound(`No lead found with id "${input.leadId}" assigned to you.`)
    if (lead.status === 'converted') {
      throw ApiError.badRequest('This lead has already been converted to an application.')
    }

    const product = await tx.loanProduct.findUnique({ where: { slug: input.productSlug } })
    if (!product) {
      throw ApiError.badRequest('Invalid loan product selected.', { productSlug: 'Unknown product slug.' })
    }

    const referenceCode = `TVX-APP-${Math.floor(100000 + Math.random() * 900000)}`
    const application = await tx.loanApplication.create({
      data: {
        referenceCode,
        productId: product.id,
        fullName: lead.fullName,
        mobile: lead.mobile,
        email: lead.email,
        requestedAmount: input.requestedAmount,
        tenureMonths: input.tenureMonths,
        purpose: input.purpose,
        status: 'pending',
        currentStage: 'submitted',
        assignedOfficerId: input.officerId,
        referredByPartnerId: lead.referredByPartnerId,
        productVersionAtSubmission: product.version,
      },
    })

    await tx.lead.update({
      where: { id: lead.id },
      data: { status: 'converted', convertedApplicationId: application.id },
    })

    await recordTimelineEvent(tx, {
      applicationId: application.id,
      actorId: input.officerId,
      actorRole: 'officer',
      eventType: 'submitted',
      title: 'Application created from lead conversion',
      description: `Converted from lead ${lead.id} (${lead.fullName}). Requested ₹${input.requestedAmount} for ${input.tenureMonths} months.`,
    })

    return application
  })
}
