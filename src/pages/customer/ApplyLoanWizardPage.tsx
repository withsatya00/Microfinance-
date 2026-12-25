import { useState } from 'react'
import { Check, CheckCircle2, ChevronLeft, ChevronRight, FileCheck } from 'lucide-react'
import { Card } from '../../components/ui/Card'
import { Button } from '../../components/ui/Button'
import { ButtonLink } from '../../components/ui/ButtonLink'
import { Input, Select, Textarea } from '../../components/ui/FormField'
import { Reveal } from '../../components/ui/Reveal'
import { cn } from '../../utils/cn'
import { formatCurrencyINR } from '../../utils/format'
import { loanProducts } from '../../data/products'
import { customerApi } from '../../lib/customerApi'
import { ApiClientError } from '../../lib/apiTypes'
import { useAsync } from '../../hooks/useAsync'

interface WizardForm {
  productSlug: string
  fullName: string
  dob: string
  gender: string
  mobile: string
  email: string
  employmentType: string
  employerName: string
  monthlyIncome: string
  yearsAtCurrent: string
  addressLine: string
  city: string
  state: string
  pincode: string
  requestedAmount: string
  tenureMonths: string
  purpose: string
  groupId: string
  documentsAcknowledged: boolean
}

const initialForm: WizardForm = {
  productSlug: '',
  fullName: '',
  dob: '',
  gender: '',
  mobile: '',
  email: '',
  employmentType: '',
  employerName: '',
  monthlyIncome: '',
  yearsAtCurrent: '',
  addressLine: '',
  city: '',
  state: '',
  pincode: '',
  requestedAmount: '',
  tenureMonths: '',
  purpose: '',
  groupId: '',
  documentsAcknowledged: false,
}

const steps = [
  'Select Product',
  'Personal Info',
  'Employment',
  'Address',
  'Loan Requirement',
  'Documents',
  'Review',
]

const mobilePattern = /^[6-9]\d{9}$/
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const pincodePattern = /^\d{6}$/

