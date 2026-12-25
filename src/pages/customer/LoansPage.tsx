import { useState } from 'react'
import { Plus } from 'lucide-react'
import { Card } from '../../components/ui/Card'
import { Badge } from '../../components/ui/Badge'
import { Tabs } from '../../components/ui/Tabs'
import { ButtonLink } from '../../components/ui/ButtonLink'
import { ProgressBar } from '../../components/ui/ProgressBar'
import { EmptyState } from '../../components/ui/StateViews'
import { formatCurrencyINR } from '../../utils/format'
import { statusToVariant, formatStatusLabel } from '../../utils/statusBadge'
import { customerLoans, type LoanStatus } from '../../data/customerMockData'

const tabItems: { value: LoanStatus; label: string }[] = [
  { value: 'active', label: 'Active' },
  { value: 'pending', label: 'Pending' },
  { value: 'closed', label: 'Closed' },
]

export function LoansPage() {
  const [tab, setTab] = useState<LoanStatus>('active')
  const filteredLoans = customerLoans.filter((loan) => loan.status === tab)

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-heading text-xl font-bold text-charcoal-900">My Loans</h2>
          <p className="text-sm text-charcoal-500">View and manage all your loan accounts.</p>
        </div>
        <ButtonLink to="/customer/loans/apply" className="flex items-center gap-1.5">
          <Plus className="size-4" aria-hidden="true" />
          Apply for New Loan
        </ButtonLink>
      </div>

      <Tabs items={tabItems} value={tab} onChange={(next) => setTab(next)} className="max-w-md" />

      {filteredLoans.length === 0 ? (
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
          {filteredLoans.map((loan) => (
            <Card key={loan.id} className="flex flex-col">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs text-charcoal-500">{loan.id.toUpperCase()}</p>
                  <h3 className="mt-0.5 font-heading text-base font-semibold text-charcoal-900">
                    {loan.productName}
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
          ))}
        </div>
      )}
    </div>
  )
}
