import { Card } from '../../components/ui/Card'
import { Badge } from '../../components/ui/Badge'
import { ButtonLink } from '../../components/ui/ButtonLink'
import { Reveal } from '../../components/ui/Reveal'
import { EmptyState, LoadingState } from '../../components/ui/StateViews'
import { ApiErrorState } from '../../components/ui/ApiErrorState'
import { PortalPageHeader } from '../../components/layout/PortalPageHeader'
import { useAsync } from '../../hooks/useAsync'
import { officerApi } from '../../lib/officerApi'
import { statusToVariant, formatStatusLabel } from '../../utils/statusBadge'

export function CustomersPage() {
  const { data: customers, loading, error, retry } = useAsync(() => officerApi.listCustomers(), [])

  const withActiveLoan = (customers ?? []).filter((c) => c.loans.some((l) => l.status === 'active'))
  const kycPending = (customers ?? []).filter((c) => c.kycStatus !== 'verified')

  return (
    <div className="flex flex-col gap-6">
      <PortalPageHeader
        title="My Customers"
        description="Customers assigned to you for servicing."
      />

      {customers && customers.length > 0 && (
        <Reveal>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Card>
              <p className="text-xs text-charcoal-500">Total Customers</p>
              <p className="mt-1.5 font-heading text-xl font-bold text-charcoal-900">
                {customers.length}
              </p>
            </Card>
            <Card>
              <p className="text-xs text-charcoal-500">With Active Loan</p>
              <p className="mt-1.5 font-heading text-xl font-bold text-charcoal-900">
                {withActiveLoan.length}
              </p>
            </Card>
            <Card>
              <p className="text-xs text-charcoal-500">KYC Pending / Rejected</p>
              <p className="mt-1.5 font-heading text-xl font-bold text-gold-600">
                {kycPending.length}
              </p>
            </Card>
          </div>
        </Reveal>
      )}

      {loading && <LoadingState label="Loading customers..." />}
      {error && <ApiErrorState error={error} onRetry={retry} />}

      {customers &&
        (customers.length === 0 ? (
          <EmptyState title="No customers assigned" description="You have no assigned customers yet." />
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {customers.map((customer, index) => {
              const activeLoan = customer.loans.find((l) => l.status === 'active')
              return (
                <Reveal key={customer.id} delayMs={Math.min(index * 40, 320)}>
                  <Card interactive className="flex h-full flex-col">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-heading text-sm font-semibold text-charcoal-900">
                          {customer.user.name}
                        </p>
                        <p className="text-xs text-charcoal-500">{customer.mobile}</p>
                        <p className="text-xs text-charcoal-500">{customer.city}</p>
                      </div>
                      <Badge variant={statusToVariant(customer.kycStatus)}>
                        KYC {formatStatusLabel(customer.kycStatus)}
                      </Badge>
                    </div>
                    <p className="mt-3 text-xs text-charcoal-500">
                      {customer.loans.length} loan{customer.loans.length === 1 ? '' : 's'}
                      {activeLoan ? ` • ${activeLoan.status === 'active' ? 'Active loan' : ''}` : ''}
                    </p>
                    <ButtonLink
                      to={`/officer/customers/${customer.id}`}
                      variant="outline"
                      size="sm"
                      className="mt-4 w-full justify-center"
                    >
                      View Details
                    </ButtonLink>
                  </Card>
                </Reveal>
              )
            })}
          </div>
        ))}
    </div>
  )
}
