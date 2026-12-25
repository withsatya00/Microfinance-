import type { Request, Response } from 'express'
import { prisma } from '../services/prismaClient.js'
import { sendSuccess } from '../utils/apiResponse.js'
import { ApiError } from '../utils/ApiError.js'
import { calculateEmi } from '../services/loanCalculations.js'
import {
  assertStageTransition,
  buildRepaymentScheduleInput,
  recordTimelineEvent,
  roundEmi,
} from '../services/loanLifecycle.js'
import {
  generateCommissionsForLoan,
  approveCommission,
  markCommissionPayable,
  payoutCommission,
  reverseCommission,
  adjustCommission,
  buildCommissionStatement,
} from '../services/commissions.js'
import { runAutomationCycle } from '../services/automation/scheduler.js'
import { dispatchEventCommunication } from '../services/communication/events.js'
import { assertNotSelfTarget, assertMakerChecker, resolveBranchScope } from '../middleware/adminAuth.js'
import { resolveOfficerIdScope, parsePagination } from '../services/admin/scope.js'

function logAudit(userId: string, action: string, details?: string) {
  return prisma.auditLog.create({ data: { userId, action, details } })
}

export async function listApplications(req: Request, res: Response) {
  const { status, stage, productId, officerId, partnerId, from, to } = req.query as {
    status?: string
    stage?: string
    productId?: string
    officerId?: string
    partnerId?: string
    from?: string
    to?: string
  }
  const { page, pageSize } = req.query as { page?: string; pageSize?: string }

  // Backward-compatible: with no page/pageSize, this returns exactly the
  // same plain-array shape it always has (every Phase 1-12.1 test and
  // fixture relies on `data` being an array, not a {items,total} wrapper) —
  // pagination is opt-in via these two params, surfaced as a header, not a
  // body-shape change.
  const branchId = resolveBranchScope(req)
  const officerIdScope = await resolveOfficerIdScope(branchId)

  const where = {
    ...(status ? { status } : {}),
    ...(stage ? { currentStage: stage } : {}),
    ...(productId ? { productId } : {}),
    ...(officerId ? { assignedOfficerId: officerId } : officerIdScope ? { assignedOfficerId: { in: officerIdScope } } : {}),
    ...(partnerId ? { referredByPartnerId: partnerId } : {}),
    ...(from || to ? { createdAt: { ...(from ? { gte: new Date(from) } : {}), ...(to ? { lte: new Date(to) } : {}) } } : {}),
  }

  const pagination = page || pageSize ? parsePagination(req) : null

  const [applications, total] = await Promise.all([
    prisma.loanApplication.findMany({
      where,
      include: { product: true, customer: { include: { user: true } }, agreement: true },
      orderBy: { createdAt: 'desc' },
      ...(pagination ? { skip: pagination.skip, take: pagination.take } : {}),
    }),
    pagination ? prisma.loanApplication.count({ where }) : Promise.resolve(0),
  ])

  if (pagination) res.setHeader('X-Total-Count', String(total))
  sendSuccess(res, applications)
}

export async function getApplicationById(req: Request, res: Response) {
  const id = req.params.id as string
  const branchId = resolveBranchScope(req)
  const officerIdScope = await resolveOfficerIdScope(branchId)

  const application = await prisma.loanApplication.findFirst({
    where: { id, ...(officerIdScope ? { assignedOfficerId: { in: officerIdScope } } : {}) },
    include: {
      product: true,
      customer: { include: { user: true, documents: true } },
      assignedOfficer: true,
      referredByPartner: { include: { user: true } },
      group: { include: { centre: true } },
      notes: { orderBy: { createdAt: 'desc' } },
      agreement: true,
      timelineEvents: { orderBy: { createdAt: 'asc' } },
      loan: true,
    },
  })
  if (!application) throw ApiError.notFound(`No application found with id "${id}" within your authorized scope.`)

  // "Field verification" tab content: this customer's own field visits.
  // FieldVisit links to the customer, not the application itself (one
  // customer can have several applications over time), so this is their
  // most relevant recent visits, not strictly "this application's visit."
  const fieldVisits = application.customerId
    ? await prisma.fieldVisit.findMany({
        where: { customerId: application.customerId },
        orderBy: { scheduledDate: 'desc' },
        take: 10,
      })
    : []

  sendSuccess(res, { ...application, fieldVisits })
}

