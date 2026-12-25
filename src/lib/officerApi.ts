import { apiClient } from './apiClient'
import { downloadBlob } from '../utils/download'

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

export interface ApiOfficerDocument {
  id: string
  type: string
  status: string
  fileName: string | null
  uploadedAt: string | null
  rejectionReason: string | null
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
  documents?: ApiOfficerDocument[]
}

export interface ApiFieldVisitDocument {
  id: string
  visitId: string
  type: string
  fileName: string | null
  uploadedAt: string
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
  gpsConsentGiven: boolean
  gpsLat: number | null
  gpsLng: number | null
  surveyType: 'household' | 'business' | null
  estimatedIncome: number | null
  dwellingOrBusinessType: string | null
  verificationReport: string | null
  documents?: ApiFieldVisitDocument[]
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

export interface ApiOfficerTimelineEvent {
  id: string
  eventType: string
  title: string
  description: string | null
  actorRole: string | null
  createdAt: string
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
  eligibilityChecked: boolean
  eligibleAtAssessment: boolean | null
  estimatedMaxLoan: number | null
  foirPercent: number | null
  createdAt: string
  product: ApiOfficerLoanProductRef
  customer?: ApiOfficerCustomer
  notes?: { id: string; note: string; createdAt: string }[]
  timelineEvents?: ApiOfficerTimelineEvent[]
}

export interface ApiCommission {
  id: string
  month: string
  amount: number
  status: 'pending' | 'approved' | 'payable' | 'paid' | 'reversed'
  sourceDescription: string
  loanId: string | null
  ruleId: string | null
  payoutReference: string | null
  paidAt: string | null
  reversalReason: string | null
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
  openTasksCount: number
  openTasks: ApiTask[]
  targets: ApiTarget[]
  hasSubmittedTodayReport: boolean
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

// ---------- Phase 7: Group Lending & Centre Management ----------

export interface ApiBranchRef {
  id: string
  name: string
  city: string
  state: string
}

export interface ApiGroupRef {
  id: string
  code: string
  name: string
  type: string
  status: string
}

export interface ApiCentre {
  id: string
  code: string
  name: string
  village: string
  area: string
  status: string
  assignedOfficerId: string | null
  branch: ApiBranchRef
  groups: ApiGroupRef[]
  meetings?: ApiCentreMeeting[]
  createdAt: string
}

export interface ApiGroupMember {
  id: string
  groupId: string
  customerId: string
  role: 'leader' | 'member'
  status: 'pending' | 'active' | 'rejected' | 'exited'
  joinedAt: string
  verifiedAt: string | null
  exitedAt: string | null
  customer?: ApiOfficerCustomer
}

export interface ApiGroupLoanApplicationRef {
  id: string
  referenceCode: string
  fullName: string
  status: string
  currentStage: string
  requestedAmount: number
  customer?: ApiOfficerCustomer
  product: ApiOfficerLoanProductRef
}

export interface ApiGroupMetrics {
  memberCount: number
  activeMemberCount: number
  totalDisbursed: number
  totalOutstanding: number
  overdueCount: number
  overdueAmount: number
  collectionRatePercent: number
  attendanceRatePercent: number | null
  riskLevel: 'low' | 'medium' | 'high'
}

export interface ApiGroup {
  id: string
  code: string
  name: string
  type: 'JLG' | 'SHG'
  status: string
  minMembers: number
  maxMembers: number
  assignedOfficerId: string | null
  centre?: ApiCentre
  centreId: string
  members: ApiGroupMember[]
  loans?: ApiOfficerLoan[]
  loanApplications?: ApiGroupLoanApplicationRef[]
  metrics?: ApiGroupMetrics
  createdAt: string
}

export interface ApiMeetingCentreGroup {
  id: string
  name: string
  members: ApiGroupMember[]
}

export interface ApiMeetingCentre {
  id: string
  name: string
  groups: ApiMeetingCentreGroup[]
}

export interface ApiCentreMeeting {
  id: string
  centreId: string
  scheduledDate: string
  status: 'scheduled' | 'completed' | 'cancelled'
  agenda: string | null
  notes: string | null
  completedAt: string | null
  attendance?: ApiMeetingAttendance[]
  centre?: ApiMeetingCentre
}

export interface ApiMeetingAttendance {
  id: string
  meetingId: string
  customerId: string
  present: boolean
  note: string | null
}

export interface CreateGroupInput {
  centreId: string
  name: string
  type: 'JLG' | 'SHG'
  minMembers?: number
  maxMembers?: number
}

// ---------- Phase 8: Advanced Collection & Repayment Management ----------

export type PaymentMode = 'cash' | 'upi' | 'bank_transfer'

export interface ApiPaymentAllocation {
  id: string
  repaymentId: string
  amount: number
}

export interface ApiPayment {
  id: string
  loanId: string
  amount: number
  mode: PaymentMode
  type: 'full' | 'partial' | 'advance'
  status: 'recorded' | 'reversed'
  receiptNo: string
  recordedByRole: 'customer' | 'officer'
  reversedAt: string | null
  reversalReason: string | null
  notes: string | null
  createdAt: string
  allocations?: ApiPaymentAllocation[]
}

export interface ApiLateCharge {
  id: string
  loanId: string
  repaymentId: string | null
  amount: number
  reason: string
  status: 'applied' | 'waived'
  appliedAt: string
  waivedAt: string | null
  waiverReason: string | null
}

export interface ApiPromiseToPay {
  id: string
  loanId: string
  officerId: string
  promisedDate: string
  promisedAmount: number
  status: 'pending' | 'kept' | 'broken' | 'cancelled'
  notes: string | null
  createdAt: string
  resolvedAt: string | null
  loan?: { customer: ApiOfficerCustomer; product: ApiOfficerLoanProductRef }
}

export interface ApiCashDeposit {
  id: string
  officerId: string
  depositDate: string
  totalCashCollected: number
  depositReference: string | null
  status: 'pending' | 'submitted' | 'reconciled' | 'discrepancy'
  reconciledAt: string | null
  notes: string | null
  createdAt: string
}

export interface ApiCollectionsDashboard {
  dueTodayCount: number
  dueTodayAmount: number
  collectedTodayCount: number
  collectedTodayAmount: number
  pendingCount: number
  pendingAmount: number
  overdueCount: number
  overdueAmount: number
  upcoming14Days: { date: string; count: number; amount: number }[]
}

export interface ApiCollectionSheetRow {
  repaymentId: string
  installmentNo: number
  dueDate: string
  amount: number
  paidAmount: number
  outstandingOnInstallment: number
  status: string
  dpd: number
  customerName: string
  customerId: string
  loanId: string
  productName: string
  groupName: string | null
  centreName: string | null
  branchName: string | null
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
  loan: ApiOfficerLoan & { payments: ApiPayment[]; lateCharges: ApiLateCharge[] }
  entries: ApiLedgerEntry[]
}

export interface ApiCollectionReport {
  period: { from: string; to: string }
  par: { totalOutstanding: number; par30: number; par60: number; par90: number }
  collectionEfficiencyPercent: number
  dueInPeriod: number
  collectedInPeriod: number
  loans: {
    loanId: string
    customerName: string
    productName: string
    status: string
    principal: number
    outstandingAmount: number
    dpd: number
    parBucket: '0' | '1-29' | '30-59' | '60-89' | '90+'
  }[]
}

export interface CollectPaymentInput {
  amount: number
  mode: PaymentMode
  idempotencyKey?: string
  notes?: string
}

// ---------- Phase 9: Field Officer Operations ----------

export interface ApiTask {
  id: string
  officerId: string
  title: string
  description: string | null
  dueDate: string | null
  priority: 'low' | 'medium' | 'high'
  status: 'pending' | 'completed' | 'cancelled'
  relatedType: string | null
  relatedId: string | null
  createdAt: string
  completedAt: string | null
}

export interface ApiDailyWorkReport {
  id: string
  officerId: string
  reportDate: string
  visitsCompleted: number
  leadsContacted: number
  applicationsHandled: number
  collectionsAmount: number
  summary: string
  submittedAt: string
}

export interface ApiTarget {
  id: string
  officerId: string
  period: string
  metric: 'leads' | 'visits' | 'collections' | 'disbursement'
  targetValue: number
  actualValue?: number
  progressPercent?: number
}

export interface ApiPerformance {
  period: string
  actuals: Record<string, number>
  targets: ApiTarget[]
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
  verifyDocument: (customerId: string, docId: string, status: 'verified' | 'rejected', reason?: string) =>
    apiClient.patch<{ documentId: string; status: string; customerKycStatus: string }>(
      `/officer/customers/${customerId}/documents/${docId}/verify`,
      { status, reason },
    ),

