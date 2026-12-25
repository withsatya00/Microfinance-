import { useState, type FormEvent } from 'react'
import { CheckCircle2, Clock3, Send, ShieldCheck, UserCheck } from 'lucide-react'
import { PageHeader } from '../../components/layout/PageHeader'
import { Card } from '../../components/ui/Card'
import { Input, Select } from '../../components/ui/FormField'
import { Button } from '../../components/ui/Button'
import { ButtonLink } from '../../components/ui/ButtonLink'
import { Reveal } from '../../components/ui/Reveal'
import { loanProducts } from '../../data/products'
import { publicApi } from '../../lib/publicApi'
import { ApiClientError } from '../../lib/apiTypes'

interface FormState {
  name: string
  mobile: string
  productSlug: string
  requestedAmount: string
  city: string
}

interface FormErrors {
  name?: string
  mobile?: string
  productSlug?: string
  requestedAmount?: string
  city?: string
  form?: string
}

const mobilePattern = /^[6-9]\d{9}$/

const initialForm: FormState = {
  name: '',
  mobile: '',
  productSlug: '',
  requestedAmount: '',
  city: '',
}

const trustPoints = [
  {
    icon: ShieldCheck,
    title: 'No real KYC or credit check',
    description: 'This demo form never contacts a credit bureau or bank.',
  },
  {
    icon: Clock3,
    title: 'Usually a 2-step process',
    description: 'In a real flow, a field officer would follow up after this step.',
  },
  {
    icon: UserCheck,
    title: 'Reviewed by our team',
    description: 'Requests are assessed for repayment capacity, not guaranteed approval.',
  },
]

