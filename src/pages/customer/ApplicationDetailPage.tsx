import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { CheckCircle2 } from 'lucide-react'
import { Card } from '../../components/ui/Card'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { ButtonLink } from '../../components/ui/ButtonLink'
import { Input } from '../../components/ui/FormField'
import { Reveal } from '../../components/ui/Reveal'
import { LoadingState } from '../../components/ui/StateViews'
import { ApiErrorState } from '../../components/ui/ApiErrorState'
import { StatusTimeline } from '../../components/portal/StatusTimeline'
import { useAsync } from '../../hooks/useAsync'
import { customerApi } from '../../lib/customerApi'
import { useToast } from '../../context/ToastContext'
import { ApiClientError } from '../../lib/apiTypes'
import { formatCurrencyINR, formatDate } from '../../utils/format'
import { statusToVariant, formatStatusLabel } from '../../utils/statusBadge'

export function ApplicationDetailPage() {
  const { id } = useParams<{ id: string }>()
  const {
    data: application,
    loading,
    error,
    retry,
  } = useAsync(() => customerApi.getApplication(id ?? ''), [id])
  const { showToast } = useToast()

  const [signedName, setSignedName] = useState('')
  const [signError, setSignError] = useState('')
  const [isSigning, setIsSigning] = useState(false)

  if (loading) return <LoadingState label="Loading application..." />
  if (error) return <ApiErrorState error={error} onRetry={retry} />
  if (!application) return null

  const agreement = application.agreement

  const handleSign = async () => {
    if (signedName.trim().length < 2) {
      setSignError('Please type your full name to sign the agreement.')
      return
    }
    setIsSigning(true)
    setSignError('')
    try {
      await customerApi.signAgreement(application.id, signedName.trim())
      showToast('Agreement signed (demo). Your loan is ready for disbursement.', 'success')
      retry()
    } catch (apiError) {
      setSignError(
        apiError instanceof ApiClientError ? apiError.message : 'Could not sign the agreement.',
      )
    } finally {
      setIsSigning(false)
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <Reveal>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <ButtonLink to="/customer/applications" variant="ghost" size="sm" className="mb-1 -ml-2">
              ← Back to My Applications
            </ButtonLink>
            <p className="text-xs text-charcoal-500">{application.referenceCode}</p>
            <h2 className="mt-0.5 font-heading text-xl font-bold text-charcoal-900">
              {application.product.name}
            </h2>
          </div>
          <div className="flex flex-wrap gap-2">
            <Badge variant={statusToVariant(application.status)}>
              {formatStatusLabel(application.status)}
            </Badge>
            <Badge variant={statusToVariant(application.currentStage)}>
              {formatStatusLabel(application.currentStage)}
            </Badge>
          </div>
        </div>
      </Reveal>

      <Reveal delayMs={60}>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="flex flex-col gap-6 lg:col-span-2">
            <Card>
              <h3 className="font-heading text-base font-semibold text-charcoal-900">
                Application Details
              </h3>
              <dl className="mt-4 grid grid-cols-2 gap-4 text-sm sm:grid-cols-3">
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
                <div>
                  <dt className="text-xs text-charcoal-500">Submitted</dt>
                  <dd className="font-medium text-charcoal-900">{formatDate(application.createdAt)}</dd>
                </div>
                <div className="col-span-2 sm:col-span-3">
                  <dt className="text-xs text-charcoal-500">Purpose</dt>
                  <dd className="font-medium text-charcoal-900">{application.purpose}</dd>
                </div>
              </dl>

              {application.eligibilityChecked && (
                <div className="mt-5 rounded-lg bg-ivory-100 p-3 text-xs text-charcoal-700">
                  <p className="font-medium text-charcoal-900">
                    Indicative credit assessment:{' '}
                    {application.eligibleAtAssessment ? 'Eligible' : 'Flagged for review'}
                  </p>
                  <p className="mt-1 text-charcoal-500">
                    Estimated max eligible loan{' '}
                    {application.estimatedMaxLoan ? formatCurrencyINR(application.estimatedMaxLoan) : '—'}{' '}
                    • FOIR {application.foirPercent}%
                  </p>
                </div>
              )}

              {application.decisionReason && (
                <div className="mt-3 rounded-lg bg-ivory-100 p-3 text-xs text-charcoal-700">
                  <p className="font-medium text-charcoal-900">Decision note</p>
                  <p className="mt-1 text-charcoal-500">{application.decisionReason}</p>
                </div>
              )}
            </Card>

            {agreement && (
              <Card variant="accent">
                <h3 className="font-heading text-base font-semibold text-charcoal-900">
                  Digital Loan Agreement
                </h3>
                <dl className="mt-4 grid grid-cols-2 gap-4 text-sm sm:grid-cols-4">
                  <div>
                    <dt className="text-xs text-charcoal-500">Principal</dt>
                    <dd className="font-medium text-charcoal-900">
                      {formatCurrencyINR(agreement.principal)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-charcoal-500">Rate</dt>
                    <dd className="font-medium text-charcoal-900">{agreement.interestRate}% p.a.</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-charcoal-500">Tenure</dt>
                    <dd className="font-medium text-charcoal-900">{agreement.tenureMonths} months</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-charcoal-500">EMI</dt>
                    <dd className="font-heading font-semibold text-primary-700">
                      {formatCurrencyINR(agreement.emi)}
                    </dd>
                  </div>
                </dl>

                {agreement.status === 'signed' ? (
                  <div className="mt-4 flex items-start gap-2 rounded-lg bg-success-bg p-3 text-sm text-charcoal-700">
                    <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success" aria-hidden="true" />
                    <p>
                      Signed by <strong>{agreement.signedName}</strong> on{' '}
                      {agreement.signedAt ? formatDate(agreement.signedAt) : '—'}. This loan is ready for
                      disbursement.
                    </p>
                  </div>
                ) : (
                  <div className="mt-4 flex flex-col gap-3">
                    <p className="text-xs text-charcoal-500">
                      This is a demo e-signature — type your full name exactly as it appears on your
                      application to confirm you accept these terms. No real digital signature is
                      captured.
                    </p>
                    <Input
                      id="agreement-signed-name"
                      label="Type your full name to sign"
                      value={signedName}
                      onChange={(e) => setSignedName(e.target.value)}
                      error={signError}
                    />
                    <Button onClick={handleSign} loading={isSigning} className="self-start">
                      {isSigning ? 'Signing…' : 'Sign Agreement'}
                    </Button>
                  </div>
                )}
              </Card>
            )}
          </div>

          <Card>
            <h3 className="font-heading text-base font-semibold text-charcoal-900">Status Timeline</h3>
            <div className="mt-4">
              <StatusTimeline events={application.timelineEvents ?? []} />
            </div>
          </Card>
        </div>
      </Reveal>
    </div>
  )
}