export async function decideApplication(req: Request, res: Response) {
  const adminId = req.demoUser!.id
  const id = req.params.id as string
  const { decision, reason, approvedAmount, approvedTenureMonths, approvedRate } = req.body as {
    decision: 'approve' | 'reject' | 'return'
    reason?: string
    approvedAmount?: number
    approvedTenureMonths?: number
    approvedRate?: number
  }

  const application = await prisma.loanApplication.findUnique({
    where: { id },
    include: { product: true },
  })
  if (!application) throw ApiError.notFound(`No application found with id "${id}".`)

  if (application.currentStage !== 'recommended_for_review') {
    throw ApiError.badRequest(
      `Application must be in "recommended_for_review" stage before a decision can be made (currently "${application.currentStage}").`,
    )
  }

  if (decision === 'reject') {
    assertStageTransition(application.currentStage, 'rejected')
    const updated = await prisma.$transaction(async (tx) => {
      const next = await tx.loanApplication.update({
        where: { id },
        data: {
          currentStage: 'rejected',
          status: 'rejected',
          decisionById: adminId,
          decisionAt: new Date(),
          decisionReason: reason ?? null,
        },
      })
      await recordTimelineEvent(tx, {
        applicationId: id,
        actorId: adminId,
        actorRole: 'admin',
        eventType: 'rejected',
        title: 'Application rejected',
        description: reason,
      })
      return next
    })
    await logAudit(adminId, 'application_rejected', `Application ${id} rejected${reason ? ` — ${reason}` : ''}.`)
    if (updated.customerId) {
      await dispatchEventCommunication({
        eventType: 'application_decision',
        dedupSuffix: id,
        recipient: { customerId: updated.customerId },
        variables: { referenceCode: updated.referenceCode, decision: 'rejected' },
      })
    }
    return sendSuccess(res, updated, 'Application rejected.')
  }

  if (decision === 'return') {
    // Return-for-correction reuses the existing lifecycle state machine's
    // own "returned_to_customer" stage (already a legal transition from
    // "recommended_for_review" in STAGE_TRANSITIONS) — nothing new was
    // added to the state machine itself, only this admin-facing way in.
    assertStageTransition(application.currentStage, 'returned_to_customer')
    const updated = await prisma.$transaction(async (tx) => {
      const next = await tx.loanApplication.update({
        where: { id },
        data: { currentStage: 'returned_to_customer', decisionReason: reason ?? null },
      })
      await recordTimelineEvent(tx, {
        applicationId: id,
        actorId: adminId,
        actorRole: 'admin',
        eventType: 'returned_for_correction',
        title: 'Returned for correction',
        description: reason,
      })
      return next
    })
    await logAudit(adminId, 'application_returned', `Application ${id} returned for correction${reason ? ` — ${reason}` : ''}.`)
    if (updated.customerId) {
      await dispatchEventCommunication({
        eventType: 'application_decision',
        dedupSuffix: `${id}:returned:${Date.now()}`,
        recipient: { customerId: updated.customerId },
        variables: { referenceCode: updated.referenceCode, decision: 'returned for correction' },
      })
    }
    return sendSuccess(res, updated, 'Application returned to the customer for correction.')
  }

  assertStageTransition(application.currentStage, 'approved')

  const finalAmount = approvedAmount ?? application.requestedAmount
  const finalTenure = approvedTenureMonths ?? application.tenureMonths
  const finalRate = approvedRate ?? application.product.indicativeRateMin

  const emiResult = calculateEmi({
    principal: finalAmount,
    annualRatePercent: finalRate,
    tenureMonths: finalTenure,
  })
  const emi = roundEmi(emiResult.emi)

  const updated = await prisma.$transaction(async (tx) => {
    const next = await tx.loanApplication.update({
      where: { id },
      data: {
        currentStage: 'agreement_pending',
        status: 'approved',
        decisionById: adminId,
        decisionAt: new Date(),
        decisionReason: reason ?? null,
        approvedAmount: finalAmount,
        approvedTenureMonths: finalTenure,
        approvedRate: finalRate,
      },
    })
    await recordTimelineEvent(tx, {
      applicationId: id,
      actorId: adminId,
      actorRole: 'admin',
      eventType: 'approved',
      title: 'Application approved',
      description: `Approved ₹${finalAmount} for ${finalTenure} months at ${finalRate}% p.a.`,
    })

    await tx.loanAgreement.create({
      data: {
        applicationId: id,
        principal: finalAmount,
        interestRate: finalRate,
        tenureMonths: finalTenure,
        emi,
      },
    })
    await recordTimelineEvent(tx, {
      applicationId: id,
      actorId: adminId,
      actorRole: 'admin',
      eventType: 'agreement_generated',
      title: 'Digital loan agreement generated',
      description: 'Awaiting customer e-signature (demo, typed-name confirmation).',
    })

    return next
  })

  await logAudit(adminId, 'application_approved', `Application ${id} approved for ₹${finalAmount}.`)
  if (updated.customerId) {
    await dispatchEventCommunication({
      eventType: 'application_decision',
      dedupSuffix: id,
      recipient: { customerId: updated.customerId },
      variables: { referenceCode: updated.referenceCode, decision: 'approved', amount: String(finalAmount) },
    })
  }
  sendSuccess(res, updated, 'Application approved. A digital loan agreement has been generated for signature.')
}

