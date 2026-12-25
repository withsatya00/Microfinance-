import { Card } from '../../components/ui/Card'
import { Badge } from '../../components/ui/Badge'
import { ButtonLink } from '../../components/ui/ButtonLink'
import { Reveal } from '../../components/ui/Reveal'
import { EmptyState, LoadingState } from '../../components/ui/StateViews'
import { ApiErrorState } from '../../components/ui/ApiErrorState'
import { PortalPageHeader } from '../../components/layout/PortalPageHeader'
import { RequireAdminPermission } from '../../routes/RequireAdminPermission'
import { useAsync } from '../../hooks/useAsync'
import { adminApi } from '../../lib/adminApi'

function CentresContent() {
  const { data: centres, loading, error, retry } = useAsync(() => adminApi.listAdminCentres(), [])

  return (
    <div className="flex flex-col gap-6">
      <PortalPageHeader title="Centres & Groups" description="Centre/village directory, officer assignment, and JLG/SHG group oversight." />

      {loading && <LoadingState label="Loading centres..." />}
      {error && <ApiErrorState error={error} onRetry={retry} />}

      {!loading &&
        !error &&
        ((centres ?? []).length === 0 ? (
          <EmptyState title="No centres found" description="No centres in your authorized scope." />
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {(centres ?? []).map((centre, index) => (
              <Reveal key={centre.id} delayMs={Math.min(index * 30, 300)}>
                <Card interactive className="flex h-full flex-col">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-heading text-sm font-semibold text-charcoal-900">{centre.name}</p>
                      <p className="text-xs text-charcoal-500">{centre.village}, {centre.area}</p>
                    </div>
                    <Badge variant={centre.status === 'active' ? 'success' : 'neutral'}>{centre.status}</Badge>
                  </div>
                  <p className="mt-3 text-xs text-charcoal-500">
                    {centre.branch.name} • Officer: {centre.assignedOfficer?.name ?? 'Unassigned'} • {centre.groups.length} group{centre.groups.length === 1 ? '' : 's'}
                  </p>
                  <ButtonLink to={`/admin/centres/${centre.id}`} variant="outline" size="sm" className="mt-4 w-full justify-center">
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

export function CentresPage() {
  return (
    <RequireAdminPermission permission="branches.view">
      <CentresContent />
    </RequireAdminPermission>
  )
}
