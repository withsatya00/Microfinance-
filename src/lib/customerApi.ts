import { apiClient } from './apiClient'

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
  status: string
  paidDate: string | null
  receiptNo: string | null
  method: string | null
}

export interface ApiLoan {
  id: string
  customerId: string
  productId: string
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
}

export interface SupportTicketInput {
  subject: string
  category: string
  priority: 'low' | 'medium' | 'high'
  description: string
}

export const customerApi = {
  getDashboard: () => apiClient.get<ApiDashboard>('/customer/dashboard'),
  listLoans: () => apiClient.get<ApiLoan[]>('/customer/loans'),
  getLoan: (id: string) => apiClient.get<ApiLoan>(`/customer/loans/${id}`),
  listRepayments: () => apiClient.get<ApiRepayment[]>('/customer/repayments'),
  listDocuments: () => apiClient.get<ApiDocument[]>('/customer/documents'),
  createLoanApplication: (input: LoanApplicationInput) =>
    apiClient.post<{ referenceCode: string }>('/customer/loan-applications', input),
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
}