export function ApplyLoanWizardPage() {
  const [stepIndex, setStepIndex] = useState(0)
  const [form, setForm] = useState<WizardForm>(initialForm)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submittedApplication, setSubmittedApplication] = useState<{
    id: string
    referenceCode: string
  } | null>(null)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const { data: myGroup } = useAsync(() => customerApi.getMyGroup(), [])

  const update = (patch: Partial<WizardForm>) => setForm((f) => ({ ...f, ...patch }))

  const validateStep = (index: number): boolean => {
    const nextErrors: Record<string, string> = {}

    if (index === 0) {
      if (!form.productSlug) nextErrors.productSlug = 'Please select a loan product.'
    }

    if (index === 1) {
      if (!form.fullName.trim()) nextErrors.fullName = 'Full name is required.'
      if (!form.dob) nextErrors.dob = 'Date of birth is required.'
      if (!form.gender) nextErrors.gender = 'Please select a gender.'
      if (!form.mobile.trim()) {
        nextErrors.mobile = 'Mobile number is required.'
      } else if (!mobilePattern.test(form.mobile.trim())) {
        nextErrors.mobile = 'Enter a valid 10-digit Indian mobile number.'
      }
      if (!form.email.trim()) {
        nextErrors.email = 'Email is required.'
      } else if (!emailPattern.test(form.email.trim())) {
        nextErrors.email = 'Enter a valid email address.'
      }
    }

    if (index === 2) {
      if (!form.employmentType) nextErrors.employmentType = 'Please select employment type.'
      if (!form.employerName.trim()) nextErrors.employerName = 'This field is required.'
      const income = Number(form.monthlyIncome)
      if (!form.monthlyIncome.trim() || Number.isNaN(income)) {
        nextErrors.monthlyIncome = 'Enter a valid monthly income.'
      } else if (income < 0) {
        nextErrors.monthlyIncome = 'Monthly income cannot be negative.'
      } else if (income > 50_00_000) {
        nextErrors.monthlyIncome = 'Maximum supported value is ₹50,00,000.'
      }
      const years = Number(form.yearsAtCurrent)
      if (!form.yearsAtCurrent.trim() || Number.isNaN(years)) {
        nextErrors.yearsAtCurrent = 'Enter a valid number of years.'
      } else if (years < 0) {
        nextErrors.yearsAtCurrent = 'Years cannot be negative.'
      } else if (years > 60) {
        nextErrors.yearsAtCurrent = 'Enter a realistic number of years (max 60).'
      }
    }

    if (index === 3) {
      if (!form.addressLine.trim()) nextErrors.addressLine = 'Address is required.'
      if (!form.city.trim()) nextErrors.city = 'City is required.'
      if (!form.state.trim()) nextErrors.state = 'State is required.'
      if (!form.pincode.trim()) {
        nextErrors.pincode = 'Pincode is required.'
      } else if (!pincodePattern.test(form.pincode.trim())) {
        nextErrors.pincode = 'Enter a valid 6-digit pincode.'
      }
    }

    if (index === 4) {
      const amount = Number(form.requestedAmount)
      if (!form.requestedAmount.trim() || Number.isNaN(amount)) {
        nextErrors.requestedAmount = 'Enter a valid loan amount.'
      } else if (amount <= 0) {
        nextErrors.requestedAmount = 'Requested amount must be greater than zero.'
      } else if (amount > 50_00_000) {
        nextErrors.requestedAmount = 'Maximum supported amount is ₹50,00,000.'
      }
      const tenure = Number(form.tenureMonths)
      if (!form.tenureMonths.trim() || Number.isNaN(tenure)) {
        nextErrors.tenureMonths = 'Enter a valid tenure in months.'
      } else if (!Number.isInteger(tenure) || tenure < 3) {
        nextErrors.tenureMonths = 'Tenure must be a whole number of at least 3 months.'
      } else if (tenure > 360) {
        nextErrors.tenureMonths = 'Maximum supported tenure is 360 months.'
      }
      if (!form.purpose.trim()) nextErrors.purpose = 'Please describe the loan purpose.'
    }

    if (index === 5) {
      if (!form.documentsAcknowledged) {
        nextErrors.documentsAcknowledged = 'Please acknowledge the document checklist to proceed.'
      }
    }

    setErrors(nextErrors)
    return Object.keys(nextErrors).length === 0
  }

  const goNext = () => {
    if (!validateStep(stepIndex)) return
    setStepIndex((i) => Math.min(i + 1, steps.length - 1))
  }

  const goBack = () => {
    setErrors({})
    setStepIndex((i) => Math.max(i - 1, 0))
  }

  const handleSubmit = async () => {
    if (isSubmitting || submittedApplication) return

    setIsSubmitting(true)
    setSubmitError(null)
    try {
      const result = await customerApi.createLoanApplication({
        productSlug: form.productSlug,
        fullName: form.fullName,
        mobile: form.mobile,
        email: form.email || undefined,
        requestedAmount: Number(form.requestedAmount),
        tenureMonths: Number(form.tenureMonths),
        purpose: form.purpose,
        groupId: form.groupId || undefined,
      })
      setSubmittedApplication({ id: result.id, referenceCode: result.referenceCode })
    } catch (error) {
      if (error instanceof ApiClientError) {
        setSubmitError(error.message)
      } else {
        setSubmitError('Something went wrong while submitting your application.')
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  const selectedProduct = loanProducts.find((p) => p.slug === form.productSlug)
  const requiredDocs = selectedProduct?.documentsRequired ?? []

  if (submittedApplication) {
    return (
      <Reveal className="mx-auto flex max-w-lg flex-col items-center py-10 text-center">
        <span className="flex size-16 items-center justify-center rounded-full bg-success-bg">
          <CheckCircle2 className="size-9 text-success" aria-hidden="true" />
        </span>
        <h2 className="mt-5 font-heading text-xl font-bold text-charcoal-900">
          Application Submitted
        </h2>
        <p className="mt-2 text-sm text-charcoal-500">
          Thank you, {form.fullName}. Your application reference number is:
        </p>
        <p className="mt-3 rounded-lg bg-primary-50 px-4 py-2 font-heading text-lg font-bold text-primary-700">
          {submittedApplication.referenceCode}
        </p>
        <p className="mt-4 max-w-md text-xs text-charcoal-500">
          This is a simulated confirmation for demo purposes only. No real credit
          assessment, KYC or disbursement has taken place. Approval is never guaranteed.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <ButtonLink to={`/customer/applications/${submittedApplication.id}`}>
            Track Application
          </ButtonLink>
          <ButtonLink to="/customer/dashboard" variant="outline">
            Back to Dashboard
          </ButtonLink>
        </div>
      </Reveal>
    )
  }

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-4">
      <div className="flex items-center">
        {steps.map((step, index) => (
          <div key={step} className={cn('flex items-center', index < steps.length - 1 && 'flex-1')}>
            <div
              className={cn(
                'flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold',
                index === stepIndex
                  ? 'bg-primary-700 text-white'
                  : index < stepIndex
                    ? 'bg-primary-100 text-primary-700'
                    : 'bg-ivory-200 text-charcoal-500',
              )}
              title={step}
            >
              {index < stepIndex ? <Check className="size-3.5" aria-hidden="true" /> : index + 1}
            </div>
            {index < steps.length - 1 && (
              <div
                className={cn(
                  'mx-1.5 h-px flex-1',
                  index < stepIndex ? 'bg-primary-300' : 'bg-charcoal-100',
                )}
              />
            )}
          </div>
        ))}
      </div>
      <p className="text-center text-sm font-medium text-charcoal-900">
        Step {stepIndex + 1} of {steps.length}: {steps[stepIndex]}
      </p>

      <Card>
      <Reveal key={stepIndex}>
        {stepIndex === 0 && (
          <div className="flex flex-col gap-4">
            <h3 className="font-heading text-lg font-semibold text-charcoal-900">
              Select a Loan Product
            </h3>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {loanProducts.map((product) => (
                <button
                  key={product.slug}
                  type="button"
                  onClick={() => update({ productSlug: product.slug })}
                  className={cn(
                    'rounded-xl border p-4 text-left transition-colors cursor-pointer',
                    form.productSlug === product.slug
                      ? 'border-primary-700 bg-primary-50'
                      : 'border-charcoal-100 hover:border-primary-200',
                  )}
                >
                  <p className="font-heading text-sm font-semibold text-charcoal-900">
                    {product.name}
                  </p>
                  <p className="mt-1 text-xs text-charcoal-500">{product.tagline}</p>
                </button>
              ))}
            </div>
            {errors.productSlug && <p className="text-xs text-danger">{errors.productSlug}</p>}
          </div>
        )}

        {stepIndex === 1 && (
          <div className="flex flex-col gap-4">
            <h3 className="font-heading text-lg font-semibold text-charcoal-900">
              Personal Information
            </h3>
            <Input
              id="wiz-name"
              label="Full Name"
              required
              value={form.fullName}
              onChange={(e) => update({ fullName: e.target.value })}
              error={errors.fullName}
            />
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Input
                id="wiz-dob"
                label="Date of Birth"
                type="date"
                required
                value={form.dob}
                onChange={(e) => update({ dob: e.target.value })}
                error={errors.dob}
              />
              <Select
                id="wiz-gender"
                label="Gender"
                required
                value={form.gender}
                onChange={(e) => update({ gender: e.target.value })}
                error={errors.gender}
              >
                <option value="">Select</option>
                <option value="female">Female</option>
                <option value="male">Male</option>
                <option value="other">Other</option>
              </Select>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Input
                id="wiz-mobile"
                label="Mobile Number"
                required
                inputMode="numeric"
                maxLength={10}
                value={form.mobile}
                onChange={(e) => update({ mobile: e.target.value.replace(/\D/g, '') })}
                error={errors.mobile}
              />
              <Input
                id="wiz-email"
                label="Email Address"
                type="email"
                required
                value={form.email}
                onChange={(e) => update({ email: e.target.value })}
                error={errors.email}
              />
            </div>
          </div>
        )}

        {stepIndex === 2 && (
          <div className="flex flex-col gap-4">
            <h3 className="font-heading text-lg font-semibold text-charcoal-900">
              Employment / Business Information
            </h3>
            <Select
              id="wiz-emp-type"
              label="Employment Type"
              required
              value={form.employmentType}
              onChange={(e) => update({ employmentType: e.target.value })}
              error={errors.employmentType}
            >
              <option value="">Select</option>
              <option value="self-employed">Self-Employed / Business</option>
              <option value="salaried">Salaried</option>
              <option value="farmer">Farmer</option>
              <option value="other">Other</option>
            </Select>
            <Input
              id="wiz-employer"
              label="Business / Employer Name"
              required
              value={form.employerName}
              onChange={(e) => update({ employerName: e.target.value })}
              error={errors.employerName}
            />
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Input
                id="wiz-income"
                label="Monthly Income (₹)"
                required
                inputMode="decimal"
                value={form.monthlyIncome}
                onChange={(e) => update({ monthlyIncome: e.target.value })}
                error={errors.monthlyIncome}
              />
              <Input
                id="wiz-years"
                label="Years at Current Business/Job"
                required
                inputMode="numeric"
                value={form.yearsAtCurrent}
                onChange={(e) => update({ yearsAtCurrent: e.target.value })}
                error={errors.yearsAtCurrent}
              />
            </div>
          </div>
        )}

        {stepIndex === 3 && (
          <div className="flex flex-col gap-4">
            <h3 className="font-heading text-lg font-semibold text-charcoal-900">Address</h3>
            <Textarea
              id="wiz-address"
              label="Address Line"
              required
              value={form.addressLine}
              onChange={(e) => update({ addressLine: e.target.value })}
              error={errors.addressLine}
            />
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <Input
                id="wiz-city"
                label="City"
                required
                value={form.city}
                onChange={(e) => update({ city: e.target.value })}
                error={errors.city}
              />
              <Input
                id="wiz-state"
                label="State"
                required
                value={form.state}
                onChange={(e) => update({ state: e.target.value })}
                error={errors.state}
              />
              <Input
                id="wiz-pincode"
                label="Pincode"
                required
                inputMode="numeric"
                maxLength={6}
                value={form.pincode}
                onChange={(e) => update({ pincode: e.target.value.replace(/\D/g, '') })}
                error={errors.pincode}
              />
            </div>
          </div>
        )}

        {stepIndex === 4 && (
          <div className="flex flex-col gap-4">
            <h3 className="font-heading text-lg font-semibold text-charcoal-900">
              Loan Requirement
            </h3>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Input
                id="wiz-amount"
                label="Requested Loan Amount (₹)"
                required
                inputMode="decimal"
                value={form.requestedAmount}
                onChange={(e) => update({ requestedAmount: e.target.value })}
                error={errors.requestedAmount}
              />
              <Input
                id="wiz-tenure"
                label="Preferred Tenure (months)"
                required
                inputMode="numeric"
                value={form.tenureMonths}
                onChange={(e) => update({ tenureMonths: e.target.value })}
                error={errors.tenureMonths}
              />
            </div>
            <Textarea
              id="wiz-purpose"
              label="Purpose of Loan"
              required
              value={form.purpose}
              onChange={(e) => update({ purpose: e.target.value })}
              error={errors.purpose}
            />
            {myGroup && myGroup.myStatus === 'active' && (
              <Select
                id="wiz-group"
                label="Link to Group (optional)"
                value={form.groupId}
                onChange={(e) => update({ groupId: e.target.value })}
                hint="Link this application to your JLG/SHG group for group-level tracking. Each member remains individually liable for their own loan."
              >
                <option value="">Not linked to a group</option>
                <option value={myGroup.group.id}>
                  {myGroup.group.name} ({myGroup.group.code})
                </option>
              </Select>
            )}
          </div>
        )}

        {stepIndex === 5 && (
          <div className="flex flex-col gap-4">
            <h3 className="font-heading text-lg font-semibold text-charcoal-900">
              Document Checklist
            </h3>
            <p className="text-sm text-charcoal-500">
              For {selectedProduct?.name ?? 'this loan'}, you will typically need:
            </p>
            <ul className="flex flex-col gap-2">
              {requiredDocs.map((doc) => (
                <li
                  key={doc}
                  className="flex items-center gap-2 rounded-lg bg-ivory-100 px-3 py-2 text-sm text-charcoal-700"
                >
                  <FileCheck className="size-4 shrink-0 text-primary-700" aria-hidden="true" />
                  {doc}
                </li>
              ))}
            </ul>
            <label className="mt-2 flex items-start gap-2 text-sm text-charcoal-700">
              <input
                type="checkbox"
                className="mt-1"
                checked={form.documentsAcknowledged}
                onChange={(e) => update({ documentsAcknowledged: e.target.checked })}
              />
              I understand these documents will be requested and confirm I can provide them.
              No documents are uploaded in this step.
            </label>
            {errors.documentsAcknowledged && (
              <p className="text-xs text-danger">{errors.documentsAcknowledged}</p>
            )}
          </div>
        )}

        {stepIndex === 6 && (
          <div className="flex flex-col gap-5">
            <h3 className="font-heading text-lg font-semibold text-charcoal-900">
              Review Your Application
            </h3>
            <ReviewSection
              title="Loan Product"
              rows={[['Product', selectedProduct?.name ?? '—']]}
            />
            <ReviewSection
              title="Personal Information"
              rows={[
                ['Full Name', form.fullName],
                ['Date of Birth', form.dob],
                ['Gender', form.gender],
                ['Mobile', form.mobile],
                ['Email', form.email],
              ]}
            />
            <ReviewSection
              title="Employment"
              rows={[
                ['Employment Type', form.employmentType],
                ['Business / Employer', form.employerName],
                ['Monthly Income', formatCurrencyINR(Number(form.monthlyIncome) || 0)],
                ['Years at Current', form.yearsAtCurrent],
              ]}
            />
            <ReviewSection
              title="Address"
              rows={[
                ['Address', form.addressLine],
                ['City', form.city],
                ['State', form.state],
                ['Pincode', form.pincode],
              ]}
            />
            <ReviewSection
              title="Loan Requirement"
              rows={[
                ['Requested Amount', formatCurrencyINR(Number(form.requestedAmount) || 0)],
                ['Tenure', `${form.tenureMonths} months`],
                ['Purpose', form.purpose],
              ]}
            />
            <p className="text-xs text-charcoal-300">
              Submitting this application does not guarantee loan approval or disbursement.
              This is a demo flow — no real credit assessment, KYC or bank verification
              takes place.
            </p>
          </div>
        )}
      </Reveal>
      </Card>

      {submitError && (
        <p className="rounded-lg bg-danger-bg px-3 py-2 text-sm text-danger" role="alert">
          {submitError}
        </p>
      )}

      <div className="flex items-center justify-between gap-3">
        <Button
          variant="outline"
          onClick={goBack}
          disabled={stepIndex === 0 || isSubmitting}
          className="flex items-center gap-1.5"
        >
          <ChevronLeft className="size-4" aria-hidden="true" />
          Back
        </Button>
        {stepIndex < steps.length - 1 ? (
          <Button onClick={goNext} className="flex items-center gap-1.5">
            Next
            <ChevronRight className="size-4" aria-hidden="true" />
          </Button>
        ) : (
          <Button onClick={handleSubmit} loading={isSubmitting}>
            {isSubmitting ? 'Submitting…' : 'Submit Application'}
          </Button>
        )}
      </div>
    </div>
  )
}

function ReviewSection({ title, rows }: { title: string; rows: [string, string][] }) {
  return (
    <div>
      <h4 className="text-xs font-semibold uppercase tracking-wide text-charcoal-500">
        {title}
      </h4>
      <dl className="mt-2 grid grid-cols-1 gap-x-4 gap-y-1.5 rounded-lg bg-ivory-100 p-3 sm:grid-cols-2">
        {rows.map(([label, value]) => (
          <div key={label} className="flex justify-between gap-2 text-sm">
            <dt className="text-charcoal-500">{label}</dt>
            <dd className="text-right font-medium text-charcoal-900">{value || '—'}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}
