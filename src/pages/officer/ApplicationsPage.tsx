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
import { formatCurrencyINR, formatDate } from '../../utils/format'

export function ApplicationsPage() {
  const {
    data: applications,
    loading,
    error,
    retry,
  } = useAsync(() => officerApi.listApplications(), [])

  return (
    <div className="flex flex-col gap-6">
      <PortalPageHeader
        title="Loan Applications"
        description="Applications assigned to you for field verification and review."
      />

      {loading && <LoadingState label="Loading applications..." />}
      {error && <ApiErrorState error={error} onRetry={retry} />}

      {applications &&
        (applications.length === 0 ? (
          <EmptyState
            title="No applications assigned"
            description="You have no applications to review."
          />
        ) : (
          <div className="flex flex-col gap-3">
            {applications.map((application, index) => (
              <Reveal key={application.id} delayMs={Math.min(index * 40, 320)}>
                <Card
                  interactive
                  className="flex flex-wrap items-center justify-between gap-3"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-heading text-sm font-semibold text-charcoal-900">
                        {application.fullName}
                      </p>
                      <Badge variant={statusToVariant(application.status)}>
                        {formatStatusLabel(application.status)}
                      </Badge>
                    </div>
                    <p className="mt-1 text-xs text-charcoal-500">
                      {application.referenceCode} • {application.product.name} •{' '}
                      {formatCurrencyINR(application.requestedAmount)}
                    </p>
                    <p className="mt-1 text-xs text-charcoal-500">
                      Stage: {formatStatusLabel(application.currentStage)} • Submitted{' '}
                      {formatDate(application.createdAt)}
                    </p>
                  </div>
                  <ButtonLink
                    to={`/officer/applications/${application.id}`}
                    variant="outline"
                    size="sm"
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
