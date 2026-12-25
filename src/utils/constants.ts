export const EMI_LIMITS = {
  principal: { min: 5_000, max: 50_00_000 },
  annualRatePercent: { min: 1, max: 36 },
  tenureMonths: { min: 3, max: 360 },
}

export const ELIGIBILITY_LIMITS = {
  monthlyIncome: { min: 0, max: 50_00_000 },
  monthlyObligations: { min: 0, max: 50_00_000 },
  age: { min: 18, max: 100 },
  requestedAmount: { min: 1_000, max: 50_00_000 },
}

export const COMPANY_NAME = 'TechvUnex Microfinance'

export const DEMO_DISCLAIMER =
  'This is a presentation demo. No real OTP, Aadhaar, PAN, CIBIL, payment, bank, e-NACH or KYC verification takes place, and all figures shown are illustrative only.'
