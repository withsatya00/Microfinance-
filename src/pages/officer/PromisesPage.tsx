import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { DataTable } from '../../components/ui/DataTable'
import { LoadingState } from '../../components/ui/StateViews'
import { ApiErrorState } from '../../components/ui/ApiErrorState'
import { PortalPageHeader } from '../../components/layout/PortalPageHeader'
import { useAsync } from '../../hooks/useAsync'
import { officerApi, type ApiPromiseToPay } from '../../lib/officerApi'
import { useToast } from '../../context/ToastContext'
import { ApiClientError } from '../../lib/apiTypes'
import { formatCurrencyINR, formatDate } from '../../utils/format'
import { statusToVariant, formatStatusLabel } from '../../utils/statusBadge'

export function PromisesPage() {
  const { data: promises, loading, error, retry } = useAsync(() => officerApi.listPromises(), [])
  const { showToast } = useToast()

  const handleResolve = async (id: string, status: 'kept' | 'broken' | 'cancelled') => {
    try {
      await officerApi.updatePromise(id, status)
      retry()
      showToast(`Promise marked "${status}".`, 'success')
    } catch (err) {
      showToast(err instanceof ApiClientError ? err.message : 'Could not update this promise.', 'error')
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <PortalPageHeader
        title="Promise to Pay"
        description="Recovery follow-ups across all your customers' loans — recorded from each loan's ledger."
      />

      {loading && <LoadingState label="Loading promises..." />}
      {error && <ApiErrorState error={error} onRetry={retry} />}

      {promises && (
        <DataTable<ApiPromiseToPay>
          columns={[
            { key: 'customer', header: 'Customer', render: (p) => p.loan?.customer.user.name ?? '—' },
            { key: 'product', header: 'Product', render: (p) => p.loan?.product.name ?? '—' },
            { key: 'amount', header: 'Promised Amount', render: (p) => formatCurrencyINR(p.promisedAmount) },
            { key: 'date', header: 'Promised Date', render: (p) => formatDate(p.promisedDate) },
            {
              key: 'status',
              header: 'Status',
              render: (p) => <Badge variant={statusToVariant(p.status)}>{formatStatusLabel(p.status)}</Badge>,
            },
            {
              key: 'actions',
              header: 'Actions',
              render: (p) =>
                p.status === 'pending' ? (
                  <div className="flex gap-1.5">
                    <Button size="sm" variant="outline" onClick={() => handleResolve(p.id, 'kept')}>
                      Kept
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => handleResolve(p.id, 'broken')}>
                      Broken
                    </Button>
                  </div>
                ) : (
                  '—'
                ),
            },
          ]}
          rows={promises}
          getRowKey={(p) => p.id}
          emptyTitle="No promises recorded"
          emptyDescription="Promise-to-pay commitments recorded from a loan's ledger will appear here."
        />
      )}
    </div>
  )
}
