import { useState } from 'react'
import { Download } from 'lucide-react'
import { Card } from '../../components/ui/Card'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { ButtonLink } from '../../components/ui/ButtonLink'
import { DataTable } from '../../components/ui/DataTable'
import { Reveal } from '../../components/ui/Reveal'
import { LoadingState } from '../../components/ui/StateViews'
import { ApiErrorState } from '../../components/ui/ApiErrorState'
import { PortalPageHeader } from '../../components/layout/PortalPageHeader'
import { useAsync } from '../../hooks/useAsync'
import { useToast } from '../../context/ToastContext'
import { ApiClientError } from '../../lib/apiTypes'
import { officerApi, type ApiCollectionReport } from '../../lib/officerApi'
import { formatCurrencyINR } from '../../utils/format'
import { statusToVariant, formatStatusLabel } from '../../utils/statusBadge'

type LoanReportRow = ApiCollectionReport['loans'][number]

export function CollectionReportsPage() {
  const { data: report, loading, error, retry } = useAsync(() => officerApi.getCollectionReports(), [])
  const [isExporting, setIsExporting] = useState(false)
  const { showToast } = useToast()

  const handleExportCsv = async () => {
    setIsExporting(true)
    try {
      await officerApi.downloadCollectionReportsCsv()
    } catch (err) {
      showToast(err instanceof ApiClientError ? err.message : 'Could not export the report.', 'error')
    } finally {
      setIsExporting(false)
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <PortalPageHeader
        title="Collection Reports"
        description="Portfolio at risk, collection efficiency and loan-level overdue detail for the last 30 days."
        actions={
          <>
            <Button
              variant="outline"
              className="flex items-center gap-1.5"
              loading={isExporting}
              onClick={handleExportCsv}
            >
              <Download className="size-4" aria-hidden="true" />
              Export CSV
            </Button>
            <ButtonLink to="/officer/collections" variant="ghost">
              Back to Collections
            </ButtonLink>
          </>
        }
      />

      {loading && <LoadingState label="Loading collection report..." />}
      {error && <ApiErrorState error={error} onRetry={retry} />}

      {report && (
        <>
          <Reveal>
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
              <Card>
                <p className="text-xs text-charcoal-500">Total Outstanding</p>
                <p className="mt-1.5 font-heading text-lg font-bold text-charcoal-900">
                  {formatCurrencyINR(report.par.totalOutstanding)}
                </p>
              </Card>
              <Card variant="accent">
                <p className="text-xs text-charcoal-500">Collection Efficiency</p>
                <p className="mt-1.5 font-heading text-lg font-bold text-primary-700">
                  {report.collectionEfficiencyPercent}%
                </p>
              </Card>
              <Card>
                <p className="text-xs text-charcoal-500">PAR 30</p>
                <p className="mt-1.5 font-heading text-lg font-bold text-charcoal-900">
                  {report.par.par30}%
                </p>
              </Card>
              <Card>
                <p className="text-xs text-charcoal-500">PAR 60</p>
                <p className="mt-1.5 font-heading text-lg font-bold text-charcoal-900">
                  {report.par.par60}%
                </p>
              </Card>
              <Card className="border-danger/30">
                <p className="text-xs text-charcoal-500">PAR 90</p>
                <p className="mt-1.5 font-heading text-lg font-bold text-danger">
                  {report.par.par90}%
                </p>
              </Card>
            </div>
          </Reveal>

          <Reveal delayMs={60}>
            <Card>
              <h3 className="font-heading text-base font-semibold text-charcoal-900">
                Loan-wise Overdue Detail
              </h3>
              <div className="mt-4">
                <DataTable<LoanReportRow>
                  columns={[
                    { key: 'customer', header: 'Customer', render: (r) => r.customerName },
                    { key: 'product', header: 'Product', render: (r) => r.productName },
                    {
                      key: 'status',
                      header: 'Status',
                      render: (r) => (
                        <Badge variant={statusToVariant(r.status)}>
                          {formatStatusLabel(r.status)}
                        </Badge>
                      ),
                    },
                    {
                      key: 'outstanding',
                      header: 'Outstanding',
                      render: (r) => formatCurrencyINR(r.outstandingAmount),
                    },
                    { key: 'dpd', header: 'DPD', render: (r) => r.dpd },
                    {
                      key: 'parBucket',
                      header: 'PAR Bucket',
                      render: (r) => (
                        <Badge variant={r.parBucket === '0' ? 'success' : 'warning'}>
                          {r.parBucket}
                        </Badge>
                      ),
                    },
                  ]}
                  rows={report.loans}
                  getRowKey={(r) => r.loanId}
                  emptyTitle="No loans to report"
                />
              </div>
            </Card>
          </Reveal>
        </>
      )}
    </div>
  )
}
