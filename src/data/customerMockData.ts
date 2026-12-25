export type KycStatus = 'verified' | 'pending' | 'rejected'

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

export interface SavingsAccount {
  id: string
  type: 'Savings' | 'Recurring Deposit' | 'Fixed Deposit'
  accountNo: string
  balance: number
  maturityDate?: string
}

export interface KycTimelineStep {
  step: string
  status: 'completed' | 'in-progress' | 'pending'
  date: string | null
}

// Profile, savings and the KYC timeline below have no backend model yet (see
// integration gap report) and remain demo-only mock content, surfaced
// alongside the live API data on the Dashboard and Profile pages.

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

export const savingsAccounts: SavingsAccount[] = [
  { id: 'sav-01', type: 'Savings', accountNo: 'TVX-SB-44210', balance: 18450 },
  { id: 'sav-02', type: 'Recurring Deposit', accountNo: 'TVX-RD-11234', balance: 42000, maturityDate: '2026-08-15' },
]

export const kycTimeline: KycTimelineStep[] = [
  { step: 'Application Submitted', status: 'completed', date: '2025-01-15' },
  { step: 'Document Upload', status: 'completed', date: '2025-01-18' },
  { step: 'Field Verification', status: 'completed', date: '2025-01-22' },
  { step: 'Final KYC Approval', status: 'completed', date: '2025-01-25' },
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
