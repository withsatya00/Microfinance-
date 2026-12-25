import { Card } from '../../components/ui/Card'
import { Badge } from '../../components/ui/Badge'
import { DataTable } from '../../components/ui/DataTable'
import { Reveal } from '../../components/ui/Reveal'
import { LoadingState } from '../../components/ui/StateViews'
import { ApiErrorState } from '../../components/ui/ApiErrorState'
import { PortalPageHeader } from '../../components/layout/PortalPageHeader'
import { formatCurrencyINR } from '../../utils/format'
import { statusToVariant, formatStatusLabel } from '../../utils/statusBadge'
import { useAsync } from '../../hooks/useAsync'
import { dsaApi, type ApiDsaCommission } from '../../lib/dsaApi'

export function CommissionsPage() {
  const { data: statement, loading, error, retry } = useAsync(() => dsaApi.getCommissionStatement(), [])

  return (
    <div className="flex flex-col gap-6">
      <PortalPageHeader
        title="My Commissions"
        description="Your full commission ledger — pending, approved, payable, paid and reversed entries."
      />

      {loading && <LoadingState label="Loading your commission statement..." />}
      {error && <ApiErrorState error={error} onRetry={retry} />}

      {statement && (
        <>
          <Reveal>
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
              {(['pending', 'approved', 'payable', 'paid', 'reversed'] as const).map((status) => (
                <Card key={status}>
                  <p className="text-xs capitalize text-charcoal-500">{status}</p>
                  <p className="mt-1.5 font-heading text-lg font-bold text-charcoal-900">
                    {formatCurrencyINR(statement.totals[status] ?? 0)}
                  </p>
                </Card>
              ))}
            </div>
          </Reveal>

          <Reveal delayMs={60}>
            <Card variant="accent" className="flex items-center justify-between">
              <p className="text-sm font-medium text-charcoal-700">Net Payable (approved + payable)</p>
              <p className="font-heading text-xl font-bold text-primary-700">
                {formatCurrencyINR(statement.netPayable)}
              </p>
            </Card>
          </Reveal>

          <DataTable<ApiDsaCommission>
            columns={[
              { key: 'desc', header: 'Description', render: (c) => c.sourceDescription },
              { key: 'month', header: 'Month', render: (c) => c.month },
              { key: 'amount', header: 'Amount', render: (c) => formatCurrencyINR(c.amount) },
              {
                key: 'status',
                header: 'Status',
                render: (c) => <Badge variant={statusToVariant(c.status)}>{formatStatusLabel(c.status)}</Badge>,
              },
            ]}
            rows={statement.entries}
            getRowKey={(c) => c.id}
            emptyTitle="No commissions yet"
            emptyDescription="Commissions are generated automatically when a referred loan is disbursed."
          />
        </>
      )}
    </div>
  )
}
