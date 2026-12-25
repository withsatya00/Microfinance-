import { useState, type FormEvent } from 'react'
import { AlertTriangle, Calculator, Info } from 'lucide-react'
import { PageHeader } from '../../components/layout/PageHeader'
import { Card } from '../../components/ui/Card'
import { Input } from '../../components/ui/FormField'
import { Button } from '../../components/ui/Button'
import { formatCurrencyINR } from '../../utils/format'
import { EMI_LIMITS } from '../../utils/constants'
import { publicApi, type EmiCalculatorResult } from '../../lib/publicApi'
import { ApiClientError } from '../../lib/apiTypes'

interface FormState {
  principal: string
  rate: string
  tenure: string
}

interface FormErrors {
  principal?: string
  rate?: string
  tenure?: string
}

const initialForm: FormState = { principal: '500000', rate: '18', tenure: '24' }

const backendFieldMap: Record<string, keyof FormErrors> = {
  principal: 'principal',
  annualRatePercent: 'rate',
  tenureMonths: 'tenure',
}

export function EmiCalculatorPage() {
  const [form, setForm] = useState<FormState>(initialForm)
  const [errors, setErrors] = useState<FormErrors>({})
  const [result, setResult] = useState<EmiCalculatorResult | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [networkError, setNetworkError] = useState<ApiClientError | null>(null)

  const validate = (): {
    values?: { principal: number; rate: number; tenure: number }
  } => {
    const nextErrors: FormErrors = {}
    const principal = Number(form.principal)
    const rate = Number(form.rate)
    const tenure = Number(form.tenure)

    if (form.principal.trim() === '' || Number.isNaN(principal)) {
      nextErrors.principal = 'Enter a valid loan amount.'
    } else if (principal < 0) {
      nextErrors.principal = 'Loan amount cannot be negative.'
    } else if (principal < EMI_LIMITS.principal.min) {
      nextErrors.principal = `Minimum loan amount is ${formatCurrencyINR(EMI_LIMITS.principal.min)}.`
    } else if (principal > EMI_LIMITS.principal.max) {
      nextErrors.principal = `Maximum loan amount for this calculator is ${formatCurrencyINR(EMI_LIMITS.principal.max)}.`
    }

    if (form.rate.trim() === '' || Number.isNaN(rate)) {
      nextErrors.rate = 'Enter a valid interest rate.'
    } else if (rate < 0) {
      nextErrors.rate = 'Interest rate cannot be negative.'
    } else if (rate > EMI_LIMITS.annualRatePercent.max) {
      nextErrors.rate = `Maximum rate accepted here is ${EMI_LIMITS.annualRatePercent.max}% p.a.`
    }

    if (form.tenure.trim() === '' || Number.isNaN(tenure)) {
      nextErrors.tenure = 'Enter a valid tenure in months.'
    } else if (!Number.isInteger(tenure) || tenure < 0) {
      nextErrors.tenure =
        'Tenure must be a whole number of months and cannot be negative.'
    } else if (tenure < EMI_LIMITS.tenureMonths.min) {
      nextErrors.tenure = `Minimum tenure is ${EMI_LIMITS.tenureMonths.min} months.`
    } else if (tenure > EMI_LIMITS.tenureMonths.max) {
      nextErrors.tenure = `Maximum tenure for this calculator is ${EMI_LIMITS.tenureMonths.max} months.`
    }

    setErrors(nextErrors)

    if (Object.keys(nextErrors).length > 0) return {}
    return { values: { principal, rate, tenure } }
  }

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setNetworkError(null)
    const { values } = validate()
    if (!values) {
      setResult(null)
      return
    }

    setIsSubmitting(true)
    try {
      const calculated = await publicApi.calculateEmi({
        principal: values.principal,
        annualRatePercent: values.rate,
        tenureMonths: values.tenure,
      })
      setResult(calculated)
    } catch (error) {
      setResult(null)
      if (error instanceof ApiClientError && error.kind === 'validation' && error.fields) {
        const nextErrors: FormErrors = {}
        for (const [field, message] of Object.entries(error.fields)) {
          const key = backendFieldMap[field]
          if (key) nextErrors[key] = message
        }
        setErrors(nextErrors)
      } else if (error instanceof ApiClientError) {
        setNetworkError(error)
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleReset = () => {
    setForm(initialForm)
    setErrors({})
    setResult(null)
    setNetworkError(null)
  }

  return (
    <div>
      <PageHeader
        title="EMI Calculator"
        subtitle="Estimate your monthly instalment for a loan amount, interest rate and tenure."
        breadcrumbItems={[{ label: 'EMI Calculator' }]}
      />

      <section className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
          <Card>
            <div className="flex items-center gap-2">
              <Calculator className="size-5 text-primary-700" aria-hidden="true" />
              <h2 className="font-heading text-lg font-semibold text-charcoal-900">
                Loan Details
              </h2>
            </div>

            <form className="mt-5 flex flex-col gap-4" onSubmit={handleSubmit} noValidate>
              <Input
                id="emi-principal"
                label="Loan Amount (₹)"
                required
                inputMode="decimal"
                value={form.principal}
                onChange={(event) =>
                  setForm((f) => ({ ...f, principal: event.target.value }))
                }
                error={errors.principal}
                hint={`Between ${formatCurrencyINR(EMI_LIMITS.principal.min)} and ${formatCurrencyINR(EMI_LIMITS.principal.max)}`}
              />
              <Input
                id="emi-rate"
                label="Annual Interest Rate (%)"
                required
                inputMode="decimal"
                value={form.rate}
                onChange={(event) => setForm((f) => ({ ...f, rate: event.target.value }))}
                error={errors.rate}
                hint="Indicative rate for illustration purposes"
              />
              <Input
                id="emi-tenure"
                label="Tenure (months)"
                required
                inputMode="numeric"
                value={form.tenure}
                onChange={(event) =>
                  setForm((f) => ({ ...f, tenure: event.target.value }))
                }
                error={errors.tenure}
                hint={`Between ${EMI_LIMITS.tenureMonths.min} and ${EMI_LIMITS.tenureMonths.max} months`}
              />

              <div className="mt-1 flex gap-3">
                <Button type="submit" loading={isSubmitting} className="flex-1">
                  {isSubmitting ? 'Calculating…' : 'Calculate EMI'}
                </Button>
                <Button type="button" variant="outline" onClick={handleReset} disabled={isSubmitting}>
                  Reset
                </Button>
              </div>
            </form>
          </Card>

          <div className="flex flex-col gap-5">
            {networkError && (
              <Card className="border-danger/30 bg-danger-bg">
                <div className="flex items-start gap-2">
                  <AlertTriangle className="mt-0.5 size-5 shrink-0 text-danger" aria-hidden="true" />
                  <div>
                    <h3 className="font-heading text-sm font-semibold text-danger">
                      Could not calculate EMI
                    </h3>
                    <p className="mt-1 text-sm text-charcoal-700">{networkError.message}</p>
                  </div>
                </div>
              </Card>
            )}
            {result ? (
              <Card className="bg-primary-900 text-white">
                <p className="text-sm text-primary-100">Estimated Monthly EMI</p>
                <p className="mt-1 font-heading text-3xl font-extrabold">
                  {formatCurrencyINR(result.emi)}
                </p>
                <div className="mt-5 grid grid-cols-2 gap-4 border-t border-white/20 pt-4 text-sm">
                  <div>
                    <p className="text-primary-200">Total Interest</p>
                    <p className="mt-1 font-semibold">
                      {formatCurrencyINR(result.totalInterest)}
                    </p>
                  </div>
                  <div>
                    <p className="text-primary-200">Total Payment</p>
                    <p className="mt-1 font-semibold">
                      {formatCurrencyINR(result.totalPayment)}
                    </p>
                  </div>
                </div>
              </Card>
            ) : Object.values(errors).some(Boolean) ? (
              <Card className="border-danger/30 bg-danger-bg">
                <div className="flex items-start gap-2">
                  <AlertTriangle
                    className="mt-0.5 size-5 shrink-0 text-danger"
                    aria-hidden="true"
                  />
                  <div>
                    <h3 className="font-heading text-sm font-semibold text-danger">
                      Please correct the highlighted fields
                    </h3>
                    <p className="mt-1 text-sm text-charcoal-700">
                      Fix the errors in the form to see your estimated EMI.
                    </p>
                  </div>
                </div>
              </Card>
            ) : (
              <Card>
                <p className="text-sm text-charcoal-500">
                  Enter loan details and click <strong>Calculate EMI</strong> to see your
                  estimated monthly instalment here.
                </p>
              </Card>
            )}

            <div className="flex items-start gap-2 rounded-xl bg-ivory-200 p-4 text-xs text-charcoal-500">
              <Info
                className="mt-0.5 size-4 shrink-0 text-charcoal-500"
                aria-hidden="true"
              />
              <p>
                This calculator provides an illustrative estimate only. Actual EMI,
                interest rate and charges depend on credit assessment and loan agreement
                terms, and may vary from the figures shown here.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
