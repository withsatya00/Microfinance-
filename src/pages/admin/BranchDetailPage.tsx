import { useParams } from 'react-router-dom'
import { Building2, ClipboardList, CreditCard, Users } from 'lucide-react'
import { Card } from '../../components/ui/Card'
import { ButtonLink } from '../../components/ui/ButtonLink'
import { Reveal } from '../../components/ui/Reveal'
import { LoadingState } from '../../components/ui/StateViews'
import { ApiErrorState } from '../../components/ui/ApiErrorState'
import { ProgressBar } from '../../components/ui/ProgressBar'
import { PortalPageHeader } from '../../components/layout/PortalPageHeader'
import { RequireAdminPermission } from '../../routes/RequireAdminPermission'
import { useAsync } from '../../hooks/useAsync'
import { adminApi } from '../../lib/adminApi'
import { formatCurrencyINR, formatNumberIN } from '../../utils/format'

function KpiCard({ icon: Icon, label, value, sub }: { icon: typeof Users; label: string; value: string; sub?: string }) {
  return (
    <Card className="flex items-start gap-3">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary-50 text-primary-700">
        <Icon className="size-5" aria-hidden="true" />
      </span>
      <div className="min-w-0">
        <p className="text-xs font-medium text-charcoal-500">{label}</p>
        <p className="mt-1 font-heading text-lg font-semibold text-charcoal-900">{value}</p>
        {sub && <p className="mt-0.5 text-xs text-charcoal-400">{sub}</p>}
      </div>
    </Card>
  )
}

function BranchDetailContent() {
  const { id } = useParams<{ id: string }>()
  const { data, loading, error, retry } = useAsync(() => adminApi.getBranchDashboard(id ?? ''), [id])

  if (loading) return <LoadingState label="Loading branch dashboard..." />
  if (error) return <ApiErrorState error={error} onRetry={retry} />
  if (!data) return null

  return (
    <div className="flex flex-col gap-6">
      <Reveal>
        <ButtonLink to="/admin/branches" variant="ghost" size="sm" className="mb-1 -ml-2">
          ← Back to Branches
        </ButtonLink>
        <PortalPageHeader title={data.branch.name} description="Branch-scoped portfolio, same KPI shape as the executive dashboard." />
      </Reveal>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Reveal delayMs={0}>
          <KpiCard icon={Users} label="Customers" value={formatNumberIN(data.customers.total)} />
        </Reveal>
        <Reveal delayMs={40}>
          <KpiCard icon={CreditCard} label="Active Loans" value={formatNumberIN(data.loans.activeCount)} sub={`${formatCurrencyINR(data.loans.outstandingPortfolio)} outstanding`} />
        </Reveal>
        <Reveal delayMs={80}>
          <KpiCard icon={ClipboardList} label="Applications" value={formatNumberIN(data.applications.total)} sub={`${data.applications.pendingApprovals} pending`} />
        </Reveal>
        <Reveal delayMs={120}>
          <KpiCard icon={Building2} label="Network" value={`${data.network.officers} officers`} sub={`${data.network.centres} centres, ${data.network.groups} groups`} />
        </Reveal>
      </div>

      <Reveal delayMs={160}>
        <Card>
          <p className="font-heading text-sm font-semibold text-charcoal-900">Portfolio at Risk</p>
          <div className="mt-4 flex flex-col gap-3">
            <ProgressBar percent={data.portfolioRisk.par30} label="PAR 30" />
            <ProgressBar percent={data.portfolioRisk.par60} label="PAR 60" />
            <ProgressBar percent={data.portfolioRisk.par90} label="PAR 90" />
          </div>
        </Card>
      </Reveal>
    </div>
  )
}

export function BranchDetailPage() {
  return (
    <RequireAdminPermission permission="dashboard.view">
      <BranchDetailContent />
    </RequireAdminPermission>
  )
}
