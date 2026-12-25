import { useEffect, useState } from 'react'
import { Card } from '../../components/ui/Card'
import { Badge } from '../../components/ui/Badge'
import { ButtonLink } from '../../components/ui/ButtonLink'
import { Reveal } from '../../components/ui/Reveal'
import { EmptyState, LoadingState } from '../../components/ui/StateViews'
import { ApiErrorState } from '../../components/ui/ApiErrorState'
import { PortalPageHeader } from '../../components/layout/PortalPageHeader'
import { AdminPagination } from '../../components/admin/AdminPagination'
import { RequireAdminPermission } from '../../routes/RequireAdminPermission'
import { adminApi, type ApiAdminOfficer } from '../../lib/adminApi'
import { ApiClientError } from '../../lib/apiTypes'

function OfficersContent() {
  const [items, setItems] = useState<ApiAdminOfficer[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<ApiClientError | null>(null)
  const pageSize = 15

  useEffect(() => {
    adminApi
      .listAdminOfficers({ page, pageSize })
      .then((result) => {
        setItems(result.items)
        setTotal(result.total)
      })
      .catch((err: unknown) => setError(err instanceof ApiClientError ? err : new ApiClientError('server', 0, 'UNKNOWN_ERROR', 'Something went wrong.')))
      .finally(() => setLoading(false))
  }, [page])

  return (
    <div className="flex flex-col gap-6">
      <PortalPageHeader title="Field Officers" description="Officer directory, workload, branch assignment and lifecycle." />

      {loading && <LoadingState label="Loading officers..." />}
      {error && <ApiErrorState error={error} onRetry={() => setPage((p) => p)} />}

      {!loading &&
        !error &&
        (items.length === 0 ? (
          <EmptyState title="No officers found" description="No officers in your authorized scope." />
        ) : (
          <div className="flex flex-col gap-3">
            {items.map((officer, index) => (
              <Reveal key={officer.id} delayMs={Math.min(index * 30, 300)}>
                <Card interactive className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-heading text-sm font-semibold text-charcoal-900">{officer.name}</p>
                      <Badge variant={officer.officerProfile?.isActive ? 'success' : 'neutral'}>
                        {officer.officerProfile?.isActive ? 'Active' : 'Suspended'}
                      </Badge>
                    </div>
                    <p className="mt-1 text-xs text-charcoal-500">
                      {officer.officerProfile?.employeeCode} • {officer.officerProfile?.branch?.name ?? 'Unassigned branch'}
                    </p>
                    <p className="mt-1 text-xs text-charcoal-500">
                      {officer._count.assignedCustomers} customers • {officer._count.assignedCentres} centres • {officer._count.assignedGroups} groups
                    </p>
                  </div>
                  <ButtonLink to={`/admin/officers/${officer.id}`} variant="outline" size="sm">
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

export function OfficersPage() {
  return (
    <RequireAdminPermission permission="branches.view">
      <OfficersContent />
    </RequireAdminPermission>
  )
}
