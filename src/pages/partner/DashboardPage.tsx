import { AlertTriangle, Share2, Users } from 'lucide-react'
import { Card } from '../../components/ui/Card'
import { Badge } from '../../components/ui/Badge'
import { ButtonLink } from '../../components/ui/ButtonLink'
import { Reveal } from '../../components/ui/Reveal'
import { LoadingState } from '../../components/ui/StateViews'
import { ApiErrorState } from '../../components/ui/ApiErrorState'
import { PortalPageHeader } from '../../components/layout/PortalPageHeader'
import { useAsync } from '../../hooks/useAsync'
import { dsaApi } from '../../lib/dsaApi'
import { formatCurrencyINR, formatDate } from '../../utils/format'
import { statusToVariant, formatStatusLabel } from '../../utils/statusBadge'

export function DashboardPage() {
  const { data: dashboard, loading, error, retry } = useAsync(() => dsaApi.getDashboard(), [])

  if (loading) return <LoadingState label="Loading your dashboard..." />
  if (error) return <ApiErrorState error={error} onRetry={retry} />
  if (!dashboard) return null

  return (
    <div className="flex flex-col gap-6">
      <PortalPageHeader
        title="Partner Dashboard"
        description="Track your referrals, conversions and commission earnings."
      />

      {dashboard.status !== 'approved' && (
        <Reveal>
          <Card className="border-warning/30 bg-warning-bg">
            <div className="flex items-start gap-3">
              <AlertTriangle className="mt-0.5 size-5 shrink-0 text-warning" aria-hidden="true" />
              <div>
                <p className="font-heading text-sm font-semibold text-charcoal-900">
                  Partner application {formatStatusLabel(dashboard.status)}
                </p>
                <p className="mt-1 text-xs text-charcoal-600">
                  {dashboard.status === 'pending'
                    ? 'Your KYC and partner details are under review (demo approval). Referral submission unlocks once approved.'
                    : 'Your partner application was not approved. Contact support for details.'}
                </p>
              </div>
            </div>
          </Card>
        </Reveal>
      )}

      <Reveal delayMs={40}>
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <Card>
            <p className="text-xs text-charcoal-500">Total Referrals</p>
            <p className="mt-1.5 font-heading text-xl font-bold text-charcoal-900">{dashboard.totalLeads}</p>
          </Card>
          <Card variant="accent">
            <p className="text-xs text-charcoal-500">Converted</p>
            <p className="mt-1.5 font-heading text-xl font-bold text-primary-700">{dashboard.convertedLeads}</p>
          </Card>
          <Card>
            <p className="text-xs text-charcoal-500">Disbursed Applications</p>
            <p className="mt-1.5 font-heading text-xl font-bold text-charcoal-900">
              {dashboard.disbursedApplications}
            </p>
          </Card>
          <Card>
            <p className="text-xs text-charcoal-500">Net Payable Commission</p>
            <p className="mt-1.5 font-heading text-xl font-bold text-success">
              {formatCurrencyINR(dashboard.netPayableCommission)}
            </p>
          </Card>
        </div>
      </Reveal>

      <Reveal delayMs={60}>
        <Card className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary-50 text-primary-700">
              <Share2 className="size-4.5" aria-hidden="true" />
            </span>
            <div>
              <p className="text-xs text-charcoal-500">Your Referral Code</p>
              <p className="mt-0.5 font-heading text-base font-semibold text-charcoal-900">
                {dashboard.referralCode}
              </p>
            </div>
          </div>
          <ButtonLink to="/partner/referral" size="sm">
            Open Referral Centre
          </ButtonLink>
        </Card>
      </Reveal>

      <Reveal delayMs={80}>
        <Card>
          <div className="flex items-center justify-between gap-3">
            <h3 className="flex items-center gap-2 font-heading text-base font-semibold text-charcoal-900">
              <Users className="size-4" aria-hidden="true" />
              Recent Referrals
            </h3>
            <ButtonLink to="/partner/leads" variant="ghost" size="sm">
              View all
            </ButtonLink>
          </div>
          {dashboard.recentLeads.length === 0 ? (
            <p className="mt-3 text-sm text-charcoal-500">No referrals submitted yet.</p>
          ) : (
            <div className="mt-4 flex flex-col gap-3">
              {dashboard.recentLeads.map((lead) => (
                <div
                  key={lead.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-charcoal-100 p-3"
                >
                  <div>
                    <p className="text-sm font-medium text-charcoal-900">{lead.fullName}</p>
                    <p className="text-xs text-charcoal-500">
                      {lead.city} • {formatDate(lead.createdAt)}
                    </p>
                  </div>
                  <Badge variant={statusToVariant(lead.status)}>{formatStatusLabel(lead.status)}</Badge>
                </div>
              ))}
            </div>
          )}
        </Card>
      </Reveal>
    </div>
  )
}
