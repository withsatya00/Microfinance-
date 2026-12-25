import { useEffect, useState } from 'react'
import { Card } from '../../components/ui/Card'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { ButtonLink } from '../../components/ui/ButtonLink'
import { Select } from '../../components/ui/FormField'
import { Reveal } from '../../components/ui/Reveal'
import { EmptyState, LoadingState } from '../../components/ui/StateViews'
import { ApiErrorState } from '../../components/ui/ApiErrorState'
import { PortalPageHeader } from '../../components/layout/PortalPageHeader'
import { RequireAdminPermission } from '../../routes/RequireAdminPermission'
import { useToast } from '../../context/ToastContext'
import { adminApi, type ApiAdminApplicationRow } from '../../lib/adminApi'
import { ApiClientError } from '../../lib/apiTypes'
import { statusToVariant, formatStatusLabel } from '../../utils/statusBadge'
import { formatCurrencyINR, formatDate } from '../../utils/format'

function ApplicationsContent() {
  const { showToast } = useToast()
  const [items, setItems] = useState<ApiAdminApplicationRow[]>([])
  const [status, setStatus] = useState('')
  const [stage, setStage] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<ApiClientError | null>(null)
  const [reloadToken, setReloadToken] = useState(0)

  useEffect(() => {
    adminApi
      .listApplications({ status: status || undefined, stage: stage || undefined })
      .then(setItems)
      .catch((err: unknown) => setError(err instanceof ApiClientError ? err : new ApiClientError('server', 0, 'UNKNOWN_ERROR', 'Something went wrong.')))
      .finally(() => setLoading(false))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reloadToken])

  const applyFilters = () => {
    setLoading(true)
    setError(null)
    setReloadToken((t) => t + 1)
  }

  const handleExport = async () => {
    try {
      await adminApi.exportApplicationsCsv()
    } catch {
      showToast('Could not export applications.', 'error')
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <PortalPageHeader
        title="Loan Applications"
        description="Status, stage, branch, product, officer and DSA filters."
        actions={
          <Button variant="outline" size="sm" onClick={handleExport}>
            Export CSV
          </Button>
        }
      />

      <Card className="flex flex-wrap items-end gap-3">
        <Select id="app-status-filter" label="Status" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">All</option>
          <option value="pending">Pending</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
          <option value="disbursed">Disbursed</option>
        </Select>
        <Select id="app-stage-filter" label="Stage" value={stage} onChange={(e) => setStage(e.target.value)}>
          <option value="">All</option>
          <option value="submitted">Submitted</option>
          <option value="kyc_verification">KYC Verification</option>
          <option value="credit_assessment">Credit Assessment</option>
          <option value="field_verification">Field Verification</option>
          <option value="recommended_for_review">Recommended for Review</option>
          <option value="returned_to_customer">Returned to Customer</option>
          <option value="agreement_pending">Agreement Pending</option>
          <option value="agreement_signed">Agreement Signed</option>
          <option value="disbursed">Disbursed</option>
        </Select>
        <Button size="sm" onClick={applyFilters}>
          Apply
        </Button>
      </Card>

      {loading && <LoadingState label="Loading applications..." />}
      {error && <ApiErrorState error={error} onRetry={applyFilters} />}

      {!loading &&
        !error &&
        (items.length === 0 ? (
          <EmptyState title="No applications found" description="Try adjusting your filters." />
        ) : (
          <div className="flex flex-col gap-3">
            {items.map((application, index) => (
              <Reveal key={application.id} delayMs={Math.min(index * 30, 300)}>
                <Card interactive className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-heading text-sm font-semibold text-charcoal-900">{application.fullName}</p>
                      <Badge variant={statusToVariant(application.status)}>{formatStatusLabel(application.status)}</Badge>
                    </div>
                    <p className="mt-1 text-xs text-charcoal-500">
                      {application.referenceCode} • {application.product.name} • {formatCurrencyINR(application.requestedAmount)}
                    </p>
                    <p className="mt-1 text-xs text-charcoal-500">
                      Stage: {formatStatusLabel(application.currentStage)} • Submitted {formatDate(application.createdAt)}
                    </p>
                  </div>
                  <ButtonLink to={`/admin/applications/${application.id}`} variant="outline" size="sm">
                    View Details
                  </ButtonLink>
                </Card>
              </Reveal>
            ))}
          </div>
        ))}
    </div>
  )
}

export function ApplicationsPage() {
  return (
    <RequireAdminPermission permission="applications.view">
      <ApplicationsContent />
    </RequireAdminPermission>
  )
}
