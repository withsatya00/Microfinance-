import { Card } from '../../components/ui/Card'
import { ProgressBar } from '../../components/ui/ProgressBar'
import { Reveal } from '../../components/ui/Reveal'
import { LoadingState } from '../../components/ui/StateViews'
import { ApiErrorState } from '../../components/ui/ApiErrorState'
import { PortalPageHeader } from '../../components/layout/PortalPageHeader'
import { useAsync } from '../../hooks/useAsync'
import { officerApi } from '../../lib/officerApi'
import { formatCurrencyINR } from '../../utils/format'
import { formatStatusLabel } from '../../utils/statusBadge'

export function PerformancePage() {
  const { data: performance, loading, error, retry } = useAsync(() => officerApi.getPerformance(), [])

  if (loading) return <LoadingState label="Loading performance..." />
  if (error) return <ApiErrorState error={error} onRetry={retry} />
  if (!performance) return null

  return (
    <div className="flex flex-col gap-6">
      <PortalPageHeader
        title="Performance"
        description={`Targets vs. actuals for ${performance.period}. Targets are configured by your branch admin.`}
      />

      <Reveal>
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <Card>
            <p className="text-xs text-charcoal-500">Leads (this period)</p>
            <p className="mt-1.5 font-heading text-lg font-bold text-charcoal-900">
              {performance.actuals.leads ?? 0}
            </p>
          </Card>
          <Card>
            <p className="text-xs text-charcoal-500">Visits Completed</p>
            <p className="mt-1.5 font-heading text-lg font-bold text-charcoal-900">
              {performance.actuals.visits ?? 0}
            </p>
          </Card>
          <Card variant="accent">
            <p className="text-xs text-charcoal-500">Collections</p>
            <p className="mt-1.5 font-heading text-lg font-bold text-primary-700">
              {formatCurrencyINR(performance.actuals.collections ?? 0)}
            </p>
          </Card>
          <Card>
            <p className="text-xs text-charcoal-500">Loans Disbursed</p>
            <p className="mt-1.5 font-heading text-lg font-bold text-success">
              {performance.actuals.disbursement ?? 0}
            </p>
          </Card>
        </div>
      </Reveal>

      <Reveal delayMs={60}>
        <Card>
          <h3 className="font-heading text-base font-semibold text-charcoal-900">Targets vs. Actuals</h3>
          {performance.targets.length === 0 ? (
            <p className="mt-3 text-sm text-charcoal-500">
              No targets have been configured for this period yet. Contact your branch admin.
            </p>
          ) : (
            <div className="mt-4 flex flex-col gap-5">
              {performance.targets.map((target) => (
                <ProgressBar
                  key={target.id}
                  percent={target.progressPercent ?? 0}
                  label={`${formatStatusLabel(target.metric)} — ${target.actualValue ?? 0} / ${target.targetValue}`}
                />
              ))}
            </div>
          )}
        </Card>
      </Reveal>
    </div>
  )
}
