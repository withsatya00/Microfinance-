import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { CheckCircle2, FileText, Info, LogIn, LogOut, MapPin } from 'lucide-react'
import { Card } from '../../components/ui/Card'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { ButtonLink } from '../../components/ui/ButtonLink'
import { Input, Select, Textarea } from '../../components/ui/FormField'
import { Reveal } from '../../components/ui/Reveal'
import { LoadingState } from '../../components/ui/StateViews'
import { ApiErrorState } from '../../components/ui/ApiErrorState'
import { useAsync } from '../../hooks/useAsync'
import { officerApi } from '../../lib/officerApi'
import { ApiClientError } from '../../lib/apiTypes'
import { useToast } from '../../context/ToastContext'
import { statusToVariant, formatStatusLabel } from '../../utils/statusBadge'
import { formatDate } from '../../utils/format'

function getGpsCoordinates(): Promise<{ lat: number; lng: number } | null> {
  return new Promise((resolve) => {
    if (!('geolocation' in navigator)) {
      resolve(null)
      return
    }
    navigator.geolocation.getCurrentPosition(
      (position) =>
        resolve({ lat: position.coords.latitude, lng: position.coords.longitude }),
      () => resolve(null),
      { timeout: 4000 },
    )
  })
}

const statusOptions = ['scheduled', 'completed', 'missed', 'rescheduled']

