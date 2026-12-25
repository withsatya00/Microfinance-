import { apiClient } from './apiClient'
import { downloadBlob } from '../utils/download'

export interface ApiLoanProductRef {
  id: string
  slug: string
  name: string
  tagline: string
  description: string
  loanAmountMin: number
  loanAmountMax: number
  tenureMonthsMin: number
  tenureMonthsMax: number
  indicativeRateMin: number
  indicativeRateMax: number
}

export interface ApiRepayment {
  id: string
  loanId: string
  installmentNo: number
  dueDate: string
  amount: number
  paidAmount?: number
  status: string
  paidDate: string | null
  receiptNo: string | null
  method: string | null
}

export interface ApiLoan {
  id: string
  customerId: string
  productId: string
  applicationId: string | null
  product: ApiLoanProductRef
  principal: number
  interestRate: number
  tenureMonths: number
  emi: number
  startDate: string | null
  status: string
  paidAmount: number
  outstandingAmount: number
  nextEmiDate: string | null
  nextEmiAmount: number | null
  repaymentProgressPercent: number
  closedAt: string | null
  nocIssued: boolean
  nocCertificateNo: string | null
  nocIssuedAt: string | null
  repayments?: ApiRepayment[]
}

export interface ApiNotification {
  id: string
  customerId: string
  title: string
  message: string
  type: string
  read: boolean
  createdAt: string
}

export interface ApiDocument {
  id: string
  customerId: string
  type: string
  status: string
  fileName: string | null
  uploadedAt: string | null
  verifiedAt: string | null
  rejectionReason: string | null
}

export interface ApiTicketMessage {
  id: string
  ticketId: string
  sender: string
  text: string
  sentAt: string
}

export interface ApiSupportTicket {
  id: string
  ticketCode: string
  customerId: string
  subject: string
  category: string
  priority: string
  status: string
  createdAt: string
  messages: ApiTicketMessage[]
}

export interface ApiDashboard {
  profile: { name: string; kycStatus: string }
  activeLoan: ApiLoan | null
  totalOutstanding: number
  activeLoanCount: number
  recentNotifications: ApiNotification[]
}

export interface LoanApplicationInput {
  productSlug: string
  fullName: string
  mobile: string
  email?: string
  requestedAmount: number
  tenureMonths: number
  purpose: string
  groupId?: string
}

export interface ApiTimelineEvent {
  id: string
  eventType: string
  title: string
  description: string | null
  actorRole: string | null
  createdAt: string
}

export interface ApiLoanAgreement {
  id: string
  applicationId: string
  principal: number
  interestRate: number
  tenureMonths: number
  emi: number
  termsVersion: string
  status: 'pending_signature' | 'signed' | 'declined'
  signedAt: string | null
  signedName: string | null
  createdAt: string
}

export interface ApiApplication {
  id: string
  referenceCode: string
  fullName: string
  mobile: string
  email: string | null
  requestedAmount: number
  tenureMonths: number
  purpose: string
  status: string
  currentStage: string
  recommendationStatus: string | null
  recommendationReason: string | null
  eligibilityChecked: boolean
  eligibleAtAssessment: boolean | null
  estimatedMaxLoan: number | null
  foirPercent: number | null
  approvedAmount: number | null
  approvedTenureMonths: number | null
  approvedRate: number | null
  decisionReason: string | null
  createdAt: string
  product: ApiLoanProductRef
  agreement?: ApiLoanAgreement | null
  timelineEvents?: ApiTimelineEvent[]
}

export interface UploadDocumentInput {
  type: string
  fileName?: string
}

export interface NocDetails {
  certificateNo: string | null
  issuedAt: string | null
  loanId: string
  product: string
  principal: number
  closedAt: string | null
  disclaimer: string
}

export interface SupportTicketInput {
  subject: string
  category: string
  priority: 'low' | 'medium' | 'high'
  description: string
}

// ---------- Phase 7: Group Lending & Centre Management ----------

export interface ApiMyGroupCentre {
  id: string
  name: string
  code: string
  village: string
  area: string
}

export interface ApiMyGroupMember {
  id: string
  name: string
  role: 'leader' | 'member'
  status: 'pending' | 'active' | 'rejected' | 'exited'
  joinedAt: string
  isMe: boolean
}

