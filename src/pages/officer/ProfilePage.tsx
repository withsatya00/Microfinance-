import { useState, type FormEvent } from 'react'
import { Card } from '../../components/ui/Card'
import { Input } from '../../components/ui/FormField'
import { Button } from '../../components/ui/Button'
import { LoadingState } from '../../components/ui/StateViews'
import { ApiErrorState } from '../../components/ui/ApiErrorState'
import { useAsync } from '../../hooks/useAsync'
import { officerApi } from '../../lib/officerApi'
import { useToast } from '../../context/ToastContext'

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
      <div>
        <h2 className="font-heading text-xl font-bold text-charcoal-900">Profile</h2>
        <p className="text-sm text-charcoal-500">Your personal and branch information.</p>
      </div>

      <Card className="flex flex-wrap items-center gap-3">
        <span className="flex size-12 items-center justify-center rounded-full bg-primary-100 text-lg font-semibold text-primary-700">
          {profile.name.charAt(0)}
        </span>
        <div>
          <p className="font-heading text-base font-semibold text-charcoal-900">{profile.name}</p>
          <p className="text-xs text-charcoal-500">Employee Code: {profile.employeeCode}</p>
        </div>
      </Card>

      <form onSubmit={handleSave} className="flex flex-col gap-6">
        <Card>
          <h3 className="font-heading text-base font-semibold text-charcoal-900">
            Personal Information
          </h3>
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input id="officer-name" label="Full Name" value={profile.name} disabled />
            <Input id="officer-email" label="Email" value={profile.email} disabled />
          </div>
        </Card>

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

        <Button type="submit" className="self-start">
          Save Changes
        </Button>
        <p className="text-xs text-charcoal-300">
          Profile updates here are demo-only and stored locally in this session; no backend
          update endpoint exists yet for officer profiles.
        </p>
      </form>
    </div>
  )
}