export async function disburseApplication(req: Request, res: Response) {
  const adminId = req.demoUser!.id
  const id = req.params.id as string

  const application = await prisma.loanApplication.findUnique({
    where: { id },
    include: { agreement: true, loan: true, customer: true, product: true },
  })
  if (!application) throw ApiError.notFound(`No application found with id "${id}".`)
  if (!application.customer) {
    throw ApiError.badRequest('Cannot disburse an application with no linked customer profile.')
  }
  if (application.loan) {
    throw ApiError.badRequest('This application has already been disbursed. Duplicate disbursement is not allowed.')
  }
  if (!application.agreement || application.agreement.status !== 'signed') {
    throw ApiError.badRequest('The loan agreement must be signed by the customer before disbursement.')
  }
  // Maker-checker: the admin who approved this application cannot also be
  // the one who disburses it. Checked after every other guard above so an
  // already-invalid request (duplicate disbursement, unsigned agreement)
  // still reports that specific, more useful error first.
  assertMakerChecker(adminId, application.decisionById, 'disburse')

  assertStageTransition(application.currentStage, 'disbursed')

  const { agreement } = application
  const startDate = new Date()

  const loan = await prisma.$transaction(async (tx) => {
    const createdLoan = await tx.loan.create({
      data: {
        customerId: application.customerId!,
        productId: application.productId,
        applicationId: application.id,
        groupId: application.groupId,
        principal: agreement.principal,
        interestRate: agreement.interestRate,
        tenureMonths: agreement.tenureMonths,
        emi: agreement.emi,
        startDate,
        status: 'active',
        paidAmount: 0,
        outstandingAmount: agreement.principal,
        nextEmiDate: new Date(startDate.getTime() + 30 * 24 * 60 * 60 * 1000),
        nextEmiAmount: agreement.emi,
        repaymentProgressPercent: 0,
        disbursedAt: startDate,
        disbursedById: adminId,
        referredByPartnerId: application.referredByPartnerId,
      },
    })

    await tx.repayment.createMany({
      data: buildRepaymentScheduleInput(createdLoan.id, agreement.emi, agreement.tenureMonths, startDate),
    })

    await tx.loanApplication.update({
      where: { id },
      data: { currentStage: 'disbursed', status: 'disbursed' },
    })

    // Default commission eligibility is successful disbursement — generates
    // nothing for an earner with no matching active CommissionRule.
    await generateCommissionsForLoan(tx, createdLoan, application.assignedOfficerId)

    await recordTimelineEvent(tx, {
      applicationId: id,
      loanId: createdLoan.id,
      actorId: adminId,
      actorRole: 'admin',
      eventType: 'disbursed',
      title: 'Loan disbursed (demo)',
      description: `₹${agreement.principal} disbursed. No real funds were transferred. EMI schedule of ${agreement.tenureMonths} installments generated.`,
    })

    await tx.notification.create({
      data: {
        customerId: application.customerId!,
        title: 'Loan Disbursed',
        message: `Your ${application.product.name} of ₹${agreement.principal} has been disbursed (demo).`,
        type: 'loan',
      },
    })

    return createdLoan
  })

  await logAudit(adminId, 'loan_disbursed', `Loan ${loan.id} disbursed for application ${id}.`)
  await dispatchEventCommunication({
    eventType: 'disbursement',
    dedupSuffix: loan.id,
    recipient: { customerId: application.customerId! },
    variables: { amount: String(agreement.principal), productName: application.product.name },
  })
  sendSuccess(res, loan, 'Demo disbursement complete. No real funds were transferred.', 201)
}

