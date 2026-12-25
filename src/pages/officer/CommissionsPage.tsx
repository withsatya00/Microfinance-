import { Award, Info } from 'lucide-react'
import { Card } from '../../components/ui/Card'
import { Badge } from '../../components/ui/Badge'
import { DataTable } from '../../components/ui/DataTable'
import { Reveal } from '../../components/ui/Reveal'
import { LoadingState } from '../../components/ui/StateViews'
import { ApiErrorState } from '../../components/ui/ApiErrorState'
import { PortalPageHeader } from '../../components/layout/PortalPageHeader'
import { useAsync } from '../../hooks/useAsync'
import { officerApi, type ApiCommission } from '../../lib/officerApi'
import { statusToVariant, formatStatusLabel } from '../../utils/statusBadge'
import { formatCurrencyINR } from '../../utils/format'

interface MockReferral {
  id: string
  name: string
  mobile: string
  referredFor: string
  status: 'pending' | 'converted' | 'not-interested'
}

const mockReferrals: MockReferral[] = [
  {
    id: 'ref-1',
    name: 'Harish Chandra',
    mobile: '9811109001',
    referredFor: 'Business Loan',
    status: 'converted',
  },
  {
    id: 'ref-2',
    name: 'Pooja Rawat',
    mobile: '9811109002',
    referredFor: 'Gold Loan',
    status: 'pending',
  },
  {
    id: 'ref-3',
    name: 'Vikram Singh',
    mobile: '9811109003',
    referredFor: 'Personal Loan',
    status: 'not-interested',
  },
]

export function CommissionsPage() {
  const {
    data: commissions,
    loading,
    error,
    retry,
  } = useAsync(() => officerApi.listCommissions(), [])

  const totalThisYear = (commissions ?? []).reduce((sum, c) => sum + c.amount, 0)
  const paidTotal = (commissions ?? [])
    .filter((c) => c.status === 'paid')
    .reduce((sum, c) => sum + c.amount, 0)
  const pendingTotal = (commissions ?? [])
    .filter((c) => c.status === 'pending' || c.status === 'approved')
    .reduce((sum, c) => sum + c.amount, 0)

  return (
    <div className="flex flex-col gap-6">
      <PortalPageHeader
        title="Commissions & Referrals"
        description="Track your commission earnings and referral performance."
      />

      <Reveal>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Card variant="dark">
            <div className="flex items-center gap-2 text-white/70">
              <Award className="size-4" aria-hidden="true" />
              <p className="text-sm">Total Commission (recorded)</p>
            </div>
            <p className="mt-2 font-heading text-2xl font-bold text-white">
              {formatCurrencyINR(totalThisYear)}
            </p>
          </Card>
          <Card>
            <p className="text-sm text-charcoal-500">Paid</p>
            <p className="mt-2 font-heading text-2xl font-bold text-success">
              {formatCurrencyINR(paidTotal)}
            </p>
          </Card>
          <Card>
            <p className="text-sm text-charcoal-500">Pending / Approved</p>
            <p className="mt-2 font-heading text-2xl font-bold text-gold-600">
              {formatCurrencyINR(pendingTotal)}
            </p>
          </Card>
        </div>
      </Reveal>

      <Reveal delayMs={60}>
        <Card>
          <h3 className="font-heading text-base font-semibold text-charcoal-900">
            Monthly Commission Summary
          </h3>
          {loading && <LoadingState label="Loading commissions..." />}
          {error && <ApiErrorState error={error} onRetry={retry} />}
          {commissions && (
            <div className="mt-4">
              <DataTable<ApiCommission>
                columns={[
                  { key: 'month', header: 'Month', render: (r) => r.month },
                  {
                    key: 'source',
                    header: 'Source',
                    render: (r) => r.sourceDescription,
                  },
                  {
                    key: 'amount',
                    header: 'Amount',
                    render: (r) => formatCurrencyINR(r.amount),
                  },
                  {
                    key: 'status',
                    header: 'Status',
                    render: (r) => (
                      <Badge variant={statusToVariant(r.status)}>
                        {formatStatusLabel(r.status)}
                      </Badge>
                    ),
                  },
                ]}
                rows={commissions}
                getRowKey={(r) => r.id}
                emptyTitle="No commission records yet"
              />
            </div>
          )}
        </Card>
      </Reveal>

      <Reveal delayMs={80}>
        <Card>
          <h3 className="font-heading text-base font-semibold text-charcoal-900">
            Referrals
          </h3>
          <div className="mt-4 flex flex-col gap-2">
            {mockReferrals.map((referral) => (
              <div
                key={referral.id}
                className="flex items-center justify-between rounded-lg border border-charcoal-100 p-3 text-sm"
              >
                <div>
                  <p className="font-medium text-charcoal-900">{referral.name}</p>
                  <p className="text-xs text-charcoal-500">
                    {referral.mobile} • {referral.referredFor}
                  </p>
                </div>
                <Badge
                  variant={
                    referral.status === 'converted'
                      ? 'success'
                      : referral.status === 'pending'
                        ? 'pending'
                        : 'neutral'
                  }
                >
                  {formatStatusLabel(referral.status)}
                </Badge>
              </div>
            ))}
          </div>
          <div className="mt-4 flex items-start gap-2 rounded-lg bg-ivory-200 p-3 text-xs text-charcoal-500">
            <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <p>
              Referral data shown here is illustrative demo content, not yet backed by a
              live API.
            </p>
          </div>
        </Card>
      </Reveal>
    </div>
  )
}
