export interface EmiInput {
  principal: number
  annualRatePercent: number
  tenureMonths: number
}

export interface EmiResult {
  emi: number
  totalInterest: number
  totalPayment: number
}

export function calculateEmi({ principal, annualRatePercent, tenureMonths }: EmiInput): EmiResult {
  const monthlyRate = annualRatePercent / 12 / 100

  if (monthlyRate === 0) {
    const emi = principal / tenureMonths
    return { emi, totalInterest: 0, totalPayment: principal }
  }

  const factor = Math.pow(1 + monthlyRate, tenureMonths)
  const emi = (principal * monthlyRate * factor) / (factor - 1)
  const totalPayment = emi * tenureMonths
  const totalInterest = totalPayment - principal

  return { emi, totalInterest, totalPayment }
}

export interface EligibilityInput {
  monthlyIncome: number
  monthlyObligations: number
  age: number
  requestedAmount: number
  /** Product-specific override for the global default FOIR ceiling — Phase 12.2's configurable eligibility rule. Omit to use the global default exactly as before. */
  maxFoirPercentOverride?: number | null
}

export interface EligibilityResult {
  eligible: boolean
  estimatedMaxLoan: number
  foirPercent: number
  reasons: string[]
}

const MAX_FOIR_PERCENT = 50
const ELIGIBLE_AGE_MIN = 21
const ELIGIBLE_AGE_MAX = 60
const INDICATIVE_TENURE_MONTHS = 36
const INDICATIVE_ANNUAL_RATE = 24

export function checkEligibility({
  monthlyIncome,
  monthlyObligations,
  age,
  requestedAmount,
  maxFoirPercentOverride,
}: EligibilityInput): EligibilityResult {
  const reasons: string[] = []

  if (age < ELIGIBLE_AGE_MIN || age > ELIGIBLE_AGE_MAX) {
    reasons.push(
      `Applicant age should be between ${ELIGIBLE_AGE_MIN} and ${ELIGIBLE_AGE_MAX} years for this indicative check.`,
    )
  }

  const effectiveMaxFoirPercent = maxFoirPercentOverride ?? MAX_FOIR_PERCENT
  const availableForEmi = Math.max(0, monthlyIncome * (effectiveMaxFoirPercent / 100) - monthlyObligations)

  const monthlyRate = INDICATIVE_ANNUAL_RATE / 12 / 100
  const factor = Math.pow(1 + monthlyRate, INDICATIVE_TENURE_MONTHS)
  const estimatedMaxLoan =
    monthlyRate === 0
      ? availableForEmi * INDICATIVE_TENURE_MONTHS
      : (availableForEmi * (factor - 1)) / (monthlyRate * factor)

  const foirPercent = monthlyIncome > 0 ? (monthlyObligations / monthlyIncome) * 100 : 100

  if (estimatedMaxLoan < requestedAmount) {
    reasons.push(
      'Requested amount is higher than the indicative eligible amount based on income and existing obligations.',
    )
  }

  const eligible = reasons.length === 0

  return {
    eligible,
    estimatedMaxLoan: Math.max(0, Math.round(estimatedMaxLoan)),
    foirPercent: Math.round(foirPercent),
    reasons,
  }
}
