import { useState, type FormEvent } from 'react'
import { Briefcase, Handshake, Info, ShieldCheck, Sparkles, User } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { Card } from '../../components/ui/Card'
import { Tabs } from '../../components/ui/Tabs'
import { Input } from '../../components/ui/FormField'
import { Button } from '../../components/ui/Button'
import { Reveal } from '../../components/ui/Reveal'
import { useAuth, type UserRole, type AdminRole } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import { DEMO_DISCLAIMER } from '../../utils/constants'
import { ApiClientError } from '../../lib/apiTypes'

const roleTabs = [
  { value: 'customer' as UserRole, label: 'Customer', icon: User },
  { value: 'officer' as UserRole, label: 'Field Officer', icon: Briefcase },
  { value: 'dsa' as UserRole, label: 'DSA Partner', icon: Handshake },
  { value: 'admin' as UserRole, label: 'Admin', icon: ShieldCheck },
]

const roleRedirects: Record<UserRole, string> = {
  customer: '/customer/dashboard',
  officer: '/officer/dashboard',
  admin: '/admin/dashboard',
  dsa: '/partner/dashboard',
}

const roleDescriptions: Record<UserRole, string> = {
  customer: 'View your loans, make demo payments, upload KYC and raise support tickets.',
  officer: 'Manage leads, visits, collections and applications for assigned customers.',
  admin: 'Role-based access to portfolio KPIs, branch oversight and approval authority.',
  dsa: 'Refer customers, track conversions and view your commission earnings.',
}

const mobilePattern = /^[6-9]\d{9}$/

const adminRoleOptions: { value: AdminRole; label: string }[] = [
  { value: 'super_admin', label: 'Super Admin — full access' },
  { value: 'operations_admin', label: 'Operations Admin — org-wide ops' },
  { value: 'branch_manager', label: 'Branch Manager — single branch' },
  { value: 'credit_manager', label: 'Credit Manager — applications only' },
  { value: 'finance_manager', label: 'Finance Manager — commissions & cash' },
  { value: 'collection_manager', label: 'Collection Manager — payments & cash' },
  { value: 'support_staff', label: 'Support Staff — read-only dashboard' },
  { value: 'auditor', label: 'Auditor — read-only, everywhere' },
]

export function LoginPage() {
  const [role, setRole] = useState<UserRole>('customer')
  const [adminRole, setAdminRole] = useState<AdminRole>('super_admin')
  const [mobile, setMobile] = useState('')
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState<{ mobile?: string; password?: string; form?: string }>({})
  const [isSubmitting, setIsSubmitting] = useState(false)

  const { login } = useAuth()
  const { showToast } = useToast()
  const navigate = useNavigate()

  const validate = () => {
    const nextErrors: typeof errors = {}

    if (!mobile.trim()) {
      nextErrors.mobile = 'Mobile number is required.'
    } else if (!mobilePattern.test(mobile.trim())) {
      nextErrors.mobile = 'Enter a valid 10-digit Indian mobile number.'
    }

    if (!password.trim()) {
      nextErrors.password = 'Password is required for this demo login.'
    } else if (password.trim().length < 4) {
      nextErrors.password = 'Password must be at least 4 characters.'
    }

    setErrors(nextErrors)
    return Object.keys(nextErrors).length === 0
  }

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    if (!validate()) return

    setIsSubmitting(true)
    setErrors((e) => ({ ...e, form: undefined }))
    try {
      await login(role, role === 'admin' ? adminRole : undefined)
      showToast('Demo login successful. Redirecting to your dashboard.', 'success')
      navigate(roleRedirects[role])
    } catch (error) {
      const message =
        error instanceof ApiClientError
          ? error.message
          : 'Unable to sign in right now. Please try again.'
      setErrors((e) => ({ ...e, form: message }))
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Reveal className="w-full max-w-4xl">
      <div className="flex w-full flex-col overflow-hidden rounded-2xl shadow-lg lg:flex-row">
        <Card
          variant="dark"
          className="flex flex-col justify-between gap-8 rounded-none lg:w-5/12"
        >
          <div>
            <span className="flex size-10 items-center justify-center rounded-lg bg-white/10 text-gold-400">
              <Sparkles className="size-5" aria-hidden="true" />
            </span>
            <h1 className="mt-5 font-heading text-xl font-bold text-white">
              Welcome to TechvUnex
            </h1>
            <p className="mt-2 text-sm text-white/70">
              One portal for customers, field officers and administrators — each with a
              tailored view of their work.
            </p>
          </div>

          <div className="flex flex-col gap-4">
            {roleTabs.map((item) => {
              const Icon = item.icon
              const active = role === item.value
              return (
                <div
                  key={item.value}
                  className={`flex items-start gap-3 rounded-lg border px-3 py-2.5 transition-colors ${
                    active ? 'border-gold-400/60 bg-white/10' : 'border-white/10'
                  }`}
                >
                  <Icon className="mt-0.5 size-4 shrink-0 text-gold-400" aria-hidden="true" />
                  <div>
                    <p className="text-sm font-medium text-white">{item.label}</p>
                    <p className="mt-0.5 text-xs text-white/60">
                      {roleDescriptions[item.value]}
                    </p>
                  </div>
                </div>
              )
            })}
          </div>

          <p className="flex items-start gap-2 text-xs text-white/50">
            <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
            {DEMO_DISCLAIMER}
          </p>
        </Card>

        <Card className="rounded-none lg:w-7/12">
          <h2 className="font-heading text-lg font-semibold text-charcoal-900">Sign In</h2>
          <p className="mt-1 text-sm text-charcoal-500">
            Select your role and sign in with demo credentials.
          </p>

          <div className="mt-5">
            <Tabs items={roleTabs} value={role} onChange={(next) => setRole(next)} />
          </div>

          <form className="mt-6 flex flex-col gap-4" onSubmit={handleSubmit} noValidate>
            {role === 'admin' && (
              <div className="flex flex-col gap-1.5">
                <label htmlFor="login-admin-role" className="text-sm font-medium text-charcoal-700">
                  Sign in as
                </label>
                <select
                  id="login-admin-role"
                  value={adminRole}
                  onChange={(e) => setAdminRole(e.target.value as AdminRole)}
                  className="rounded-lg border border-charcoal-200 px-3 py-2 text-sm text-charcoal-900"
                >
                  {adminRoleOptions.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
                <p className="text-xs text-charcoal-400">
                  Demo only — each role demonstrates a different permission set and navigation.
                </p>
              </div>
            )}
            <Input
              id="login-mobile"
              label="Mobile Number"
              required
              inputMode="numeric"
              maxLength={10}
              placeholder="9876543210"
              value={mobile}
              onChange={(event) => setMobile(event.target.value.replace(/\D/g, ''))}
              error={errors.mobile}
            />
            <Input
              id="login-password"
              label="Password"
              type="password"
              required
              placeholder="Enter any demo password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              error={errors.password}
              hint="Demo only — any mobile number pattern + 4+ character password will work."
            />

            {errors.form && (
              <p className="rounded-lg bg-danger-bg px-3 py-2 text-sm text-danger" role="alert">
                {errors.form}
              </p>
            )}

            <Button type="submit" loading={isSubmitting} className="mt-1 w-full">
              {isSubmitting
                ? 'Signing in…'
                : `Continue as ${roleTabs.find((item) => item.value === role)?.label}`}
            </Button>
          </form>
        </Card>
      </div>
    </Reveal>
  )
}
