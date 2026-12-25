import {
  CalendarCheck,
  CheckSquare,
  FileCheck,
  IndianRupee,
  MapPin,
  ShieldCheck,
  Target,
  Users,
  Wallet,
} from 'lucide-react'
import { Card } from '../../components/ui/Card'
import { Badge } from '../../components/ui/Badge'
import { ButtonLink } from '../../components/ui/ButtonLink'
import { ProgressBar } from '../../components/ui/ProgressBar'
import { StatCard } from '../../components/ui/StatCard'
import { SkeletonCard } from '../../components/ui/Skeleton'
import { ApiErrorState } from '../../components/ui/ApiErrorState'
import { useAsync } from '../../hooks/useAsync'
import { useAuth } from '../../context/AuthContext'
import { officerApi } from '../../lib/officerApi'
import { formatCurrencyINR, formatDate } from '../../utils/format'
import { statusToVariant, formatStatusLabel } from '../../utils/statusBadge'

export function DashboardPage() {
  const { session } = useAuth()
  const { data, loading, error, retry } = useAsync(() => officerApi.getDashboard(), [])
  const { data: profile } = useAsync(() => officerApi.getProfile(), [])

  if (loading) {
    return (
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <SkeletonCard key={i} />
        ))}
      </div>
    )
  }

  if (error) return <ApiErrorState error={error} onRetry={retry} />
  if (!data) return null

  const firstName = session?.name?.split(' ')[0] ?? 'Officer'
  const completedVisits = data.todaysVisits.filter((v) => v.status === 'completed').length

  return (
    <div className="flex flex-col gap-6">
      <Card variant="dark" className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-heading text-xl font-bold">Welcome back, {firstName}</h2>
          <p className="mt-1 text-sm text-primary-100">
            Here is your field activity snapshot for today — {completedVisits} of{' '}
            {data.todaysVisitsCount} visits completed so far.
          </p>
        </div>
        {profile && (
          <div className="flex items-center gap-2 rounded-lg bg-white/10 px-3 py-2 text-sm">
            <MapPin className="size-4 shrink-0 text-gold-300" aria-hidden="true" />
            <span>
              {profile.branchName} • {profile.assignedArea}
            </span>
          </div>
        )}
      </Card>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <StatCard label="Assigned Leads" value={String(data.assignedLeadsCount)} icon={Users} />
        <StatCard
          label="Today's Visits"
          value={String(data.todaysVisitsCount)}
          icon={CalendarCheck}
          trend={`${completedVisits} completed`}
          trendDirection={completedVisits > 0 ? 'up' : 'neutral'}
        />
        <StatCard
          label="Pending Applications"
          value={String(data.pendingApplicationsCount)}
          icon={FileCheck}
        />
        <StatCard
          label="Collections Due Today"
          value={String(data.collectionsDueTodayCount)}
          icon={Wallet}
        />
        <StatCard
          label="Completed KYC"
          value={String(data.completedKycCount)}
          icon={ShieldCheck}
        />
        <StatCard
          label="Monthly Commission (est.)"
          value={formatCurrencyINR(data.monthlyCommission)}
          icon={IndianRupee}
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <div className="flex items-center justify-between">
            <h3 className="font-heading text-base font-semibold text-charcoal-900">
              Today's Visits
            </h3>
            <ButtonLink to="/officer/visits" variant="ghost" size="sm">
              View all →
            </ButtonLink>
          </div>
          {data.todaysVisits.length === 0 ? (
            <p className="mt-3 text-sm text-charcoal-500">No visits scheduled for today.</p>
          ) : (
            <ul className="mt-4 flex flex-col">
              {data.todaysVisits.map((visit, index) => (
                <li key={visit.id} className="relative flex gap-3 pb-5 last:pb-0">
                  <div className="flex flex-col items-center">
                    <span className="mt-1 size-2 shrink-0 rounded-full bg-primary-700" />
                    {index < data.todaysVisits.length - 1 && (
                      <span className="mt-1 w-px flex-1 bg-charcoal-100" />
                    )}
                  </div>
                  <div className="flex flex-1 items-start justify-between gap-3 text-sm">
                    <div>
                      <p className="font-medium text-charcoal-900">{visit.purpose}</p>
                      <p className="text-xs text-charcoal-500">
                        {formatDate(visit.scheduledDate)}
                      </p>
                    </div>
                    <Badge variant={statusToVariant(visit.status)}>
                      {formatStatusLabel(visit.status)}
                    </Badge>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card>
          <div className="flex items-center justify-between">
            <h3 className="font-heading text-base font-semibold text-charcoal-900">
              Recent Leads
            </h3>
            <ButtonLink to="/officer/leads" variant="ghost" size="sm">
              View all →
            </ButtonLink>
          </div>
          {data.recentLeads.length === 0 ? (
            <p className="mt-3 text-sm text-charcoal-500">No leads assigned yet.</p>
          ) : (
            <ul className="mt-4 flex flex-col gap-3">
              {data.recentLeads.map((lead) => (
                <li
                  key={lead.id}
                  className="flex items-start justify-between gap-3 rounded-lg px-2 py-2 text-sm transition-colors hover:bg-ivory-100"
                >
                  <div>
                    <p className="font-medium text-charcoal-900">{lead.fullName}</p>
                    <p className="text-xs text-charcoal-500">{lead.city}</p>
                  </div>
                  <Badge variant={statusToVariant(lead.status)}>
                    {formatStatusLabel(lead.status)}
                  </Badge>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <div className="flex items-center justify-between">
            <h3 className="flex items-center gap-2 font-heading text-base font-semibold text-charcoal-900">
              <CheckSquare className="size-4 text-primary-700" aria-hidden="true" />
              Open Tasks ({data.openTasksCount})
            </h3>
            <ButtonLink to="/officer/tasks" variant="ghost" size="sm">
              View all →
            </ButtonLink>
          </div>
          {data.openTasks.length === 0 ? (
            <p className="mt-3 text-sm text-charcoal-500">No open tasks. You're all caught up.</p>
          ) : (
            <ul className="mt-4 flex flex-col gap-3">
              {data.openTasks.map((task) => (
                <li key={task.id} className="flex items-start justify-between gap-3 text-sm">
                  <div>
                    <p className="font-medium text-charcoal-900">{task.title}</p>
                    {task.dueDate && <p className="text-xs text-charcoal-500">Due {formatDate(task.dueDate)}</p>}
                  </div>
                  <Badge variant={task.priority === 'high' ? 'danger' : 'neutral'}>
                    {formatStatusLabel(task.priority)}
                  </Badge>
                </li>
              ))}
            </ul>
          )}
          {!data.hasSubmittedTodayReport && (
            <ButtonLink to="/officer/work-reports" variant="outline" size="sm" className="mt-4 w-full justify-center">
              Submit Today's Work Report
            </ButtonLink>
          )}
        </Card>

        <Card>
          <div className="flex items-center justify-between">
            <h3 className="flex items-center gap-2 font-heading text-base font-semibold text-charcoal-900">
              <Target className="size-4 text-primary-700" aria-hidden="true" />
              Monthly Targets
            </h3>
            <ButtonLink to="/officer/performance" variant="ghost" size="sm">
              Details →
            </ButtonLink>
          </div>
          {data.targets.length === 0 ? (
            <p className="mt-3 text-sm text-charcoal-500">No targets configured for this period yet.</p>
          ) : (
            <div className="mt-4 flex flex-col gap-4">
              {data.targets.map((target) => (
                <ProgressBar
                  key={target.id}
                  percent={target.progressPercent ?? 0}
                  label={`${formatStatusLabel(target.metric)} — ${target.actualValue ?? 0} / ${target.targetValue}`}
                />
              ))}
            </div>
          )}
        </Card>
      </div>

      <Card>
        <h3 className="font-heading text-base font-semibold text-charcoal-900">Quick Actions</h3>
        <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-3">
          <ButtonLink to="/officer/leads" className="w-full justify-center">
            Add New Lead
          </ButtonLink>
          <ButtonLink to="/officer/collections" variant="outline" className="w-full justify-center">
            View Collections
          </ButtonLink>
          <ButtonLink to="/officer/applications" variant="outline" className="w-full justify-center">
            Review Applications
          </ButtonLink>
        </div>
      </Card>
    </div>
  )
}