  listVisits: () => apiClient.get<ApiFieldVisit[]>('/officer/visits'),
  checkInVisit: (id: string, input?: { gpsConsentGiven?: boolean; gpsLat?: number; gpsLng?: number }) =>
    apiClient.post<ApiFieldVisit>(`/officer/visits/${id}/check-in`, input),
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
  runCreditAssessment: (id: string) =>
    apiClient.post<ApiOfficerApplication>(`/officer/applications/${id}/credit-assessment`),
  recommendApplication: (id: string, action: 'recommend' | 'reject' | 'return', reason?: string) =>
    apiClient.patch<ApiOfficerApplication>(`/officer/applications/${id}/recommend`, { action, reason }),

  listCommissions: () => apiClient.get<ApiCommission[]>('/officer/commissions'),
  getProfile: () => apiClient.get<ApiOfficerProfile>('/officer/profile'),

  listCentres: () => apiClient.get<ApiCentre[]>('/officer/centres'),
  getCentre: (id: string) => apiClient.get<ApiCentre>(`/officer/centres/${id}`),
  listCentreMeetings: (centreId: string) =>
    apiClient.get<ApiCentreMeeting[]>(`/officer/centres/${centreId}/meetings`),
  createMeeting: (centreId: string, scheduledDate: string, agenda?: string) =>
    apiClient.post<ApiCentreMeeting>(`/officer/centres/${centreId}/meetings`, { scheduledDate, agenda }),