export interface ApiMyGroup {
  membershipId: string
  myRole: 'leader' | 'member'
  myStatus: 'pending' | 'active' | 'rejected' | 'exited'
  group: {
    id: string
    code: string
    name: string
    type: 'JLG' | 'SHG'
    status: string
    centre: ApiMyGroupCentre
  }
  members: ApiMyGroupMember[]
}

export interface ApiMyMeeting {
  id: string
  scheduledDate: string
  status: 'scheduled' | 'completed' | 'cancelled'
  agenda: string | null
  myAttendance: { present: boolean; note: string | null } | null
}

// ---------- Phase 8: Advanced Collection & Repayment Management ----------

export type PaymentMode = 'cash' | 'upi' | 'bank_transfer'

export interface ApiPayment {
  id: string
  loanId: string
  amount: number
  mode: PaymentMode
  type: 'full' | 'partial' | 'advance'
  status: 'recorded' | 'reversed'
  receiptNo: string
  recordedByRole: 'customer' | 'officer'
  createdAt: string
}

export interface ApiLedgerEntry {
  type: 'disbursement' | 'payment' | 'reversal' | 'late_charge' | 'late_charge_waived'
  date: string
  description: string
  debit: number
  credit: number
  reference?: string | null
  balanceAfter: number
}

export interface ApiLoanLedger {
  loan: ApiLoan & { payments: ApiPayment[] }
  entries: ApiLedgerEntry[]
}

export interface PayRepaymentInput {
  mode?: PaymentMode
  amount?: number
  idempotencyKey?: string
}

export const customerApi = {
  getDashboard: () => apiClient.get<ApiDashboard>('/customer/dashboard'),
  listLoans: () => apiClient.get<ApiLoan[]>('/customer/loans'),
  getLoan: (id: string) => apiClient.get<ApiLoan>(`/customer/loans/${id}`),
  listRepayments: () => apiClient.get<ApiRepayment[]>('/customer/repayments'),
  listDocuments: () => apiClient.get<ApiDocument[]>('/customer/documents'),
  createLoanApplication: (input: LoanApplicationInput) =>
    apiClient.post<{ id: string; referenceCode: string }>('/customer/loan-applications', input),
  listApplications: () => apiClient.get<ApiApplication[]>('/customer/applications'),
  getApplication: (id: string) => apiClient.get<ApiApplication>(`/customer/applications/${id}`),
  getAgreement: (applicationId: string) =>
    apiClient.get<ApiLoanAgreement>(`/customer/applications/${applicationId}/agreement`),
  signAgreement: (applicationId: string, signedName: string) =>
    apiClient.post<ApiLoanAgreement>(`/customer/applications/${applicationId}/agreement/sign`, {
      signedName,
    }),
  uploadDocument: (input: UploadDocumentInput) =>
    apiClient.post<ApiDocument>('/customer/documents', input),
  payRepayment: (loanId: string, repaymentId: string, input?: PayRepaymentInput) =>
    apiClient.post<{ receiptNo: string; method: string; payment: ApiPayment; loan: ApiLoan }>(
      `/customer/loans/${loanId}/repayments/${repaymentId}/pay`,
      input,
    ),
  getNoc: (loanId: string) => apiClient.get<NocDetails>(`/customer/loans/${loanId}/noc`),
  getLoanLedger: (loanId: string) => apiClient.get<ApiLoanLedger>(`/customer/loans/${loanId}/ledger`),
  downloadReceipt: async (paymentId: string, receiptNo: string) => {
    const blob = await apiClient.getBlob(`/customer/payments/${paymentId}/receipt.pdf`)
    downloadBlob(blob, `${receiptNo}.pdf`)
  },
  listNotifications: () => apiClient.get<ApiNotification[]>('/customer/notifications'),
  markNotificationRead: (id: string) =>
    apiClient.patch<ApiNotification>(`/customer/notifications/${id}/read`),
  markAllNotificationsRead: () =>
    apiClient.patch<{ updatedCount: number }>('/customer/notifications/read-all'),
  listSupportTickets: () => apiClient.get<ApiSupportTicket[]>('/customer/support-tickets'),
  createSupportTicket: (input: SupportTicketInput) =>
    apiClient.post<ApiSupportTicket>('/customer/support-tickets', input),
  addTicketMessage: (id: string, text: string) =>
    apiClient.post<ApiSupportTicket>(`/customer/support-tickets/${id}/messages`, { text }),

  getMyGroup: () => apiClient.get<ApiMyGroup>('/customer/group'),
  listMyMeetings: () => apiClient.get<ApiMyMeeting[]>('/customer/meetings'),
}
