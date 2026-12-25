import { apiClient } from './apiClient'
import { downloadBlob } from '../utils/download'
import type { ApiLedgerEntry, ApiRepayment } from './customerApi'

export interface ApiAdminMe {
  id: string
  name: string
  email: string
  role: 'admin'
  adminRole: string | null
  branchId: string | null
  permissions: string[]
}

export interface ApiBranch {
  id: string
  name: string
  city: string
  state: string
}

export interface ApiAdminDashboard {
  scope: { branchId: string | null; orgWide: boolean }
  period: { from: string; to: string }
  customers: { total: number }
  loans: { activeCount: number; outstandingPortfolio: number }
  applications: { total: number; pendingApprovals: number }
  disbursements: { count: number; amount: number }
  collections: { count: number; amount: number; efficiencyPercent: number }
  portfolioRisk: { overdueExposure: number; par30: number; par60: number; par90: number }
  network: { branches: number; centres: number; groups: number; officers: number; dsaPartners: number }
  pendingApprovalsSummary: { applications: number; cashReconciliation: number; commissionPayouts: number }
  recentActivity: {
    id: string
    action: string
    details: string | null
    actorName: string
    actorRole: string | null
    createdAt: string
  }[]
}

export interface DashboardFilters {
  from?: string
  to?: string
  branchId?: string
}

function buildQuery(filters?: DashboardFilters): string {
  if (!filters) return ''
  const params = new URLSearchParams()
  if (filters.from) params.set('from', filters.from)
  if (filters.to) params.set('to', filters.to)
  if (filters.branchId) params.set('branchId', filters.branchId)
  const qs = params.toString()
  return qs ? `?${qs}` : ''
}

// ---------- Phase 12.2: Admin Customer, KYC & Loan Management ----------

export interface Paginated<T> {
  items: T[]
  total: number
  page: number
  pageSize: number
}

export interface ApiAdminCustomer {
  id: string
  mobile: string
  city: string
  state: string
  kycStatus: string
  monthlyIncome: number
  employmentType: string
  employerName: string
  addressLine: string
  pincode: string
  user: { name: string; email: string }
  assignedOfficer: { name: string } | null
  assignedOfficerId: string | null
  loans?: { status: string; outstandingAmount: number }[]
}

export interface ApiAdminCustomerDetail extends ApiAdminCustomer {
  loanApplications: { id: string; referenceCode: string; status: string; currentStage: string; requestedAmount: number; product: { name: string } }[]
  documents: { id: string; type: string; status: string; fileName: string | null; uploadedAt: string | null; rejectionReason: string | null }[]
  unreadNotifications: number
}

export interface CustomerListFilters {
  q?: string
  kycStatus?: string
  page?: number
  pageSize?: number
}

export interface CreateCustomerInput {
  fullName: string
  email: string
  mobile: string
  dob: string
  panMasked: string
  aadhaarMasked: string
  addressLine: string
  city: string
  state: string
  pincode: string
  employmentType: string
  employerName: string
  monthlyIncome: number
  assignedOfficerId?: string
}

export type UpdateCustomerInput = Partial<Omit<CreateCustomerInput, 'fullName' | 'email' | 'dob' | 'panMasked' | 'aadhaarMasked' | 'mobile'>>

export interface ApiAdminKycDocument {
  id: string
  type: string
  status: string
  fileName: string | null
  uploadedAt: string | null
  rejectionReason: string | null
  customerId: string
  customer: { user: { name: string }; assignedOfficer: { name: string } | null }
}

export interface ApiKycHistoryEvent {
  id: string
  eventType: string
  title: string
  description: string | null
  createdAt: string
}

export interface ApiAdminLoanProduct {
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
  repaymentFrequency: string
  processingFeePercent: number | null
  maxFoirPercent: number | null
  lateChargeRatePercent: number | null
  lateChargeGraceDays: number
  isActive: boolean
  version: number
}

export type CreateLoanProductInput = Omit<ApiAdminLoanProduct, 'id' | 'isActive' | 'version'>
export type UpdateLoanProductInput = Partial<Omit<ApiAdminLoanProduct, 'id' | 'slug' | 'version'>>

export interface ApplicationListFilters {
  status?: string
  stage?: string
  productId?: string
  officerId?: string
  partnerId?: string
  from?: string
  to?: string
  page?: number
  pageSize?: number
}

