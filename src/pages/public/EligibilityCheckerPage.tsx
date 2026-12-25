import { useState, type FormEvent } from 'react'
import { AlertTriangle, CheckCircle2, Info, XCircle } from 'lucide-react'
import { PageHeader } from '../../components/layout/PageHeader'
import { Card } from '../../components/ui/Card'
import { Input } from '../../components/ui/FormField'
import { Button } from '../../components/ui/Button'
import { ButtonLink } from '../../components/ui/ButtonLink'
import { ProgressBar } from '../../components/ui/ProgressBar'
import { Reveal } from '../../components/ui/Reveal'
import { formatCurrencyINR } from '../../utils/format'
import { ELIGIBILITY_LIMITS } from '../../utils/constants'
import { publicApi, type EligibilityCalculatorResult } from '../../lib/publicApi'
import { ApiClientError } from '../../lib/apiTypes'

interface FormState {
  income: string
  obligations: string
  age: string
  requestedAmount: string
}

interface FormErrors {
  income?: string
  obligations?: string
  age?: string
  requestedAmount?: string
}

const initialForm: FormState = {
  income: '25000',
  obligations: '3000',
  age: '32',
  requestedAmount: '150000',
}

const backendFieldMap: Record<string, keyof FormErrors> = {
  monthlyIncome: 'income',
  monthlyObligations: 'obligations',
  age: 'age',
  requestedAmount: 'requestedAmount',
}

