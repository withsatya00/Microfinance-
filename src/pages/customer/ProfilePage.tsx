import { useState, type FormEvent } from 'react'
import { Card } from '../../components/ui/Card'
import { Input, Textarea } from '../../components/ui/FormField'
import { Button } from '../../components/ui/Button'
import { Badge } from '../../components/ui/Badge'
import { Reveal } from '../../components/ui/Reveal'
import { PortalPageHeader } from '../../components/layout/PortalPageHeader'
import { statusToVariant, formatStatusLabel } from '../../utils/statusBadge'
import { useToast } from '../../context/ToastContext'
import { customerProfile } from '../../data/customerMockData'
import { CommunicationPreferencesCard } from '../../components/portal/CommunicationPreferencesCard'

const mobilePattern = /^[6-9]\d{9}$/
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function ProfilePage() {
  const [name, setName] = useState(customerProfile.name)
  const [email, setEmail] = useState(customerProfile.email)
  const [mobile, setMobile] = useState(customerProfile.mobile)
  const [address, setAddress] = useState(
    `${customerProfile.address.line1}, ${customerProfile.address.city}, ${customerProfile.address.state} - ${customerProfile.address.pincode}`,
  )
  const [errors, setErrors] = useState<{
    name?: string
    email?: string
    mobile?: string
  }>({})
  const { showToast } = useToast()

  const handleSave = (event: FormEvent) => {
    event.preventDefault()
    const nextErrors: typeof errors = {}
    if (!name.trim()) nextErrors.name = 'Full name is required.'
    if (!emailPattern.test(email.trim()))
      nextErrors.email = 'Enter a valid email address.'
    if (!mobilePattern.test(mobile.trim()))
      nextErrors.mobile = 'Enter a valid mobile number.'
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    showToast(
      'Profile updated (demo). Changes are not saved to a real backend.',
      'success',
    )
  }

  return (
    <div className="flex flex-col gap-6">
      <PortalPageHeader
        title="Profile"
        description="Manage your personal information and communication preferences."
      />

      <Reveal>
        <Card
          variant="dark"
          className="flex flex-wrap items-center justify-between gap-3"
        >
          <div className="flex items-center gap-3">
            <span className="flex size-12 items-center justify-center rounded-full bg-white/10 text-lg font-semibold text-gold-400">
              {customerProfile.name.charAt(0)}
            </span>
            <div>
              <p className="font-heading text-base font-semibold text-white">
                {customerProfile.name}
              </p>
              <p className="text-xs text-white/60">Customer ID: {customerProfile.id}</p>
            </div>
          </div>
          <Badge variant={statusToVariant(customerProfile.kycStatus)}>
            KYC {formatStatusLabel(customerProfile.kycStatus)}
          </Badge>
        </Card>
      </Reveal>

      <form onSubmit={handleSave} noValidate className="flex flex-col gap-6">
        <Reveal delayMs={40}>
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
              <Input
                id="profile-dob"
                label="Date of Birth"
                value={customerProfile.dob}
                disabled
              />
              <Input
                id="profile-pan"
                label="PAN"
                value={customerProfile.panMasked}
                disabled
              />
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
        </Reveal>

        <Reveal delayMs={60}>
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
        </Reveal>

        <Reveal delayMs={80}>
          <CommunicationPreferencesCard rolePrefix="customer" />
        </Reveal>

        <Button type="submit" className="self-start">
          Save Changes
        </Button>
      </form>
    </div>
  )
}
