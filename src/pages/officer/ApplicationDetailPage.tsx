import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { CheckCircle2, FileText, ThumbsDown, ThumbsUp, Undo2 } from 'lucide-react'
import { Card } from '../../components/ui/Card'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { ButtonLink } from '../../components/ui/ButtonLink'
import { Textarea } from '../../components/ui/FormField'
import { Modal } from '../../components/ui/Modal'
import { LoadingState } from '../../components/ui/StateViews'
import { ApiErrorState } from '../../components/ui/ApiErrorState'
import { useAsync } from '../../hooks/useAsync'
import { officerApi } from '../../lib/officerApi'
import { ApiClientError } from '../../lib/apiTypes'
import { useToast } from '../../context/ToastContext'
import { statusToVariant, formatStatusLabel } from '../../utils/statusBadge'
import { formatCurrencyINR, formatDate } from '../../utils/format'

type Action = 'recommend' | 'reject' | 'return'

export function ApplicationDetailPage() {
  const { id } = useParams<{ id: string }>()
  const { data: application, loading, error, retry } = useAsync(
    () => officerApi.getApplication(id ?? ''),
    [id],
  )
  const { showToast } = useToast()

  const [noteText, setNoteText] = useState('')
  const [noteError, setNoteError] = useState('')
  const [isAddingNote, setIsAddingNote] = useState(false)

  const [pendingAction, setPendingAction] = useState<Action | null>(null)
  const [reason, setReason] = useState('')
  const [reasonError, setReasonError] = useState('')
  const [isSubmittingAction, setIsSubmittingAction] = useState(false)

  if (loading) return <LoadingState label="Loading application..." />
  if (error) return <ApiErrorState error={error} onRetry={retry} />
  if (!application) return null

  const handleAddNote = async () => {
    if (!noteText.trim()) {
      setNoteError('Please enter a note before submitting.')
      return
    }
    setIsAddingNote(true)
    setNoteError('')
    try {
      await officerApi.addApplicationNote(application.id, noteText.trim())
      setNoteText('')
      retry()
      showToast('Verification note added.', 'success')
    } catch (apiError) {
      setNoteError(apiError instanceof ApiClientError ? apiError.message : 'Could not add note.')
    } finally {
      setIsAddingNote(false)
    }
  }

  const openActionModal = (action: Action) => {
    setPendingAction(action)
    setReason('')
    setReasonError('')
  }

  const handleSubmitAction = async () => {
    if (!pendingAction) return
    if (pendingAction !== 'recommend' && !reason.trim()) {
      setReasonError('A reason is required when rejecting or returning an application.')
      return
    }
    setIsSubmittingAction(true)
    try {
      await officerApi.recommendApplication(application.id, pendingAction, reason.trim() || undefined)
      setPendingAction(null)
      retry()
      showToast(
        pendingAction === 'recommend'
          ? 'Application recommended for review.'
          : `Application ${pendingAction}ed.`,
        'success',
      )
    } catch (apiError) {
      setReasonError(apiError instanceof ApiClientError ? apiError.message : 'Action failed.')
    } finally {
      setIsSubmittingAction(false)
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs text-charcoal-500">{application.referenceCode}</p>
          <h2 className="mt-0.5 font-heading text-xl font-bold text-charcoal-900">
            {application.fullName}
          </h2>
          <p className="mt-1 text-xs text-charcoal-500">
            {application.product.name} • Stage: {formatStatusLabel(application.currentStage)}
          </p>
        </div>
        <Badge variant={statusToVariant(application.status)}>
          {formatStatusLabel(application.status)}
        </Badge>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <h3 className="font-heading text-base font-semibold text-charcoal-900">
            Application Details
          </h3>
          <dl className="mt-4 grid grid-cols-2 gap-4 text-sm sm:grid-cols-3">
            <div>
              <dt className="text-xs text-charcoal-500">Mobile</dt>
              <dd className="font-medium text-charcoal-900">{application.mobile}</dd>
            </div>
            <div>
              <dt className="text-xs text-charcoal-500">Requested Amount</dt>
              <dd className="font-medium text-charcoal-900">
                {formatCurrencyINR(application.requestedAmount)}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-charcoal-500">Tenure</dt>
              <dd className="font-medium text-charcoal-900">{application.tenureMonths} months</dd>
            </div>
            <div className="col-span-2 sm:col-span-3">
              <dt className="text-xs text-charcoal-500">Purpose</dt>
              <dd className="font-medium text-charcoal-900">{application.purpose}</dd>
            </div>
          </dl>

          {application.customer?.documents && application.customer.documents.length > 0 && (
            <>
              <h4 className="mt-6 flex items-center gap-2 font-heading text-sm font-semibold text-charcoal-900">
                <FileText className="size-4 text-primary-700" aria-hidden="true" />
                KYC / Document Status
              </h4>
              <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                {application.customer.documents.map((doc) => (
                  <div
                    key={doc.id}
                    className="flex items-center justify-between rounded-lg bg-ivory-100 px-3 py-2 text-xs"
                  >
                    <span className="text-charcoal-700">{doc.type}</span>
                    <Badge variant={statusToVariant(doc.status)}>
                      {formatStatusLabel(doc.status)}
                    </Badge>
                  </div>
                ))}
              </div>
            </>
          )}

          <h4 className="mt-6 font-heading text-sm font-semibold text-charcoal-900">
            Field Verification Notes
          </h4>
          <div className="mt-3 flex flex-col gap-2">
            {application.notes && application.notes.length > 0 ? (
              application.notes.map((note) => (
                <div key={note.id} className="rounded-lg bg-ivory-100 p-3 text-sm">
                  <p className="text-charcoal-700">{note.note}</p>
                  <p className="mt-1 text-[11px] text-charcoal-500">{formatDate(note.createdAt)}</p>
                </div>
              ))
            ) : (
              <p className="text-sm text-charcoal-500">No verification notes added yet.</p>
            )}
          </div>
          <div className="mt-3 flex flex-col gap-2">
            <Textarea
              id="verification-note"
              label="Add Verification Note"
              value={noteText}
              onChange={(e) => setNoteText(e.target.value)}
              error={noteError}
            />
            <Button onClick={handleAddNote} loading={isAddingNote} className="self-start">
              {isAddingNote ? 'Saving…' : 'Add Note'}
            </Button>
          </div>
        </Card>

        <Card className="flex flex-col gap-3">
          <h3 className="font-heading text-base font-semibold text-charcoal-900">Actions</h3>
          {application.recommendationStatus && (
            <div className="rounded-lg bg-ivory-100 p-3 text-xs text-charcoal-700">
              <p>
                Current recommendation:{' '}
                <strong>{formatStatusLabel(application.recommendationStatus)}</strong>
              </p>
              {application.recommendationReason && (
                <p className="mt-1 text-charcoal-500">{application.recommendationReason}</p>
              )}
            </div>
          )}
          <Button
            onClick={() => openActionModal('recommend')}
            className="flex w-full items-center justify-center gap-1.5"
          >
            <ThumbsUp className="size-4" aria-hidden="true" />
            Recommend for Review
          </Button>
          <Button
            onClick={() => openActionModal('return')}
            variant="outline"
            className="flex w-full items-center justify-center gap-1.5"
          >
            <Undo2 className="size-4" aria-hidden="true" />
            Return to Customer
          </Button>
          <Button
            onClick={() => openActionModal('reject')}
            variant="danger"
            className="flex w-full items-center justify-center gap-1.5"
          >
            <ThumbsDown className="size-4" aria-hidden="true" />
            Reject
          </Button>
          <ButtonLink to="/officer/applications" variant="ghost" className="w-full justify-center">
            Back to Applications
          </ButtonLink>
          <p className="mt-1 flex items-start gap-1.5 text-[11px] text-charcoal-300">
            <CheckCircle2 className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
            All actions are demo-safe and recorded in the audit log.
          </p>
        </Card>
      </div>

      <Modal
        open={Boolean(pendingAction)}
        onClose={() => !isSubmittingAction && setPendingAction(null)}
        title={
          pendingAction === 'recommend'
            ? 'Recommend Application'
            : pendingAction === 'reject'
              ? 'Reject Application'
              : 'Return Application to Customer'
        }
      >
        <div className="flex flex-col gap-4">
          {pendingAction !== 'recommend' && (
            <Textarea
              id="action-reason"
              label="Reason"
              required
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              error={reasonError}
            />
          )}
          {pendingAction === 'recommend' && (
            <p className="text-sm text-charcoal-500">
              This will mark the application as recommended for further review. This is a
              demo action and does not disburse any loan.
            </p>
          )}
          <div className="flex justify-end gap-3">
            <Button
              variant="outline"
              onClick={() => setPendingAction(null)}
              disabled={isSubmittingAction}
            >
              Cancel
            </Button>
            <Button onClick={handleSubmitAction} loading={isSubmittingAction}>
              {isSubmittingAction ? 'Submitting…' : 'Confirm'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
