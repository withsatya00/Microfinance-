import { DataTable } from '../../components/ui/DataTable'
import { LoadingState } from '../../components/ui/StateViews'
import { ApiErrorState } from '../../components/ui/ApiErrorState'
import { PortalPageHeader } from '../../components/layout/PortalPageHeader'
import { formatCurrencyINR, formatDate } from '../../utils/format'
import { useAsync } from '../../hooks/useAsync'
import { dsaApi, type ApiDsaCommission } from '../../lib/dsaApi'

export function PayoutHistoryPage() {
  const { data: commissions, loading, error, retry } = useAsync(() => dsaApi.listCommissions(), [])
  const payouts = (commissions ?? []).filter((c) => c.status === 'paid' || c.status === 'reversed')

  return (
    <div className="flex flex-col gap-6">
      <PortalPageHeader
        title="Payout History"
        description="Settled commission payouts, including any later reversals."
      />

      {loading && <LoadingState label="Loading payout history..." />}
      {error && <ApiErrorState error={error} onRetry={retry} />}

      {commissions && (
        <DataTable<ApiDsaCommission>
          columns={[
            { key: 'desc', header: 'Description', render: (c) => c.sourceDescription },
            { key: 'amount', header: 'Amount', render: (c) => formatCurrencyINR(c.amount) },
            { key: 'reference', header: 'Payout Reference', render: (c) => c.payoutReference ?? '—' },
            { key: 'paidAt', header: 'Paid On', render: (c) => (c.paidAt ? formatDate(c.paidAt) : '—') },
            {
              key: 'status',
              header: 'Status',
              render: (c) => (c.status === 'reversed' ? `Reversed — ${c.reversalReason ?? ''}` : 'Paid'),
            },
          ]}
          rows={payouts}
          getRowKey={(c) => c.id}
          emptyTitle="No payouts yet"
          emptyDescription="Settled commission payouts will appear here once an admin processes them."
        />
      )}
    </div>
  )
}
