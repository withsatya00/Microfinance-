import { CalendarClock, FileCheck, LifeBuoy, Plus, ShieldCheck, Wallet } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Card } from '../../components/ui/Card'
import { Badge } from '../../components/ui/Badge'
import { ButtonLink } from '../../components/ui/ButtonLink'
import { ProgressBar } from '../../components/ui/ProgressBar'
import { StatCard } from '../../components/ui/StatCard'
import { SkeletonCard } from '../../components/ui/Skeleton'
import { ApiErrorState } from '../../components/ui/ApiErrorState'
import { EmptyState } from '../../components/ui/StateViews'
import { formatCurrencyINR, formatDate } from '../../utils/format'
import { statusToVariant, formatStatusLabel } from '../../utils/statusBadge'
import { useAuth } from '../../context/AuthContext'
import { useAsync } from '../../hooks/useAsync'
import { customerApi } from '../../lib/customerApi'
import { savingsAccounts } from '../../data/customerMockData'

export function DashboardPage() {
  const { session } = useAuth()
  const { data: dashboard, loading, error, retry } = useAsync(() => customerApi.getDashboard(), [])

  const totalSavings = savingsAccounts.reduce((sum, acc) => sum + acc.balance, 0)

  if (loading) {
    return (
      <div className="flex flex-col gap-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <SkeletonCard key={i} />
          ))}
        </div>
      </div>
    )
  }

  if (error) {
    return <ApiErrorState error={error} onRetry={retry} />
  }

  if (!dashboard) return null

  const { activeLoan } = dashboard
  const firstName = (session?.name ?? dashboard.profile.name).split(' ')[0]
  const isKycVerified = dashboard.profile.kycStatus === 'verified'
  const isHealthy = activeLoan ? activeLoan.repaymentProgressPercent >= 25 : true

  return (
    <div className="flex flex-col gap-6">
      <Card variant="dark" className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <span className="flex size-14 shrink-0 items-center justify-center rounded-full bg-white/15 font-heading text-xl font-bold">
            {firstName.charAt(0).toUpperCase()}
          </span>
          <div>
            <h2 className="font-heading text-xl font-bold">Welcome back, {firstName}</h2>
            <p className="mt-1 text-sm text-primary-100">
              Here is a snapshot of your loans, payments and account activity.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 rounded-lg bg-white/10 px-3 py-2 text-sm">
          <ShieldCheck className="size-4 shrink-0 text-gold-300" aria-hidden="true" />
          KYC {formatStatusLabel(dashboard.profile.kycStatus)}
        </div>
      </Card>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="KYC Status"
          value={formatStatusLabel(dashboard.profile.kycStatus)}
          icon={FileCheck}
          trend={isKycVerified ? 'Fully verified' : 'Action needed'}
          trendDirection={isKycVerified ? 'up' : 'down'}
        />
        <StatCard
          label="Active Loans"
          value={String(dashboard.activeLoanCount)}
          icon={Wallet}
          trend={dashboard.activeLoanCount > 0 ? '1 in good standing' : 'None active'}
          trendDirection="neutral"
        />
        <StatCard
          label="Total Outstanding"
          value={formatCurrencyINR(dashboard.totalOutstanding)}
          trend={isHealthy ? 'On track' : 'Early in tenure'}
          trendDirection={isHealthy ? 'up' : 'neutral'}
        />
        <StatCard label="Total Savings Balance" value={formatCurrencyINR(totalSavings)} />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="flex flex-col gap-6 lg:col-span-2">
          {activeLoan ? (
            <Card variant="accent">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-xs text-charcoal-500">Active Loan</p>
                  <h3 className="mt-1 font-heading text-lg font-semibold text-charcoal-900">
                    {activeLoan.product.name}
                  </h3>
                </div>
                <Badge variant={statusToVariant(activeLoan.status)}>
                  {formatStatusLabel(activeLoan.status)}
                </Badge>
              </div>

              <div className="mt-5 flex flex-col gap-4 rounded-lg bg-primary-50 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-2">
                  <CalendarClock className="size-5 shrink-0 text-primary-700" aria-hidden="true" />
                  <div>
                    <p className="text-xs text-charcoal-500">Next EMI</p>
                    <p className="font-heading text-lg font-bold text-charcoal-900">
                      {activeLoan.nextEmiAmount ? formatCurrencyINR(activeLoan.nextEmiAmount) : '—'}
                    </p>
                  </div>
                </div>
                <p className="text-sm text-charcoal-700">
                  Due{' '}
                  <span className="font-semibold text-charcoal-900">
                    {activeLoan.nextEmiDate ? formatDate(activeLoan.nextEmiDate) : '—'}
                  </span>
                </p>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-2">
                <div>
                  <p className="text-xs text-charcoal-500">Paid So Far</p>
                  <p className="mt-1 font-heading text-base font-semibold text-charcoal-900">
                    {formatCurrencyINR(activeLoan.paidAmount)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-charcoal-500">Outstanding</p>
                  <p className="mt-1 font-heading text-base font-semibold text-charcoal-900">
                    {formatCurrencyINR(activeLoan.outstandingAmount)}
                  </p>
                </div>
              </div>

              <div className="mt-5">
                <ProgressBar
                  percent={activeLoan.repaymentProgressPercent}
                  label="Repayment Progress"
                />
              </div>

              <div className="mt-5 flex flex-wrap gap-3">
                <ButtonLink to={`/customer/loans/${activeLoan.id}`} size="sm">
                  View Loan Details
                </ButtonLink>
                <ButtonLink to="/customer/payments" variant="outline" size="sm">
                  Pay EMI
                </ButtonLink>
              </div>
            </Card>
          ) : (
            <EmptyState
              title="No active loan"
              description="You don't have an active loan right now. Apply for a new loan to get started."
              action={
                <ButtonLink to="/customer/loans/apply" size="sm">
                  Apply for a Loan
                </ButtonLink>
              }
            />
          )}

          <Card>
            <h3 className="font-heading text-base font-semibold text-charcoal-900">
              Savings / RD / FD Summary
            </h3>
            <div className="mt-4 flex flex-col divide-y divide-charcoal-100">
              {savingsAccounts.map((account) => (
                <div key={account.id} className="flex items-center justify-between py-3">
                  <div>
                    <p className="text-sm font-medium text-charcoal-900">{account.type}</p>
                    <p className="text-xs text-charcoal-500">{account.accountNo}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-heading text-sm font-semibold text-charcoal-900">
                      {formatCurrencyINR(account.balance)}
                    </p>
                    {account.maturityDate && (
                      <p className="text-xs text-charcoal-500">
                        Matures {formatDate(account.maturityDate)}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
            <p className="mt-3 text-[11px] text-charcoal-300">
              Savings/RD/FD data shown here is illustrative demo content — not yet backed by
              a live API.
            </p>
          </Card>

          <Card>
            <h3 className="font-heading text-base font-semibold text-charcoal-900">
              Recent Activity
            </h3>
            {dashboard.recentNotifications.length === 0 ? (
              <p className="mt-3 text-sm text-charcoal-500">No recent activity yet.</p>
            ) : (
              <ul className="mt-4 flex flex-col">
                {dashboard.recentNotifications.map((item, index) => (
                  <li key={item.id} className="relative flex gap-3 pb-5 last:pb-0">
                    <div className="flex flex-col items-center">
                      <span className="mt-1 size-2 shrink-0 rounded-full bg-primary-700" />
                      {index < dashboard.recentNotifications.length - 1 && (
                        <span className="mt-1 w-px flex-1 bg-charcoal-100" />
                      )}
                    </div>
                    <div className="flex flex-1 items-start justify-between gap-3 text-sm">
                      <span className="text-charcoal-700">{item.title}</span>
                      <span className="shrink-0 whitespace-nowrap text-xs text-charcoal-500">
                        {formatDate(item.createdAt)}
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>

        <div className="flex flex-col gap-6">
          <Card>
            <h3 className="font-heading text-base font-semibold text-charcoal-900">
              Quick Actions
            </h3>
            <div className="mt-4 flex flex-col gap-2">
              <ButtonLink to="/customer/loans/apply" className="w-full justify-start gap-2">
                <Plus className="size-4" aria-hidden="true" />
                Apply for New Loan
              </ButtonLink>
              <ButtonLink
                to="/customer/payments"
                variant="outline"
                className="w-full justify-start gap-2"
              >
                <Wallet className="size-4" aria-hidden="true" />
                Pay EMI
              </ButtonLink>
              <ButtonLink
                to="/customer/documents"
                variant="outline"
                className="w-full justify-start gap-2"
              >
                <FileCheck className="size-4" aria-hidden="true" />
                Upload Documents
              </ButtonLink>
            </div>
          </Card>

          <Card className="bg-primary-50">
            <div className="flex items-start gap-3">
              <LifeBuoy className="mt-0.5 size-5 shrink-0 text-primary-700" aria-hidden="true" />
              <div>
                <h3 className="font-heading text-sm font-semibold text-charcoal-900">
                  Need help?
                </h3>
                <p className="mt-1 text-sm text-charcoal-700">
                  Raise a support ticket and our team will get back to you (demo flow).
                </p>
                <Link
                  to="/customer/support"
                  className="mt-3 inline-block text-sm font-medium text-primary-700 hover:underline"
                >
                  Go to Support →
                </Link>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  )
}
