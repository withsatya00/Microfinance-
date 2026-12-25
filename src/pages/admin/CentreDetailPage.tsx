import { useParams } from 'react-router-dom'
import { Card } from '../../components/ui/Card'
import { Badge } from '../../components/ui/Badge'
import { ButtonLink } from '../../components/ui/ButtonLink'
import { Reveal } from '../../components/ui/Reveal'
import { LoadingState } from '../../components/ui/StateViews'
import { ApiErrorState } from '../../components/ui/ApiErrorState'
import { RequireAdminPermission } from '../../routes/RequireAdminPermission'
import { useAsync } from '../../hooks/useAsync'
import { adminApi } from '../../lib/adminApi'
import { formatDate } from '../../utils/format'

function CentreDetailContent() {
  const { id } = useParams<{ id: string }>()
  const { data: centre, loading, error, retry } = useAsync(() => adminApi.getAdminCentre(id ?? ''), [id])

  if (loading) return <LoadingState label="Loading centre..." />
  if (error) return <ApiErrorState error={error} onRetry={retry} />
  if (!centre) return null

  return (
    <div className="flex flex-col gap-6">
      <Reveal>
        <ButtonLink to="/admin/centres" variant="ghost" size="sm" className="mb-1 -ml-2">
          ← Back to Centres
        </ButtonLink>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-heading text-xl font-bold text-charcoal-900">{centre.name}</h2>
            <p className="mt-1 text-xs text-charcoal-500">
              {centre.branch.name} • {centre.village}, {centre.area} • Officer: {centre.assignedOfficer?.name ?? 'Unassigned'}
            </p>
          </div>
          <Badge variant={centre.status === 'active' ? 'success' : 'neutral'}>{centre.status}</Badge>
        </div>
      </Reveal>

      <Reveal delayMs={40}>
        <Card>
          <h3 className="font-heading text-base font-semibold text-charcoal-900">Groups</h3>
          <div className="mt-3 flex flex-col gap-2">
            {centre.groups.length === 0 ? (
              <p className="text-sm text-charcoal-500">No groups in this centre yet.</p>
            ) : (
              centre.groups.map((g) => (
                <ButtonLink key={g.id} to={`/admin/groups/${g.id}`} variant="outline" size="sm" className="flex items-center justify-between">
                  <span>{g.name} ({g.code})</span>
                  <Badge variant={g.status === 'active' ? 'success' : 'neutral'}>{g.status}</Badge>
                </ButtonLink>
              ))
            )}
          </div>
        </Card>
      </Reveal>

      <Reveal delayMs={80}>
        <Card>
          <h3 className="font-heading text-base font-semibold text-charcoal-900">Recent Meetings</h3>
          <div className="mt-3 flex flex-col gap-2">
            {centre.meetings.length === 0 ? (
              <p className="text-sm text-charcoal-500">No meetings scheduled yet.</p>
            ) : (
              centre.meetings.map((m) => (
                <div key={m.id} className="flex items-center justify-between rounded-lg bg-ivory-100 px-3 py-2 text-sm">
                  <span className="text-charcoal-700">{formatDate(m.scheduledDate)}</span>
                  <Badge>{m.status}</Badge>
                </div>
              ))
            )}
          </div>
        </Card>
      </Reveal>
    </div>
  )
}

export function CentreDetailPage() {
  return (
    <RequireAdminPermission permission="branches.view">
      <CentreDetailContent />
    </RequireAdminPermission>
  )
}