export interface ApiAdminApplicationRow {
  id: string
  referenceCode: string
  fullName: string
  mobile: string
  requestedAmount: number
  tenureMonths: number
  status: string
  currentStage: string
  createdAt: string
  decisionById: string | null
  product: { name: string; indicativeRateMin: number }
  customer: { user: { name: string } } | null
  agreement: { status: string } | null
}

export interface ApiAdminApplicationDetail extends ApiAdminApplicationRow {
  purpose: string
  email: string | null
  eligibilityChecked: boolean
  eligibleAtAssessment: boolean | null
  estimatedMaxLoan: number | null
  foirPercent: number | null
  approvedAmount: number | null
  approvedTenureMonths: number | null
  approvedRate: number | null
  decisionReason: string | null
  recommendationStatus: string | null
  recommendationReason: string | null
  productVersionAtSubmission: number | null
  customer: {
    user: { name: string; email: string }
    documents: { id: string; type: string; status: string; rejectionReason: string | null }[]
    monthlyIncome: number
    employmentType: string
    employerName: string
  } | null
  assignedOfficer: { name: string } | null
  referredByPartner: { user: { name: string }; referralCode: string } | null
  group: { code: string; name: string; centre: { name: string } } | null
  notes: { id: string; note: string; createdAt: string }[]
  agreement: { status: string; principal: number; interestRate: number; tenureMonths: number; emi: number; signedAt: string | null } | null
  timelineEvents: { id: string; eventType: string; title: string; description: string | null; createdAt: string; actorRole: string | null }[]
  fieldVisits: { id: string; purpose: string; status: string; scheduledDate: string }[]
  loan: { id: string } | null
}

export interface ApiAdminLoan {
  id: string
  principal: number
  outstandingAmount: number
  status: string
  startDate: string | null
  disbursedAt: string | null
  closedAt: string | null
  nocIssued: boolean
  product: { name: string }
  customer: { user: { name: string } }
}

function toQuery(params: Record<string, string | number | undefined>): string {
  const search = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== '') search.set(key, String(value))
  }
  const qs = search.toString()
  return qs ? `?${qs}` : ''
}

async function downloadCsv(path: string, filename: string) {
  const blob = await apiClient.getBlob(path)
  downloadBlob(blob, filename)
}

