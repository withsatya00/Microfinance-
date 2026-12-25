import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { CheckCircle2, Send } from 'lucide-react'
import { PageHeader } from '../../components/layout/PageHeader'
import { Card } from '../../components/ui/Card'
import { Input } from '../../components/ui/FormField'
import { Button } from '../../components/ui/Button'
import { Reveal } from '../../components/ui/Reveal'
import { useToast } from '../../context/ToastContext'
import { dsaApi, type DsaRegisterInput } from '../../lib/dsaApi'
import { ApiClientError } from '../../lib/apiTypes'

const initialForm: DsaRegisterInput = {
  fullName: '',
  email: '',
  mobile: '',
  panMasked: '',
  aadhaarMasked: '',
  addressLine: '',
  city: '',
  state: '',
  pincode: '',
  firmName: '',
}

export function DsaRegisterPage() {
  const [form, setForm] = useState<DsaRegisterInput>(initialForm)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [result, setResult] = useState<{ referralCode: string } | null>(null)
  const { showToast } = useToast()
  const navigate = useNavigate()

  const update =
    (field: keyof DsaRegisterInput) => (e: React.ChangeEvent<HTMLInputElement>) =>
      setForm((f) => ({ ...f, [field]: e.target.value }))

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setIsSubmitting(true)
    setErrors({})
    try {
      const res = await dsaApi.register({ ...form, firmName: form.firmName || undefined })
      setResult({ referralCode: res.referralCode })
      showToast('Registration received. Pending demo approval.', 'success')
    } catch (apiError) {
      if (
        apiError instanceof ApiClientError &&
        apiError.kind === 'validation' &&
        apiError.fields
      ) {
        setErrors(apiError.fields)
      } else if (apiError instanceof ApiClientError) {
        showToast(apiError.message, 'error')
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div>
      <PageHeader
        title="Become a DSA Partner"
        subtitle="Register as a Direct Selling Agent to refer customers and earn commissions on disbursed loans."
        breadcrumbItems={[{ label: 'Become a Partner' }]}
      />

      <section className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
        <Reveal>
          <Card>
            {result ? (
              <div className="flex flex-col items-center gap-3 py-6 text-center">
                <CheckCircle2 className="size-10 text-success" aria-hidden="true" />
                <h2 className="font-heading text-lg font-semibold text-charcoal-900">
                  Registration received
                </h2>
                <p className="max-w-md text-sm text-charcoal-500">
                  Your referral code is <strong>{result.referralCode}</strong>. Your
                  application is pending approval (demo review) — log in any time to check
                  your status.
                </p>
                <Button onClick={() => navigate('/login')} className="mt-2">
                  Go to Partner Login
                </Button>
              </div>
            ) : (
              <>
                <h2 className="font-heading text-lg font-semibold text-charcoal-900">
                  Partner Details
                </h2>
                <form
                  className="mt-5 flex flex-col gap-4"
                  onSubmit={handleSubmit}
                  noValidate
                >
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <Input
                      id="full-name"
                      label="Full Name"
                      required
                      value={form.fullName}
                      onChange={update('fullName')}
                      error={errors.fullName}
                    />
                    <Input
                      id="firm-name-optional"
                      label="Firm Name (optional)"
                      value={form.firmName}
                      onChange={update('firmName')}
                    />
                  </div>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <Input
                      id="email"
                      label="Email"
                      type="email"
                      required
                      value={form.email}
                      onChange={update('email')}
                      error={errors.email}
                    />
                    <Input
                      id="mobile-number"
                      label="Mobile Number"
                      required
                      maxLength={10}
                      value={form.mobile}
                      onChange={(e) =>
                        setForm((f) => ({
                          ...f,
                          mobile: e.target.value.replace(/\D/g, ''),
                        }))
                      }
                      error={errors.mobile}
                    />
                  </div>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <Input
                      id="pan"
                      label="PAN"
                      required
                      value={form.panMasked}
                      onChange={update('panMasked')}
                      error={errors.panMasked}
                      hint="Demo only — stored as entered."
                    />
                    <Input
                      id="aadhaar"
                      label="Aadhaar"
                      required
                      value={form.aadhaarMasked}
                      onChange={update('aadhaarMasked')}
                      error={errors.aadhaarMasked}
                      hint="Demo only — stored as entered."
                    />
                  </div>
                  <Input
                    id="address"
                    label="Address"
                    required
                    value={form.addressLine}
                    onChange={update('addressLine')}
                    error={errors.addressLine}
                  />
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <Input
                      id="city"
                      label="City"
                      required
                      value={form.city}
                      onChange={update('city')}
                      error={errors.city}
                    />
                    <Input
                      id="state"
                      label="State"
                      required
                      value={form.state}
                      onChange={update('state')}
                      error={errors.state}
                    />
                    <Input
                      id="pincode"
                      label="Pincode"
                      required
                      maxLength={6}
                      value={form.pincode}
                      onChange={update('pincode')}
                      error={errors.pincode}
                    />
                  </div>
                  <Button
                    type="submit"
                    loading={isSubmitting}
                    className="mt-1 flex items-center justify-center gap-1.5"
                  >
                    {isSubmitting ? (
                      'Submitting…'
                    ) : (
                      <>
                        <Send className="size-4" aria-hidden="true" />
                        Submit Application
                      </>
                    )}
                  </Button>
                </form>
              </>
            )}
          </Card>
        </Reveal>
      </section>
    </div>
  )
}
