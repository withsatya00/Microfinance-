import { useState, type FormEvent } from 'react'
import { Briefcase, ShieldCheck, User } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { Card } from '../../components/ui/Card'
import { Tabs } from '../../components/ui/Tabs'
import { Input } from '../../components/ui/FormField'
import { Button } from '../../components/ui/Button'
import { useAuth, type UserRole } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import { DEMO_DISCLAIMER } from '../../utils/constants'
import { ApiClientError } from '../../lib/apiTypes'

const roleTabs = [
  { value: 'customer' as UserRole, label: 'Customer', icon: User },
  { value: 'officer' as UserRole, label: 'Field Officer', icon: Briefcase },
  { value: 'admin' as UserRole, label: 'Admin', icon: ShieldCheck },
]

const roleRedirects: Record<UserRole, string> = {
  customer: '/customer/dashboard',
  officer: '/officer/dashboard',
  admin: '/admin/dashboard',
}

const mobilePattern = /^[6-9]\d{9}$/

export function LoginPage() {
  const [role, setRole] = useState<UserRole>('customer')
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
      await login(role)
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
    <Card className="w-full max-w-md">
      <h1 className="font-heading text-xl font-bold text-charcoal-900">
        Sign in to TechvUnex
      </h1>
      <p className="mt-1 text-sm text-charcoal-500">
        Select your role and sign in with demo credentials.
      </p>

      <div className="mt-5">
        <Tabs items={roleTabs} value={role} onChange={(next) => setRole(next)} />
      </div>

      <form className="mt-6 flex flex-col gap-4" onSubmit={handleSubmit} noValidate>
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

      <p className="mt-5 rounded-lg bg-ivory-100 p-3 text-xs leading-relaxed text-charcoal-500">
        <strong className="text-charcoal-700">Demo authentication:</strong>{' '}
        {DEMO_DISCLAIMER}
      </p>
    </Card>
  )
}
