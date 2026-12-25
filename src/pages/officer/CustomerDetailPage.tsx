import { useParams } from 'react-router-dom'
import { Card } from '../../components/ui/Card'
import { Badge } from '../../components/ui/Badge'
import { ButtonLink } from '../../components/ui/ButtonLink'
import { ProgressBar } from '../../components/ui/ProgressBar'
import { EmptyState, LoadingState } from '../../components/ui/StateViews'
import { ApiErrorState } from '../../components/ui/ApiErrorState'
import { useAsync } from '../../hooks/useAsync'
import { officerApi } from '../../lib/officerApi'
import { statusToVariant, formatStatusLabel } from '../../utils/statusBadge'
import { formatCurrencyINR, formatDate } from '../../utils/format'

export function CustomerDetailPage() {
  const { id } = useParams<{ id: string }>()
  const { data: customer, loading, error, retry } = useAsync(
    () => officerApi.getCustomer(id ?? ''),
    [id],
  )

  if (loading) return <LoadingState label="Loading customer..." />
  if (error) return <ApiErrorState error={error} onRetry={retry} />
  if (!customer) return null

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-heading text-xl font-bold text-charcoal-900">
            {customer.user.name}
          </h2>
          <p className="mt-1 text-xs text-charcoal-500">
            {customer.mobile} • {customer.city}, {customer.state}
          </p>
        </div>
        <Badge variant={statusToVariant(customer.kycStatus)}>
          KYC {formatStatusLabel(customer.kycStatus)}
        </Badge>
      </div>

      <Card>
        <h3 className="font-heading text-base font-semibold text-charcoal-900">
          Active Loan Summary
        </h3>
        {customer.loans.length === 0 ? (
          <p className="mt-3 text-sm text-charcoal-500">No loans on record.</p>
        ) : (
          <div className="mt-4 flex flex-col gap-4">
            {customer.loans.map((loan) => (
              <div key={loan.id} className="rounded-lg border border-charcoal-100 p-4">
                <div className="flex items-start justify-between gap-3">
                  <p className="font-heading text-sm font-semibold text-charcoal-900">
                    {loan.product?.name ?? 'Loan'}
                  </p>
                  <Badge variant={statusToVariant(loan.status)}>
                    {formatStatusLabel(loan.status)}
                  </Badge>
                </div>
                <div className="mt-3 grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
                  <div>
                    <p className="text-xs text-charcoal-500">Principal</p>
                    <p className="font-medium text-charcoal-900">
                      {formatCurrencyINR(loan.principal)}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-charcoal-500">EMI</p>
                    <p className="font-medium text-charcoal-900">
                      {formatCurrencyINR(loan.emi)}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-charcoal-500">Outstanding</p>
                    <p className="font-medium text-charcoal-900">
                      {formatCurrencyINR(loan.outstandingAmount)}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-charcoal-500">Next EMI</p>
                    <p className="font-medium text-charcoal-900">
                      {loan.nextEmiDate ? formatDate(loan.nextEmiDate) : '—'}
                    </p>
                  </div>
                </div>
                {loan.status !== 'pending' && (
                  <div className="mt-3">
                    <ProgressBar percent={loan.repaymentProgressPercent} label="Repayment Progress" />
                  </div>
                )}
                {loan.repayments && loan.repayments.some((r) => r.status === 'due') && (
                  <p className="mt-3 text-xs font-medium text-warning">
                    Repayment due — see Collections for details.
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </Card>

      <Card>
        <h3 className="font-heading text-base font-semibold text-charcoal-900">Visit History</h3>
        {!customer.fieldVisits || customer.fieldVisits.length === 0 ? (
          <EmptyState title="No visits yet" description="No field visits recorded for this customer." />
        ) : (
          <ul className="mt-4 flex flex-col gap-3">
            {customer.fieldVisits.map((visit) => (
              <li key={visit.id} className="flex items-start justify-between gap-3 text-sm">
                <div>
                  <p className="font-medium text-charcoal-900">{visit.purpose}</p>
                  <p className="text-xs text-charcoal-500">{formatDate(visit.scheduledDate)}</p>
                </div>
                <Badge variant={statusToVariant(visit.status)}>
                  {formatStatusLabel(visit.status)}
                </Badge>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card>
        <h3 className="font-heading text-base font-semibold text-charcoal-900">Support Notes</h3>
        {!customer.supportTickets || customer.supportTickets.length === 0 ? (
          <p className="mt-3 text-sm text-charcoal-500">No support tickets raised by this customer.</p>
        ) : (
          <ul className="mt-4 flex flex-col gap-2">
            {customer.supportTickets.map((ticket) => (
              <li key={ticket.id} className="flex items-center justify-between gap-3 text-sm">
                <span className="text-charcoal-700">{ticket.subject}</span>
                <Badge variant={statusToVariant(ticket.status)}>
                  {formatStatusLabel(ticket.status)}
                </Badge>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <ButtonLink to="/officer/customers" variant="outline" className="self-start">
        Back to Customers
      </ButtonLink>
    </div>
  )
}
