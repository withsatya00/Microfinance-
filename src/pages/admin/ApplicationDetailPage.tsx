import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { Banknote, ShieldAlert, ThumbsDown, ThumbsUp, Undo2 } from 'lucide-react'
import { Card } from '../../components/ui/Card'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { ButtonLink } from '../../components/ui/ButtonLink'
import { Textarea } from '../../components/ui/FormField'
import { Modal } from '../../components/ui/Modal'
import { Tabs, type TabItem } from '../../components/ui/Tabs'
import { Reveal } from '../../components/ui/Reveal'
import { LoadingState } from '../../components/ui/StateViews'
import { ApiErrorState } from '../../components/ui/ApiErrorState'
import { StatusTimeline } from '../../components/portal/StatusTimeline'
import { RequireAdminPermission } from '../../routes/RequireAdminPermission'
import { useAsync } from '../../hooks/useAsync'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import { adminApi } from '../../lib/adminApi'
import { ApiClientError } from '../../lib/apiTypes'
import { statusToVariant, formatStatusLabel } from '../../utils/statusBadge'
import { formatCurrencyINR, formatDate } from '../../utils/format'

type Tab = 'applicant' | 'kyc' | 'financial' | 'field' | 'credit' | 'group' | 'terms' | 'agreement' | 'decisions' | 'timeline'

const tabItems: TabItem<Tab>[] = [
  { value: 'applicant', label: 'Applicant' },
  { value: 'kyc', label: 'KYC' },
  { value: 'financial', label: 'Financial' },
  { value: 'field', label: 'Field Verification' },
  { value: 'credit', label: 'Credit' },
  { value: 'group', label: 'Group' },
  { value: 'terms', label: 'Terms' },
  { value: 'agreement', label: 'Agreement' },
  { value: 'decisions', label: 'Decisions' },
  { value: 'timeline', label: 'Timeline' },
]

type Action = 'approve' | 'reject' | 'return'

