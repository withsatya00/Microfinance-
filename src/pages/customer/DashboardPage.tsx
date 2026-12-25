import { FileCheck, LifeBuoy, Plus, Wallet } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Card } from '../../components/ui/Card'
import { Badge } from '../../components/ui/Badge'
import { ButtonLink } from '../../components/ui/ButtonLink'
import { ProgressBar } from '../../components/ui/ProgressBar'
import { StatCard } from '../../components/ui/StatCard'
import { formatCurrencyINR, formatDate } from '../../utils/format'
import { statusToVariant, formatStatusLabel } from '../../utils/statusBadge'
import { useAuth } from '../../context/AuthContext'
import {
  customerProfile,
  customerLoans,
  savingsAccounts,
  recentActivity,
} from '../../data/customerMockData'

export function DashboardPage() {
  const { session } = useAuth()
  const activeLoan = customerLoans.find((loan) => loan.status === 'active')
  const totalOutstanding = customerLoans
    .filter((loan) => loan.status === 'active')
    .reduce((sum, loan) => sum + loan.outstandingAmount, 0)
  const totalSavings = savingsAccounts.reduce((sum, acc) => sum + acc.balance, 0)

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h2 className="font-heading text-xl font-bold text-charcoal-900">
          Welcome back, {session?.name?.split(' ')[0] ?? customerProfile.name.split(' ')[0]}
        </h2>
        <p className="text-sm text-charcoal-500">
          Here is a snapshot of your loans, payments and account activity.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="KYC Status"
          value={formatStatusLabel(customerProfile.kycStatus)}
          icon={FileCheck}
        />
        <StatCard
          label="Active Loans"
          value={String(customerLoans.filter((l) => l.status === 'active').length)}
          icon={Wallet}
        />
        <StatCard label="Total Outstanding" value={formatCurrencyINR(totalOutstanding)} />
        <StatCard label="Total Savings Balance" value={formatCurrencyINR(totalSavings)} />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="flex flex-col gap-6 lg:col-span-2">
          {activeLoan && (
            <Card>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-xs text-charcoal-500">Active Loan</p>
                  <h3 className="mt-1 font-heading text-lg font-semibold text-charcoal-900">
                    {activeLoan.productName}
                  </h3>
                </div>
                <Badge variant={statusToVariant(activeLoan.status)}>
                  {formatStatusLabel(activeLoan.status)}
                </Badge>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
                <div>
                  <p className="text-xs text-charcoal-500">Next EMI Amount</p>
                  <p className="mt-1 font-heading text-base font-semibold text-charcoal-900">
                    {activeLoan.nextEmiAmount ? formatCurrencyINR(activeLoan.nextEmiAmount) : '—'}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-charcoal-500">Due Date</p>
                  <p className="mt-1 font-heading text-base font-semibold text-charcoal-900">
                    {activeLoan.nextEmiDate ? formatDate(activeLoan.nextEmiDate) : '—'}
                  </p>
                </div>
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
          </Card>

          <Card>
            <h3 className="font-heading text-base font-semibold text-charcoal-900">
              Recent Activity
            </h3>
            <ul className="mt-4 flex flex-col gap-3">
              {recentActivity.map((activity) => (
                <li key={activity.id} className="flex items-start justify-between gap-3 text-sm">
                  <span className="text-charcoal-700">{activity.text}</span>
                  <span className="shrink-0 whitespace-nowrap text-xs text-charcoal-500">
                    {formatDate(activity.date)}
                  </span>
                </li>
              ))}
            </ul>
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