// ---------- Phase 7: Centre & Group setup (privileged, fixture-tested only) ----------

export async function listCentres(req: Request, res: Response) {
  const branchId = resolveBranchScope(req)
  const centres = await prisma.centre.findMany({
    where: branchId ? { branchId } : {},
    include: { branch: true, assignedOfficer: true, groups: true },
    orderBy: { createdAt: 'desc' },
  })
  sendSuccess(res, centres)
}

export async function createCentre(req: Request, res: Response) {
  const adminId = req.demoUser!.id
  const { name, branchId, village, area, assignedOfficerId } = req.body as {
    name: string
    branchId: string
    village: string
    area: string
    assignedOfficerId?: string
  }

  const branch = await prisma.branch.findUnique({ where: { id: branchId } })
  if (!branch) {
    throw ApiError.badRequest('Invalid branch selected.', { branchId: 'Unknown branch id.' })
  }

  if (assignedOfficerId) {
    const officer = await prisma.user.findFirst({ where: { id: assignedOfficerId, role: 'officer' } })
    if (!officer) {
      throw ApiError.badRequest('Invalid officer selected.', { assignedOfficerId: 'Unknown officer id.' })
    }
  }

  const code = `CTR-${Math.floor(1000 + Math.random() * 9000)}`
  const centre = await prisma.centre.create({
    data: { code, name, branchId, village, area, assignedOfficerId, status: 'active' },
  })

  await logAudit(adminId, 'centre_created', `Centre ${centre.id} (${centre.name}) created under branch ${branchId}.`)
  sendSuccess(res, centre, 'Centre created successfully.', 201)
}

export async function assignCentreOfficer(req: Request, res: Response) {
  const adminId = req.demoUser!.id
  const id = req.params.id as string
  const { officerId } = req.body as { officerId: string }

  const centre = await prisma.centre.findUnique({ where: { id } })
  if (!centre) throw ApiError.notFound(`No centre found with id "${id}".`)

  const officer = await prisma.user.findFirst({ where: { id: officerId, role: 'officer' } })
  if (!officer) {
    throw ApiError.badRequest('Invalid officer selected.', { officerId: 'Unknown officer id.' })
  }

  const updated = await prisma.centre.update({ where: { id }, data: { assignedOfficerId: officerId } })
  await logAudit(adminId, 'centre_officer_assigned', `Centre ${id} assigned to officer ${officerId}.`)
  sendSuccess(res, updated, 'Centre officer assignment updated.')
}

export async function assignGroupOfficer(req: Request, res: Response) {
  const adminId = req.demoUser!.id
  const id = req.params.id as string
  const { officerId } = req.body as { officerId: string }

  const group = await prisma.group.findUnique({ where: { id } })
  if (!group) throw ApiError.notFound(`No group found with id "${id}".`)

  const officer = await prisma.user.findFirst({ where: { id: officerId, role: 'officer' } })
  if (!officer) {
    throw ApiError.badRequest('Invalid officer selected.', { officerId: 'Unknown officer id.' })
  }

  const updated = await prisma.group.update({ where: { id }, data: { assignedOfficerId: officerId } })
  await logAudit(adminId, 'group_officer_assigned', `Group ${id} assigned to officer ${officerId}.`)
  sendSuccess(res, updated, 'Group officer assignment updated.')
}

// ---------- Phase 8: Cash deposit reconciliation (privileged, fixture-tested only) ----------

export async function listCashDepositsAdmin(req: Request, res: Response) {
  const { status } = req.query as { status?: string }
  const deposits = await prisma.cashDeposit.findMany({
    where: status ? { status } : undefined,
    include: { officer: true },
    orderBy: { depositDate: 'desc' },
  })
  sendSuccess(res, deposits)
}

export async function reconcileCashDeposit(req: Request, res: Response) {
  const adminId = req.demoUser!.id
  const id = req.params.id as string
  const { status, notes } = req.body as { status: 'reconciled' | 'discrepancy'; notes?: string }

  const deposit = await prisma.cashDeposit.findUnique({ where: { id } })
  if (!deposit) throw ApiError.notFound(`No cash deposit found with id "${id}".`)
  if (deposit.status !== 'submitted') {
    throw ApiError.badRequest(`This deposit is already "${deposit.status}", not awaiting reconciliation.`)
  }

  const updated = await prisma.cashDeposit.update({
    where: { id },
    data: { status, notes, reconciledById: adminId, reconciledAt: new Date() },
  })
  await logAudit(adminId, 'cash_deposit_reconciled', `Cash deposit ${id} marked "${status}".`)
  sendSuccess(res, updated, 'Cash deposit reconciliation updated.')
}