export function VisitDetailPage() {
  const { id } = useParams<{ id: string }>()
  const {
    data: visit,
    loading,
    error,
    retry,
  } = useAsync(() => officerApi.listVisits(), [id])
  const { showToast } = useToast()

  const current = visit?.find((v) => v.id === id)

  const [status, setStatus] = useState('')
  const [notes, setNotes] = useState('')
  const [nextFollowUpDate, setNextFollowUpDate] = useState('')
  const [isSaving, setIsSaving] = useState(false)
  const [isCheckingIn, setIsCheckingIn] = useState(false)
  const [isCheckingOut, setIsCheckingOut] = useState(false)
  const [gpsConsentGiven, setGpsConsentGiven] = useState(false)

  const [surveyType, setSurveyType] = useState('')
  const [estimatedIncome, setEstimatedIncome] = useState('')
  const [dwellingOrBusinessType, setDwellingOrBusinessType] = useState('')
  const [verificationReport, setVerificationReport] = useState('')
  const [isSavingSurvey, setIsSavingSurvey] = useState(false)

  const [docType, setDocType] = useState('')
  const [docFileName, setDocFileName] = useState('')
  const [isAddingDoc, setIsAddingDoc] = useState(false)

  // Hydrate editable fields from the fetched visit once (see LeadDetailPage
  // for why this uses render-time state comparison instead of an effect).
  const [syncedVisitId, setSyncedVisitId] = useState<string | null>(null)
  if (current && syncedVisitId !== current.id) {
    setSyncedVisitId(current.id)
    setStatus(current.status)
    setNotes(current.notes ?? '')
    setNextFollowUpDate(
      current.nextFollowUpDate ? current.nextFollowUpDate.slice(0, 10) : '',
    )
    setSurveyType(current.surveyType ?? '')
    setEstimatedIncome(current.estimatedIncome ? String(current.estimatedIncome) : '')
    setDwellingOrBusinessType(current.dwellingOrBusinessType ?? '')
    setVerificationReport(current.verificationReport ?? '')
  }

  if (loading) return <LoadingState label="Loading visit..." />
  if (error) return <ApiErrorState error={error} onRetry={retry} />
  if (!current) return null

  const handleCheckIn = async () => {
    setIsCheckingIn(true)
    try {
      const coords = gpsConsentGiven ? await getGpsCoordinates() : null
      await officerApi.checkInVisit(current.id, {
        gpsConsentGiven,
        gpsLat: coords?.lat,
        gpsLng: coords?.lng,
      })
      retry()
      showToast(
        gpsConsentGiven
          ? 'Checked in. GPS location captured with consent (demo).'
          : 'Checked in. No GPS location was captured (no consent given).',
        'success',
      )
    } catch (apiError) {
      showToast(
        apiError instanceof ApiClientError ? apiError.message : 'Check-in failed.',
        'error',
      )
    } finally {
      setIsCheckingIn(false)
    }
  }

  const handleSaveSurvey = async () => {
    if (!surveyType) {
      showToast('Select a survey type before saving.', 'error')
      return
    }
    setIsSavingSurvey(true)
    try {
      await officerApi.submitVisitSurvey(current.id, {
        surveyType: surveyType as 'household' | 'business',
        estimatedIncome: estimatedIncome ? Number(estimatedIncome) : undefined,
        dwellingOrBusinessType: dwellingOrBusinessType || undefined,
        verificationReport: verificationReport || undefined,
      })
      retry()
      showToast('Survey and verification report saved.', 'success')
    } catch (apiError) {
      showToast(
        apiError instanceof ApiClientError ? apiError.message : 'Could not save survey.',
        'error',
      )
    } finally {
      setIsSavingSurvey(false)
    }
  }

  const handleAddDocument = async () => {
    if (!docType.trim()) {
      showToast('Enter a document type before adding.', 'error')
      return
    }
    setIsAddingDoc(true)
    try {
      await officerApi.addVisitDocument(current.id, {
        type: docType.trim(),
        fileName: docFileName || undefined,
      })
      setDocType('')
      setDocFileName('')
      retry()
      showToast('Supporting document recorded (demo — metadata only).', 'success')
    } catch (apiError) {
      showToast(
        apiError instanceof ApiClientError ? apiError.message : 'Could not add document.',
        'error',
      )
    } finally {
      setIsAddingDoc(false)
    }
  }

  const handleCheckOut = async () => {
    setIsCheckingOut(true)
    try {
      await officerApi.checkOutVisit(current.id)
      retry()
      showToast('Checked out successfully.', 'success')
    } catch (apiError) {
      showToast(
        apiError instanceof ApiClientError ? apiError.message : 'Check-out failed.',
        'error',
      )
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
      showToast(
        apiError instanceof ApiClientError ? apiError.message : 'Could not update visit.',
        'error',
      )
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <Reveal>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <ButtonLink
              to="/officer/visits"
              variant="ghost"
              size="sm"
              className="mb-1 -ml-2"
            >
              ← Back to Visits
            </ButtonLink>
            <h2 className="font-heading text-xl font-bold text-charcoal-900">
              {current.customer?.user.name ?? 'Customer'}
            </h2>
            <p className="mt-1 text-xs text-charcoal-500">
              {current.purpose} • {formatDate(current.scheduledDate)}
            </p>
          </div>
          <Badge variant={statusToVariant(current.status)}>
            {formatStatusLabel(current.status)}
          </Badge>
        </div>
      </Reveal>

      <Reveal delayMs={60}>
        <Card>
          <h3 className="flex items-center gap-2 font-heading text-base font-semibold text-charcoal-900">
            <MapPin className="size-4 text-primary-700" aria-hidden="true" />
            Check-in / Check-out
          </h3>
          <div className="mt-4 flex items-start gap-3">
            <div className="flex flex-col items-center">
              <span
                className={`flex size-6 items-center justify-center rounded-full text-xs font-semibold ${
                  current.checkInAt
                    ? 'bg-success-bg text-success'
                    : 'bg-charcoal-100 text-charcoal-500'
                }`}
              >
                <LogIn className="size-3.5" aria-hidden="true" />
              </span>
              <span
                className={`mt-1 h-10 w-px ${current.checkOutAt ? 'bg-success/40' : 'bg-charcoal-100'}`}
              />
              <span
                className={`flex size-6 items-center justify-center rounded-full text-xs font-semibold ${
                  current.checkOutAt
                    ? 'bg-success-bg text-success'
                    : 'bg-charcoal-100 text-charcoal-500'
                }`}
              >
                <LogOut className="size-3.5" aria-hidden="true" />
              </span>
            </div>
            <div className="flex flex-1 flex-col gap-6">
              <div>
                <p className="text-xs text-charcoal-500">Check-in Time</p>
                <p className="font-medium text-charcoal-900">
                  {current.checkInAt ? formatDate(current.checkInAt) : 'Not checked in'}
                </p>
              </div>
              <div>
                <p className="text-xs text-charcoal-500">Check-out Time</p>
                <p className="font-medium text-charcoal-900">
                  {current.checkOutAt
                    ? formatDate(current.checkOutAt)
                    : 'Not checked out'}
                </p>
              </div>
            </div>
          </div>

          <div className="mt-4 flex items-center gap-2 text-xs text-charcoal-500">
            {current.gpsVerified ? (
              <CheckCircle2 className="size-4 text-success" aria-hidden="true" />
            ) : (
              <Info className="size-4" aria-hidden="true" />
            )}
            GPS verification is simulated in this demo — no real location data is
            collected.
          </div>

          {!current.checkInAt && (
            <label className="mt-4 flex items-start gap-2 text-xs text-charcoal-600">
              <input
                type="checkbox"
                className="mt-0.5"
                checked={gpsConsentGiven}
                onChange={(e) => setGpsConsentGiven(e.target.checked)}
              />
              Customer has given consent to capture GPS location at check-in (one-time
              only — never background tracking).
            </label>
          )}
          {current.gpsConsentGiven && current.gpsLat != null && (
            <p className="mt-2 text-xs text-charcoal-500">
              GPS captured with consent: {current.gpsLat.toFixed(4)},{' '}
              {current.gpsLng?.toFixed(4)}
            </p>
          )}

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
      </Reveal>

      <Reveal delayMs={80}>
        <Card>
          <h3 className="font-heading text-base font-semibold text-charcoal-900">
            Visit Details
          </h3>
          <div className="mt-4 flex flex-col gap-4">
            <Select
              id="visit-status"
              label="Status"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
            >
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
      </Reveal>

      <Reveal delayMs={100}>
        <Card>
          <h3 className="font-heading text-base font-semibold text-charcoal-900">
            Household / Business Survey & Verification Report
          </h3>
          <div className="mt-4 flex flex-col gap-4">
            <Select
              id="survey-type"
              label="Survey Type"
              value={surveyType}
              onChange={(e) => setSurveyType(e.target.value)}
            >
              <option value="">Select type</option>
              <option value="household">Household</option>
              <option value="business">Business</option>
            </Select>
            <Input
              id="estimated-income-month"
              label="Estimated Income (₹/month)"
              type="number"
              value={estimatedIncome}
              onChange={(e) => setEstimatedIncome(e.target.value)}
            />
            <Input
              id="dwelling-business-type"
              label="Dwelling / Business Type"
              value={dwellingOrBusinessType}
              onChange={(e) => setDwellingOrBusinessType(e.target.value)}
              placeholder="e.g. Owned pucca house, rented shop..."
            />
            <Textarea
              id="verification-report"
              label="Verification Report"
              value={verificationReport}
              onChange={(e) => setVerificationReport(e.target.value)}
              placeholder="Summary of what was verified in person..."
            />
            <Button
              onClick={handleSaveSurvey}
              loading={isSavingSurvey}
              className="self-start"
            >
              {isSavingSurvey ? 'Saving…' : 'Save Survey & Report'}
            </Button>
          </div>
        </Card>
      </Reveal>

      <Reveal delayMs={120}>
        <Card>
          <h3 className="flex items-center gap-2 font-heading text-base font-semibold text-charcoal-900">
            <FileText className="size-4 text-primary-700" aria-hidden="true" />
            Supporting Documents
          </h3>
          {current.documents && current.documents.length > 0 ? (
            <ul className="mt-3 flex flex-col gap-2">
              {current.documents.map((doc) => (
                <li
                  key={doc.id}
                  className="rounded-lg border border-charcoal-100 px-3 py-2 text-sm text-charcoal-700"
                >
                  {doc.type} {doc.fileName ? `— ${doc.fileName}` : ''}
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 text-sm text-charcoal-500">
              No supporting documents recorded yet.
            </p>
          )}
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Input
              id="document-type"
              label="Document Type"
              value={docType}
              onChange={(e) => setDocType(e.target.value)}
              placeholder="e.g. Shop Photograph"
            />
            <Input
              id="file-name-optional"
              label="File Name (optional)"
              value={docFileName}
              onChange={(e) => setDocFileName(e.target.value)}
              placeholder="e.g. shop.jpg"
            />
          </div>
          <Button
            variant="outline"
            onClick={handleAddDocument}
            loading={isAddingDoc}
            className="mt-3 self-start"
          >
            {isAddingDoc ? 'Adding…' : 'Add Document'}
          </Button>
          <p className="mt-3 text-xs text-charcoal-500">
            Demo only — this records metadata (type and file name), not a real uploaded
            file.
          </p>
        </Card>
      </Reveal>
    </div>
  )
}
