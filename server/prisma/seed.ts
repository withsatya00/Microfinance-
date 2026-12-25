import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  console.log('Seeding demo data...')

  await prisma.ticketMessage.deleteMany()
  await prisma.supportTicket.deleteMany()
  await prisma.notification.deleteMany()
  await prisma.repayment.deleteMany()
  await prisma.loan.deleteMany()
  await prisma.loanApplication.deleteMany()
  await prisma.document.deleteMany()
  await prisma.auditLog.deleteMany()
  await prisma.customerProfile.deleteMany()
  await prisma.user.deleteMany()
  await prisma.loanProduct.deleteMany()
  await prisma.branch.deleteMany()

  const customerUser = await prisma.user.create({
    data: { email: 'customer@example.com', name: 'Anita Sharma', role: 'customer' },
  })
  await prisma.user.create({
    data: { email: 'officer@example.com', name: 'Rajeev Kumar', role: 'officer' },
  })
  await prisma.user.create({
    data: { email: 'admin@example.com', name: 'Priya Singh', role: 'admin' },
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

  await prisma.loanApplication.create({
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
