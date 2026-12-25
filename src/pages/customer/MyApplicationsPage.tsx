import { ClipboardList, Plus } from 'lucide-react'
import { Card } from '../../components/ui/Card'
import { Badge } from '../../components/ui/Badge'
import { ButtonLink } from '../../components/ui/ButtonLink'
import { Reveal } from '../../components/ui/Reveal'
import { EmptyState, LoadingState } from '../../components/ui/StateViews'
import { ApiErrorState } from '../../components/ui/ApiErrorState'
import { PortalPageHeader } from '../../components/layout/PortalPageHeader'
import { useAsync } from '../../hooks/useAsync'
import { customerApi } from '../../lib/customerApi'
import { formatCurrencyINR, formatDate } from '../../utils/format'
import { statusToVariant, formatStatusLabel } from '../../utils/statusBadge'

export function MyApplicationsPage() {
  const { data: applications, loading, error, retry } = useAsync(
    () => customerApi.listApplications(),
    [],
  )

  return (
    <div className="flex flex-col gap-6">
      <PortalPageHeader
        title="My Applications"
        description="Track every loan application you've submitted, from review to disbursement."
        actions={
          <ButtonLink to="/customer/loans/apply" className="flex items-center gap-1.5">
            <Plus className="size-4" aria-hidden="true" />
            Apply for New Loan
          </ButtonLink>
        }
      />

      {loading && <LoadingState label="Loading your applications..." />}
      {error && <ApiErrorState error={error} onRetry={retry} />}

      {applications &&
        (applications.length === 0 ? (
          <EmptyState
            icon={<ClipboardList className="size-6" aria-hidden="true" />}
            title="No applications yet"
            description="Once you apply for a loan, you'll be able to track its progress here."
            action={
              <ButtonLink to="/customer/loans/apply" size="sm">
                Apply for a Loan
              </ButtonLink>
            }
          />
        ) : (
          <div className="flex flex-col gap-3">
            {applications.map((application, index) => (
              <Reveal key={application.id} delayMs={Math.min(index * 50, 300)}>
                <Card interactive className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-heading text-sm font-semibold text-charcoal-900">
                        {application.product.name}
                      </p>
                      <Badge variant={statusToVariant(application.status)}>
                        {formatStatusLabel(application.status)}
                      </Badge>
                      <Badge variant={statusToVariant(application.currentStage)}>
                        {formatStatusLabel(application.currentStage)}
                      </Badge>
                    </div>
                    <p className="mt-1 text-xs text-charcoal-500">
                      {application.referenceCode} • {formatCurrencyINR(application.requestedAmount)} •{' '}
                      {application.tenureMonths} months • Submitted{' '}
                      {formatDate(application.createdAt)}
                    </p>
                  </div>
                  <ButtonLink to={`/customer/applications/${application.id}`} variant="outline" size="sm">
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