export function ApplyPage() {
  const [form, setForm] = useState<FormState>(initialForm)
  const [errors, setErrors] = useState<FormErrors>({})
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [referenceId, setReferenceId] = useState<string | null>(null)

  const validate = () => {
    const nextErrors: FormErrors = {}
    if (!form.name.trim()) nextErrors.name = 'Full name is required.'

    if (!form.mobile.trim()) {
      nextErrors.mobile = 'Mobile number is required.'
    } else if (!mobilePattern.test(form.mobile.trim())) {
      nextErrors.mobile = 'Enter a valid 10-digit Indian mobile number.'
    }

    if (!form.productSlug) nextErrors.productSlug = 'Please select a loan product.'

    const amount = Number(form.requestedAmount)
    if (!form.requestedAmount.trim() || Number.isNaN(amount)) {
      nextErrors.requestedAmount = 'Enter a valid requested amount.'
    } else if (amount <= 0) {
      nextErrors.requestedAmount = 'Requested amount must be greater than zero.'
    } else if (amount > 50_00_000) {
      nextErrors.requestedAmount = 'Maximum supported amount for this form is ₹50,00,000.'
    }

    if (!form.city.trim()) nextErrors.city = 'City is required.'

    setErrors(nextErrors)
    return Object.keys(nextErrors).length === 0
  }

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    if (isSubmitting) return
    if (!validate()) return

    setIsSubmitting(true)
    setErrors((e) => ({ ...e, form: undefined }))
    try {
      const result = await publicApi.createLeadApplication({
        name: form.name,
        mobile: form.mobile,
        productSlug: form.productSlug,
        requestedAmount: Number(form.requestedAmount),
        city: form.city,
      })
      setReferenceId(result.referenceCode)
    } catch (error) {
      if (error instanceof ApiClientError && error.kind === 'validation' && error.fields) {
        setErrors((e) => ({ ...e, ...error.fields }))
      } else if (error instanceof ApiClientError) {
        setErrors((e) => ({ ...e, form: error.message }))
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  if (referenceId) {
    return (
      <div className="mx-auto flex max-w-xl flex-col items-center px-4 py-20 text-center">
        <Reveal className="flex flex-col items-center">
          <span className="flex size-16 items-center justify-center rounded-full bg-success-bg">
            <CheckCircle2 className="size-9 text-success" aria-hidden="true" />
          </span>
          <h1 className="mt-5 font-heading text-2xl font-bold text-charcoal-900">
            Application Received
          </h1>
          <p className="mt-2 text-sm text-charcoal-500">
            Thank you, {form.name}. Your demo application reference number is:
          </p>
          <p className="mt-3 rounded-lg bg-primary-50 px-4 py-2 font-heading text-lg font-bold text-primary-700">
            {referenceId}
          </p>
          <p className="mt-4 max-w-md text-xs text-charcoal-500">
            This is a simulated confirmation for demo purposes only. In a real process, a
            field officer would contact you to continue the application after a credit
            assessment — approval and disbursement are never guaranteed.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <ButtonLink to="/">Back to Home</ButtonLink>
            <ButtonLink to="/products" variant="outline">
              Explore More Products
            </ButtonLink>
          </div>
        </Reveal>
      </div>
    )
  }

  return (
    <div>
      <PageHeader
        title="Apply for a Loan"
        subtitle="Share a few details and our team would reach out to guide you through the next steps."
        breadcrumbItems={[{ label: 'Apply Now' }]}
      />

      <section className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-5">
          <Reveal className="lg:col-span-3">
            <Card>
              <form className="flex flex-col gap-5" onSubmit={handleSubmit} noValidate>
                <div>
                  <h2 className="font-heading text-sm font-semibold uppercase tracking-wide text-charcoal-500">
                    Personal Details
                  </h2>
                  <div className="mt-3 flex flex-col gap-4">
                    <Input
                      id="apply-name"
                      label="Full Name"
                      required
                      value={form.name}
                      onChange={(event) =>
                        setForm((f) => ({ ...f, name: event.target.value }))
                      }
                      error={errors.name}
                    />
                    <Input
                      id="apply-mobile"
                      label="Mobile Number"
                      required
                      inputMode="numeric"
                      maxLength={10}
                      value={form.mobile}
                      onChange={(event) =>
                        setForm((f) => ({
                          ...f,
                          mobile: event.target.value.replace(/\D/g, ''),
                        }))
                      }
                      error={errors.mobile}
                    />
                    <Input
                      id="apply-city"
                      label="City"
                      required
                      value={form.city}
                      onChange={(event) =>
                        setForm((f) => ({ ...f, city: event.target.value }))
                      }
                      error={errors.city}
                    />
                  </div>
                </div>

                <div className="border-t border-charcoal-100 pt-5">
                  <h2 className="font-heading text-sm font-semibold uppercase tracking-wide text-charcoal-500">
                    Loan Details
                  </h2>
                  <div className="mt-3 flex flex-col gap-4">
                    <Select
                      id="apply-product"
                      label="Loan Product"
                      required
                      value={form.productSlug}
                      onChange={(event) =>
                        setForm((f) => ({ ...f, productSlug: event.target.value }))
                      }
                      error={errors.productSlug}
                    >
                      <option value="">Select a loan product</option>
                      {loanProducts.map((product) => (
                        <option key={product.slug} value={product.slug}>
                          {product.name}
                        </option>
                      ))}
                    </Select>
                    <Input
                      id="apply-amount"
                      label="Requested Loan Amount (₹)"
                      required
                      inputMode="decimal"
                      value={form.requestedAmount}
                      onChange={(event) =>
                        setForm((f) => ({ ...f, requestedAmount: event.target.value }))
                      }
                      error={errors.requestedAmount}
                    />
                  </div>
                </div>

                {errors.form && (
                  <p
                    className="rounded-lg bg-danger-bg px-3 py-2 text-sm text-danger"
                    role="alert"
                  >
                    {errors.form}
                  </p>
                )}

                <Button
                  type="submit"
                  loading={isSubmitting}
                  disabled={isSubmitting}
                  className="mt-1"
                >
                  {isSubmitting ? (
                    'Submitting…'
                  ) : (
                    <span className="flex items-center gap-1.5">
                      <Send className="size-4" aria-hidden="true" />
                      Submit Application
                    </span>
                  )}
                </Button>

                <p className="text-xs text-charcoal-300">
                  Submitting this form does not guarantee loan approval or disbursement.
                  This is a demo flow — no real KYC, credit bureau or bank verification is
                  performed.
                </p>
              </form>
            </Card>
          </Reveal>

          <Reveal delayMs={80} className="flex flex-col gap-4 lg:col-span-2">
            <Card variant="accent">
              <h3 className="font-heading text-sm font-semibold text-charcoal-900">
                Why applicants trust this process
              </h3>
              <div className="mt-4 flex flex-col gap-4">
                {trustPoints.map((point) => {
                  const Icon = point.icon
                  return (
                    <div key={point.title} className="flex items-start gap-3">
                      <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-white text-primary-700">
                        <Icon className="size-4.5" aria-hidden="true" />
                      </span>
                      <div>
                        <p className="text-sm font-medium text-charcoal-900">
                          {point.title}
                        </p>
                        <p className="mt-0.5 text-xs text-charcoal-500">
                          {point.description}
                        </p>
                      </div>
                    </div>
                  )
                })}
              </div>
            </Card>
          </Reveal>
        </div>
      </section>
    </div>
  )
}
