import { z } from 'zod'

const mobilePattern = /^[6-9]\d{9}$/

export const leadApplicationSchema = z.object({
  name: z.string().trim().min(1, 'Full name is required.'),
  mobile: z
    .string()
    .trim()
    .regex(mobilePattern, 'Enter a valid 10-digit Indian mobile number.'),
  productSlug: z.string().trim().min(1, 'Please select a loan product.'),
  requestedAmount: z
    .number({ invalid_type_error: 'Requested amount must be a number.' })
    .positive('Requested amount must be greater than zero.')
    .max(50_00_000, 'Maximum supported amount is ₹50,00,000.'),
  city: z.string().trim().min(1, 'City is required.'),
})

export const emiCalculatorSchema = z.object({
  principal: z
    .number({ invalid_type_error: 'Loan amount must be a number.' })
    .min(5_000, 'Minimum loan amount is ₹5,000.')
    .max(50_00_000, 'Maximum loan amount is ₹50,00,000.'),
  annualRatePercent: z
    .number({ invalid_type_error: 'Interest rate must be a number.' })
    .min(1, 'Minimum interest rate is 1%.')
    .max(36, 'Maximum interest rate is 36%.'),
  tenureMonths: z
    .number({ invalid_type_error: 'Tenure must be a number.' })
    .int('Tenure must be a whole number of months.')
    .min(3, 'Minimum tenure is 3 months.')
    .max(360, 'Maximum tenure is 360 months.'),
})

export const eligibilityCalculatorSchema = z.object({
  monthlyIncome: z
    .number({ invalid_type_error: 'Monthly income must be a number.' })
    .min(0, 'Monthly income cannot be negative.')
    .max(50_00_000, 'Maximum supported value is ₹50,00,000.'),
  monthlyObligations: z
    .number({ invalid_type_error: 'Monthly obligations must be a number.' })
    .min(0, 'Monthly obligations cannot be negative.')
    .max(50_00_000, 'Maximum supported value is ₹50,00,000.'),
  age: z
    .number({ invalid_type_error: 'Age must be a number.' })
    .int('Age must be a whole number.')
    .min(18, 'Age must be at least 18.')
    .max(100, 'Age must be at most 100.'),
  requestedAmount: z
    .number({ invalid_type_error: 'Requested amount must be a number.' })
    .positive('Requested amount must be greater than zero.')
    .max(50_00_000, 'Maximum supported value is ₹50,00,000.'),
})
