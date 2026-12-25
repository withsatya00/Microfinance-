import {
  CalendarCheck,
  FileCheck,
  IndianRupee,
  ShieldCheck,
  Users,
  Wallet,
} from 'lucide-react'
import { Card } from '../../components/ui/Card'
import { Badge } from '../../components/ui/Badge'
import { ButtonLink } from '../../components/ui/ButtonLink'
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

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h2 className="font-heading text-xl font-bold text-charcoal-900">
          Welcome back, {session?.name?.split(' ')[0] ?? 'Officer'}
        </h2>
        <p className="text-sm text-charcoal-500">
          Here is your field activity snapshot for today.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <StatCard label="Assigned Leads" value={String(data.assignedLeadsCount)} icon={Users} />
        <StatCard
          label="Today's Visits"
          value={String(data.todaysVisitsCount)}
          icon={CalendarCheck}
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
            <ul className="mt-4 flex flex-col gap-3">
              {data.todaysVisits.map((visit) => (
                <li key={visit.id} className="flex items-start justify-between gap-3 text-sm">
                  <div>
                    <p className="font-medium text-charcoal-900">{visit.purpose}</p>
                    <p className="text-xs text-charcoal-500">
                      {formatDate(visit.scheduledDate)}
                    </p>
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
                <li key={lead.id} className="flex items-start justify-between gap-3 text-sm">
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
