import { useEffect, useState } from 'react'
import {
  Banknote,
  Building2,
  ClipboardList,
  CreditCard,
  Handshake,
  PiggyBank,
  TrendingUp,
  Users,
  Users2,
  Wallet,
} from 'lucide-react'
import { Card } from '../../components/ui/Card'
import { Reveal } from '../../components/ui/Reveal'
import { LoadingState } from '../../components/ui/StateViews'
import { ApiErrorState } from '../../components/ui/ApiErrorState'
import { ProgressBar } from '../../components/ui/ProgressBar'
import { PortalPageHeader } from '../../components/layout/PortalPageHeader'
import { RequireAdminPermission } from '../../routes/RequireAdminPermission'
import { adminApi, type ApiAdminDashboard, type ApiBranch } from '../../lib/adminApi'
import { formatCurrencyINR, formatNumberIN, formatDate } from '../../utils/format'
import { useAuth } from '../../context/AuthContext'
import { ApiClientError } from '../../lib/apiTypes'

function todayISO(): string {
  return new Date().toISOString().slice(0, 10)
}
function firstOfMonthISO(): string {
  const now = new Date()
  return new Date(now.getFullYear(), now.getMonth(), 1).toISOString().slice(0, 10)
}

function KpiCard({
  icon: Icon,
  label,
  value,
  sub,
}: {
  icon: typeof Users
  label: string
  value: string
  sub?: string
}) {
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

function DashboardContent() {
  const { session } = useAuth()
  const [from, setFrom] = useState(firstOfMonthISO())
  const [to, setTo] = useState(todayISO())
  const [branchId, setBranchId] = useState<string>('')
  const [branches, setBranches] = useState<ApiBranch[]>([])
  const [data, setData] = useState<ApiAdminDashboard | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<ApiClientError | null>(null)

  const isBranchScoped = Boolean(session?.branchId)
  const [reloadToken, setReloadToken] = useState(0)

  useEffect(() => {
    if (!isBranchScoped) {
      adminApi.listBranches().then(setBranches).catch(() => undefined)
    }
  }, [isBranchScoped])

  // Mirrors the useApiNotifications/useDsaNotifications convention elsewhere
  // in this app: the effect never calls setState synchronously at its own
  // top level — loading/error already start correct, and re-fetching (the
  // "Apply" button) sets them from the click handler, not from here.
  useEffect(() => {
    adminApi
      .getDashboard({ from, to, branchId: isBranchScoped ? undefined : branchId || undefined })
      .then(setData)
      .catch((err: unknown) => {
        setError(err instanceof ApiClientError ? err : new ApiClientError('server', 0, 'UNKNOWN_ERROR', 'Something went wrong.'))
      })
      .finally(() => setLoading(false))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reloadToken])

  const load = () => {
    setLoading(true)
    setError(null)
    setReloadToken((t) => t + 1)
  }

  return (
    <div className="flex flex-col gap-6">
      <PortalPageHeader
        title="Executive Dashboard"
        description={
          data?.scope.orgWide
            ? 'Portfolio-wide view across every branch.'
            : 'Scoped to your assigned branch.'
        }
      />

      <Card className="flex flex-wrap items-end gap-3">
        <label className="flex flex-col gap-1 text-xs text-charcoal-600">
          From
          <input
            type="date"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
            className="rounded-lg border border-charcoal-200 px-2 py-1.5 text-sm"
          />
        </label>
        <label className="flex flex-col gap-1 text-xs text-charcoal-600">
          To
          <input
            type="date"
            value={to}
            onChange={(e) => setTo(e.target.value)}
            className="rounded-lg border border-charcoal-200 px-2 py-1.5 text-sm"
          />
        </label>
        {!isBranchScoped && (
          <label className="flex flex-col gap-1 text-xs text-charcoal-600">
            Branch
            <select
              value={branchId}
              onChange={(e) => setBranchId(e.target.value)}
              className="rounded-lg border border-charcoal-200 px-2 py-1.5 text-sm"
            >
              <option value="">All branches</option>
              {branches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          </label>
        )}
        <button
          type="button"
          onClick={load}
          className="rounded-lg bg-primary-700 px-4 py-2 text-sm font-medium text-white hover:bg-primary-800 cursor-pointer"
        >
          Apply
        </button>
      </Card>

      {loading && <LoadingState label="Loading dashboard..." />}
      {error && <ApiErrorState error={error} onRetry={load} />}

      {!loading && !error && data && (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Reveal delayMs={0}>
              <KpiCard icon={Users} label="Customers" value={formatNumberIN(data.customers.total)} />
            </Reveal>
            <Reveal delayMs={40}>
              <KpiCard
                icon={CreditCard}
                label="Active Loans"
                value={formatNumberIN(data.loans.activeCount)}
                sub={`${formatCurrencyINR(data.loans.outstandingPortfolio)} outstanding`}
              />
            </Reveal>
            <Reveal delayMs={80}>
              <KpiCard
                icon={ClipboardList}
                label="Applications"
                value={formatNumberIN(data.applications.total)}
                sub={`${formatNumberIN(data.applications.pendingApprovals)} pending approval`}
              />
            </Reveal>
            <Reveal delayMs={120}>
              <KpiCard
                icon={Banknote}
                label="Disbursed (period)"
                value={formatCurrencyINR(data.disbursements.amount)}
                sub={`${formatNumberIN(data.disbursements.count)} loans`}
              />
            </Reveal>
            <Reveal delayMs={160}>
              <KpiCard
                icon={Wallet}
                label="Collected (period)"
                value={formatCurrencyINR(data.collections.amount)}
                sub={`${formatNumberIN(data.collections.count)} payments`}
              />
            </Reveal>
            <Reveal delayMs={200}>
              <KpiCard icon={TrendingUp} label="Overdue Exposure" value={formatCurrencyINR(data.portfolioRisk.overdueExposure)} />
            </Reveal>
            <Reveal delayMs={240}>
              <KpiCard icon={Building2} label="Branches" value={formatNumberIN(data.network.branches)} sub={`${data.network.centres} centres`} />
            </Reveal>
            <Reveal delayMs={280}>
              <KpiCard icon={Users2} label="Officers & Groups" value={formatNumberIN(data.network.officers)} sub={`${data.network.groups} groups`} />
            </Reveal>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <Reveal delayMs={0}>
              <Card>
                <p className="font-heading text-sm font-semibold text-charcoal-900">Collection Efficiency</p>
                <div className="mt-4">
                  <ProgressBar percent={data.collections.efficiencyPercent} label="Collected vs. due this period" />
                </div>
              </Card>
            </Reveal>
            <Reveal delayMs={40}>
              <Card>
                <p className="font-heading text-sm font-semibold text-charcoal-900">Portfolio at Risk (PAR)</p>
                <div className="mt-4 flex flex-col gap-3">
                  <ProgressBar percent={data.portfolioRisk.par30} label="PAR 30" />
                  <ProgressBar percent={data.portfolioRisk.par60} label="PAR 60" />
                  <ProgressBar percent={data.portfolioRisk.par90} label="PAR 90" />
                </div>
              </Card>
            </Reveal>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <Reveal delayMs={0}>
              <Card>
                <p className="font-heading text-sm font-semibold text-charcoal-900">Pending Approvals</p>
                <div className="mt-4 flex flex-col gap-3 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-charcoal-500">Loan applications</span>
                    <span className="font-semibold text-charcoal-900">{data.pendingApprovalsSummary.applications}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-charcoal-500">Cash deposit reconciliation</span>
                    <span className="font-semibold text-charcoal-900">{data.pendingApprovalsSummary.cashReconciliation}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-charcoal-500">Commission payouts</span>
                    <span className="font-semibold text-charcoal-900">{data.pendingApprovalsSummary.commissionPayouts}</span>
                  </div>
                  <div className="flex items-center justify-between border-t border-charcoal-100 pt-2">
                    <span className="flex items-center gap-1.5 text-charcoal-500">
                      <Handshake className="size-3.5" /> Approved DSA partners
                    </span>
                    <span className="font-semibold text-charcoal-900">{data.network.dsaPartners}</span>
                  </div>
                </div>
              </Card>
            </Reveal>

            <Reveal delayMs={40}>
              <Card>
                <p className="font-heading text-sm font-semibold text-charcoal-900">Recent Activity</p>
                <div className="mt-4 flex flex-col gap-3">
                  {data.recentActivity.length === 0 ? (
                    <p className="text-sm text-charcoal-400">No administrative actions recorded yet.</p>
                  ) : (
                    data.recentActivity.map((entry) => (
                      <div key={entry.id} className="flex items-start gap-3 text-sm">
                        <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-ivory-100 text-charcoal-500">
                          <PiggyBank className="size-3.5" aria-hidden="true" />
                        </span>
                        <div className="min-w-0">
                          <p className="text-charcoal-900">{entry.details ?? entry.action}</p>
                          <p className="text-xs text-charcoal-400">
                            {entry.actorName} · {formatDate(entry.createdAt)}
                          </p>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </Card>
            </Reveal>
          </div>
        </>
      )}
    </div>
  )
}

export function DashboardPage() {
  return (
    <RequireAdminPermission permission="dashboard.view">
      <DashboardContent />
    </RequireAdminPermission>
  )
}
