import { useState } from 'react'
import { Plus } from 'lucide-react'
import { Card } from '../../components/ui/Card'
import { Badge } from '../../components/ui/Badge'
import { Tabs } from '../../components/ui/Tabs'
import { ButtonLink } from '../../components/ui/ButtonLink'
import { ProgressBar } from '../../components/ui/ProgressBar'
import { Reveal } from '../../components/ui/Reveal'
import { EmptyState, LoadingState } from '../../components/ui/StateViews'
import { ApiErrorState } from '../../components/ui/ApiErrorState'
import { PortalPageHeader } from '../../components/layout/PortalPageHeader'
import { formatCurrencyINR } from '../../utils/format'
import { statusToVariant, formatStatusLabel } from '../../utils/statusBadge'
import { useAsync } from '../../hooks/useAsync'
import { customerApi } from '../../lib/customerApi'

type LoanStatus = 'active' | 'pending' | 'closed'

const tabItems: { value: LoanStatus; label: string }[] = [
  { value: 'active', label: 'Active' },
  { value: 'pending', label: 'Pending' },
  { value: 'closed', label: 'Closed' },
]

export function LoansPage() {
  const [tab, setTab] = useState<LoanStatus>('active')
  const { data: loans, loading, error, retry } = useAsync(() => customerApi.listLoans(), [])

  const filteredLoans = (loans ?? []).filter((loan) => loan.status === tab)
  const activeLoans = (loans ?? []).filter((loan) => loan.status === 'active')
  const totalActivePrincipal = activeLoans.reduce((sum, loan) => sum + loan.principal, 0)
  const totalActiveEmi = activeLoans.reduce((sum, loan) => sum + (loan.emi ?? 0), 0)

  return (
    <div className="flex flex-col gap-6">
      <PortalPageHeader
        title="My Loans"
        description="View and manage all your loan accounts."
        actions={
          <ButtonLink to="/customer/loans/apply" className="flex items-center gap-1.5">
            <Plus className="size-4" aria-hidden="true" />
            Apply for New Loan
          </ButtonLink>
        }
      />

      {loans && loans.length > 0 && (
        <Reveal>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Card>
              <p className="text-xs text-charcoal-500">Active Loans</p>
              <p className="mt-1.5 font-heading text-xl font-bold text-charcoal-900">
                {activeLoans.length}
              </p>
            </Card>
            <Card>
              <p className="text-xs text-charcoal-500">Active Principal Outstanding</p>
              <p className="mt-1.5 font-heading text-xl font-bold text-charcoal-900">
                {formatCurrencyINR(totalActivePrincipal)}
              </p>
            </Card>
            <Card>
              <p className="text-xs text-charcoal-500">Total Monthly EMI</p>
              <p className="mt-1.5 font-heading text-xl font-bold text-primary-700">
                {formatCurrencyINR(totalActiveEmi)}
              </p>
            </Card>
          </div>
        </Reveal>
      )}

      <Tabs items={tabItems} value={tab} onChange={(next) => setTab(next)} className="max-w-md" />

      {loading && <LoadingState label="Loading your loans..." />}
      {error && <ApiErrorState error={error} onRetry={retry} />}

      {loans &&
        (filteredLoans.length === 0 ? (
          <EmptyState
            title={`No ${tab} loans`}
            description={`You don't have any ${tab} loans at the moment.`}
            action={
              tab !== 'active' ? undefined : (
                <ButtonLink to="/customer/loans/apply" size="sm">
                  Apply for a Loan
                </ButtonLink>
              )
            }
          />
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            {filteredLoans.map((loan, index) => (
              <Reveal key={loan.id} delayMs={index * 60}>
                <Card interactive className="flex h-full flex-col">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs text-charcoal-500">
                        {loan.id.slice(0, 10).toUpperCase()}
                      </p>
                      <h3 className="mt-0.5 font-heading text-base font-semibold text-charcoal-900">
                        {loan.product?.name ?? 'Loan'}
                      </h3>
                    </div>
                    <Badge variant={statusToVariant(loan.status)}>
                      {formatStatusLabel(loan.status)}
                    </Badge>
                  </div>

                  <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
                    <div>
                      <p className="text-xs text-charcoal-500">Principal</p>
                      <p className="font-medium text-charcoal-900">
                        {formatCurrencyINR(loan.principal)}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-charcoal-500">EMI</p>
                      <p className="font-medium text-charcoal-900">
                        {loan.emi ? formatCurrencyINR(loan.emi) : '—'}
                      </p>
                    </div>
                  </div>

                  {loan.status !== 'pending' && (
                    <div className="mt-4">
                      <ProgressBar percent={loan.repaymentProgressPercent} label="Repaid" />
                    </div>
                  )}

                  <ButtonLink
                    to={`/customer/loans/${loan.id}`}
                    variant="outline"
                    size="sm"
                    className="mt-5 w-full justify-center"
                  >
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