function ApplicationDetailContent() {
  const { id } = useParams<{ id: string }>()
  const { session, hasPermission } = useAuth()
  const { showToast } = useToast()
  const { data: application, loading, error, retry } = useAsync(() => adminApi.getApplication(id ?? ''), [id])
  const [tab, setTab] = useState<Tab>('applicant')

  const [pendingAction, setPendingAction] = useState<Action | null>(null)
  const [reason, setReason] = useState('')
  const [reasonError, setReasonError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isDisbursing, setIsDisbursing] = useState(false)

  if (loading) return <LoadingState label="Loading application..." />
  if (error) return <ApiErrorState error={error} onRetry={retry} />
  if (!application) return null

  const canDecide = application.currentStage === 'recommended_for_review' && hasPermission('applications.decide')
  const canDisburse = application.currentStage === 'agreement_signed' && !application.loan && hasPermission('loans.disburse')
  const isSelfMaker = Boolean(application.decisionById && session?.id === application.decisionById)

  const handleSubmitAction = async () => {
    if (!pendingAction) return
    if (pendingAction !== 'approve' && !reason.trim()) {
      setReasonError('A reason is required when rejecting or returning an application.')
      return
    }
    setIsSubmitting(true)
    setReasonError('')
    try {
      await adminApi.decideApplication(application.id, pendingAction, reason.trim() || undefined)
      setPendingAction(null)
      retry()
      showToast(
        pendingAction === 'approve' ? 'Application approved.' : pendingAction === 'reject' ? 'Application rejected.' : 'Application returned for correction.',
        'success',
      )
    } catch (err) {
      setReasonError(err instanceof ApiClientError ? err.message : 'Action failed.')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleDisburse = async () => {
    setIsDisbursing(true)
    try {
      await adminApi.disburseApplication(application.id)
      retry()
      showToast('Demo disbursement complete. No real funds were transferred.', 'success')
    } catch (err) {
      showToast(err instanceof ApiClientError ? err.message : 'Could not disburse.', 'error')
    } finally {
      setIsDisbursing(false)
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <Reveal>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <ButtonLink to="/admin/applications" variant="ghost" size="sm" className="mb-1 -ml-2">
              ← Back to Applications
            </ButtonLink>
            <p className="text-xs text-charcoal-500">{application.referenceCode}</p>
            <h2 className="mt-0.5 font-heading text-xl font-bold text-charcoal-900">{application.fullName}</h2>
            <p className="mt-1 text-xs text-charcoal-500">
              {application.product.name} • Stage: {formatStatusLabel(application.currentStage)}
            </p>
          </div>
          <Badge variant={statusToVariant(application.status)}>{formatStatusLabel(application.status)}</Badge>
        </div>
      </Reveal>

      <Reveal delayMs={40}>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <Card className="lg:col-span-2">
            <Tabs<Tab> items={tabItems} value={tab} onChange={setTab} />

            <div className="mt-5">
              {tab === 'applicant' && (
                <dl className="grid grid-cols-2 gap-4 text-sm sm:grid-cols-3">
                  <div>
                    <dt className="text-xs text-charcoal-500">Mobile</dt>
                    <dd className="font-medium text-charcoal-900">{application.mobile}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-charcoal-500">Email</dt>
                    <dd className="font-medium text-charcoal-900">{application.email ?? '—'}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-charcoal-500">Requested Amount</dt>
                    <dd className="font-medium text-charcoal-900">{formatCurrencyINR(application.requestedAmount)}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-charcoal-500">Tenure</dt>
                    <dd className="font-medium text-charcoal-900">{application.tenureMonths} months</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-charcoal-500">Assigned Officer</dt>
                    <dd className="font-medium text-charcoal-900">{application.assignedOfficer?.name ?? '—'}</dd>
                  </div>
                  <div className="col-span-2 sm:col-span-3">
                    <dt className="text-xs text-charcoal-500">Purpose</dt>
                    <dd className="font-medium text-charcoal-900">{application.purpose}</dd>
                  </div>
                </dl>
              )}

              {tab === 'kyc' && (
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {!application.customer || application.customer.documents.length === 0 ? (
                    <p className="text-sm text-charcoal-500">No documents on file.</p>
                  ) : (
                    application.customer.documents.map((doc) => (
                      <div key={doc.id} className="flex items-center justify-between rounded-lg bg-ivory-100 px-3 py-2 text-xs">
                        <span className="text-charcoal-700">{doc.type}</span>
                        <Badge variant={statusToVariant(doc.status)}>{formatStatusLabel(doc.status)}</Badge>
                      </div>
                    ))
                  )}
                </div>
              )}

              {tab === 'financial' && (
                <dl className="grid grid-cols-2 gap-4 text-sm sm:grid-cols-3">
                  <div>
                    <dt className="text-xs text-charcoal-500">Monthly Income</dt>
                    <dd className="font-medium text-charcoal-900">{application.customer ? formatCurrencyINR(application.customer.monthlyIncome) : '—'}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-charcoal-500">Employment</dt>
                    <dd className="font-medium text-charcoal-900">{application.customer ? `${application.customer.employmentType} — ${application.customer.employerName}` : '—'}</dd>
                  </div>
                </dl>
              )}

              {tab === 'field' && (
                <div className="flex flex-col gap-2">
                  {application.fieldVisits.length === 0 ? (
                    <p className="text-sm text-charcoal-500">No field visits on record for this customer.</p>
                  ) : (
                    application.fieldVisits.map((visit) => (
                      <div key={visit.id} className="flex items-center justify-between rounded-lg bg-ivory-100 px-3 py-2 text-sm">
                        <span className="text-charcoal-700">
                          {visit.purpose} • {formatDate(visit.scheduledDate)}
                        </span>
                        <Badge>{formatStatusLabel(visit.status)}</Badge>
                      </div>
                    ))
                  )}
                  <h4 className="mt-4 font-heading text-sm font-semibold text-charcoal-900">Verification Notes</h4>
                  {application.notes.length === 0 ? (
                    <p className="text-sm text-charcoal-500">No verification notes added yet.</p>
                  ) : (
                    application.notes.map((note) => (
                      <div key={note.id} className="rounded-lg bg-ivory-100 p-3 text-sm">
                        <p className="text-charcoal-700">{note.note}</p>
                        <p className="mt-1 text-[11px] text-charcoal-500">{formatDate(note.createdAt)}</p>
                      </div>
                    ))
                  )}
                </div>
              )}

              {tab === 'credit' && (
                <div className="rounded-lg bg-ivory-100 p-3 text-sm">
                  {application.eligibilityChecked ? (
                    <>
                      <p className="font-medium text-charcoal-900">
                        Indicative credit assessment: {application.eligibleAtAssessment ? 'Eligible' : 'Flagged for review'}
                      </p>
                      <p className="mt-1 text-charcoal-500">
                        Estimated max eligible loan {application.estimatedMaxLoan ? formatCurrencyINR(application.estimatedMaxLoan) : '—'} • FOIR {application.foirPercent}%
                      </p>
                      {application.recommendationStatus && (
                        <p className="mt-2 text-charcoal-700">
                          Officer recommendation: <strong>{formatStatusLabel(application.recommendationStatus)}</strong>
                          {application.recommendationReason ? ` — ${application.recommendationReason}` : ''}
                        </p>
                      )}
                    </>
                  ) : (
                    <p className="text-charcoal-500">No credit assessment has been run yet.</p>
                  )}
                </div>
              )}

              {tab === 'group' && (
                <div className="text-sm">
                  {application.group ? (
                    <p className="text-charcoal-700">
                      {application.group.name} ({application.group.code}) at {application.group.centre.name}
                    </p>
                  ) : (
                    <p className="text-charcoal-500">This is an individually-underwritten application, not linked to a group.</p>
                  )}
                  {application.referredByPartner && (
                    <p className="mt-2 text-charcoal-700">
                      Referred by DSA partner {application.referredByPartner.user.name} ({application.referredByPartner.referralCode})
                    </p>
                  )}
                </div>
              )}

              {tab === 'terms' && (
                <dl className="grid grid-cols-2 gap-4 text-sm sm:grid-cols-3">
                  <div>
                    <dt className="text-xs text-charcoal-500">Indicative Rate (product)</dt>
                    <dd className="font-medium text-charcoal-900">{application.product.indicativeRateMin}% p.a.</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-charcoal-500">Product Version at Submission</dt>
                    <dd className="font-medium text-charcoal-900">v{application.productVersionAtSubmission ?? '—'}</dd>
                  </div>
                  {application.approvedAmount && (
                    <>
                      <div>
                        <dt className="text-xs text-charcoal-500">Approved Amount</dt>
                        <dd className="font-medium text-charcoal-900">{formatCurrencyINR(application.approvedAmount)}</dd>
                      </div>
                      <div>
                        <dt className="text-xs text-charcoal-500">Approved Tenure</dt>
                        <dd className="font-medium text-charcoal-900">{application.approvedTenureMonths} months</dd>
                      </div>
                      <div>
                        <dt className="text-xs text-charcoal-500">Approved Rate</dt>
                        <dd className="font-medium text-charcoal-900">{application.approvedRate}% p.a.</dd>
                      </div>
                    </>
                  )}
                  <p className="col-span-2 flex items-start gap-1.5 text-[11px] text-charcoal-400 sm:col-span-3">
                    <ShieldAlert className="mt-0.5 size-3.5 shrink-0" />
                    These terms are frozen at approval — editing the product definition later never changes them.
                  </p>
                </dl>
              )}

              {tab === 'agreement' && (
                <div className="text-sm">
                  {application.agreement ? (
                    <dl className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                      <div>
                        <dt className="text-xs text-charcoal-500">Status</dt>
                        <dd><Badge variant={statusToVariant(application.agreement.status)}>{formatStatusLabel(application.agreement.status)}</Badge></dd>
                      </div>
                      <div>
                        <dt className="text-xs text-charcoal-500">Principal</dt>
                        <dd className="font-medium text-charcoal-900">{formatCurrencyINR(application.agreement.principal)}</dd>
                      </div>
                      <div>
                        <dt className="text-xs text-charcoal-500">EMI</dt>
                        <dd className="font-medium text-charcoal-900">{formatCurrencyINR(application.agreement.emi)}</dd>
                      </div>
                      <div>
                        <dt className="text-xs text-charcoal-500">Signed At</dt>
                        <dd className="font-medium text-charcoal-900">{application.agreement.signedAt ? formatDate(application.agreement.signedAt) : 'Not yet signed'}</dd>
                      </div>
                    </dl>
                  ) : (
                    <p className="text-charcoal-500">No agreement has been generated yet (generated automatically on approval).</p>
                  )}
                </div>
              )}

              {tab === 'decisions' && (
                <div className="text-sm">
                  {application.decisionReason || application.decisionById ? (
                    <p className="text-charcoal-700">{application.decisionReason ?? 'No reason recorded.'}</p>
                  ) : (
                    <p className="text-charcoal-500">No admin decision has been recorded yet.</p>
                  )}
                </div>
              )}

              {tab === 'timeline' && <StatusTimeline events={application.timelineEvents} />}
            </div>
          </Card>

          <Card className="flex flex-col gap-3">
            <h3 className="font-heading text-base font-semibold text-charcoal-900">Actions</h3>

            {canDecide ? (
              <>
                <Button onClick={() => setPendingAction('approve')} className="flex w-full items-center justify-center gap-1.5">
                  <ThumbsUp className="size-4" /> Approve
                </Button>
                <Button onClick={() => setPendingAction('return')} variant="outline" className="flex w-full items-center justify-center gap-1.5">
                  <Undo2 className="size-4" /> Return for Correction
                </Button>
                <Button onClick={() => setPendingAction('reject')} variant="danger" className="flex w-full items-center justify-center gap-1.5">
                  <ThumbsDown className="size-4" /> Reject
                </Button>
              </>
            ) : (
              <p className="rounded-lg bg-ivory-100 p-3 text-xs text-charcoal-500">
                {application.currentStage === 'recommended_for_review'
                  ? 'You do not have permission to decide applications.'
                  : `This application is not awaiting a decision (stage: ${formatStatusLabel(application.currentStage)}).`}
              </p>
            )}

            {canDisburse && (
              <>
                {isSelfMaker ? (
                  <p className="rounded-lg bg-warning-bg p-3 text-xs text-warning">
                    Maker-checker: you approved this application, so you cannot also disburse it. A different authorized admin must act.
                  </p>
                ) : (
                  <Button onClick={handleDisburse} loading={isDisbursing} variant="outline" className="flex w-full items-center justify-center gap-1.5">
                    <Banknote className="size-4" /> {isDisbursing ? 'Disbursing…' : 'Disburse (Demo)'}
                  </Button>
                )}
              </>
            )}

            <ButtonLink to="/admin/applications" variant="ghost" className="w-full justify-center">
              Back to Applications
            </ButtonLink>
          </Card>
        </div>
      </Reveal>

      <Modal
        open={Boolean(pendingAction)}
        onClose={() => !isSubmitting && setPendingAction(null)}
        title={pendingAction === 'approve' ? 'Approve Application' : pendingAction === 'reject' ? 'Reject Application' : 'Return for Correction'}
      >
        <div className="flex flex-col gap-4">
          {pendingAction !== 'approve' && (
            <Textarea id="admin-action-reason" label="Reason" required value={reason} onChange={(e) => setReason(e.target.value)} error={reasonError} />
          )}
          {pendingAction === 'approve' && (
            <p className="text-sm text-charcoal-500">This generates a digital loan agreement at the originally requested terms. No real funds move.</p>
          )}
          <div className="flex justify-end gap-3">
            <Button variant="outline" onClick={() => setPendingAction(null)} disabled={isSubmitting}>
              Cancel
            </Button>
            <Button onClick={handleSubmitAction} loading={isSubmitting}>
              {isSubmitting ? 'Submitting…' : 'Confirm'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}

export function ApplicationDetailPage() {
  return (
    <RequireAdminPermission permission="applications.view">
      <ApplicationDetailContent />
    </RequireAdminPermission>
  )
}
