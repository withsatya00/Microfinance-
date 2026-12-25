export type KycStatus = 'verified' | 'pending' | 'rejected'
export type LoanStatus = 'active' | 'closed' | 'pending'
export type InstallmentStatus = 'paid' | 'due' | 'upcoming'
export type DocumentStatus = 'verified' | 'pending' | 'rejected'
export type TicketStatus = 'open' | 'in-progress' | 'resolved'
export type TicketPriority = 'low' | 'medium' | 'high'

export interface CustomerProfile {
  id: string
  name: string
  email: string
  mobile: string
  dob: string
  panMasked: string
  aadhaarMasked: string
  address: {
    line1: string
    city: string
    state: string
    pincode: string
  }
  employment: {
    type: string
    employer: string
    monthlyIncome: number
  }
  kycStatus: KycStatus
  communicationPreferences: {
    sms: boolean
    email: boolean
    whatsapp: boolean
  }
}

export interface Installment {
  installmentNo: number
  dueDate: string
  amount: number
  status: InstallmentStatus
}

export interface CustomerLoan {
  id: string
  productSlug: string
  productName: string
  principal: number
  interestRate: number
  tenureMonths: number
  emi: number
  startDate: string
  status: LoanStatus
  paidAmount: number
  outstandingAmount: number
  nextEmiDate: string | null
  nextEmiAmount: number | null
  repaymentProgressPercent: number
  schedule: Installment[]
}

export interface Payment {
  id: string
  loanId: string
  amount: number
  date: string
  method: string
  receiptNo: string
}

export interface SavingsAccount {
  id: string
  type: 'Savings' | 'Recurring Deposit' | 'Fixed Deposit'
  accountNo: string
  balance: number
  maturityDate?: string
}

export interface CustomerDocument {
  id: string
  type: string
  status: DocumentStatus
  uploadedAt: string | null
  fileName: string | null
}

export interface KycTimelineStep {
  step: string
  status: 'completed' | 'in-progress' | 'pending'
  date: string | null
}

export interface NotificationItem {
  id: string
  title: string
  message: string
  date: string
  read: boolean
  type: 'loan' | 'payment' | 'kyc' | 'support' | 'general'
}

export interface TicketMessage {
  from: 'customer' | 'support'
  text: string
  date: string
}

export interface SupportTicket {
  id: string
  subject: string
  category: string
  priority: TicketPriority
  status: TicketStatus
  createdAt: string
  messages: TicketMessage[]
}

export interface ActivityItem {
  id: string
  text: string
  date: string
}

export const customerProfile: CustomerProfile = {
  id: 'cust-10234',
  name: 'Anita Sharma',
  email: 'anita.sharma@example.com',
  mobile: '9876543210',
  dob: '1990-06-14',
  panMasked: 'ABCXX1234X',
  aadhaarMasked: 'XXXX XXXX 4821',
  address: {
    line1: '14, Gomti Nagar Extension',
    city: 'Lucknow',
    state: 'Uttar Pradesh',
    pincode: '226010',
  },
  employment: {
    type: 'Self-Employed',
    employer: 'Sharma General Store',
    monthlyIncome: 32000,
  },
  kycStatus: 'verified',
  communicationPreferences: { sms: true, email: true, whatsapp: false },
}

export const customerLoans: CustomerLoan[] = [
  {
    id: 'loan-7781',
    productSlug: 'business-loan',
    productName: 'Business Loan',
    principal: 300000,
    interestRate: 20,
    tenureMonths: 24,
    emi: 15128,
    startDate: '2025-02-10',
    status: 'active',
    paidAmount: 151280,
    outstandingAmount: 178456,
    nextEmiDate: '2026-01-10',
    nextEmiAmount: 15128,
    repaymentProgressPercent: 42,
    schedule: Array.from({ length: 24 }, (_, i) => {
      const num = i + 1
      const status: InstallmentStatus = num <= 10 ? 'paid' : num === 11 ? 'due' : 'upcoming'
      return {
        installmentNo: num,
        dueDate: `2025-${String(((i + 2) % 12) + 1).padStart(2, '0')}-10`,
        amount: 15128,
        status,
      }
    }),
  },
  {
    id: 'loan-6650',
    productSlug: 'gold-loan',
    productName: 'Gold Loan',
    principal: 80000,
    interestRate: 16,
    tenureMonths: 12,
    emi: 7223,
    startDate: '2024-05-05',
    status: 'closed',
    paidAmount: 86676,
    outstandingAmount: 0,
    nextEmiDate: null,
    nextEmiAmount: null,
    repaymentProgressPercent: 100,
    schedule: Array.from({ length: 12 }, (_, i) => ({
      installmentNo: i + 1,
      dueDate: `2024-${String(((i + 4) % 12) + 1).padStart(2, '0')}-05`,
      amount: 7223,
      status: 'paid' as InstallmentStatus,
    })),
  },
  {
    id: 'loan-9012',
    productSlug: 'personal-loan',
    productName: 'Personal Loan',
    principal: 100000,
    interestRate: 22,
    tenureMonths: 18,
    emi: 6439,
    startDate: '',
    status: 'pending',
    paidAmount: 0,
    outstandingAmount: 100000,
    nextEmiDate: null,
    nextEmiAmount: null,
    repaymentProgressPercent: 0,
    schedule: [],
  },
]

export function getLoanById(id: string): CustomerLoan | undefined {
  return customerLoans.find((loan) => loan.id === id)
}

