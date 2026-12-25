import { Building2, MapPin } from 'lucide-react'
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

export function CentresPage() {
  const { data: centres, loading, error, retry } = useAsync(() => officerApi.listCentres(), [])

  return (
    <div className="flex flex-col gap-6">
      <PortalPageHeader
        title="Centres"
        description="Branch-linked centres assigned to you, each organising one or more JLG/SHG groups."
      />

      {loading && <LoadingState label="Loading centres..." />}
      {error && <ApiErrorState error={error} onRetry={retry} />}

      {centres &&
        (centres.length === 0 ? (
          <EmptyState
            icon={<Building2 className="size-6" aria-hidden="true" />}
            title="No centres assigned"
            description="You have no centres assigned to you yet."
          />
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            {centres.map((centre, index) => (
              <Reveal key={centre.id} delayMs={Math.min(index * 60, 300)}>
                <Card interactive className="flex h-full flex-col">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-xs text-charcoal-500">{centre.code}</p>
                      <h3 className="mt-0.5 font-heading text-base font-semibold text-charcoal-900">
                        {centre.name}
                      </h3>
                    </div>
                    <Badge variant={statusToVariant(centre.status)}>
                      {formatStatusLabel(centre.status)}
                    </Badge>
                  </div>
                  <p className="mt-2 flex items-center gap-1.5 text-xs text-charcoal-500">
                    <MapPin className="size-3.5 shrink-0" aria-hidden="true" />
                    {centre.village}, {centre.area}
                  </p>
                  <p className="mt-1 text-xs text-charcoal-500">{centre.branch.name}</p>
                  <div className="mt-4 flex-1 border-t border-charcoal-100 pt-3 text-xs text-charcoal-500">
                    {centre.groups.length} group{centre.groups.length === 1 ? '' : 's'}
                  </div>
                  <ButtonLink
                    to={`/officer/centres/${centre.id}`}
                    variant="outline"
                    size="sm"
                    className="mt-4 w-full justify-center"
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