export const adminApi = {
  getMe: () => apiClient.get<ApiAdminMe>('/admin/me'),
  listBranches: () => apiClient.get<ApiBranch[]>('/admin/branches'),
  getDashboard: (filters?: DashboardFilters) => apiClient.get<ApiAdminDashboard>(`/admin/dashboard${buildQuery(filters)}`),

  listCustomers: (filters?: CustomerListFilters) =>
    apiClient.get<Paginated<ApiAdminCustomer>>(`/admin/customers${toQuery({ ...filters })}`),
  getCustomer: (id: string) => apiClient.get<ApiAdminCustomerDetail>(`/admin/customers/${id}`),
  createCustomer: (input: CreateCustomerInput) => apiClient.post<{ id: string; userId: string }>('/admin/customers', input),
  updateCustomer: (id: string, input: UpdateCustomerInput) => apiClient.patch<ApiAdminCustomer>(`/admin/customers/${id}`, input),
  exportCustomersCsv: () => downloadCsv('/admin/customers/export.csv', 'customers.csv'),

  listKycQueue: (filters?: { status?: string; page?: number; pageSize?: number }) =>
    apiClient.get<Paginated<ApiAdminKycDocument>>(`/admin/kyc/queue${toQuery({ ...filters })}`),
  getCustomerKycHistory: (customerId: string) =>
    apiClient.get<{ documents: ApiAdminKycDocument[]; history: ApiKycHistoryEvent[] }>(`/admin/kyc/customers/${customerId}/history`),
  verifyKycDocument: (docId: string, status: 'verified' | 'rejected', reason?: string) =>
    apiClient.patch<{ documentId: string; status: string; customerKycStatus: string }>(`/admin/kyc/documents/${docId}/verify`, {
      status,
      reason,
    }),

  listAdminProducts: () => apiClient.get<ApiAdminLoanProduct[]>('/admin/products'),
  createProduct: (input: CreateLoanProductInput) => apiClient.post<ApiAdminLoanProduct>('/admin/products', input),
  updateProduct: (id: string, input: UpdateLoanProductInput) => apiClient.patch<ApiAdminLoanProduct>(`/admin/products/${id}`, input),

  listApplications: (filters?: ApplicationListFilters) =>
    apiClient.get<ApiAdminApplicationRow[]>(`/admin/applications${toQuery({ ...filters })}`),
  getApplication: (id: string) => apiClient.get<ApiAdminApplicationDetail>(`/admin/applications/${id}`),
  decideApplication: (id: string, decision: 'approve' | 'reject' | 'return', reason?: string, approvedAmount?: number, approvedTenureMonths?: number, approvedRate?: number) =>
    apiClient.patch<ApiAdminApplicationDetail>(`/admin/applications/${id}/decision`, {
      decision,
      reason,
      approvedAmount,
      approvedTenureMonths,
      approvedRate,
    }),
  disburseApplication: (id: string) => apiClient.post<{ id: string }>(`/admin/applications/${id}/disburse`),
  exportApplicationsCsv: () => downloadCsv('/admin/applications/export.csv', 'applications.csv'),

  listLoans: (filters?: { status?: 'active' | 'closed' | 'all'; page?: number; pageSize?: number }) =>
    apiClient.get<Paginated<ApiAdminLoan>>(`/admin/loans${toQuery({ ...filters })}`),
  getLoanDetail: (id: string) =>
    apiClient.get<{ loan: ApiAdminLoan; ledger: ApiLedgerEntry[]; repayments: ApiRepayment[] }>(`/admin/loans/${id}`),
  getLoanNoc: (id: string) =>
    apiClient.get<{ certificateNo: string | null; issuedAt: string | null; loanId: string; product: string; principal: number; closedAt: string | null; disclaimer: string }>(
      `/admin/loans/${id}/noc`,
    ),
  exportLoansCsv: () => downloadCsv('/admin/loans/export.csv', 'loans.csv'),

  // ---------- Phase 12.3: Branch, Centre, Group, Officer & DSA Management ----------

  listBranchDirectory: () => apiClient.get<ApiAdminBranchDetail[]>('/admin/branch-directory'),
  createBranch: (input: CreateBranchInput) => apiClient.post<ApiAdminBranchDetail>('/admin/branch-directory', input),
  updateBranch: (id: string, input: Partial<CreateBranchInput & { isActive: boolean }>) =>
    apiClient.patch<ApiAdminBranchDetail>(`/admin/branch-directory/${id}`, input),
  getBranchDashboard: (id: string) => apiClient.get<ApiBranchDashboard>(`/admin/branch-directory/${id}/dashboard`),

  listAdminCentres: () => apiClient.get<ApiAdminCentre[]>('/admin/centres'),
  getAdminCentre: (id: string) => apiClient.get<ApiAdminCentreDetail>(`/admin/centres/${id}`),
  listAdminGroups: (centreId?: string) => apiClient.get<ApiAdminGroup[]>(`/admin/groups${toQuery({ centreId })}`),
  getAdminGroup: (id: string) => apiClient.get<ApiAdminGroupDetail>(`/admin/groups/${id}`),
  setGroupMemberRole: (groupId: string, memberId: string, role: 'leader' | 'member') =>
    apiClient.patch(`/admin/groups/${groupId}/members/${memberId}/role`, { role }),
  exitGroupMember: (groupId: string, memberId: string, reason?: string) =>
    apiClient.post(`/admin/groups/${groupId}/members/${memberId}/exit`, { reason }),
  transferGroupMember: (groupId: string, memberId: string, toGroupId: string) =>
    apiClient.post(`/admin/groups/${groupId}/members/${memberId}/transfer`, { toGroupId }),

  listAdminOfficers: (filters?: { page?: number; pageSize?: number }) =>
    apiClient.get<Paginated<ApiAdminOfficer>>(`/admin/officers${toQuery({ ...filters })}`),
  getAdminOfficer: (id: string) => apiClient.get<ApiAdminOfficerDetail>(`/admin/officers/${id}`),
  updateAdminOfficer: (id: string, input: Partial<{ assignedArea: string; branchId: string; isActive: boolean }>) =>
    apiClient.patch<ApiAdminOfficer>(`/admin/officers/${id}`, input),
  assignOfficerTask: (input: { officerId: string; title: string; description?: string; dueDate?: string; priority?: string }) =>
    apiClient.post(`/admin/officers/tasks`, input),

  listAdminDsaPartners: (status?: string) => apiClient.get<ApiAdminDsaPartner[]>(`/admin/dsa-partners${toQuery({ status })}`),
  decideDsaPartner: (id: string, decision: 'approve' | 'reject', reason?: string) =>
    apiClient.patch<ApiAdminDsaPartner>(`/admin/dsa-partners/${id}/decision`, { decision, reason }),
  suspendDsaPartner: (id: string, reason?: string) => apiClient.patch<ApiAdminDsaPartner>(`/admin/dsa-partners/${id}/suspend`, { reason }),
  reactivateDsaPartner: (id: string) => apiClient.patch<ApiAdminDsaPartner>(`/admin/dsa-partners/${id}/reactivate`),
  getDsaPartnerOverview: (id: string) => apiClient.get<ApiDsaPartnerOverview>(`/admin/dsa-partners/${id}/overview`),

  listAdminLeads: (filters?: { status?: string; officerId?: string; page?: number; pageSize?: number }) =>
    apiClient.get<Paginated<ApiAdminLead>>(`/admin/leads${toQuery({ ...filters })}`),
  createAdminLead: (input: CreateAdminLeadInput) => apiClient.post<ApiAdminLead>('/admin/leads', input),
  reassignAdminLead: (id: string, officerId: string) => apiClient.patch<ApiAdminLead>(`/admin/leads/${id}/reassign`, { officerId }),
}