export function EligibilityCheckerPage() {
  const [form, setForm] = useState<FormState>(initialForm)
  const [errors, setErrors] = useState<FormErrors>({})
  const [result, setResult] = useState<EligibilityCalculatorResult | null>(null)
  const [hasSubmitted, setHasSubmitted] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [networkError, setNetworkError] = useState<ApiClientError | null>(null)

  const validate = () => {
    const nextErrors: FormErrors = {}
    const income = Number(form.income)
    const obligations = Number(form.obligations)
    const age = Number(form.age)
    const requestedAmount = Number(form.requestedAmount)

    if (form.income.trim() === '' || Number.isNaN(income)) {
      nextErrors.income = 'Enter a valid monthly income.'
    } else if (income < 0) {
      nextErrors.income = 'Monthly income cannot be negative.'
    } else if (income > ELIGIBILITY_LIMITS.monthlyIncome.max) {
      nextErrors.income = `Maximum supported value is ${formatCurrencyINR(ELIGIBILITY_LIMITS.monthlyIncome.max)}.`
    }

    if (form.obligations.trim() === '' || Number.isNaN(obligations)) {
      nextErrors.obligations = 'Enter a valid obligations amount (0 if none).'
    } else if (obligations < 0) {
      nextErrors.obligations = 'Existing obligations cannot be negative.'
    } else if (obligations > ELIGIBILITY_LIMITS.monthlyObligations.max) {
      nextErrors.obligations = `Maximum supported value is ${formatCurrencyINR(ELIGIBILITY_LIMITS.monthlyObligations.max)}.`
    }

    if (form.age.trim() === '' || Number.isNaN(age)) {
      nextErrors.age = 'Enter a valid age.'
    } else if (!Number.isInteger(age) || age < 0) {
      nextErrors.age = 'Age must be a whole number and cannot be negative.'
    } else if (age < ELIGIBILITY_LIMITS.age.min || age > ELIGIBILITY_LIMITS.age.max) {
      nextErrors.age = `Age must be between ${ELIGIBILITY_LIMITS.age.min} and ${ELIGIBILITY_LIMITS.age.max}.`
    }

    if (form.requestedAmount.trim() === '' || Number.isNaN(requestedAmount)) {
      nextErrors.requestedAmount = 'Enter a valid requested loan amount.'
    } else if (requestedAmount < 0) {
      nextErrors.requestedAmount = 'Requested amount cannot be negative.'
    } else if (requestedAmount > ELIGIBILITY_LIMITS.requestedAmount.max) {
      nextErrors.requestedAmount = `Maximum supported value is ${formatCurrencyINR(ELIGIBILITY_LIMITS.requestedAmount.max)}.`
    }

    setErrors(nextErrors)

    if (Object.keys(nextErrors).length > 0) return null
    return { income, obligations, age, requestedAmount }
  }

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setHasSubmitted(true)
    setNetworkError(null)
    const values = validate()
    if (!values) {
      setResult(null)
      return
    }

    setIsSubmitting(true)
    try {
      const checked = await publicApi.checkEligibility({
        monthlyIncome: values.income,
        monthlyObligations: values.obligations,
        age: values.age,
        requestedAmount: values.requestedAmount,
      })
      setResult(checked)
    } catch (error) {
      setResult(null)
      if (
        error instanceof ApiClientError &&
        error.kind === 'validation' &&
        error.fields
      ) {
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

  return (
    <div>
      <PageHeader
        title="Eligibility Checker"
        subtitle="Get an indicative view of your loan eligibility based on income and obligations."
        breadcrumbItems={[{ label: 'Eligibility Checker' }]}
      />

      <section className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
          <Reveal>
            <Card>
              <h2 className="font-heading text-lg font-semibold text-charcoal-900">
                Your Details
              </h2>
              <form
                className="mt-5 flex flex-col gap-4"
                onSubmit={handleSubmit}
                noValidate
              >
                <Input
                  id="elig-income"
                  label="Monthly Income (₹)"
                  required
                  inputMode="decimal"
                  value={form.income}
                  onChange={(event) =>
                    setForm((f) => ({ ...f, income: event.target.value }))
                  }
                  error={errors.income}
                />
                <Input
                  id="elig-obligations"
                  label="Existing Monthly Obligations (₹)"
                  required
                  inputMode="decimal"
                  value={form.obligations}
                  onChange={(event) =>
                    setForm((f) => ({ ...f, obligations: event.target.value }))
                  }
                  error={errors.obligations}
                  hint="Existing EMIs or recurring loan payments, if any. Enter 0 if none."
                />
                <Input
                  id="elig-age"
                  label="Age (years)"
                  required
                  inputMode="numeric"
                  value={form.age}
                  onChange={(event) =>
                    setForm((f) => ({ ...f, age: event.target.value }))
                  }
                  error={errors.age}
                />
                <Input
                  id="elig-requested"
                  label="Requested Loan Amount (₹)"
                  required
                  inputMode="decimal"
                  value={form.requestedAmount}
                  onChange={(event) =>
                    setForm((f) => ({ ...f, requestedAmount: event.target.value }))
                  }
                  error={errors.requestedAmount}
                />

                <Button type="submit" loading={isSubmitting} className="mt-1">
                  {isSubmitting ? 'Checking…' : 'Check Eligibility'}
                </Button>
              </form>
            </Card>
          </Reveal>

          <Reveal delayMs={80} className="flex flex-col gap-5">
            {networkError && (
              <Card className="border-danger/30 bg-danger-bg">
                <div className="flex items-start gap-2">
                  <AlertTriangle
                    className="mt-0.5 size-5 shrink-0 text-danger"
                    aria-hidden="true"
                  />
                  <div>
                    <h3 className="font-heading text-sm font-semibold text-danger">
                      Could not check eligibility
                    </h3>
                    <p className="mt-1 text-sm text-charcoal-700">
                      {networkError.message}
                    </p>
                  </div>
                </div>
              </Card>
            )}
            {result ? (
              <Card
                className={
                  result.eligible
                    ? 'border-success/30 bg-success-bg'
                    : 'border-warning/30 bg-warning-bg'
                }
              >
                <div className="flex items-start gap-2">
                  {result.eligible ? (
                    <CheckCircle2
                      className="mt-0.5 size-5 shrink-0 text-success"
                      aria-hidden="true"
                    />
                  ) : (
                    <XCircle
                      className="mt-0.5 size-5 shrink-0 text-warning"
                      aria-hidden="true"
                    />
                  )}
                  <div>
                    <h3 className="font-heading text-base font-semibold text-charcoal-900">
                      {result.eligible
                        ? 'You may be indicatively eligible'
                        : 'Indicative eligibility not met for the requested amount'}
                    </h3>
                    {result.reasons.length > 0 && (
                      <ul className="mt-2 space-y-1 text-sm text-charcoal-700">
                        {result.reasons.map((reason) => (
                          <li key={reason}>• {reason}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>

                <dl className="mt-4 grid grid-cols-2 gap-4 border-t border-charcoal-900/10 pt-4 text-sm">
                  <div>
                    <dt className="text-charcoal-500">Estimated Max Eligible Loan</dt>
                    <dd className="mt-1 font-heading text-lg font-semibold text-charcoal-900">
                      {formatCurrencyINR(result.estimatedMaxLoan)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-charcoal-500">Obligations-to-Income Ratio</dt>
                    <dd className="mt-1 font-heading text-lg font-semibold text-charcoal-900">
                      {result.foirPercent}%
                    </dd>
                  </div>
                </dl>

                <div className="mt-4 border-t border-charcoal-900/10 pt-4">
                  <ProgressBar
                    percent={result.foirPercent}
                    label="Obligations vs. 50% indicative threshold"
                  />
                </div>

                <ButtonLink to="/apply" size="sm" className="mt-5">
                  Proceed to Apply
                </ButtonLink>
              </Card>
            ) : hasSubmitted ? (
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
                      Fix the errors in the form to see your eligibility result.
                    </p>
                  </div>
                </div>
              </Card>
            ) : (
              <Card>
                <p className="text-sm text-charcoal-500">
                  Fill in your details and click <strong>Check Eligibility</strong> to see
                  an indicative result here.
                </p>
              </Card>
            )}

            <div className="flex items-start gap-2 rounded-xl bg-ivory-200 p-4 text-xs text-charcoal-500">
              <Info
                className="mt-0.5 size-4 shrink-0 text-charcoal-500"
                aria-hidden="true"
              />
              <p>
                This is an indicative, illustrative check only — it does not access your
                real income, credit bureau or bank data, and is not a loan offer or
                approval of any kind.
              </p>
            </div>
          </Reveal>
        </div>
      </section>
    </div>
  )
}
