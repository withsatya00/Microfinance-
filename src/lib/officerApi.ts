import { apiClient } from './apiClient'

export interface ApiOfficerLoanProductRef {
  id: string
  slug: string
  name: string
}

export interface ApiLead {
  id: string
  assignedOfficerId: string
  fullName: string
  mobile: string
  email: string | null
  productId: string | null
  product: ApiOfficerLoanProductRef | null
  requestedAmount: number | null
  city: string
  status: string
  priority: string
  notes: string | null
  nextFollowUpDate: string | null
  createdAt: string
  updatedAt: string
}

export interface ApiOfficerCustomerUserRef {
  id: string
  name: string
  email: string
}

export interface ApiOfficerLoan {
  id: string
  productId: string
  product?: ApiOfficerLoanProductRef
  principal: number
  interestRate: number
  tenureMonths: number
  emi: number
  status: string
  paidAmount: number
  outstandingAmount: number
  nextEmiDate: string | null
  nextEmiAmount: number | null
  repaymentProgressPercent: number
  repayments?: { id: string; status: string; dueDate: string; amount: number }[]
}

export interface ApiOfficerCustomer {
  id: string
  user: ApiOfficerCustomerUserRef
  mobile: string
  city: string
  state: string
  kycStatus: string
  loans: ApiOfficerLoan[]
  fieldVisits?: ApiFieldVisit[]
  supportTickets?: { id: string; subject: string; status: string }[]
  documents?: { id: string; type: string; status: string }[]
}

export interface ApiFieldVisit {
  id: string
  officerId: string
  customerId: string
  customer?: ApiOfficerCustomer
  purpose: string
  scheduledDate: string
  status: string
  checkInAt: string | null
  checkOutAt: string | null
  gpsVerified: boolean
  notes: string | null
  nextFollowUpDate: string | null
}

export interface ApiCollection {
  id: string
  loanId: string
  loan: {
    id: string
    product: ApiOfficerLoanProductRef
    customer: ApiOfficerCustomer
  }
  installmentNo: number
  dueDate: string
  amount: number
  status: string
  paidDate: string | null
  receiptNo: string | null
  method: string | null
}

export interface ApiOfficerApplication {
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
  createdAt: string
  product: ApiOfficerLoanProductRef
  customer?: ApiOfficerCustomer
  notes?: { id: string; note: string; createdAt: string }[]
}

export interface ApiCommission {
  id: string
  month: string
  amount: number
  status: string
  sourceDescription: string
  createdAt: string
}

export interface ApiOfficerProfile {
  id: string
  employeeCode: string
  mobile: string
  branchName: string
  assignedArea: string
  name: string
  email: string
}

export interface ApiOfficerDashboard {
  assignedLeadsCount: number
  todaysVisitsCount: number
  pendingApplicationsCount: number
  collectionsDueTodayCount: number
  completedKycCount: number
  monthlyCommission: number
  todaysVisits: ApiFieldVisit[]
  recentLeads: ApiLead[]
}

export interface CreateLeadInput {
  fullName: string
  mobile: string
  email?: string
  productSlug?: string
  requestedAmount?: number
  city: string
  priority?: string
  notes?: string
}

export interface UpdateLeadInput {
  status?: string
  priority?: string
  notes?: string
  nextFollowUpDate?: string | null
}

export interface UpdateVisitInput {
  status?: string
  notes?: string
  nextFollowUpDate?: string | null
}

export const officerApi = {
  getDashboard: () => apiClient.get<ApiOfficerDashboard>('/officer/dashboard'),

  listLeads: (params?: { q?: string; status?: string }) => {
    const search = new URLSearchParams()
    if (params?.q) search.set('q', params.q)
    if (params?.status) search.set('status', params.status)
    const qs = search.toString()
    return apiClient.get<ApiLead[]>(`/officer/leads${qs ? `?${qs}` : ''}`)
  },
  getLead: (id: string) => apiClient.get<ApiLead>(`/officer/leads/${id}`),
  createLead: (input: CreateLeadInput) => apiClient.post<ApiLead>('/officer/leads', input),
  updateLead: (id: string, input: UpdateLeadInput) =>
    apiClient.patch<ApiLead>(`/officer/leads/${id}`, input),

  listCustomers: () => apiClient.get<ApiOfficerCustomer[]>('/officer/customers'),
  getCustomer: (id: string) => apiClient.get<ApiOfficerCustomer>(`/officer/customers/${id}`),

  listVisits: () => apiClient.get<ApiFieldVisit[]>('/officer/visits'),
  checkInVisit: (id: string) => apiClient.post<ApiFieldVisit>(`/officer/visits/${id}/check-in`),
  checkOutVisit: (id: string) => apiClient.post<ApiFieldVisit>(`/officer/visits/${id}/check-out`),
  updateVisit: (id: string, input: UpdateVisitInput) =>
    apiClient.patch<ApiFieldVisit>(`/officer/visits/${id}`, input),

  listCollections: () => apiClient.get<ApiCollection[]>('/officer/collections'),
  simulateCollection: (id: string) =>
    apiClient.post<ApiCollection>(`/officer/collections/${id}/simulate`),

  listApplications: () => apiClient.get<ApiOfficerApplication[]>('/officer/applications'),
  getApplication: (id: string) => apiClient.get<ApiOfficerApplication>(`/officer/applications/${id}`),
  addApplicationNote: (id: string, note: string) =>
    apiClient.post<ApiOfficerApplication>(`/officer/applications/${id}/verification-note`, { note }),
  recommendApplication: (id: string, action: 'recommend' | 'reject' | 'return', reason?: string) =>
    apiClient.patch<ApiOfficerApplication>(`/officer/applications/${id}/recommend`, { action, reason }),

  listCommissions: () => apiClient.get<ApiCommission[]>('/officer/commissions'),
  getProfile: () => apiClient.get<ApiOfficerProfile>('/officer/profile'),
}