export interface ApiAdminBranchDetail extends ApiBranch {
  address: string
  phone: string
  hours: string
  lat: number
  lng: number
  isActive: boolean
  _count: { officers: number; centres: number }
}

export type CreateBranchInput = { name: string; city: string; state: string; address: string; phone: string; hours: string; lat: number; lng: number }

export interface ApiBranchDashboard {
  branch: { id: string; name: string; isActive: boolean }
  period: { from: string; to: string }
  customers: { total: number }
  loans: { activeCount: number; outstandingPortfolio: number }
  applications: { total: number; pendingApprovals: number }
  disbursements: { count: number; amount: number }
  portfolioRisk: { par30: number; par60: number; par90: number }
  network: { officers: number; centres: number; groups: number }
}

export interface ApiAdminCentre {
  id: string
  code: string
  name: string
  village: string
  area: string
  status: string
  branch: { name: string }
  assignedOfficer: { name: string } | null
  groups: { id: string; status: string }[]
}

export interface ApiAdminCentreDetail extends ApiAdminCentre {
  meetings: { id: string; scheduledDate: string; status: string }[]
}

export interface ApiAdminGroup {
  id: string
  code: string
  name: string
  type: string
  status: string
  centre: { name: string }
  assignedOfficer: { name: string } | null
  members: { id: string; role: string; status: string }[]
}

export interface ApiAdminGroupDetail extends ApiAdminGroup {
  members: { id: string; role: string; status: string; customerId: string; customer: { user: { name: string } } }[]
}

export interface ApiAdminOfficer {
  id: string
  name: string
  email: string
  officerProfile: { id: string; employeeCode: string; mobile: string; assignedArea: string; isActive: boolean; branch: { name: string } | null } | null
  _count: { assignedCustomers: number; assignedCentres: number; assignedGroups: number }
}

export interface ApiAdminOfficerDetail extends ApiAdminOfficer {
  assignedCustomers: { id: string; user: { name: string }; kycStatus: string }[]
  assignedCentres: { id: string; name: string }[]
  assignedGroups: { id: string; name: string; status: string }[]
  workload: { openTasks: number; visitsToday: number; leadsOpen: number }
}

export interface ApiAdminDsaPartner {
  id: string
  firmName: string | null
  mobile: string
  referralCode: string
  status: string
  rejectionReason: string | null
  user: { name: string; email: string }
}

export interface ApiDsaPartnerOverview {
  partner: { id: string; name: string; status: string; referralCode: string }
  referrals: { leads: number; applications: number; converted: number }
  commissionStatement: {
    totals: { pending: number; approved: number; payable: number; paid: number; reversed: number }
    netPayable: number
    entries: unknown[]
  }
}

export interface ApiAdminLead {
  id: string
  fullName: string
  mobile: string
  city: string
  status: string
  priority: string
  requestedAmount: number | null
  nextFollowUpDate: string | null
  assignedOfficer: { name: string }
  product: { name: string } | null
  referredByPartner: { user: { name: string } } | null
}

export type CreateAdminLeadInput = {
  fullName: string
  mobile: string
  email?: string
  productSlug?: string
  requestedAmount?: number
  city: string
  priority?: string
  notes?: string
  assignedOfficerId: string
}