  listGroups: (centreId?: string) =>
    apiClient.get<ApiGroup[]>(`/officer/groups${centreId ? `?centreId=${centreId}` : ''}`),
  createGroup: (input: CreateGroupInput) => apiClient.post<ApiGroup>('/officer/groups', input),
  getGroup: (id: string) => apiClient.get<ApiGroup>(`/officer/groups/${id}`),
  updateGroup: (id: string, input: Partial<Pick<ApiGroup, 'name' | 'status' | 'minMembers' | 'maxMembers'>>) =>
    apiClient.patch<ApiGroup>(`/officer/groups/${id}`, input),
  listGroupCollections: (groupId: string) =>
    apiClient.get<ApiCollection[]>(`/officer/groups/${groupId}/collections`),

  enrollMember: (groupId: string, customerId: string, role?: 'leader' | 'member') =>
    apiClient.post<ApiGroupMember>(`/officer/groups/${groupId}/members`, { customerId, role }),
  verifyMember: (groupId: string, memberId: string, status: 'active' | 'rejected', reason?: string) =>
    apiClient.patch<ApiGroupMember>(`/officer/groups/${groupId}/members/${memberId}/verify`, {
      status,
      reason,
    }),
  setMemberRole: (groupId: string, memberId: string, role: 'leader' | 'member') =>
    apiClient.patch<ApiGroupMember>(`/officer/groups/${groupId}/members/${memberId}/role`, { role }),
  exitMember: (groupId: string, memberId: string, reason?: string) =>
    apiClient.post<ApiGroupMember>(`/officer/groups/${groupId}/members/${memberId}/exit`, { reason }),

  getMeeting: (id: string) => apiClient.get<ApiCentreMeeting>(`/officer/meetings/${id}`),
  updateMeeting: (
    id: string,
    input: { status?: string; scheduledDate?: string; agenda?: string; notes?: string },
  ) => apiClient.patch<ApiCentreMeeting>(`/officer/meetings/${id}`, input),
  recordAttendance: (
    id: string,
    records: { customerId: string; present: boolean; note?: string }[],
  ) => apiClient.post<ApiCentreMeeting>(`/officer/meetings/${id}/attendance`, { records }),

  // ---------- Phase 8: Advanced Collection & Repayment Management ----------

  getCollectionsDashboard: () =>
    apiClient.get<ApiCollectionsDashboard>('/officer/collections/dashboard'),
  getCollectionSheet: (params?: { scope?: 'branch' | 'centre' | 'group' | 'customer'; id?: string }) => {
    const search = new URLSearchParams()
    if (params?.scope) search.set('scope', params.scope)
    if (params?.id) search.set('id', params.id)
    const qs = search.toString()
    return apiClient.get<ApiCollectionSheetRow[]>(`/officer/collections/sheet${qs ? `?${qs}` : ''}`)
  },
  getCollectionReports: (params?: { from?: string; to?: string }) => {
    const search = new URLSearchParams()
    if (params?.from) search.set('from', params.from)
    if (params?.to) search.set('to', params.to)
    const qs = search.toString()
    return apiClient.get<ApiCollectionReport>(`/officer/collections/reports${qs ? `?${qs}` : ''}`)
  },
  downloadCollectionReportsCsv: async (params?: { from?: string; to?: string }) => {
    const search = new URLSearchParams()
    if (params?.from) search.set('from', params.from)
    if (params?.to) search.set('to', params.to)
    search.set('format', 'csv')
    const blob = await apiClient.getBlob(`/officer/collections/reports?${search.toString()}`)
    downloadBlob(blob, 'collection-report.csv')
  },

