import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { CheckCircle2, Clock3, FileCheck, XCircle } from 'lucide-react'
import { Card } from '../../components/ui/Card'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { ButtonLink } from '../../components/ui/ButtonLink'
import { Modal } from '../../components/ui/Modal'
import { Textarea } from '../../components/ui/FormField'
import { ProgressBar } from '../../components/ui/ProgressBar'
import { Reveal } from '../../components/ui/Reveal'
import { EmptyState, LoadingState } from '../../components/ui/StateViews'
import { ApiErrorState } from '../../components/ui/ApiErrorState'
import { useAsync } from '../../hooks/useAsync'
import { officerApi, type ApiOfficerDocument } from '../../lib/officerApi'
import { ApiClientError } from '../../lib/apiTypes'
import { useToast } from '../../context/ToastContext'
import { statusToVariant, formatStatusLabel } from '../../utils/statusBadge'
import { formatCurrencyINR, formatDate } from '../../utils/format'

const documentStatusIcon: Record<string, typeof CheckCircle2> = {
  verified: CheckCircle2,
  pending: Clock3,
  rejected: XCircle,
}

export function CustomerDetailPage() {
  const { id } = useParams<{ id: string }>()
  const {
    data: customer,
    loading,
    error,
    retry,
  } = useAsync(() => officerApi.getCustomer(id ?? ''), [id])
  const { showToast } = useToast()

  const [verifyingDocId, setVerifyingDocId] = useState<string | null>(null)
  const [rejectTarget, setRejectTarget] = useState<ApiOfficerDocument | null>(null)
  const [rejectReason, setRejectReason] = useState('')
  const [rejectError, setRejectError] = useState('')
  const [isRejecting, setIsRejecting] = useState(false)

  const handleVerify = async (docId: string) => {
    if (!id) return
    setVerifyingDocId(docId)
    try {
      await officerApi.verifyDocument(id, docId, 'verified')
      showToast('Document verified.', 'success')
      retry()
    } catch (err) {
      showToast(err instanceof ApiClientError ? err.message : 'Could not verify document.', 'error')
    } finally {
      setVerifyingDocId(null)
    }
  }

  const handleReject = async () => {
    if (!id || !rejectTarget) return
    if (!rejectReason.trim()) {
      setRejectError('Please provide a reason for rejecting this document.')
      return
    }
    setIsRejecting(true)
    try {
      await officerApi.verifyDocument(id, rejectTarget.id, 'rejected', rejectReason.trim())
      showToast('Document rejected.', 'success')
      setRejectTarget(null)
      setRejectReason('')
      setRejectError('')
      retry()
    } catch (err) {
      setRejectError(err instanceof ApiClientError ? err.message : 'Could not reject document.')
    } finally {
      setIsRejecting(false)
    }
  }

  if (loading) return <LoadingState label="Loading customer..." />
  if (error) return <ApiErrorState error={error} onRetry={retry} />
  if (!customer) return null

  return (
    <div className="flex flex-col gap-6">
      <Reveal>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <ButtonLink
              to="/officer/customers"
              variant="ghost"
              size="sm"
              className="mb-1 -ml-2"
            >
              ← Back to Customers
            </ButtonLink>
            <h2 className="font-heading text-xl font-bold text-charcoal-900">
              {customer.user.name}
            </h2>
            <p className="mt-1 text-xs text-charcoal-500">
              {customer.mobile} • {customer.city}, {customer.state}
            </p>
          </div>
          <Badge variant={statusToVariant(customer.kycStatus)}>
            KYC {formatStatusLabel(customer.kycStatus)}
          </Badge>
        </div>
      </Reveal>

      <Reveal delayMs={60}>
        <Card>
          <h3 className="font-heading text-base font-semibold text-charcoal-900">
            Active Loan Summary
          </h3>
          {customer.loans.length === 0 ? (
            <p className="mt-3 text-sm text-charcoal-500">No loans on record.</p>
          ) : (
            <div className="mt-4 flex flex-col gap-4">
              {customer.loans.map((loan) => (
                <div key={loan.id} className="rounded-lg border border-charcoal-100 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <p className="font-heading text-sm font-semibold text-charcoal-900">
                      {loan.product?.name ?? 'Loan'}
                    </p>
                    <Badge variant={statusToVariant(loan.status)}>
                      {formatStatusLabel(loan.status)}
                    </Badge>
                  </div>
                  <div className="mt-3 grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
                    <div>
                      <p className="text-xs text-charcoal-500">Principal</p>
                      <p className="font-medium text-charcoal-900">
                        {formatCurrencyINR(loan.principal)}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-charcoal-500">EMI</p>
                      <p className="font-medium text-charcoal-900">
                        {formatCurrencyINR(loan.emi)}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-charcoal-500">Outstanding</p>
                      <p className="font-medium text-charcoal-900">
                        {formatCurrencyINR(loan.outstandingAmount)}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-charcoal-500">Next EMI</p>
                      <p className="font-medium text-charcoal-900">
                        {loan.nextEmiDate ? formatDate(loan.nextEmiDate) : '—'}
                      </p>
                    </div>
                  </div>
                  {loan.status !== 'pending' && (
                    <div className="mt-3">
                      <ProgressBar
                        percent={loan.repaymentProgressPercent}
                        label="Repayment Progress"
                      />
                    </div>
                  )}
                  {loan.repayments && loan.repayments.some((r) => r.status === 'due') && (
                    <p className="mt-3 text-xs font-medium text-warning">
                      Repayment due — see Collections for details.
                    </p>
                  )}
                  {loan.status !== 'pending' && (
                    <div className="mt-3">
                      <ButtonLink to={`/officer/loans/${loan.id}/ledger`} variant="outline" size="sm">
                        View Ledger
                      </ButtonLink>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </Card>
      </Reveal>

      <Reveal delayMs={70}>
        <Card>
          <h3 className="font-heading text-base font-semibold text-charcoal-900">
            KYC Documents
          </h3>
          {!customer.documents || customer.documents.length === 0 ? (
            <p className="mt-3 text-sm text-charcoal-500">No documents uploaded yet.</p>
          ) : (
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {customer.documents.map((doc) => {
                const Icon = documentStatusIcon[doc.status] ?? Clock3
                return (
                  <div key={doc.id} className="rounded-lg border border-charcoal-100 p-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-2">
                        <Icon
                          className={`mt-0.5 size-4 shrink-0 ${
                            doc.status === 'verified'
                              ? 'text-success'
                              : doc.status === 'rejected'
                                ? 'text-danger'
                                : 'text-gold-600'
                          }`}
                          aria-hidden="true"
                        />
                        <div>
                          <p className="text-sm font-medium text-charcoal-900">{doc.type}</p>
                          {doc.uploadedAt && (
                            <p className="text-xs text-charcoal-500">
                              Uploaded {formatDate(doc.uploadedAt)}
                            </p>
                          )}
                        </div>
                      </div>
                      <Badge variant={statusToVariant(doc.status)}>
                        {formatStatusLabel(doc.status)}
                      </Badge>
                    </div>
                    {doc.status === 'pending' && (
                      <div className="mt-3 flex gap-2">
                        <Button
                          size="sm"
                          loading={verifyingDocId === doc.id}
                          onClick={() => handleVerify(doc.id)}
                          className="flex-1 justify-center gap-1.5"
                        >
                          <FileCheck className="size-3.5" aria-hidden="true" />
                          Verify
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setRejectTarget(doc)}
                          className="flex-1 justify-center"
                        >
                          Reject
                        </Button>
                      </div>
                    )}
                    {doc.status === 'rejected' && doc.rejectionReason && (
                      <p className="mt-2 text-xs text-danger">{doc.rejectionReason}</p>
                    )}
                  </div>
                )
              })}
            </div>
          )}
        </Card>
      </Reveal>

      <Reveal delayMs={80}>
        <Card>
          <h3 className="font-heading text-base font-semibold text-charcoal-900">
            Visit History
          </h3>
          {!customer.fieldVisits || customer.fieldVisits.length === 0 ? (
            <EmptyState
              title="No visits yet"
              description="No field visits recorded for this customer."
            />
          ) : (
            <ul className="mt-4 flex flex-col gap-3">
              {customer.fieldVisits.map((visit) => (
                <li
                  key={visit.id}
                  className="flex items-start justify-between gap-3 text-sm"
                >
                  <div>
                    <p className="font-medium text-charcoal-900">{visit.purpose}</p>
                    <p className="text-xs text-charcoal-500">
                      {formatDate(visit.scheduledDate)}
                    </p>
                  </div>
                  <Badge variant={statusToVariant(visit.status)}>
                    {formatStatusLabel(visit.status)}
                  </Badge>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </Reveal>

      <Reveal delayMs={100}>
        <Card>
          <h3 className="font-heading text-base font-semibold text-charcoal-900">
            Support Notes
          </h3>
          {!customer.supportTickets || customer.supportTickets.length === 0 ? (
            <p className="mt-3 text-sm text-charcoal-500">
              No support tickets raised by this customer.
            </p>
          ) : (
            <ul className="mt-4 flex flex-col gap-2">
              {customer.supportTickets.map((ticket) => (
                <li
                  key={ticket.id}
                  className="flex items-center justify-between gap-3 text-sm"
                >
                  <span className="text-charcoal-700">{ticket.subject}</span>
                  <Badge variant={statusToVariant(ticket.status)}>
                    {formatStatusLabel(ticket.status)}
                  </Badge>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </Reveal>

      <Modal
        open={Boolean(rejectTarget)}
        onClose={() => {
          setRejectTarget(null)
          setRejectReason('')
          setRejectError('')
        }}
        title={rejectTarget ? `Reject ${rejectTarget.type}` : undefined}
      >
        <div className="flex flex-col gap-4">
          <Textarea
            id="document-reject-reason"
            label="Reason"
            required
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
            error={rejectError}
          />
          <div className="flex justify-end gap-3">
            <Button
              variant="outline"
              onClick={() => {
                setRejectTarget(null)
                setRejectReason('')
                setRejectError('')
              }}
              disabled={isRejecting}
            >
              Cancel
            </Button>
            <Button onClick={handleReject} loading={isRejecting} variant="danger">
              {isRejecting ? 'Rejecting…' : 'Reject Document'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
