import { PrismaClient } from '@prisma/client'

// Database-target guard: this script deletes every row in every table before
// reseeding. That's the intended, documented way to reset the *dev* database
// (`npx tsx prisma/seed.ts`), but it must never be able to run against a
// production database even if DATABASE_URL is misconfigured.
if (process.env.NODE_ENV === 'production' || /prod/i.test(process.env.DATABASE_URL ?? '')) {
  console.error('Refusing to seed: this looks like a production environment or DATABASE_URL.')
  process.exit(1)
}

const prisma = new PrismaClient()

function todayAt(hour: number, minute = 0): Date {
  const date = new Date()
  date.setHours(hour, minute, 0, 0)
  return date
}

function daysFromNow(days: number): Date {
  const date = new Date()
  date.setDate(date.getDate() + days)
  date.setHours(0, 0, 0, 0)
  return date
}

async function main() {
  console.log('Seeding demo data...')

  await prisma.chatMessage.deleteMany()
  await prisma.chatSession.deleteMany()
  await prisma.automationExecution.deleteMany()
  await prisma.automationRule.deleteMany()
  await prisma.messageDeliveryEvent.deleteMany()
  await prisma.messageOutbox.deleteMany()
  await prisma.messageTemplate.deleteMany()
  await prisma.communicationPreference.deleteMany()
  await prisma.adminProfile.deleteMany()
  await prisma.loanTimelineEvent.deleteMany()
  await prisma.loanAgreement.deleteMany()
  await prisma.applicationNote.deleteMany()
  await prisma.ticketMessage.deleteMany()
  await prisma.supportTicket.deleteMany()
  await prisma.notification.deleteMany()
  await prisma.fieldVisitDocument.deleteMany()
  await prisma.fieldVisit.deleteMany()
  await prisma.promiseToPay.deleteMany()
  await prisma.lateCharge.deleteMany()
  await prisma.paymentAllocation.deleteMany()
  await prisma.payment.deleteMany()
  await prisma.cashDeposit.deleteMany()
  await prisma.repayment.deleteMany()
  await prisma.commission.deleteMany()
  await prisma.commissionRule.deleteMany()
  await prisma.task.deleteMany()
  await prisma.dailyWorkReport.deleteMany()
  await prisma.target.deleteMany()
  await prisma.loan.deleteMany()
  await prisma.lead.deleteMany()
  await prisma.loanApplication.deleteMany()
  await prisma.document.deleteMany()
  await prisma.dsaPartnerProfile.deleteMany()
  await prisma.auditLog.deleteMany()
  await prisma.meetingAttendance.deleteMany()
  await prisma.centreMeeting.deleteMany()
  await prisma.groupMember.deleteMany()
  await prisma.group.deleteMany()
  await prisma.centre.deleteMany()
  await prisma.officerProfile.deleteMany()
  await prisma.customerProfile.deleteMany()
  await prisma.user.deleteMany()
  await prisma.loanProduct.deleteMany()
  await prisma.branch.deleteMany()

  const customerUser = await prisma.user.create({
    data: { email: 'customer@example.com', name: 'Anita Sharma', role: 'customer' },
  })
  const officerUser = await prisma.user.create({
    data: { email: 'officer@example.com', name: 'Rajeev Kumar', role: 'officer' },
  })
  const adminUser = await prisma.user.create({
    data: { email: 'admin@example.com', name: 'Priya Singh', role: 'admin' },
  })

  const lucknowBranch = await prisma.branch.create({
    data: {
      name: 'Lucknow Gomti Nagar Branch',
      city: 'Lucknow',
      state: 'Uttar Pradesh',
      address: '2nd Floor, Vibhuti Khand, Gomti Nagar, Lucknow – 226010',
      phone: '+91 522 400 1122',
      hours: 'Mon – Sat, 9:30 AM – 6:00 PM',
      lat: 26.8467,
      lng: 80.9462,
    },
  })
  const varanasiBranch = await prisma.branch.create({
    data: {
      name: 'Varanasi Cantt Branch',
      city: 'Varanasi',
      state: 'Uttar Pradesh',
      address: 'Near Cantt Railway Station, Varanasi – 221002',
      phone: '+91 542 400 3344',
      hours: 'Mon – Sat, 9:30 AM – 6:00 PM',
      lat: 25.3176,
      lng: 82.9739,
    },
  })
  await prisma.branch.create({
    data: {
      name: 'Patna Boring Road Branch',
      city: 'Patna',
      state: 'Bihar',
      address: 'Boring Road Crossing, Patna – 800001',
      phone: '+91 612 400 5566',
      hours: 'Mon – Sat, 9:30 AM – 6:00 PM',
      lat: 25.6093,
      lng: 85.1235,
    },
  })

  await prisma.officerProfile.create({
    data: {
      userId: officerUser.id,
      employeeCode: 'TVX-FO-1042',
      mobile: '9811122233',
      branchName: lucknowBranch.name,
      branchId: lucknowBranch.id,
      assignedArea: 'Gomti Nagar & Indira Nagar, Lucknow',
    },
  })

  // ---------- Phase 12.1: Admin & Super Admin role foundations ----------
  //
  // `adminUser` (Priya Singh, created above) is the FIRST seeded admin —
  // demoLogin('admin') always resolves to the first user of a role, and
  // every Phase 1-11 test that logs in as "admin" relies on that account
  // having every permission. It is seeded as super_admin for exactly that
  // reason — none of the other seven roles are ever the default.
  await prisma.adminProfile.create({
    data: { userId: adminUser.id, adminRole: 'super_admin', branchId: null },
  })

  const ADMIN_ROLE_SEEDS: { role: string; name: string; email: string; branchId: string | null }[] = [
    { role: 'operations_admin', name: 'Arvind Mehta', email: 'ops.admin@example-demo.in', branchId: null },
    { role: 'branch_manager', name: 'Kavita Rao', email: 'branch.manager@example-demo.in', branchId: varanasiBranch.id },
    { role: 'credit_manager', name: 'Sanjay Gupta', email: 'credit.manager@example-demo.in', branchId: null },
    { role: 'finance_manager', name: 'Neha Kapoor', email: 'finance.manager@example-demo.in', branchId: null },
    { role: 'collection_manager', name: 'Rohit Verma', email: 'collection.manager@example-demo.in', branchId: null },
    { role: 'support_staff', name: 'Simran Kaur', email: 'support.staff@example-demo.in', branchId: null },
    { role: 'auditor', name: 'Deepak Joshi', email: 'auditor@example-demo.in', branchId: null },
  ]
  for (const seedAdmin of ADMIN_ROLE_SEEDS) {
    const user = await prisma.user.create({ data: { email: seedAdmin.email, name: seedAdmin.name, role: 'admin' } })
    await prisma.adminProfile.create({
      data: { userId: user.id, adminRole: seedAdmin.role, branchId: seedAdmin.branchId },
    })
  }

  const products = await Promise.all([
    prisma.loanProduct.create({
      data: {
        slug: 'business-loan',
        name: 'Business Loan',
        tagline: 'Working capital support for small and micro businesses',
        description:
          'Designed for shopkeepers, traders and small manufacturing units who need working capital or funds for expansion.',
        loanAmountMin: 25_000,
        loanAmountMax: 10_00_000,
        tenureMonthsMin: 6,
        tenureMonthsMax: 36,
        indicativeRateMin: 18,
        indicativeRateMax: 26,
      },
    }),
    prisma.loanProduct.create({
      data: {
        slug: 'personal-loan',
        name: 'Personal Loan',
        tagline: 'Short-term support for individual and family needs',
        description:
          'Unsecured, short-tenure loans for salaried and self-employed individuals to meet personal needs.',
        loanAmountMin: 10_000,
        loanAmountMax: 3_00_000,
        tenureMonthsMin: 6,
        tenureMonthsMax: 24,
        indicativeRateMin: 20,
        indicativeRateMax: 28,
      },
    }),
    prisma.loanProduct.create({
      data: {
        slug: 'gold-loan',
        name: 'Gold Loan',
        tagline: 'Quick funds against gold ornaments, with transparent valuation',
        description:
          'Secured loans against gold ornaments for customers who need funds quickly, based on gold purity and weight.',
        loanAmountMin: 5_000,
        loanAmountMax: 5_00_000,
        tenureMonthsMin: 3,
        tenureMonthsMax: 18,
        indicativeRateMin: 14,
        indicativeRateMax: 22,
      },
    }),
    prisma.loanProduct.create({
      data: {
        slug: 'group-loan',
        name: 'Group/JLG Loan',
        tagline: 'Joint Liability Group lending for women-led community groups',
        description:
          'Group-based lending model where a small group of women jointly take responsibility for timely repayment.',
        loanAmountMin: 10_000,
        loanAmountMax: 1_00_000,
        tenureMonthsMin: 12,
        tenureMonthsMax: 24,
        indicativeRateMin: 20,
        indicativeRateMax: 24,
      },
    }),
    prisma.loanProduct.create({
      data: {
        slug: 'agriculture-loan',
        name: 'Agriculture Loan',
        tagline: 'Seasonal and equipment financing for farming communities',
        description:
          'Loans tailored to the agricultural cycle — crop input financing, equipment purchase or allied activities.',
        loanAmountMin: 15_000,
        loanAmountMax: 4_00_000,
        tenureMonthsMin: 6,
        tenureMonthsMax: 24,
        indicativeRateMin: 16,
        indicativeRateMax: 22,
      },
    }),
  ])

  const businessLoanProduct = products.find((p) => p.slug === 'business-loan')!
  const goldLoanProduct = products.find((p) => p.slug === 'gold-loan')!
  const personalLoanProduct = products.find((p) => p.slug === 'personal-loan')!

  const customerProfile = await prisma.customerProfile.create({
    data: {
      userId: customerUser.id,
      mobile: '9876543210',
      dob: '1990-06-14',
      panMasked: 'ABCXX1234X',
      aadhaarMasked: 'XXXX XXXX 4821',
      addressLine: '14, Gomti Nagar Extension',
      city: 'Lucknow',
      state: 'Uttar Pradesh',
      pincode: '226010',
      employmentType: 'Self-Employed',
      employerName: 'Sharma General Store',
      monthlyIncome: 32_000,
      kycStatus: 'verified',
      assignedOfficerId: officerUser.id,
    },
  })

  const sureshUser = await prisma.user.create({
    data: { email: 'suresh.yadav@example-demo.in', name: 'Suresh Yadav', role: 'customer' },
  })
  const sureshProfile = await prisma.customerProfile.create({
    data: {
      userId: sureshUser.id,
      mobile: '9123456780',
      dob: '1985-03-22',
      panMasked: 'BXYPK5678L',
      aadhaarMasked: 'XXXX XXXX 7734',
      addressLine: '22, Indira Nagar',
      city: 'Lucknow',
      state: 'Uttar Pradesh',
      pincode: '226016',
      employmentType: 'Self-Employed',
      employerName: 'Yadav Agro Traders',
      monthlyIncome: 24_000,
      kycStatus: 'pending',
      assignedOfficerId: officerUser.id,
    },
  })

  const meenaUser = await prisma.user.create({
    data: { email: 'meena.devi@example-demo.in', name: 'Meena Devi', role: 'customer' },
  })
  const meenaProfile = await prisma.customerProfile.create({
    data: {
      userId: meenaUser.id,
      mobile: '9988776655',
      dob: '1992-11-08',
      panMasked: 'CZTPL9012M',
      aadhaarMasked: 'XXXX XXXX 2290',
      addressLine: '7, Mahila Sangh Colony',
      city: 'Lucknow',
      state: 'Uttar Pradesh',
      pincode: '226020',
      employmentType: 'Self-Employed',
      employerName: 'Devi Tailoring Self-Help Group',
      monthlyIncome: 16_000,
      kycStatus: 'verified',
      assignedOfficerId: officerUser.id,
    },
  })

  // ---------- Phase 7: Group Lending & Centre Management demo data ----------

  const gomtiNagarCentre = await prisma.centre.create({
    data: {
      code: 'CTR-1001',
      name: 'Gomti Nagar Centre',
      branchId: lucknowBranch.id,
      village: 'Gomti Nagar',
      area: 'Zone 3',
      status: 'active',
      assignedOfficerId: officerUser.id,
    },
  })

  const deviTailoringGroup = await prisma.group.create({
    data: {
      code: 'GRP-2001',
      name: 'Devi Tailoring SHG',
      type: 'SHG',
      centreId: gomtiNagarCentre.id,
      assignedOfficerId: officerUser.id,
      minMembers: 3,
      maxMembers: 10,
      status: 'active',
    },
  })

  await prisma.groupMember.create({
    data: {
      groupId: deviTailoringGroup.id,
      customerId: meenaProfile.id,
      role: 'leader',
      status: 'active',
      joinedAt: new Date('2025-04-01'),
      verifiedById: officerUser.id,
      verifiedAt: new Date('2025-04-02'),
    },
  })
  await prisma.groupMember.create({
    data: {
      groupId: deviTailoringGroup.id,
      customerId: customerProfile.id,
      role: 'member',
      status: 'active',
      joinedAt: new Date('2025-04-01'),
      verifiedById: officerUser.id,
      verifiedAt: new Date('2025-04-02'),
    },
  })
  await prisma.groupMember.create({
    data: {
      groupId: deviTailoringGroup.id,
      customerId: sureshProfile.id,
      role: 'member',
      status: 'pending',
      joinedAt: new Date('2025-12-10'),
    },
  })

  const pastMeeting = await prisma.centreMeeting.create({
    data: {
      centreId: gomtiNagarCentre.id,
      scheduledDate: daysFromNow(-14),
      status: 'completed',
      officerId: officerUser.id,
      agenda: 'Monthly SHG meeting — savings collection and loan discussion',
      notes: 'Good turnout. Discussed upcoming loan renewal for the group.',
      completedAt: daysFromNow(-14),
    },
  })
  await prisma.meetingAttendance.createMany({
    data: [
      { meetingId: pastMeeting.id, customerId: meenaProfile.id, present: true },
      { meetingId: pastMeeting.id, customerId: customerProfile.id, present: true },
      {
        meetingId: pastMeeting.id,
        customerId: sureshProfile.id,
        present: false,
        note: 'Absent — unwell, informed in advance.',
      },
    ],
  })

  await prisma.centreMeeting.create({
    data: {
      centreId: gomtiNagarCentre.id,
      scheduledDate: daysFromNow(10),
      status: 'scheduled',
      officerId: officerUser.id,
      agenda: 'Monthly SHG meeting — savings collection and loan discussion',
    },
  })

  const activeLoan = await prisma.loan.create({
    data: {
      customerId: customerProfile.id,
      productId: businessLoanProduct.id,
      principal: 3_00_000,
      interestRate: 20,
      tenureMonths: 24,
      emi: 15_128,
      startDate: new Date('2025-02-10'),
      status: 'active',
      paidAmount: 1_51_280,
      outstandingAmount: 1_78_456,
      nextEmiDate: new Date('2026-01-10'),
      nextEmiAmount: 15_128,
      repaymentProgressPercent: 42,
    },
  })

  await prisma.loan.create({
    data: {
      customerId: customerProfile.id,
      productId: goldLoanProduct.id,
      principal: 80_000,
      interestRate: 16,
      tenureMonths: 12,
      emi: 7_223,
      startDate: new Date('2024-05-05'),
      status: 'closed',
      paidAmount: 86_676,
      outstandingAmount: 0,
      repaymentProgressPercent: 100,
      closedAt: new Date('2025-05-05'),
      nocIssued: true,
      nocCertificateNo: 'TVX-NOC-DEMO01-2025',
      nocIssuedAt: new Date('2025-05-05'),
    },
  })

  await prisma.loan.create({
    data: {
      customerId: customerProfile.id,
      productId: personalLoanProduct.id,
      principal: 1_00_000,
      interestRate: 22,
      tenureMonths: 18,
      emi: 6_439,
      status: 'pending',
      paidAmount: 0,
      outstandingAmount: 1_00_000,
      repaymentProgressPercent: 0,
    },
  })

  const agricultureLoanProduct = products.find((p) => p.slug === 'agriculture-loan')!
  const groupLoanProduct = products.find((p) => p.slug === 'group-loan')!

  const sureshLoan = await prisma.loan.create({
    data: {
      customerId: sureshProfile.id,
      productId: agricultureLoanProduct.id,
      principal: 1_50_000,
      interestRate: 17,
      tenureMonths: 18,
      emi: 9_612,
      startDate: new Date('2025-07-01'),
      status: 'active',
      paidAmount: 48_060,
      outstandingAmount: 1_01_940,
      nextEmiDate: new Date('2026-01-01'),
      nextEmiAmount: 9_612,
      repaymentProgressPercent: 32,
    },
  })
  await prisma.repayment.create({
    data: {
      loanId: sureshLoan.id,
      installmentNo: 6,
      dueDate: new Date('2026-01-01'),
      amount: 9_612,
      status: 'due',
    },
  })

  const meenaGroupLoan = await prisma.loan.create({
    data: {
      customerId: meenaProfile.id,
      productId: groupLoanProduct.id,
      groupId: deviTailoringGroup.id,
      principal: 40_000,
      interestRate: 21,
      tenureMonths: 24,
      emi: 2_072,
      startDate: new Date('2025-04-15'),
      status: 'active',
      paidAmount: 16_576,
      outstandingAmount: 23_424,
      nextEmiDate: new Date('2025-12-15'),
      nextEmiAmount: 2_072,
      repaymentProgressPercent: 41,
    },
  })
  await prisma.repayment.create({
    data: {
      loanId: meenaGroupLoan.id,
      installmentNo: 9,
      dueDate: new Date('2025-12-15'),
      amount: 2_072,
      status: 'due',
    },
  })

  await prisma.repayment.createMany({
    data: Array.from({ length: 10 }, (_, i) => ({
      loanId: activeLoan.id,
      installmentNo: i + 1,
      dueDate: new Date(2025, i + 1, 10),
      amount: 15_128,
      paidAmount: 15_128,
      status: 'paid',
      paidDate: new Date(2025, i + 1, 10),
      receiptNo: `RCPT-${88000 + i}`,
      method: 'UPI (Demo)',
    })),
  })
  const activeLoanDueRepayment = await prisma.repayment.create({
    data: {
      loanId: activeLoan.id,
      installmentNo: 11,
      dueDate: new Date('2026-01-10'),
      amount: 15_128,
      status: 'due',
    },
  })

  // ---------- Phase 8: Collections & Repayment Management demo data ----------
  // Backfills a handful of the already-"paid" installments above with real
  // Payment/PaymentAllocation rows (so the loan ledger and receipt download
  // have something to show), plus late charge, promise-to-pay and cash
  // deposit examples exercising the Phase 8 workflows end to end.

  const activeLoanPaidRepayments = await prisma.repayment.findMany({
    where: { loanId: activeLoan.id, status: 'paid' },
    orderBy: { installmentNo: 'asc' },
  })
  const [ninthInstallment, tenthInstallment] = activeLoanPaidRepayments.slice(-2)

  const ninthPayment = await prisma.payment.create({
    data: {
      loanId: activeLoan.id,
      amount: 15_128,
      mode: 'upi',
      type: 'full',
      status: 'recorded',
      receiptNo: 'RCPT-DEMO-00009',
      recordedById: customerUser.id,
      recordedByRole: 'customer',
      createdAt: ninthInstallment!.paidDate!,
    },
  })
  await prisma.paymentAllocation.create({
    data: { paymentId: ninthPayment.id, repaymentId: ninthInstallment!.id, amount: 15_128 },
  })

  const tenthPayment = await prisma.payment.create({
    data: {
      loanId: activeLoan.id,
      amount: 15_128,
      mode: 'cash',
      type: 'full',
      status: 'recorded',
      receiptNo: 'RCPT-DEMO-00010',
      recordedById: officerUser.id,
      recordedByRole: 'officer',
      createdAt: tenthInstallment!.paidDate!,
    },
  })
  await prisma.paymentAllocation.create({
    data: { paymentId: tenthPayment.id, repaymentId: tenthInstallment!.id, amount: 15_128 },
  })

  await prisma.lateCharge.create({
    data: {
      loanId: sureshLoan.id,
      amount: 200,
      reason: 'Late fee for installment overdue beyond grace period.',
      status: 'applied',
      appliedById: officerUser.id,
      appliedAt: daysFromNow(-4),
    },
  })

  const waivedLateCharge = await prisma.lateCharge.create({
    data: {
      loanId: activeLoan.id,
      repaymentId: activeLoanDueRepayment.id,
      amount: 150,
      reason: 'Late fee for installment overdue beyond grace period.',
      status: 'waived',
      appliedById: officerUser.id,
      appliedAt: daysFromNow(-10),
    },
  })
  await prisma.lateCharge.update({
    where: { id: waivedLateCharge.id },
    data: {
      waivedById: officerUser.id,
      waivedAt: daysFromNow(-9),
      waiverReason: 'Customer informed the branch in advance of a short delay — waived as goodwill.',
    },
  })

  await prisma.promiseToPay.create({
    data: {
      loanId: meenaGroupLoan.id,
      officerId: officerUser.id,
      promisedDate: daysFromNow(5),
      promisedAmount: 2_072,
      status: 'pending',
      notes: 'Customer confirmed she will pay after the SHG meeting on this date.',
    },
  })
  await prisma.promiseToPay.create({
    data: {
      loanId: sureshLoan.id,
      officerId: officerUser.id,
      promisedDate: daysFromNow(-6),
      promisedAmount: 9_612,
      status: 'broken',
      notes: 'Customer did not pay by the promised date; follow-up visit scheduled.',
      resolvedAt: daysFromNow(-5),
    },
  })

  await prisma.cashDeposit.create({
    data: {
      officerId: officerUser.id,
      depositDate: daysFromNow(-7),
      totalCashCollected: 15_128,
      depositReference: 'DEP-DEMO-1001',
      status: 'reconciled',
      reconciledById: adminUser.id,
      reconciledAt: daysFromNow(-6),
      notes: 'Matches collection sheet for the week.',
    },
  })
  await prisma.cashDeposit.create({
    data: {
      officerId: officerUser.id,
      depositDate: daysFromNow(-1),
      totalCashCollected: 0,
      depositReference: 'DEP-DEMO-1002',
      status: 'submitted',
      notes: 'No cash collections for this period; submitted for closure.',
    },
  })

  const pendingApplication = await prisma.loanApplication.create({
    data: {
      referenceCode: 'TVX-APP-500123',
      customerId: customerProfile.id,
      productId: personalLoanProduct.id,
      fullName: 'Anita Sharma',
      mobile: '9876543210',
      email: 'anita.sharma@example.com',
      requestedAmount: 1_00_000,
      tenureMonths: 18,
      purpose: 'Family medical expense',
      status: 'pending',
      currentStage: 'field_verification',
      assignedOfficerId: officerUser.id,
      eligibilityChecked: true,
      eligibleAtAssessment: true,
      estimatedMaxLoan: 1_45_000,
      foirPercent: 22,
    },
  })
  await prisma.applicationNote.create({
    data: {
      applicationId: pendingApplication.id,
      officerId: officerUser.id,
      note: 'Visited applicant at registered address. Identity and income documents look consistent with application.',
    },
  })
  await prisma.loanTimelineEvent.createMany({
    data: [
      {
        applicationId: pendingApplication.id,
        customerId: customerProfile.id,
        actorId: customerUser.id,
        actorRole: 'customer',
        eventType: 'submitted',
        title: 'Application submitted',
        description: 'Requested 100000 for 18 months (Personal Loan).',
      },
      {
        applicationId: pendingApplication.id,
        actorId: officerUser.id,
        actorRole: 'officer',
        eventType: 'eligibility_checked',
        title: 'Credit assessment passed (indicative)',
        description: 'Estimated max eligible loan ₹145000, FOIR 22%.',
      },
      {
        applicationId: pendingApplication.id,
        actorId: officerUser.id,
        actorRole: 'officer',
        eventType: 'field_verification_note',
        title: 'Field verification note added',
        description: 'Visited applicant at registered address. Identity and income documents look consistent with application.',
      },
    ],
  })

  const sureshApplication = await prisma.loanApplication.create({
    data: {
      referenceCode: 'TVX-APP-500210',
      customerId: sureshProfile.id,
      productId: groupLoanProduct.id,
      fullName: 'Suresh Yadav',
      mobile: '9123456780',
      requestedAmount: 60_000,
      tenureMonths: 12,
      purpose: 'Working capital for agri-input trading',
      status: 'pending',
      currentStage: 'submitted',
      assignedOfficerId: officerUser.id,
    },
  })
  await prisma.loanTimelineEvent.create({
    data: {
      applicationId: sureshApplication.id,
      customerId: sureshProfile.id,
      actorId: sureshUser.id,
      actorRole: 'customer',
      eventType: 'submitted',
      title: 'Application submitted',
      description: 'Requested 60000 for 12 months (Group/JLG Loan).',
    },
  })

  // An application already approved with a generated agreement awaiting the
  // customer's e-signature — belongs to the primary demo customer (Anita) so
  // the full sign -> disburse path is exercisable through the real customer
  // and admin-fixture APIs in tests, not just by direct DB inspection.
  const readyApplication = await prisma.loanApplication.create({
    data: {
      referenceCode: 'TVX-APP-500311',
      customerId: customerProfile.id,
      productId: businessLoanProduct.id,
      fullName: 'Anita Sharma',
      mobile: '9876543210',
      requestedAmount: 50_000,
      tenureMonths: 12,
      purpose: 'Purchase of additional inventory for the general store',
      status: 'approved',
      currentStage: 'agreement_pending',
      assignedOfficerId: officerUser.id,
      recommendationStatus: 'recommend',
      eligibilityChecked: true,
      eligibleAtAssessment: true,
      estimatedMaxLoan: 70_000,
      foirPercent: 18,
      decisionById: officerUser.id,
      decisionAt: new Date('2025-12-01'),
      approvedAmount: 50_000,
      approvedTenureMonths: 12,
      approvedRate: 20,
    },
  })
  await prisma.loanAgreement.create({
    data: {
      applicationId: readyApplication.id,
      principal: 50_000,
      interestRate: 20,
      tenureMonths: 12,
      emi: 4_634,
      status: 'pending_signature',
    },
  })
  await prisma.loanTimelineEvent.createMany({
    data: [
      {
        applicationId: readyApplication.id,
        customerId: customerProfile.id,
        eventType: 'submitted',
        title: 'Application submitted',
        description: 'Requested 50000 for 12 months (Business Loan).',
      },
      {
        applicationId: readyApplication.id,
        actorId: officerUser.id,
        actorRole: 'officer',
        eventType: 'recommended',
        title: 'Recommended for review',
      },
      {
        applicationId: readyApplication.id,
        actorRole: 'admin',
        eventType: 'approved',
        title: 'Application approved',
        description: 'Approved ₹50000 for 12 months at 20% p.a.',
      },
      {
        applicationId: readyApplication.id,
        actorRole: 'admin',
        eventType: 'agreement_generated',
        title: 'Digital loan agreement generated',
      },
    ],
  })

  await prisma.document.createMany({
    data: [
      { customerId: customerProfile.id, type: 'Aadhaar Card', status: 'verified', fileName: 'aadhaar.pdf', uploadedAt: new Date('2025-01-18') },
      { customerId: customerProfile.id, type: 'PAN Card', status: 'verified', fileName: 'pan.pdf', uploadedAt: new Date('2025-01-18') },
      { customerId: customerProfile.id, type: 'Passport Size Photograph', status: 'verified', fileName: 'photo.jpg', uploadedAt: new Date('2025-01-18') },
      { customerId: customerProfile.id, type: 'Bank Statement (6 months)', status: 'pending' },
      {
        customerId: sureshProfile.id,
        type: 'Aadhaar Card',
        status: 'pending',
        fileName: 'aadhaar.pdf',
        uploadedAt: new Date('2025-12-10'),
      },
      { customerId: sureshProfile.id, type: 'PAN Card', status: 'pending' },
      {
        customerId: meenaProfile.id,
        type: 'Aadhaar Card',
        status: 'verified',
        fileName: 'aadhaar.pdf',
        uploadedAt: new Date('2025-11-20'),
      },
      {
        customerId: meenaProfile.id,
        type: 'PAN Card',
        status: 'verified',
        fileName: 'pan.pdf',
        uploadedAt: new Date('2025-11-20'),
      },
    ],
  })

  await prisma.notification.createMany({
    data: [
      { customerId: customerProfile.id, title: 'EMI Due Reminder', message: 'Your EMI of ₹15,128 is due on 10 Jan 2026.', type: 'loan', read: false, createdAt: new Date('2026-01-05') },
      { customerId: customerProfile.id, title: 'Payment Received', message: 'We received your payment of ₹15,128.', type: 'payment', read: false, createdAt: new Date('2025-11-10') },
      { customerId: customerProfile.id, title: 'Document Pending', message: 'Please upload your latest bank statement.', type: 'kyc', read: true, createdAt: new Date('2025-11-02') },
    ],
  })


  const ticket = await prisma.supportTicket.create({
    data: {
      ticketCode: 'TVX-TCK-2031',
      customerId: customerProfile.id,
      subject: 'Unable to view latest repayment schedule',
      category: 'Loan Account',
      priority: 'medium',
      status: 'in_progress',
    },
  })
  await prisma.ticketMessage.createMany({
    data: [
      { ticketId: ticket.id, sender: 'customer', text: 'I cannot see my updated repayment schedule after the last payment.' },
      { ticketId: ticket.id, sender: 'support', text: 'Thanks for reaching out — our team is checking this (demo reply).' },
    ],
  })

  await prisma.lead.createMany({
    data: [
      {
        assignedOfficerId: officerUser.id,
        fullName: 'Ramesh Gupta',
        mobile: '9811100011',
        productId: businessLoanProduct.id,
        requestedAmount: 2_00_000,
        city: 'Lucknow',
        status: 'new',
        priority: 'high',
        notes: 'Shop owner, interested in expanding inventory before festive season.',
        nextFollowUpDate: daysFromNow(8),
      },
      {
        assignedOfficerId: officerUser.id,
        fullName: 'Kavita Mishra',
        mobile: '9811100022',
        productId: personalLoanProduct.id,
        requestedAmount: 50_000,
        city: 'Lucknow',
        status: 'contacted',
        priority: 'medium',
        notes: 'Called on 20 Dec, asked for a callback after Jan 5.',
        nextFollowUpDate: daysFromNow(12),
      },
      {
        assignedOfficerId: officerUser.id,
        fullName: 'Irfan Ali',
        mobile: '9811100033',
        productId: goldLoanProduct.id,
        requestedAmount: 75_000,
        city: 'Lucknow',
        status: 'qualified',
        priority: 'high',
        notes: 'Has gold ornaments ready for appraisal, wants to visit branch this week.',
        nextFollowUpDate: daysFromNow(3),
      },
      {
        assignedOfficerId: officerUser.id,
        fullName: 'Deepak Verma',
        mobile: '9811100044',
        productId: agricultureLoanProduct.id,
        requestedAmount: 1_20_000,
        city: 'Lucknow',
        status: 'lost',
        priority: 'low',
        notes: 'Decided to go with another lender for lower rate.',
        nextFollowUpDate: null,
      },
    ],
  })

  await prisma.fieldVisit.createMany({
    data: [
      {
        officerId: officerUser.id,
        customerId: customerProfile.id,
        purpose: 'Field verification for pending personal loan application',
        scheduledDate: todayAt(10, 0),
        status: 'completed',
        checkInAt: todayAt(10, 5),
        checkOutAt: todayAt(10, 40),
        gpsVerified: true,
        notes: 'Address and documents verified. Recommended for review.',
      },
      {
        officerId: officerUser.id,
        customerId: sureshProfile.id,
        purpose: 'KYC document collection',
        scheduledDate: todayAt(13, 0),
        status: 'scheduled',
        gpsVerified: false,
      },
      {
        officerId: officerUser.id,
        customerId: meenaProfile.id,
        purpose: 'EMI collection follow-up',
        scheduledDate: todayAt(16, 0),
        status: 'missed',
        gpsVerified: false,
        notes: 'Customer unavailable at scheduled time, rescheduling.',
        nextFollowUpDate: daysFromNow(2),
      },
    ],
  })

  await prisma.commission.createMany({
    data: [
      {
        officerId: officerUser.id,
        month: '2025-10',
        amount: 4_200,
        status: 'paid',
        sourceDescription: 'Business Loan disbursement — Anita Sharma',
      },
      {
        officerId: officerUser.id,
        month: '2025-11',
        amount: 3_100,
        status: 'approved',
        sourceDescription: 'Agriculture Loan disbursement — Suresh Yadav',
      },
      {
        officerId: officerUser.id,
        month: '2025-12',
        amount: 1_800,
        status: 'pending',
        sourceDescription: 'Group/JLG Loan disbursement — Meena Devi',
      },
    ],
  })

  // ---------- Phase 9: Field Officer Operations & DSA Partner Management ----------

  const now = new Date()
  const currentPeriod = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`

  await prisma.task.createMany({
    data: [
      {
        officerId: officerUser.id,
        title: 'Follow up with Ramesh Gupta on business loan interest',
        priority: 'high',
        status: 'pending',
        dueDate: daysFromNow(1),
        relatedType: 'lead',
      },
      {
        officerId: officerUser.id,
        title: 'Submit field verification report for Suresh Yadav',
        priority: 'medium',
        status: 'pending',
        dueDate: daysFromNow(2),
        relatedType: 'customer',
        relatedId: sureshProfile.id,
      },
      {
        officerId: officerUser.id,
        title: 'Weekly centre meeting prep — Gomti Nagar',
        priority: 'low',
        status: 'completed',
        completedAt: daysFromNow(-1),
      },
    ],
  })

  await prisma.dailyWorkReport.create({
    data: {
      officerId: officerUser.id,
      reportDate: daysFromNow(-1),
      visitsCompleted: 2,
      leadsContacted: 3,
      applicationsHandled: 1,
      collectionsAmount: 15_128,
      summary: 'Completed two field verifications, followed up with three leads, collected one EMI in cash.',
    },
  })

  await prisma.target.createMany({
    data: [
      {
        officerId: officerUser.id,
        period: currentPeriod,
        metric: 'leads',
        targetValue: 20,
        createdById: adminUser.id,
      },
      {
        officerId: officerUser.id,
        period: currentPeriod,
        metric: 'collections',
        targetValue: 150_000,
        createdById: adminUser.id,
      },
    ],
  })

  // A richer field visit demonstrating the consent-based GPS capture,
  // household survey and supporting-document additions.
  await prisma.fieldVisit.create({
    data: {
      officerId: officerUser.id,
      customerId: customerProfile.id,
      purpose: 'Household survey for business loan top-up assessment',
      scheduledDate: daysFromNow(-3),
      status: 'completed',
      checkInAt: daysFromNow(-3),
      checkOutAt: daysFromNow(-3),
      gpsVerified: true,
      gpsConsentGiven: true,
      gpsLat: 26.8467,
      gpsLng: 80.9462,
      surveyType: 'household',
      estimatedIncome: 34_000,
      dwellingOrBusinessType: 'Owned — pucca house with attached shop',
      verificationReport: 'Household and shop verified in person. Matches application details. Recommended.',
      notes: 'Customer was cooperative; shop had steady footfall during the visit.',
      documents: {
        create: [{ type: 'Household Photograph', fileName: 'household.jpg' }],
      },
    },
  })

  // ---------- DSA partners ----------

  const approvedPartnerUser = await prisma.user.create({
    data: { email: 'vikram.mehta@example-demo.in', name: 'Vikram Mehta', role: 'dsa' },
  })
  const approvedPartner = await prisma.dsaPartnerProfile.create({
    data: {
      userId: approvedPartnerUser.id,
      mobile: '9900011122',
      panMasked: 'DXMPM4321P',
      aadhaarMasked: 'XXXX XXXX 5566',
      addressLine: '12, Commercial Street',
      city: 'Lucknow',
      state: 'Uttar Pradesh',
      pincode: '226001',
      firmName: 'Mehta Financial Services',
      referralCode: 'DSA-MEHTA1',
      status: 'approved',
      approvedById: adminUser.id,
      approvedAt: daysFromNow(-30),
    },
  })

  const pendingPartnerUser = await prisma.user.create({
    data: { email: 'neha.kapoor@example-demo.in', name: 'Neha Kapoor', role: 'dsa' },
  })
  await prisma.dsaPartnerProfile.create({
    data: {
      userId: pendingPartnerUser.id,
      mobile: '9900033344',
      panMasked: 'EXKPK8765L',
      aadhaarMasked: 'XXXX XXXX 7788',
      addressLine: '45, Hazratganj',
      city: 'Lucknow',
      state: 'Uttar Pradesh',
      pincode: '226010',
      referralCode: 'DSA-KAPOOR2',
      status: 'pending',
    },
  })

  // ---------- Commission rules (configurable, admin-set) ----------

  const officerCommissionRule = await prisma.commissionRule.create({
    data: {
      name: 'Standard Officer Disbursement Commission',
      earnerType: 'officer',
      calcType: 'fixed',
      fixedAmount: 1_000,
      eligibilityEvent: 'disbursement',
      effectiveFrom: new Date('2025-01-01'),
      status: 'active',
      createdById: adminUser.id,
    },
  })
  const dsaCommissionRule = await prisma.commissionRule.create({
    data: {
      name: 'Standard DSA Referral Commission',
      earnerType: 'dsa',
      calcType: 'percentage',
      ratePercent: 1,
      eligibilityEvent: 'disbursement',
      effectiveFrom: new Date('2025-01-01'),
      status: 'active',
      createdById: adminUser.id,
    },
  })

  // ---------- A DSA-referred lead converted all the way to a disbursed loan ----------
  // Hand-constructed (rather than run through the live services) to match
  // the rest of this seed file's established pattern of directly inserting
  // consistent, already-settled demo records.

  const referredApplication = await prisma.loanApplication.create({
    data: {
      referenceCode: 'TVX-APP-500420',
      customerId: customerProfile.id,
      productId: personalLoanProduct.id,
      fullName: 'Anita Sharma',
      mobile: '9876543210',
      requestedAmount: 60_000,
      tenureMonths: 12,
      purpose: 'Referred via DSA partner — working capital top-up',
      status: 'disbursed',
      currentStage: 'disbursed',
      assignedOfficerId: officerUser.id,
      referredByPartnerId: approvedPartner.id,
    },
  })
  await prisma.lead.create({
    data: {
      assignedOfficerId: officerUser.id,
      fullName: 'Anita Sharma',
      mobile: '9876543210',
      city: 'Lucknow',
      status: 'converted',
      priority: 'medium',
      source: 'dsa',
      referredByPartnerId: approvedPartner.id,
      convertedApplicationId: referredApplication.id,
      notes: 'Referred by Mehta Financial Services.',
    },
  })
  const referredLoan = await prisma.loan.create({
    data: {
      customerId: customerProfile.id,
      productId: personalLoanProduct.id,
      applicationId: referredApplication.id,
      principal: 60_000,
      interestRate: 19,
      tenureMonths: 12,
      emi: 5_544,
      startDate: daysFromNow(-20),
      status: 'active',
      paidAmount: 0,
      outstandingAmount: 60_000,
      nextEmiDate: daysFromNow(10),
      nextEmiAmount: 5_544,
      repaymentProgressPercent: 0,
      disbursedAt: daysFromNow(-20),
      disbursedById: adminUser.id,
      referredByPartnerId: approvedPartner.id,
    },
  })
  await prisma.repayment.create({
    data: {
      loanId: referredLoan.id,
      installmentNo: 1,
      dueDate: daysFromNow(10),
      amount: 5_544,
      status: 'due',
    },
  })

  await prisma.commission.createMany({
    data: [
      {
        officerId: officerUser.id,
        ruleId: officerCommissionRule.id,
        loanId: referredLoan.id,
        applicationId: referredApplication.id,
        month: currentPeriod,
        amount: 1_000,
        status: 'pending',
        sourceDescription: `Fixed officer commission on disbursement of loan ${referredLoan.id}.`,
        calcTypeSnapshot: 'fixed',
        rateOrAmountSnapshot: 1_000,
      },
      {
        partnerId: approvedPartner.id,
        ruleId: dsaCommissionRule.id,
        loanId: referredLoan.id,
        applicationId: referredApplication.id,
        month: currentPeriod,
        amount: 600,
        status: 'approved',
        sourceDescription: `1% DSA referral commission on disbursement of loan ${referredLoan.id}.`,
        calcTypeSnapshot: 'percentage',
        rateOrAmountSnapshot: 1,
        approvedById: adminUser.id,
        approvedAt: daysFromNow(-5),
      },
    ],
  })

  await prisma.notification.create({
    data: {
      partnerId: approvedPartner.id,
      title: 'Referral Converted',
      message: 'Your referral Anita Sharma has been disbursed a Personal Loan of ₹60,000.',
      type: 'commission',
    },
  })

  // ---------- Phase 10: AI chatbot & intelligent automation ----------

  const AUTOMATION_RULE_DEFAULTS: { type: string; thresholdDays: number | null }[] = [
    { type: 'emi_reminder', thresholdDays: 3 },
    { type: 'overdue_alert', thresholdDays: null },
    { type: 'missing_documents', thresholdDays: 2 },
    { type: 'lead_followup', thresholdDays: null },
    { type: 'visit_reminder', thresholdDays: null },
    { type: 'centre_meeting_reminder', thresholdDays: null },
    { type: 'promise_to_pay_reminder', thresholdDays: null },
    { type: 'commission_update', thresholdDays: null },
    { type: 'officer_daily_summary', thresholdDays: null },
  ]
  await prisma.automationRule.createMany({
    data: AUTOMATION_RULE_DEFAULTS.map((r) => ({ type: r.type, enabled: true, intervalMinutes: 60, thresholdDays: r.thresholdDays })),
  })

  // A demo chat transcript showing the local-tool-first path answering
  // without ever calling a model (provider: "local").
  const demoPublicSession = await prisma.chatSession.create({ data: { role: 'public', language: 'en' } })
  await prisma.chatMessage.createMany({
    data: [
      { sessionId: demoPublicSession.id, sender: 'user', text: 'What loan products do you offer?' },
      {
        sessionId: demoPublicSession.id,
        sender: 'assistant',
        text: 'We offer: Business Loan (₹25,000–₹10,00,000), Personal Loan (₹10,000–₹3,00,000), Gold Loan (₹5,000–₹5,00,000), Group/JLG Loan (₹10,000–₹1,00,000), Agriculture Loan (₹15,000–₹4,00,000). Visit the Products page for full details on each.',
        intent: 'products',
        toolUsed: 'toolListProducts',
        provider: 'local',
        tokensUsed: 0,
      },
    ],
  })

  const demoCustomerSession = await prisma.chatSession.create({ data: { role: 'customer', userId: customerUser.id, language: 'en' } })
  await prisma.chatMessage.createMany({
    data: [
      { sessionId: demoCustomerSession.id, sender: 'user', text: "What's my outstanding balance?" },
      {
        sessionId: demoCustomerSession.id,
        sender: 'assistant',
        text: "Here's your outstanding balance: Business Loan: ₹1,63,328 outstanding; Personal Loan: ₹40,000 outstanding.",
        intent: 'outstanding_balance',
        toolUsed: 'toolGetMyLoans',
        provider: 'local',
        tokensUsed: 0,
      },
    ],
  })

  // ---------- Phase 11: Communication & Notification Management ----------
  //
  // One template per (key, channel) in English for every business event
  // wired up in Phase 11 — automation-reused reminder keys render from the
  // generic {{title}}/{{message}} the scheduler already builds; event-driven
  // keys render from the specific variables each call site passes.
  const genericBody = (prefix: string) => `${prefix} {{title}}: {{message}}`
  const AUTOMATION_REUSED_KEYS = [
    'emi_reminder',
    'overdue_alert',
    'missing_documents',
    'lead_followup',
    'visit_reminder',
    'centre_meeting_reminder',
    'promise_to_pay_reminder',
    'commission_update',
  ]
  const EVENT_TEMPLATES: { key: string; body: string; requiredVariables: string[]; category?: string }[] = [
    ...AUTOMATION_REUSED_KEYS.map((key) => ({ key, body: genericBody('TechvUnex:'), requiredVariables: ['title', 'message'] })),
    { key: 'registration', body: 'Welcome {{name}}! Your TechvUnex DSA partner account is pending approval. Your referral code is {{referralCode}}.', requiredVariables: ['name', 'referralCode'] },
    { key: 'application_submitted', body: 'Application {{referenceCode}} for {{productName}} (₹{{amount}}) received. We will update you on its progress.', requiredVariables: ['referenceCode', 'amount', 'productName'] },
    { key: 'kyc_status_update', body: 'Your {{documentType}} document has been {{status}}.', requiredVariables: ['documentType', 'status'] },
    { key: 'application_decision', body: 'Your loan application {{referenceCode}} has been {{decision}}.', requiredVariables: ['referenceCode', 'decision'] },
    { key: 'disbursement', body: 'Your {{productName}} of ₹{{amount}} has been disbursed. This is a demo — no real funds were transferred.', requiredVariables: ['amount', 'productName'] },
    { key: 'repayment_received', body: 'Payment of ₹{{amount}} received, receipt {{receiptNo}}. Thank you.', requiredVariables: ['amount', 'receiptNo'] },
    { key: 'loan_closed', body: 'Your loan is fully repaid and closed. NOC certificate {{nocCertificateNo}} has been issued.', requiredVariables: ['nocCertificateNo'] },
    { key: 'lead_converted', body: 'Your referred lead has converted to application {{referenceCode}}. Commission will be generated on disbursement.', requiredVariables: ['referenceCode'] },
    { key: 'visit_scheduled', body: 'A field visit ({{purpose}}) is scheduled for {{scheduledDate}}.', requiredVariables: ['purpose', 'scheduledDate'] },
    { key: 'meeting_scheduled', body: 'Your centre meeting is scheduled for {{scheduledDate}}.', requiredVariables: ['scheduledDate'] },
  ]

  await prisma.messageTemplate.createMany({
    data: EVENT_TEMPLATES.flatMap((t) =>
      (['whatsapp', 'sms', 'email'] as const).map((channel) => ({
        key: t.key,
        channel,
        language: 'en',
        category: t.category ?? 'transactional',
        body: t.body,
        requiredVariables: t.requiredVariables.join(','),
      })),
    ),
  })

  // Hindi + Hinglish variants for the highest-traffic reminder, to
  // demonstrate the multi-language/configurable-routing requirement without
  // triple-translating every single template in this demo.
  await prisma.messageTemplate.createMany({
    data: [
      { key: 'emi_reminder', channel: 'whatsapp', language: 'hi', body: 'टेकवूनेक्स: {{title}}: {{message}}', requiredVariables: 'title,message' },
      { key: 'emi_reminder', channel: 'sms', language: 'hi', body: 'टेकवूनेक्स: {{title}}: {{message}}', requiredVariables: 'title,message' },
      { key: 'emi_reminder', channel: 'whatsapp', language: 'hinglish', body: 'TechvUnex: {{title}} - {{message}} Jaldi bhugtan karein.', requiredVariables: 'title,message' },
      { key: 'emi_reminder', channel: 'sms', language: 'hinglish', body: 'TechvUnex: {{title}} - {{message}} Jaldi bhugtan karein.', requiredVariables: 'title,message' },
    ],
  })

  console.log('Seeding complete.')
}

main()
  .catch((error) => {
    console.error(error)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
