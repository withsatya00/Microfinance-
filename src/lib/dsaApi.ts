import { apiClient } from './apiClient'

export interface ApiDsaProductRef {
  id: string
  slug: string
  name: string
}

export interface ApiDsaLead {
  id: string
  fullName: string
  mobile: string
  email: string | null
  productId: string | null
  product: ApiDsaProductRef | null
  requestedAmount: number | null
  city: string
  status: 'new' | 'contacted' | 'qualified' | 'converted' | 'lost'
  notes: string | null
  createdAt: string
  source: string
  referredByPartnerId: string | null
}

export interface ApiDsaApplication {
  id: string
  referenceCode: string
  fullName: string
  requestedAmount: number
  tenureMonths: number
  status: string
  currentStage: string
  createdAt: string
  product: { name: string; slug: string }
}

export type CommissionStatus = 'pending' | 'approved' | 'payable' | 'paid' | 'reversed'

export interface ApiDsaCommission {
  id: string
  month: string
  amount: number
  status: CommissionStatus
  sourceDescription: string
  payoutReference: string | null
  paidAt: string | null
  reversalReason: string | null
  createdAt: string
}

export interface ApiCommissionStatement {
  totals: Record<CommissionStatus, number>
  netPayable: number
  entries: ApiDsaCommission[]
}

export interface ApiDsaDashboard {
  status: 'pending' | 'approved' | 'rejected'
  referralCode: string
  totalLeads: number
  convertedLeads: number
  pendingLeads: number
  totalApplications: number
  disbursedApplications: number
  commissionTotals: Record<CommissionStatus, number>
  netPayableCommission: number
  recentLeads: ApiDsaLead[]
}

export interface ApiDsaProfile {
  id: string
  userId: string
  mobile: string
  panMasked: string
  aadhaarMasked: string
  addressLine: string
  city: string
  state: string
  pincode: string
  firmName: string | null
  referralCode: string
  status: 'pending' | 'approved' | 'rejected'
  rejectionReason: string | null
  name: string
  email: string
}

export interface ApiDsaReferral {
  referralCode: string
  referralPath: string
  status: string
}

export interface ApiDsaPerformance {
  totalLeads: number
  convertedLeads: number
  lostLeads: number
  conversionRatePercent: number
  totalApplications: number
  disbursedApplications: number
}

export interface ApiDsaNotification {
  id: string
  title: string
  message: string
  type: string
  read: boolean
  createdAt: string
}

export interface ApiDsaTicketMessage {
  id: string
  ticketId: string
  sender: string
  text: string
  sentAt: string
}

export interface ApiDsaSupportTicket {
  id: string
  ticketCode: string
  subject: string
  category: string
  priority: string
  status: string
  createdAt: string
  messages: ApiDsaTicketMessage[]
}

export interface DsaRegisterInput {
  fullName: string
  email: string
  mobile: string
  panMasked: string
  aadhaarMasked: string
  addressLine: string
  city: string
  state: string
  pincode: string
  firmName?: string
}

export interface DsaSubmitLeadInput {
  fullName: string
  mobile: string
  email?: string
  productSlug?: string
  requestedAmount?: number
  city: string
  notes?: string
}

export const dsaApi = {
  register: (input: DsaRegisterInput) =>
    apiClient.post<{ id: string; userId: string; referralCode: string; status: string }>(
      '/dsa-partners/register',
      input,
    ),

  getDashboard: () => apiClient.get<ApiDsaDashboard>('/dsa/dashboard'),
  getProfile: () => apiClient.get<ApiDsaProfile>('/dsa/profile'),
  updateProfile: (input: Partial<Pick<ApiDsaProfile, 'addressLine' | 'city' | 'state' | 'pincode' | 'firmName'>>) =>
    apiClient.patch<ApiDsaProfile>('/dsa/profile', input),
  getReferral: () => apiClient.get<ApiDsaReferral>('/dsa/referral'),

  listLeads: (status?: string) =>
    apiClient.get<ApiDsaLead[]>(`/dsa/leads${status ? `?status=${status}` : ''}`),
  submitLead: (input: DsaSubmitLeadInput) => apiClient.post<ApiDsaLead>('/dsa/leads', input),

  listApplications: () => apiClient.get<ApiDsaApplication[]>('/dsa/applications'),

  listCommissions: () => apiClient.get<ApiDsaCommission[]>('/dsa/commissions'),
  getCommissionStatement: () => apiClient.get<ApiCommissionStatement>('/dsa/commissions/statement'),

  getPerformance: () => apiClient.get<ApiDsaPerformance>('/dsa/performance'),

  listNotifications: () => apiClient.get<ApiDsaNotification[]>('/dsa/notifications'),
  markNotificationRead: (id: string) => apiClient.patch<ApiDsaNotification>(`/dsa/notifications/${id}/read`),
  markAllNotificationsRead: () =>
    apiClient.patch<{ updatedCount: number }>('/dsa/notifications/read-all'),

  listSupportTickets: () => apiClient.get<ApiDsaSupportTicket[]>('/dsa/support-tickets'),
  createSupportTicket: (input: { subject: string; category: string; priority: string; description: string }) =>
    apiClient.post<ApiDsaSupportTicket>('/dsa/support-tickets', input),
  addTicketMessage: (id: string, text: string) =>
    apiClient.post<ApiDsaSupportTicket>(`/dsa/support-tickets/${id}/messages`, { text }),
}