export const payments: Payment[] = [
  { id: 'pay-1001', loanId: 'loan-7781', amount: 15128, date: '2025-11-10', method: 'UPI (Demo)', receiptNo: 'RCPT-88213' },
  { id: 'pay-1000', loanId: 'loan-7781', amount: 15128, date: '2025-10-10', method: 'Net Banking (Demo)', receiptNo: 'RCPT-87650' },
  { id: 'pay-0999', loanId: 'loan-7781', amount: 15128, date: '2025-09-10', method: 'UPI (Demo)', receiptNo: 'RCPT-86911' },
  { id: 'pay-0850', loanId: 'loan-6650', amount: 7223, date: '2025-04-05', method: 'UPI (Demo)', receiptNo: 'RCPT-79012' },
]

export const savingsAccounts: SavingsAccount[] = [
  { id: 'sav-01', type: 'Savings', accountNo: 'TVX-SB-44210', balance: 18450 },
  { id: 'sav-02', type: 'Recurring Deposit', accountNo: 'TVX-RD-11234', balance: 42000, maturityDate: '2026-08-15' },
]

export const customerDocuments: CustomerDocument[] = [
  { id: 'doc-aadhaar', type: 'Aadhaar Card', status: 'verified', uploadedAt: '2025-01-18', fileName: 'aadhaar_front_back.pdf' },
  { id: 'doc-pan', type: 'PAN Card', status: 'verified', uploadedAt: '2025-01-18', fileName: 'pan_card.pdf' },
  { id: 'doc-photo', type: 'Passport Size Photograph', status: 'verified', uploadedAt: '2025-01-18', fileName: 'photo.jpg' },
  { id: 'doc-bank', type: 'Bank Statement (6 months)', status: 'pending', uploadedAt: null, fileName: null },
]

export const kycTimeline: KycTimelineStep[] = [
  { step: 'Application Submitted', status: 'completed', date: '2025-01-15' },
  { step: 'Document Upload', status: 'completed', date: '2025-01-18' },
  { step: 'Field Verification', status: 'completed', date: '2025-01-22' },
  { step: 'Final KYC Approval', status: 'completed', date: '2025-01-25' },
]

export const notifications: NotificationItem[] = [
  { id: 'notif-1', title: 'EMI Due Reminder', message: 'Your EMI of ₹15,128 for Business Loan is due on 10 Jan 2026.', date: '2026-01-05', read: false, type: 'loan' },
  { id: 'notif-2', title: 'Payment Received', message: 'We received your payment of ₹15,128 on 10 Nov 2025.', date: '2025-11-10', read: false, type: 'payment' },
  { id: 'notif-3', title: 'Document Pending', message: 'Please upload your latest bank statement to complete KYC.', date: '2025-11-02', read: true, type: 'kyc' },
  { id: 'notif-4', title: 'Support Ticket Updated', message: 'Your ticket TVX-TCK-2031 has been marked in-progress.', date: '2025-10-28', read: true, type: 'support' },
  { id: 'notif-5', title: 'Welcome to TechvUnex', message: 'Your customer account has been set up successfully.', date: '2025-01-15', read: true, type: 'general' },
]

export const supportTickets: SupportTicket[] = [
  {
    id: 'TVX-TCK-2031',
    subject: 'Unable to view latest repayment schedule',
    category: 'Loan Account',
    priority: 'medium',
    status: 'in-progress',
    createdAt: '2025-10-26',
    messages: [
      { from: 'customer', text: 'I cannot see my updated repayment schedule after the last payment.', date: '2025-10-26' },
      { from: 'support', text: 'Thanks for reaching out — our team is checking this and will update you shortly (demo reply).', date: '2025-10-28' },
    ],
  },
  {
    id: 'TVX-TCK-1988',
    subject: 'Request for interest certificate',
    category: 'Documents',
    priority: 'low',
    status: 'resolved',
    createdAt: '2025-08-02',
    messages: [
      { from: 'customer', text: 'Could I get an interest certificate for FY 2024-25?', date: '2025-08-02' },
      { from: 'support', text: 'Your interest certificate has been generated (demo). Please check the Documents section.', date: '2025-08-04' },
    ],
  },
]

export const recentActivity: ActivityItem[] = [
  { id: 'act-1', text: 'Payment of ₹15,128 received for Business Loan', date: '2025-11-10' },
  { id: 'act-2', text: 'Bank statement document marked pending', date: '2025-11-02' },
  { id: 'act-3', text: 'Support ticket TVX-TCK-2031 raised', date: '2025-10-26' },
  { id: 'act-4', text: 'Gold Loan closed successfully', date: '2025-05-05' },
]

export const faqItems: { question: string; answer: string }[] = [
  {
    question: 'How do I make an EMI payment in this demo?',
    answer:
      'Go to Payments → Pay EMI. This demo simulates a successful payment and generates a mock receipt — no real payment gateway is used.',
  },
  {
    question: 'Why is my document status "pending"?',
    answer:
      'A document stays pending until it is uploaded and reviewed. In this demo, uploads are simulated and move to "verified" after a short delay.',
  },
  {
    question: 'Can I change my requested loan amount after applying?',
    answer:
      'Once submitted, an application is reviewed as-is. To request a different amount, raise a support ticket or submit a new application.',
  },
  {
    question: 'Is my data real or stored permanently?',
    answer:
      'No. This is a presentation demo. All data shown is illustrative mock data and your session is stored only in your browser via localStorage.',
  },
]
