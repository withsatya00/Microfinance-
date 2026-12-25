import { Card } from '../../components/ui/Card'
import { Reveal } from '../../components/ui/Reveal'
import { LoadingState } from '../../components/ui/StateViews'
import { ApiErrorState } from '../../components/ui/ApiErrorState'
import { PortalPageHeader } from '../../components/layout/PortalPageHeader'
import { useAsync } from '../../hooks/useAsync'
import { dsaApi } from '../../lib/dsaApi'

export function PerformancePage() {
  const { data: performance, loading, error, retry } = useAsync(() => dsaApi.getPerformance(), [])

  if (loading) return <LoadingState label="Loading performance..." />
  if (error) return <ApiErrorState error={error} onRetry={retry} />
  if (!performance) return null

  return (
    <div className="flex flex-col gap-6">
      <PortalPageHeader title="Performance" description="Your referral-to-disbursement conversion funnel." />

      <Reveal>
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
          <Card>
            <p className="text-xs text-charcoal-500">Total Referrals</p>
            <p className="mt-1.5 font-heading text-xl font-bold text-charcoal-900">{performance.totalLeads}</p>
          </Card>
          <Card variant="accent">
            <p className="text-xs text-charcoal-500">Converted</p>
            <p className="mt-1.5 font-heading text-xl font-bold text-primary-700">{performance.convertedLeads}</p>
          </Card>
          <Card>
            <p className="text-xs text-charcoal-500">Lost</p>
            <p className="mt-1.5 font-heading text-xl font-bold text-danger">{performance.lostLeads}</p>
          </Card>
          <Card>
            <p className="text-xs text-charcoal-500">Conversion Rate</p>
            <p className="mt-1.5 font-heading text-xl font-bold text-charcoal-900">
              {performance.conversionRatePercent}%
            </p>
          </Card>
          <Card>
            <p className="text-xs text-charcoal-500">Applications</p>
            <p className="mt-1.5 font-heading text-xl font-bold text-charcoal-900">
              {performance.totalApplications}
            </p>
          </Card>
          <Card>
            <p className="text-xs text-charcoal-500">Disbursed</p>
            <p className="mt-1.5 font-heading text-xl font-bold text-success">
              {performance.disbursedApplications}
            </p>
          </Card>
        </div>
      </Reveal>
    </div>
  )
}
