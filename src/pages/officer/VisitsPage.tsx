import { Card } from '../../components/ui/Card'
import { Badge } from '../../components/ui/Badge'
import { ButtonLink } from '../../components/ui/ButtonLink'
import { EmptyState, LoadingState } from '../../components/ui/StateViews'
import { ApiErrorState } from '../../components/ui/ApiErrorState'
import { useAsync } from '../../hooks/useAsync'
import { officerApi } from '../../lib/officerApi'
import { statusToVariant, formatStatusLabel } from '../../utils/statusBadge'
import { formatDate } from '../../utils/format'

export function VisitsPage() {
  const { data: visits, loading, error, retry } = useAsync(() => officerApi.listVisits(), [])

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h2 className="font-heading text-xl font-bold text-charcoal-900">Field Visits</h2>
        <p className="text-sm text-charcoal-500">Your scheduled and past customer visits.</p>
      </div>

      {loading && <LoadingState label="Loading visits..." />}
      {error && <ApiErrorState error={error} onRetry={retry} />}

      {visits &&
        (visits.length === 0 ? (
          <EmptyState title="No visits scheduled" description="You have no field visits yet." />
        ) : (
          <div className="flex flex-col gap-3">
            {visits.map((visit) => (
              <Card key={visit.id} className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-heading text-sm font-semibold text-charcoal-900">
                      {visit.customer?.user.name ?? 'Customer'}
                    </p>
                    <Badge variant={statusToVariant(visit.status)}>
                      {formatStatusLabel(visit.status)}
                    </Badge>
                  </div>
                  <p className="mt-1 text-xs text-charcoal-500">{visit.purpose}</p>
                  <p className="mt-1 text-xs text-charcoal-500">
                    {formatDate(visit.scheduledDate)}
                  </p>
                </div>
                <ButtonLink to={`/officer/visits/${visit.id}`} variant="outline" size="sm">
                  View Details
                </ButtonLink>
              </Card>
            ))}
          </div>
        ))}
    </div>
  )
}