// ---------- Phase 9: DSA partner approval (privileged, fixture-tested only) ----------

export async function listDsaPartners(req: Request, res: Response) {
  const { status } = req.query as { status?: string }
  const partners = await prisma.dsaPartnerProfile.findMany({
    where: status ? { status } : undefined,
    include: { user: true },
    orderBy: { createdAt: 'desc' },
  })
  sendSuccess(res, partners)
}

export async function decideDsaPartner(req: Request, res: Response) {
  const adminId = req.demoUser!.id
  const id = req.params.id as string
  const { decision, reason } = req.body as { decision: 'approve' | 'reject'; reason?: string }

  const partner = await prisma.dsaPartnerProfile.findUnique({ where: { id } })
  if (!partner) throw ApiError.notFound(`No DSA partner found with id "${id}".`)
  if (partner.status !== 'pending') {
    throw ApiError.badRequest(`This partner is already "${partner.status}", not awaiting a decision.`)
  }
  assertNotSelfTarget(adminId, partner.userId)

  const updated = await prisma.dsaPartnerProfile.update({
    where: { id },
    data: {
      status: decision === 'approve' ? 'approved' : 'rejected',
      approvedById: adminId,
      approvedAt: new Date(),
      rejectionReason: decision === 'reject' ? (reason ?? null) : null,
    },
  })
  await logAudit(adminId, 'dsa_partner_decision', `DSA partner ${id} marked "${updated.status}".`)
  sendSuccess(res, updated, `Partner application ${decision === 'approve' ? 'approved' : 'rejected'}.`)
}

/**
 * Suspension/reactivation reuses the existing `status` field rather than a
 * new flag — `getApprovedPartnerOrThrow()` (dsa.controller.ts) already
 * blocks any portal action for a non-"approved" status, so setting
 * "suspended" here structurally locks the partner out immediately with no
 * other code change required.
 */
export async function suspendDsaPartner(req: Request, res: Response) {
  const adminId = req.demoUser!.id
  const id = req.params.id as string
  const { reason } = req.body as { reason?: string }

  const partner = await prisma.dsaPartnerProfile.findUnique({ where: { id } })
  if (!partner) throw ApiError.notFound(`No DSA partner found with id "${id}".`)
  if (partner.status !== 'approved') {
    throw ApiError.badRequest(`Only an approved partner can be suspended (currently "${partner.status}").`)
  }

  const updated = await prisma.dsaPartnerProfile.update({
    where: { id },
    data: { status: 'suspended', rejectionReason: reason ?? null },
  })
  await logAudit(adminId, 'dsa_partner_suspended', `DSA partner ${id} suspended${reason ? ` — ${reason}` : ''}.`)
  sendSuccess(res, updated, 'Partner suspended.')
}

export async function reactivateDsaPartner(req: Request, res: Response) {
  const adminId = req.demoUser!.id
  const id = req.params.id as string

  const partner = await prisma.dsaPartnerProfile.findUnique({ where: { id } })
  if (!partner) throw ApiError.notFound(`No DSA partner found with id "${id}".`)
  if (partner.status !== 'suspended') {
    throw ApiError.badRequest(`Only a suspended partner can be reactivated (currently "${partner.status}").`)
  }

  const updated = await prisma.dsaPartnerProfile.update({
    where: { id },
    data: { status: 'approved', rejectionReason: null },
  })
  await logAudit(adminId, 'dsa_partner_reactivated', `DSA partner ${id} reactivated.`)
  sendSuccess(res, updated, 'Partner reactivated.')
}

