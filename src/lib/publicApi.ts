import { apiClient } from './apiClient'

export interface ApiLoanProduct {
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

export interface ApiBranch {
  id: string
  name: string
  city: string
  state: string
  address: string
  phone: string
  hours: string
  lat: number
  lng: number
}

export interface LeadApplicationInput {
  name: string
  mobile: string
  productSlug: string
  requestedAmount: number
  city: string
}

export interface EmiCalculatorInput {
  principal: number
  annualRatePercent: number
  tenureMonths: number
}

export interface EmiCalculatorResult {
  emi: number
  totalInterest: number
  totalPayment: number
}

export interface EligibilityCalculatorInput {
  monthlyIncome: number
  monthlyObligations: number
  age: number
  requestedAmount: number
}

export interface EligibilityCalculatorResult {
  eligible: boolean
  estimatedMaxLoan: number
  foirPercent: number
  reasons: string[]
}

export const publicApi = {
  listProducts: () => apiClient.get<ApiLoanProduct[]>('/products'),
  getProduct: (slug: string) => apiClient.get<ApiLoanProduct>(`/products/${slug}`),
  listBranches: () => apiClient.get<ApiBranch[]>('/branches'),
  createLeadApplication: (input: LeadApplicationInput) =>
    apiClient.post<{ referenceCode: string }>('/lead-applications', input),
  calculateEmi: (input: EmiCalculatorInput) =>
    apiClient.post<EmiCalculatorResult>('/calculators/emi', input),
  checkEligibility: (input: EligibilityCalculatorInput) =>
    apiClient.post<EligibilityCalculatorResult>('/calculators/eligibility', input),
}
