import { Badge } from '../../components/ui/Badge'
import { DataTable } from '../../components/ui/DataTable'
import { LoadingState } from '../../components/ui/StateViews'
import { ApiErrorState } from '../../components/ui/ApiErrorState'
import { PortalPageHeader } from '../../components/layout/PortalPageHeader'
import { formatCurrencyINR, formatDate } from '../../utils/format'
import { statusToVariant, formatStatusLabel } from '../../utils/statusBadge'
import { useAsync } from '../../hooks/useAsync'
import { dsaApi, type ApiDsaApplication } from '../../lib/dsaApi'

export function ApplicationsPage() {
  const { data: applications, loading, error, retry } = useAsync(() => dsaApi.listApplications(), [])

  return (
    <div className="flex flex-col gap-6">
      <PortalPageHeader
        title="Loan Applications"
        description="Applications that originated from your referrals. Customer financial and KYC details are not shown here."
      />

      {loading && <LoadingState label="Loading applications..." />}
      {error && <ApiErrorState error={error} onRetry={retry} />}

      {applications && (
        <DataTable<ApiDsaApplication>
          columns={[
            { key: 'ref', header: 'Reference', render: (a) => a.referenceCode },
            { key: 'name', header: 'Applicant', render: (a) => a.fullName },
            { key: 'product', header: 'Product', render: (a) => a.product.name },
            { key: 'amount', header: 'Requested', render: (a) => formatCurrencyINR(a.requestedAmount) },
            {
              key: 'stage',
              header: 'Stage',
              render: (a) => <Badge variant={statusToVariant(a.currentStage)}>{formatStatusLabel(a.currentStage)}</Badge>,
            },
            {
              key: 'status',
              header: 'Status',
              render: (a) => <Badge variant={statusToVariant(a.status)}>{formatStatusLabel(a.status)}</Badge>,
            },
            { key: 'date', header: 'Submitted', render: (a) => formatDate(a.createdAt) },
          ]}
          rows={applications}
          getRowKey={(a) => a.id}
          emptyTitle="No applications yet"
          emptyDescription="Once one of your referrals is converted to a loan application, it will appear here."
        />
      )}
    </div>
  )
}