/** Referral/application/conversion/commission overview for one partner — reuses buildCommissionStatement() verbatim (Phase 9), not a reimplementation. */
export async function getDsaPartnerOverview(req: Request, res: Response) {
  const id = req.params.id as string
  const partner = await prisma.dsaPartnerProfile.findUnique({ where: { id }, include: { user: true } })
  if (!partner) throw ApiError.notFound(`No DSA partner found with id "${id}".`)

  const [leads, applications, statement] = await Promise.all([
    prisma.lead.count({ where: { referredByPartnerId: id } }),
    prisma.loanApplication.findMany({ where: { referredByPartnerId: id }, select: { id: true, status: true, referenceCode: true } }),
    buildCommissionStatement({ partnerId: id }),
  ])
  const convertedCount = applications.filter((a) => a.status === 'disbursed' || a.status === 'approved').length

  sendSuccess(res, {
    partner: { id: partner.id, name: partner.user.name, status: partner.status, referralCode: partner.referralCode },
    referrals: { leads, applications: applications.length, converted: convertedCount },
    commissionStatement: statement,
  })
}

// ---------- Phase 9: Commission rules (privileged, fixture-tested only) ----------

export async function listCommissionRules(_req: Request, res: Response) {
  const rules = await prisma.commissionRule.findMany({
    include: { product: true },
    orderBy: { createdAt: 'desc' },
  })
  sendSuccess(res, rules)
}

export async function createCommissionRule(req: Request, res: Response) {
  const adminId = req.demoUser!.id
  const { productId, effectiveFrom, effectiveTo, ...rest } = req.body as {
    name: string
    earnerType: 'officer' | 'dsa'
    productId?: string
    calcType: 'fixed' | 'percentage'
    fixedAmount?: number
    ratePercent?: number
    eligibilityEvent?: string
    effectiveFrom: string
    effectiveTo?: string | null
  }

  if (productId) {
    const product = await prisma.loanProduct.findUnique({ where: { id: productId } })
    if (!product) throw ApiError.badRequest('Invalid product selected.', { productId: 'Unknown product id.' })
  }

  const rule = await prisma.commissionRule.create({
    data: {
      ...rest,
      productId,
      createdById: adminId,
      effectiveFrom: new Date(effectiveFrom),
      effectiveTo: effectiveTo ? new Date(effectiveTo) : null,
    },
  })
  await logAudit(adminId, 'commission_rule_created', `Commission rule ${rule.id} (${rule.name}) created.`)
  sendSuccess(res, rule, 'Commission rule created.', 201)
}

export async function updateCommissionRule(req: Request, res: Response) {
  const adminId = req.demoUser!.id
  const id = req.params.id as string
  const { effectiveTo, ...rest } = req.body as { status?: 'active' | 'inactive'; effectiveTo?: string | null }

  const existing = await prisma.commissionRule.findUnique({ where: { id } })
  if (!existing) throw ApiError.notFound(`No commission rule found with id "${id}".`)

  const updated = await prisma.commissionRule.update({
    where: { id },
    data: {
      ...rest,
      ...(effectiveTo !== undefined ? { effectiveTo: effectiveTo ? new Date(effectiveTo) : null } : {}),
    },
  })
  await logAudit(adminId, 'commission_rule_updated', `Commission rule ${id} updated.`)
  sendSuccess(res, updated, 'Commission rule updated.')
}

// ---------- Phase 9: Commission ledger actions (privileged, fixture-tested only) ----------

export async function listCommissionsAdmin(req: Request, res: Response) {
  const { status } = req.query as { status?: string }
  const commissions = await prisma.commission.findMany({
    where: status ? { status } : undefined,
    include: { officer: true, partner: { include: { user: true } }, rule: true, loan: true },
    orderBy: { createdAt: 'desc' },
  })
  sendSuccess(res, commissions)
}

export async function patchApproveCommission(req: Request, res: Response) {
  const adminId = req.demoUser!.id
  const id = req.params.id as string
  const updated = await approveCommission(id, adminId)
  await logAudit(adminId, 'commission_approved', `Commission ${id} approved.`)
  sendSuccess(res, updated, 'Commission approved.')
}

export async function patchMarkCommissionPayable(req: Request, res: Response) {
  const adminId = req.demoUser!.id
  const id = req.params.id as string
  const updated = await markCommissionPayable(id)
  await logAudit(adminId, 'commission_marked_payable', `Commission ${id} marked payable.`)
  sendSuccess(res, updated, 'Commission marked payable.')
}

