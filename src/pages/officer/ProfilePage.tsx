import { useState, type FormEvent } from 'react'
import { Card } from '../../components/ui/Card'
import { Input } from '../../components/ui/FormField'
import { Button } from '../../components/ui/Button'
import { Reveal } from '../../components/ui/Reveal'
import { LoadingState } from '../../components/ui/StateViews'
import { ApiErrorState } from '../../components/ui/ApiErrorState'
import { PortalPageHeader } from '../../components/layout/PortalPageHeader'
import { useAsync } from '../../hooks/useAsync'
import { officerApi } from '../../lib/officerApi'
import { useToast } from '../../context/ToastContext'
import { CommunicationPreferencesCard } from '../../components/portal/CommunicationPreferencesCard'

export function ProfilePage() {
  const { data: profile, loading, error, retry } = useAsync(() => officerApi.getProfile(), [])
  const [mobile, setMobile] = useState('')
  const [assignedArea, setAssignedArea] = useState('')
  const { showToast } = useToast()

  // Hydrate editable fields from the fetched profile once (render-time state
  // comparison — see LeadDetailPage for why this avoids using an effect).
  const [syncedProfileId, setSyncedProfileId] = useState<string | null>(null)
  if (profile && syncedProfileId !== profile.id) {
    setSyncedProfileId(profile.id)
    setMobile(profile.mobile)
    setAssignedArea(profile.assignedArea)
  }

  if (loading) return <LoadingState label="Loading profile..." />
  if (error) return <ApiErrorState error={error} onRetry={retry} />
  if (!profile) return null

  const handleSave = (event: FormEvent) => {
    event.preventDefault()
    showToast('Profile updated (demo). Changes are not saved to a real backend.', 'success')
  }

  return (
    <div className="flex flex-col gap-6">
      <PortalPageHeader title="Profile" description="Your personal and branch information." />

      <Reveal>
        <Card variant="dark" className="flex flex-wrap items-center gap-3">
          <span className="flex size-12 items-center justify-center rounded-full bg-white/10 text-lg font-semibold text-gold-400">
            {profile.name.charAt(0)}
          </span>
          <div>
            <p className="font-heading text-base font-semibold text-white">{profile.name}</p>
            <p className="text-xs text-white/60">Employee Code: {profile.employeeCode}</p>
          </div>
        </Card>
      </Reveal>

      <form onSubmit={handleSave} className="flex flex-col gap-6">
        <Reveal delayMs={40}>
          <Card>
            <h3 className="font-heading text-base font-semibold text-charcoal-900">
              Personal Information
            </h3>
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Input id="officer-name" label="Full Name" value={profile.name} disabled />
              <Input id="officer-email" label="Email" value={profile.email} disabled />
            </div>
          </Card>
        </Reveal>

        <Reveal delayMs={60}>
          <Card>
            <h3 className="font-heading text-base font-semibold text-charcoal-900">
              Branch & Area
            </h3>
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Input id="officer-branch" label="Branch" value={profile.branchName} disabled />
              <Input
                id="officer-area"
                label="Assigned Area"
                value={assignedArea}
                onChange={(e) => setAssignedArea(e.target.value)}
              />
            </div>
          </Card>
        </Reveal>

        <Reveal delayMs={80}>
          <Card>
            <h3 className="font-heading text-base font-semibold text-charcoal-900">
              Contact Information
            </h3>
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Input
                id="officer-mobile"
                label="Mobile Number"
                inputMode="numeric"
                maxLength={10}
                value={mobile}
                onChange={(e) => setMobile(e.target.value.replace(/\D/g, ''))}
              />
            </div>
          </Card>
        </Reveal>

        <Button type="submit" className="self-start">
          Save Changes
        </Button>
        <p className="text-xs text-charcoal-300">
          Profile updates here are demo-only and stored locally in this session; no backend
          update endpoint exists yet for officer profiles.
        </p>
      </form>

      <Reveal delayMs={80}>
        <CommunicationPreferencesCard rolePrefix="officer" />
      </Reveal>
    </div>
  )
}