  collectPayment: (loanId: string, input: CollectPaymentInput) =>
    apiClient.post<{ payment: ApiPayment; loan: ApiOfficerLoan }>(
      `/officer/loans/${loanId}/collect`,
      input,
    ),
  reversePayment: (paymentId: string, reason: string) =>
    apiClient.post<{ payment: ApiPayment; loan: ApiOfficerLoan }>(
      `/officer/payments/${paymentId}/reverse`,
      { reason },
    ),
  getLoanLedger: (loanId: string) => apiClient.get<ApiLoanLedger>(`/officer/loans/${loanId}/ledger`),
  downloadReceipt: async (paymentId: string, receiptNo: string) => {
    const blob = await apiClient.getBlob(`/officer/payments/${paymentId}/receipt.pdf`)
    downloadBlob(blob, `${receiptNo}.pdf`)
  },

  applyLateCharge: (loanId: string, input: { repaymentId?: string; amount: number; reason: string }) =>
    apiClient.post<ApiLateCharge>(`/officer/loans/${loanId}/late-charges`, input),
  waiveLateCharge: (id: string, waiverReason: string) =>
    apiClient.patch<ApiLateCharge>(`/officer/late-charges/${id}/waive`, { waiverReason }),

  listPromises: (status?: string) =>
    apiClient.get<ApiPromiseToPay[]>(`/officer/promises${status ? `?status=${status}` : ''}`),
  createPromise: (
    loanId: string,
    input: { promisedDate: string; promisedAmount: number; notes?: string },
  ) => apiClient.post<ApiPromiseToPay>(`/officer/loans/${loanId}/promises`, input),
  updatePromise: (id: string, status: 'kept' | 'broken' | 'cancelled') =>
    apiClient.patch<ApiPromiseToPay>(`/officer/promises/${id}`, { status }),

  listCashDeposits: () => apiClient.get<ApiCashDeposit[]>('/officer/cash-deposits'),
  createCashDeposit: (input: { depositDate: string; depositReference?: string; notes?: string }) =>
    apiClient.post<ApiCashDeposit>('/officer/cash-deposits', input),

  getCommissionStatement: () =>
    apiClient.get<{ totals: Record<string, number>; netPayable: number; entries: ApiCommission[] }>(
      '/officer/commissions/statement',
    ),

  // ---------- Phase 9: Field Officer Operations ----------

  convertLead: (
    id: string,
    input: { productSlug: string; requestedAmount: number; tenureMonths: number; purpose: string },
  ) => apiClient.post<{ id: string; referenceCode: string }>(`/officer/leads/${id}/convert`, input),

  scheduleVisit: (input: { customerId: string; purpose: string; scheduledDate: string }) =>
    apiClient.post<ApiFieldVisit>('/officer/visits', input),
  submitVisitSurvey: (
    id: string,
    input: {
      surveyType: 'household' | 'business'
      estimatedIncome?: number
      dwellingOrBusinessType?: string
      verificationReport?: string
    },
  ) => apiClient.post<ApiFieldVisit>(`/officer/visits/${id}/survey`, input),
  addVisitDocument: (id: string, input: { type: string; fileName?: string }) =>
    apiClient.post<ApiFieldVisitDocument>(`/officer/visits/${id}/documents`, input),

  listTasks: (status?: string) =>
    apiClient.get<ApiTask[]>(`/officer/tasks${status ? `?status=${status}` : ''}`),
  createTask: (input: {
    title: string
    description?: string
    dueDate?: string
    priority?: string
    relatedType?: string
    relatedId?: string
  }) => apiClient.post<ApiTask>('/officer/tasks', input),
  updateTask: (
    id: string,
    input: { title?: string; description?: string; dueDate?: string | null; priority?: string; status?: string },
  ) => apiClient.patch<ApiTask>(`/officer/tasks/${id}`, input),

  listWorkReports: () => apiClient.get<ApiDailyWorkReport[]>('/officer/work-reports'),
  submitWorkReport: (input: { reportDate: string; summary: string }) =>
    apiClient.post<ApiDailyWorkReport>('/officer/work-reports', input),

  getPerformance: (period?: string) =>
    apiClient.get<ApiPerformance>(`/officer/performance${period ? `?period=${period}` : ''}`),

  // ---------- Phase 11: Notifications (new — officer had no notification centre before) ----------
  listNotifications: () => apiClient.get<ApiOfficerNotification[]>('/officer/notifications'),
  markNotificationRead: (id: string) => apiClient.patch<ApiOfficerNotification>(`/officer/notifications/${id}/read`),
  markAllNotificationsRead: () => apiClient.patch<{ updatedCount: number }>('/officer/notifications/read-all'),
}

export interface ApiOfficerNotification {
  id: string
  officerId: string
  title: string
  message: string
  type: string
  read: boolean
  createdAt: string
}