export async function postPayoutCommission(req: Request, res: Response) {
  const adminId = req.demoUser!.id
  const id = req.params.id as string
  const { payoutReference, idempotencyKey } = req.body as { payoutReference?: string; idempotencyKey?: string }

  const existing = await prisma.commission.findUnique({
    where: { id },
    include: { officer: true, partner: { include: { user: true } } },
  })
  if (existing) {
    assertNotSelfTarget(adminId, existing.officer?.id ?? existing.partner?.userId)
  }

  const { commission, idempotentReplay } = await payoutCommission({
    id,
    paidById: adminId,
    payoutReference,
    idempotencyKey,
  })
  if (!idempotentReplay) {
    await logAudit(adminId, 'commission_paid_out', `Commission ${id} paid out (demo payout, no real transfer).`)
  }
  sendSuccess(
    res,
    commission,
    idempotentReplay
      ? 'This payout was already recorded (duplicate request ignored).'
      : 'Demo commission payout recorded. No real funds were transferred.',
    idempotentReplay ? 200 : 201,
  )
}

export async function postReverseCommission(req: Request, res: Response) {
  const adminId = req.demoUser!.id
  const id = req.params.id as string
  const { reason } = req.body as { reason: string }
  const updated = await reverseCommission(id, adminId, reason)
  await logAudit(adminId, 'commission_reversed', `Commission ${id} reversed — ${reason}`)
  sendSuccess(res, updated, 'Commission reversed.')
}

export async function postAdjustCommission(req: Request, res: Response) {
  const adminId = req.demoUser!.id
  const id = req.params.id as string
  const { amount, reason } = req.body as { amount: number; reason: string }
  const adjustment = await adjustCommission({ id, amount, reason, createdById: adminId })
  await logAudit(adminId, 'commission_adjusted', `Commission ${id} adjusted by ₹${amount} — ${reason}`)
  sendSuccess(res, adjustment, 'Commission adjustment recorded.', 201)
}

// ---------- Phase 9: Officer targets (privileged, fixture-tested only) ----------

export async function listTargets(req: Request, res: Response) {
  const { officerId } = req.query as { officerId?: string }
  const targets = await prisma.target.findMany({
    where: officerId ? { officerId } : undefined,
    orderBy: { period: 'desc' },
  })
  sendSuccess(res, targets)
}

export async function createOrUpdateTarget(req: Request, res: Response) {
  const adminId = req.demoUser!.id
  const { officerId, period, metric, targetValue } = req.body as {
    officerId: string
    period: string
    metric: string
    targetValue: number
  }

  const officer = await prisma.user.findFirst({ where: { id: officerId, role: 'officer' } })
  if (!officer) throw ApiError.badRequest('Invalid officer selected.', { officerId: 'Unknown officer id.' })

  const target = await prisma.target.upsert({
    where: { officerId_period_metric: { officerId, period, metric } },
    create: { officerId, period, metric, targetValue, createdById: adminId },
    update: { targetValue, createdById: adminId },
  })
  await logAudit(adminId, 'target_set', `Target set for officer ${officerId}: ${metric} ${period} = ${targetValue}.`)
  sendSuccess(res, target, 'Target saved.', 201)
}

// ---------- Phase 10: automation rule configuration (privileged, fixture-tested only) ----------

export async function listAutomationRules(_req: Request, res: Response) {
  const rules = await prisma.automationRule.findMany({ orderBy: { type: 'asc' } })
  sendSuccess(res, rules)
}

export async function updateAutomationRule(req: Request, res: Response) {
  const adminId = req.demoUser!.id
  const type = req.params.type as string

  const existing = await prisma.automationRule.findUnique({ where: { type } })
  if (!existing) throw ApiError.notFound(`No automation rule found with type "${type}".`)

  const updated = await prisma.automationRule.update({ where: { type }, data: req.body })
  await logAudit(adminId, 'automation_rule_updated', `Automation rule "${type}" updated.`)
  sendSuccess(res, updated, 'Automation rule updated.')
}

export async function listAutomationExecutions(req: Request, res: Response) {
  const { ruleType, status } = req.query as { ruleType?: string; status?: string }
  const executions = await prisma.automationExecution.findMany({
    where: {
      ...(status ? { status } : {}),
      ...(ruleType ? { rule: { type: ruleType } } : {}),
    },
    include: { rule: true },
    orderBy: { createdAt: 'desc' },
    take: 200,
  })
  sendSuccess(res, executions)
}

export async function postRunAutomationCycle(req: Request, res: Response) {
  const adminId = req.demoUser!.id
  const result = await runAutomationCycle()
  await logAudit(adminId, 'automation_cycle_run', `Manual automation cycle: ${result.sent} sent, ${result.skipped} skipped, ${result.failed} failed.`)
  sendSuccess(res, result, 'Automation cycle executed.')
}
