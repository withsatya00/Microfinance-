import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { CheckCircle2, Info, LogIn, LogOut, MapPin } from 'lucide-react'
import { Card } from '../../components/ui/Card'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { ButtonLink } from '../../components/ui/ButtonLink'
import { Input, Select, Textarea } from '../../components/ui/FormField'
import { LoadingState } from '../../components/ui/StateViews'
import { ApiErrorState } from '../../components/ui/ApiErrorState'
import { useAsync } from '../../hooks/useAsync'
import { officerApi } from '../../lib/officerApi'
import { ApiClientError } from '../../lib/apiTypes'
import { useToast } from '../../context/ToastContext'
import { statusToVariant, formatStatusLabel } from '../../utils/statusBadge'
import { formatDate } from '../../utils/format'

const statusOptions = ['scheduled', 'completed', 'missed', 'rescheduled']

export function VisitDetailPage() {
  const { id } = useParams<{ id: string }>()
  const { data: visit, loading, error, retry } = useAsync(() => officerApi.listVisits(), [id])
  const { showToast } = useToast()

  const current = visit?.find((v) => v.id === id)

  const [status, setStatus] = useState('')
  const [notes, setNotes] = useState('')
  const [nextFollowUpDate, setNextFollowUpDate] = useState('')
  const [isSaving, setIsSaving] = useState(false)
  const [isCheckingIn, setIsCheckingIn] = useState(false)
  const [isCheckingOut, setIsCheckingOut] = useState(false)

  // Hydrate editable fields from the fetched visit once (see LeadDetailPage
  // for why this uses render-time state comparison instead of an effect).
  const [syncedVisitId, setSyncedVisitId] = useState<string | null>(null)
  if (current && syncedVisitId !== current.id) {
    setSyncedVisitId(current.id)
    setStatus(current.status)
    setNotes(current.notes ?? '')
    setNextFollowUpDate(current.nextFollowUpDate ? current.nextFollowUpDate.slice(0, 10) : '')
  }

  if (loading) return <LoadingState label="Loading visit..." />
  if (error) return <ApiErrorState error={error} onRetry={retry} />
  if (!current) return null

  const handleCheckIn = async () => {
    setIsCheckingIn(true)
    try {
      await officerApi.checkInVisit(current.id)
      retry()
      showToast('Checked in. GPS verification is simulated in this demo.', 'success')
    } catch (apiError) {
      showToast(apiError instanceof ApiClientError ? apiError.message : 'Check-in failed.', 'error')
    } finally {
      setIsCheckingIn(false)
    }
  }

  const handleCheckOut = async () => {
    setIsCheckingOut(true)
    try {
      await officerApi.checkOutVisit(current.id)
      retry()
      showToast('Checked out successfully.', 'success')
    } catch (apiError) {
      showToast(apiError instanceof ApiClientError ? apiError.message : 'Check-out failed.', 'error')
    } finally {
      setIsCheckingOut(false)
    }
  }

  const handleSave = async () => {
    setIsSaving(true)
    try {
      await officerApi.updateVisit(current.id, {
        status,
        notes,
        nextFollowUpDate: nextFollowUpDate || null,
      })
      retry()
      showToast('Visit updated successfully.', 'success')
    } catch (apiError) {
      showToast(apiError instanceof ApiClientError ? apiError.message : 'Could not update visit.', 'error')
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-heading text-xl font-bold text-charcoal-900">
            {current.customer?.user.name ?? 'Customer'}
          </h2>
          <p className="mt-1 text-xs text-charcoal-500">
            {current.purpose} • {formatDate(current.scheduledDate)}
          </p>
        </div>
        <Badge variant={statusToVariant(current.status)}>{formatStatusLabel(current.status)}</Badge>
      </div>

      <Card>
        <h3 className="flex items-center gap-2 font-heading text-base font-semibold text-charcoal-900">
          <MapPin className="size-4 text-primary-700" aria-hidden="true" />
          Check-in / Check-out
        </h3>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="rounded-lg bg-ivory-100 p-3 text-sm">
            <p className="text-xs text-charcoal-500">Check-in Time</p>
            <p className="font-medium text-charcoal-900">
              {current.checkInAt ? formatDate(current.checkInAt) : 'Not checked in'}
            </p>
          </div>
          <div className="rounded-lg bg-ivory-100 p-3 text-sm">
            <p className="text-xs text-charcoal-500">Check-out Time</p>
            <p className="font-medium text-charcoal-900">
              {current.checkOutAt ? formatDate(current.checkOutAt) : 'Not checked out'}
            </p>
          </div>
        </div>

        <div className="mt-4 flex items-center gap-2 text-xs text-charcoal-500">
          {current.gpsVerified ? (
            <CheckCircle2 className="size-4 text-success" aria-hidden="true" />
          ) : (
            <Info className="size-4" aria-hidden="true" />
          )}
          GPS verification is simulated in this demo — no real location data is collected.
        </div>

        <div className="mt-5 flex flex-wrap gap-3">
          <Button
            onClick={handleCheckIn}
            loading={isCheckingIn}
            disabled={Boolean(current.checkInAt)}
            className="flex items-center gap-1.5"
          >
            <LogIn className="size-4" aria-hidden="true" />
            {current.checkInAt ? 'Checked In' : 'Check In'}
          </Button>
          <Button
            onClick={handleCheckOut}
            loading={isCheckingOut}
            disabled={!current.checkInAt || Boolean(current.checkOutAt)}
            variant="outline"
            className="flex items-center gap-1.5"
          >
            <LogOut className="size-4" aria-hidden="true" />
            {current.checkOutAt ? 'Checked Out' : 'Check Out'}
          </Button>
        </div>
      </Card>

      <Card>
        <h3 className="font-heading text-base font-semibold text-charcoal-900">Visit Details</h3>
        <div className="mt-4 flex flex-col gap-4">
          <Select id="visit-status" label="Status" value={status} onChange={(e) => setStatus(e.target.value)}>
            {statusOptions.map((s) => (
              <option key={s} value={s}>
                {formatStatusLabel(s)}
              </option>
            ))}
          </Select>
          <Textarea
            id="visit-notes"
            label="Visit Notes"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
          <Input
            id="visit-followup"
            label="Next Follow-up Date"
            type="date"
            value={nextFollowUpDate}
            onChange={(e) => setNextFollowUpDate(e.target.value)}
          />
          <Button onClick={handleSave} loading={isSaving} className="self-start">
            {isSaving ? 'Saving…' : 'Save Changes'}
          </Button>
        </div>
      </Card>

      <ButtonLink to="/officer/visits" variant="outline" className="self-start">
        Back to Visits
      </ButtonLink>
    </div>
  )
}
