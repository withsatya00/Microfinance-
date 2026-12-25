import { useEffect, useState } from 'react'
import { FileCheck2, ShieldAlert } from 'lucide-react'
import { Card } from '../../components/ui/Card'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Textarea } from '../../components/ui/FormField'
import { Modal } from '../../components/ui/Modal'
import { Reveal } from '../../components/ui/Reveal'
import { EmptyState, LoadingState } from '../../components/ui/StateViews'
import { ApiErrorState } from '../../components/ui/ApiErrorState'
import { PortalPageHeader } from '../../components/layout/PortalPageHeader'
import { AdminPagination } from '../../components/admin/AdminPagination'
import { RequireAdminPermission } from '../../routes/RequireAdminPermission'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import { adminApi, type ApiAdminKycDocument, type ApiKycHistoryEvent } from '../../lib/adminApi'
import { ApiClientError } from '../../lib/apiTypes'
import { formatDate } from '../../utils/format'

function KycQueueContent() {
  const { hasPermission } = useAuth()
  const { showToast } = useToast()
  const [items, setItems] = useState<ApiAdminKycDocument[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<ApiClientError | null>(null)
  const [reloadToken, setReloadToken] = useState(0)

  const [activeDoc, setActiveDoc] = useState<ApiAdminKycDocument | null>(null)
  const [decision, setDecision] = useState<'verified' | 'rejected' | null>(null)
  const [reason, setReason] = useState('')
  const [reasonError, setReasonError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [history, setHistory] = useState<ApiKycHistoryEvent[]>([])

  const pageSize = 15

  useEffect(() => {
    adminApi
      .listKycQueue({ page, pageSize })
      .then((result) => {
        setItems(result.items)
        setTotal(result.total)
      })
      .catch((err: unknown) => setError(err instanceof ApiClientError ? err : new ApiClientError('server', 0, 'UNKNOWN_ERROR', 'Something went wrong.')))
      .finally(() => setLoading(false))
  }, [reloadToken, page])

  const retry = () => {
    setLoading(true)
    setError(null)
    setReloadToken((t) => t + 1)
  }

  const openDocument = async (doc: ApiAdminKycDocument) => {
    setActiveDoc(doc)
    setDecision(null)
    setReason('')
    setReasonError('')
    try {
      const result = await adminApi.getCustomerKycHistory(doc.customerId)
      setHistory(result.history)
    } catch {
      setHistory([])
    }
  }

  const handleDecide = async () => {
    if (!activeDoc || !decision) return
    if (decision === 'rejected' && !reason.trim()) {
      setReasonError('A reason is required when rejecting a document.')
      return
    }
    setIsSubmitting(true)
    setReasonError('')
    try {
      await adminApi.verifyKycDocument(activeDoc.id, decision, reason.trim() || undefined)
      setActiveDoc(null)
      retry()
      showToast(`Document marked ${decision}.`, 'success')
    } catch (err) {
      setReasonError(err instanceof ApiClientError ? err.message : 'Could not record decision.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <PortalPageHeader title="KYC Verification Queue" description="Documents awaiting verification, branch-scoped to your authorized customers." />

      {loading && <LoadingState label="Loading KYC queue..." />}
      {error && <ApiErrorState error={error} onRetry={retry} />}

      {!loading &&
        !error &&
        (items.length === 0 ? (
          <EmptyState title="Queue is empty" description="No documents are currently pending verification within your scope." />
        ) : (
          <div className="flex flex-col gap-3">
            {items.map((doc, index) => (
              <Reveal key={doc.id} delayMs={Math.min(index * 30, 300)}>
                <Card className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="font-heading text-sm font-semibold text-charcoal-900">{doc.customer.user.name}</p>
                    <p className="text-xs text-charcoal-500">
                      {doc.type} • Uploaded {doc.uploadedAt ? formatDate(doc.uploadedAt) : '—'} • Officer: {doc.customer.assignedOfficer?.name ?? 'Unassigned'}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge>{doc.status}</Badge>
                    {hasPermission('kyc.verify') && (
                      <Button size="sm" variant="outline" onClick={() => openDocument(doc)}>
                        Review
                      </Button>
                    )}
                  </div>
                </Card>
              </Reveal>
            ))}
          </div>
        ))}

      <AdminPagination page={page} pageSize={pageSize} total={total} onPageChange={setPage} />

      <Modal open={Boolean(activeDoc)} onClose={() => !isSubmitting && setActiveDoc(null)} title="Review Document">
        {activeDoc && (
          <div className="flex flex-col gap-4">
            <Card className="flex items-start gap-3 bg-ivory-100">
              <FileCheck2 className="mt-0.5 size-5 shrink-0 text-primary-700" aria-hidden="true" />
              <div className="text-sm">
                <p className="font-medium text-charcoal-900">{activeDoc.type}</p>
                <p className="text-xs text-charcoal-500">File: {activeDoc.fileName ?? '—'}</p>
                <p className="mt-2 flex items-start gap-1.5 text-[11px] text-charcoal-400">
                  <ShieldAlert className="mt-0.5 size-3.5 shrink-0" />
                  Demo preview — document metadata only. This app has never stored real file bytes for any upload.
                </p>
              </div>
            </Card>

            {history.length > 0 && (
              <div>
                <p className="text-xs font-semibold text-charcoal-700">Resubmission / Decision History</p>
                <div className="mt-2 flex flex-col gap-1.5">
                  {history.map((h) => (
                    <div key={h.id} className="rounded-lg bg-ivory-100 px-3 py-2 text-xs">
                      <p className="text-charcoal-700">{h.title}</p>
                      <p className="text-charcoal-400">{formatDate(h.createdAt)}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="flex gap-2">
              <Button variant={decision === 'verified' ? 'primary' : 'outline'} onClick={() => setDecision('verified')} className="flex-1">
                Verify
              </Button>
              <Button variant={decision === 'rejected' ? 'danger' : 'outline'} onClick={() => setDecision('rejected')} className="flex-1">
                Reject
              </Button>
            </div>

            {decision === 'rejected' && (
              <Textarea id="kyc-reject-reason" label="Rejection Reason" required value={reason} onChange={(e) => setReason(e.target.value)} error={reasonError} />
            )}

            <div className="flex justify-end gap-3">
              <Button variant="outline" onClick={() => setActiveDoc(null)} disabled={isSubmitting}>
                Cancel
              </Button>
              <Button onClick={handleDecide} loading={isSubmitting} disabled={!decision}>
                {isSubmitting ? 'Submitting…' : 'Confirm'}
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}

export function KycQueuePage() {
  return (
    <RequireAdminPermission permission="kyc.view">
      <KycQueueContent />
    </RequireAdminPermission>
  )
}
