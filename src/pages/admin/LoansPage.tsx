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
import { AdminPagination } from '../../components/admin/AdminPagination'
import { RequireAdminPermission } from '../../routes/RequireAdminPermission'
import { useToast } from '../../context/ToastContext'
import { adminApi, type ApiAdminLoan } from '../../lib/adminApi'
import { ApiClientError } from '../../lib/apiTypes'
import { statusToVariant, formatStatusLabel } from '../../utils/statusBadge'
import { formatCurrencyINR, formatDate } from '../../utils/format'

function LoansContent() {
  const { showToast } = useToast()
  const [items, setItems] = useState<ApiAdminLoan[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [status, setStatus] = useState<'active' | 'closed' | 'all'>('active')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<ApiClientError | null>(null)
  const [reloadToken, setReloadToken] = useState(0)

  const pageSize = 15

  useEffect(() => {
    adminApi
      .listLoans({ status, page, pageSize })
      .then((result) => {
        setItems(result.items)
        setTotal(result.total)
      })
      .catch((err: unknown) => setError(err instanceof ApiClientError ? err : new ApiClientError('server', 0, 'UNKNOWN_ERROR', 'Something went wrong.')))
      .finally(() => setLoading(false))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reloadToken, page])

  const applyFilters = () => {
    setLoading(true)
    setError(null)
    setPage(1)
    setReloadToken((t) => t + 1)
  }

  const handleExport = async () => {
    try {
      await adminApi.exportLoansCsv()
    } catch {
      showToast('Could not export loans.', 'error')
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <PortalPageHeader
        title="Loans"
        description="Active and closed loans — repayment schedules, ledgers, outstanding balances and NOC access."
        actions={
          <Button variant="outline" size="sm" onClick={handleExport}>
            Export CSV
          </Button>
        }
      />

      <Card className="flex flex-wrap items-end gap-3">
        <Select id="loan-status-filter" label="Status" value={status} onChange={(e) => setStatus(e.target.value as 'active' | 'closed' | 'all')}>
          <option value="active">Active</option>
          <option value="closed">Closed</option>
          <option value="all">All</option>
        </Select>
        <Button size="sm" onClick={applyFilters}>
          Apply
        </Button>
      </Card>

      {loading && <LoadingState label="Loading loans..." />}
      {error && <ApiErrorState error={error} onRetry={applyFilters} />}

      {!loading &&
        !error &&
        (items.length === 0 ? (
          <EmptyState title="No loans found" description="Try adjusting your filters." />
        ) : (
          <div className="flex flex-col gap-3">
            {items.map((loan, index) => (
              <Reveal key={loan.id} delayMs={Math.min(index * 30, 300)}>
                <Card interactive className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-heading text-sm font-semibold text-charcoal-900">{loan.customer.user.name}</p>
                      <Badge variant={statusToVariant(loan.status)}>{formatStatusLabel(loan.status)}</Badge>
                    </div>
                    <p className="mt-1 text-xs text-charcoal-500">
                      {loan.product.name} • {formatCurrencyINR(loan.principal)} principal • {formatCurrencyINR(loan.outstandingAmount)} outstanding
                    </p>
                    <p className="mt-1 text-xs text-charcoal-500">
                      {loan.disbursedAt ? `Disbursed ${formatDate(loan.disbursedAt)}` : ''}
                      {loan.closedAt ? ` • Closed ${formatDate(loan.closedAt)}` : ''}
                    </p>
                  </div>
                  <ButtonLink to={`/admin/loans/${loan.id}`} variant="outline" size="sm">
                    View Details
                  </ButtonLink>
                </Card>
              </Reveal>
            ))}
          </div>
        ))}

      <AdminPagination page={page} pageSize={pageSize} total={total} onPageChange={setPage} />
    </div>
  )
}

export function LoansPage() {
  return (
    <RequireAdminPermission permission="loans.view">
      <LoansContent />
    </RequireAdminPermission>
  )
}
