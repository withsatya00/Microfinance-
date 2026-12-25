import { PrismaClient } from '@prisma/client'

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

  await prisma.applicationNote.deleteMany()
  await prisma.ticketMessage.deleteMany()
  await prisma.supportTicket.deleteMany()
  await prisma.notification.deleteMany()
  await prisma.fieldVisit.deleteMany()
  await prisma.repayment.deleteMany()
  await prisma.loan.deleteMany()
  await prisma.loanApplication.deleteMany()
  await prisma.document.deleteMany()
  await prisma.lead.deleteMany()
  await prisma.commission.deleteMany()
  await prisma.auditLog.deleteMany()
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
  await prisma.user.create({
    data: { email: 'admin@example.com', name: 'Priya Singh', role: 'admin' },
  })

  await prisma.officerProfile.create({
    data: {
      userId: officerUser.id,
      employeeCode: 'TVX-FO-1042',
      mobile: '9811122233',
      branchName: 'Lucknow Gomti Nagar Branch',
      assignedArea: 'Gomti Nagar & Indira Nagar, Lucknow',
    },
  })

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

  await prisma.loan.create({
    data: {
      customerId: meenaProfile.id,
      productId: groupLoanProduct.id,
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

  await prisma.repayment.createMany({
    data: Array.from({ length: 10 }, (_, i) => ({
      loanId: activeLoan.id,
      installmentNo: i + 1,
      dueDate: new Date(2025, i + 1, 10),
      amount: 15_128,
      status: 'paid',
      paidDate: new Date(2025, i + 1, 10),
      receiptNo: `RCPT-${88000 + i}`,
      method: 'UPI (Demo)',
    })),
  })
  await prisma.repayment.create({
    data: {
      loanId: activeLoan.id,
      installmentNo: 11,
      dueDate: new Date('2026-01-10'),
      amount: 15_128,
      status: 'due',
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
    },
  })
  await prisma.applicationNote.create({
    data: {
      applicationId: pendingApplication.id,
      officerId: officerUser.id,
      note: 'Visited applicant at registered address. Identity and income documents look consistent with application.',
    },
  })

  await prisma.loanApplication.create({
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

  await prisma.document.createMany({
    data: [
      { customerId: customerProfile.id, type: 'Aadhaar Card', status: 'verified', fileName: 'aadhaar.pdf', uploadedAt: new Date('2025-01-18') },
      { customerId: customerProfile.id, type: 'PAN Card', status: 'verified', fileName: 'pan.pdf', uploadedAt: new Date('2025-01-18') },
      { customerId: customerProfile.id, type: 'Passport Size Photograph', status: 'verified', fileName: 'photo.jpg', uploadedAt: new Date('2025-01-18') },
      { customerId: customerProfile.id, type: 'Bank Statement (6 months)', status: 'pending' },
    ],
  })

  await prisma.notification.createMany({
    data: [
      { customerId: customerProfile.id, title: 'EMI Due Reminder', message: 'Your EMI of ₹15,128 is due on 10 Jan 2026.', type: 'loan', read: false, createdAt: new Date('2026-01-05') },
      { customerId: customerProfile.id, title: 'Payment Received', message: 'We received your payment of ₹15,128.', type: 'payment', read: false, createdAt: new Date('2025-11-10') },
      { customerId: customerProfile.id, title: 'Document Pending', message: 'Please upload your latest bank statement.', type: 'kyc', read: true, createdAt: new Date('2025-11-02') },
    ],
  })

  await prisma.branch.createMany({
    data: [
      { name: 'Lucknow Gomti Nagar Branch', city: 'Lucknow', state: 'Uttar Pradesh', address: '2nd Floor, Vibhuti Khand, Gomti Nagar, Lucknow – 226010', phone: '+91 522 400 1122', hours: 'Mon – Sat, 9:30 AM – 6:00 PM', lat: 26.8467, lng: 80.9462 },
      { name: 'Varanasi Cantt Branch', city: 'Varanasi', state: 'Uttar Pradesh', address: 'Near Cantt Railway Station, Varanasi – 221002', phone: '+91 542 400 3344', hours: 'Mon – Sat, 9:30 AM – 6:00 PM', lat: 25.3176, lng: 82.9739 },
      { name: 'Patna Boring Road Branch', city: 'Patna', state: 'Bihar', address: 'Boring Road Crossing, Patna – 800001', phone: '+91 612 400 5566', hours: 'Mon – Sat, 9:30 AM – 6:00 PM', lat: 25.6093, lng: 85.1235 },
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
