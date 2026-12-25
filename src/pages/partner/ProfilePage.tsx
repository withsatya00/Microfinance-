import { useState, type FormEvent } from 'react'
import { Card } from '../../components/ui/Card'
import { Badge } from '../../components/ui/Badge'
import { Input } from '../../components/ui/FormField'
import { Button } from '../../components/ui/Button'
import { Reveal } from '../../components/ui/Reveal'
import { LoadingState } from '../../components/ui/StateViews'
import { ApiErrorState } from '../../components/ui/ApiErrorState'
import { PortalPageHeader } from '../../components/layout/PortalPageHeader'
import { useAsync } from '../../hooks/useAsync'
import { dsaApi } from '../../lib/dsaApi'
import { useToast } from '../../context/ToastContext'
import { statusToVariant, formatStatusLabel } from '../../utils/statusBadge'
import { ApiClientError } from '../../lib/apiTypes'
import { CommunicationPreferencesCard } from '../../components/portal/CommunicationPreferencesCard'

export function ProfilePage() {
  const { data: profile, loading, error, retry } = useAsync(() => dsaApi.getProfile(), [])
  const [city, setCity] = useState('')
  const [state, setState] = useState('')
  const [addressLine, setAddressLine] = useState('')
  const [firmName, setFirmName] = useState('')
  const [isSaving, setIsSaving] = useState(false)
  const { showToast } = useToast()

  const [syncedProfileId, setSyncedProfileId] = useState<string | null>(null)
  if (profile && syncedProfileId !== profile.id) {
    setSyncedProfileId(profile.id)
    setCity(profile.city)
    setState(profile.state)
    setAddressLine(profile.addressLine)
    setFirmName(profile.firmName ?? '')
  }

  if (loading) return <LoadingState label="Loading profile..." />
  if (error) return <ApiErrorState error={error} onRetry={retry} />
  if (!profile) return null

  const handleSave = async (event: FormEvent) => {
    event.preventDefault()
    setIsSaving(true)
    try {
      await dsaApi.updateProfile({
        city,
        state,
        addressLine,
        firmName: firmName || undefined,
      })
      retry()
      showToast('Profile updated successfully.', 'success')
    } catch (err) {
      showToast(
        err instanceof ApiClientError ? err.message : 'Could not update profile.',
        'error',
      )
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <PortalPageHeader
        title="Profile"
        description="Your partner account and KYC information."
      />

      <Reveal>
        <Card
          variant="dark"
          className="flex flex-wrap items-center justify-between gap-3"
        >
          <div className="flex items-center gap-3">
            <span className="flex size-12 items-center justify-center rounded-full bg-white/10 text-lg font-semibold text-gold-400">
              {profile.name.charAt(0)}
            </span>
            <div>
              <p className="font-heading text-base font-semibold text-white">
                {profile.name}
              </p>
              <p className="text-xs text-white/60">
                Referral Code: {profile.referralCode}
              </p>
            </div>
          </div>
          <Badge variant={statusToVariant(profile.status)}>
            {formatStatusLabel(profile.status)}
          </Badge>
        </Card>
      </Reveal>

      <form onSubmit={handleSave} className="flex flex-col gap-6">
        <Reveal delayMs={40}>
          <Card>
            <h3 className="font-heading text-base font-semibold text-charcoal-900">
              Personal Information
            </h3>
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Input id="full-name" label="Full Name" value={profile.name} disabled />
              <Input id="email" label="Email" value={profile.email} disabled />
              <Input
                id="mobile-number"
                label="Mobile Number"
                value={profile.mobile}
                disabled
              />
              <Input
                id="firm-name"
                label="Firm Name"
                value={firmName}
                onChange={(e) => setFirmName(e.target.value)}
              />
            </div>
          </Card>
        </Reveal>

        <Reveal delayMs={60}>
          <Card>
            <h3 className="font-heading text-base font-semibold text-charcoal-900">
              KYC (masked, demo only)
            </h3>
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Input id="pan" label="PAN" value={profile.panMasked} disabled />
              <Input
                id="aadhaar"
                label="Aadhaar"
                value={profile.aadhaarMasked}
                disabled
              />
            </div>
          </Card>
        </Reveal>

        <Reveal delayMs={80}>
          <Card>
            <h3 className="font-heading text-base font-semibold text-charcoal-900">
              Address
            </h3>
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Input
                id="address"
                label="Address"
                value={addressLine}
                onChange={(e) => setAddressLine(e.target.value)}
                className="sm:col-span-2"
              />
              <Input
                id="city"
                label="City"
                value={city}
                onChange={(e) => setCity(e.target.value)}
              />
              <Input
                id="state"
                label="State"
                value={state}
                onChange={(e) => setState(e.target.value)}
              />
            </div>
          </Card>
        </Reveal>

        <Button type="submit" className="self-start" loading={isSaving}>
          {isSaving ? 'Saving…' : 'Save Changes'}
        </Button>
      </form>

      <Reveal delayMs={80}>
        <CommunicationPreferencesCard rolePrefix="dsa" />
      </Reveal>
    </div>
  )
}
