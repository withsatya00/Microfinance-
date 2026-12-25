import { useState, type FormEvent } from 'react'
import { Card } from '../../components/ui/Card'
import { Input, Textarea } from '../../components/ui/FormField'
import { Button } from '../../components/ui/Button'
import { Badge } from '../../components/ui/Badge'
import { statusToVariant, formatStatusLabel } from '../../utils/statusBadge'
import { useToast } from '../../context/ToastContext'
import { customerProfile } from '../../data/customerMockData'

const mobilePattern = /^[6-9]\d{9}$/
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function ProfilePage() {
  const [name, setName] = useState(customerProfile.name)
  const [email, setEmail] = useState(customerProfile.email)
  const [mobile, setMobile] = useState(customerProfile.mobile)
  const [address, setAddress] = useState(
    `${customerProfile.address.line1}, ${customerProfile.address.city}, ${customerProfile.address.state} - ${customerProfile.address.pincode}`,
  )
  const [prefs, setPrefs] = useState(customerProfile.communicationPreferences)
  const [errors, setErrors] = useState<{ name?: string; email?: string; mobile?: string }>({})
  const { showToast } = useToast()

  const handleSave = (event: FormEvent) => {
    event.preventDefault()
    const nextErrors: typeof errors = {}
    if (!name.trim()) nextErrors.name = 'Full name is required.'
    if (!emailPattern.test(email.trim())) nextErrors.email = 'Enter a valid email address.'
    if (!mobilePattern.test(mobile.trim())) nextErrors.mobile = 'Enter a valid mobile number.'
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    showToast('Profile updated (demo). Changes are not saved to a real backend.', 'success')
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h2 className="font-heading text-xl font-bold text-charcoal-900">Profile</h2>
        <p className="text-sm text-charcoal-500">
          Manage your personal information and communication preferences.
        </p>
      </div>

      <Card className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="flex size-12 items-center justify-center rounded-full bg-primary-100 text-lg font-semibold text-primary-700">
            {customerProfile.name.charAt(0)}
          </span>
          <div>
            <p className="font-heading text-base font-semibold text-charcoal-900">
              {customerProfile.name}
            </p>
            <p className="text-xs text-charcoal-500">Customer ID: {customerProfile.id}</p>
          </div>
        </div>
        <Badge variant={statusToVariant(customerProfile.kycStatus)}>
          KYC {formatStatusLabel(customerProfile.kycStatus)}
        </Badge>
      </Card>

      <form onSubmit={handleSave} noValidate className="flex flex-col gap-6">
        <Card>
          <h3 className="font-heading text-base font-semibold text-charcoal-900">
            Personal Information
          </h3>
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              id="profile-name"
              label="Full Name"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              error={errors.name}
            />
            <Input id="profile-dob" label="Date of Birth" value={customerProfile.dob} disabled />
            <Input id="profile-pan" label="PAN" value={customerProfile.panMasked} disabled />
            <Input
              id="profile-aadhaar"
              label="Aadhaar"
              value={customerProfile.aadhaarMasked}
              disabled
            />
          </div>
          <p className="mt-2 text-xs text-charcoal-300">
            PAN and Aadhaar are masked demo values and cannot be edited here.
          </p>
        </Card>

        <Card>
          <h3 className="font-heading text-base font-semibold text-charcoal-900">
            Contact Information
          </h3>
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              id="profile-email"
              label="Email Address"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              error={errors.email}
            />
            <Input
              id="profile-mobile"
              label="Mobile Number"
              required
              inputMode="numeric"
              maxLength={10}
              value={mobile}
              onChange={(e) => setMobile(e.target.value.replace(/\D/g, ''))}
              error={errors.mobile}
            />
          </div>
          <div className="mt-4">
            <Textarea
              id="profile-address"
              label="Address"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
            />
          </div>
        </Card>

        <Card>
          <h3 className="font-heading text-base font-semibold text-charcoal-900">
            Communication Preferences
          </h3>
          <div className="mt-4 flex flex-col gap-3">
            {(['sms', 'email', 'whatsapp'] as const).map((channel) => (
              <label key={channel} className="flex items-center gap-2 text-sm text-charcoal-700">
                <input
                  type="checkbox"
                  checked={prefs[channel]}
                  onChange={(e) => setPrefs((p) => ({ ...p, [channel]: e.target.checked }))}
                />
                Receive updates via {channel.toUpperCase()}
              </label>
            ))}
          </div>
        </Card>

        <Button type="submit" className="self-start">
          Save Changes
        </Button>
      </form>
    </div>
  )
}
