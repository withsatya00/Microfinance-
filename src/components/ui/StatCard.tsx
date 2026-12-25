import type { LucideIcon } from 'lucide-react'
import { cn } from '../../utils/cn'

interface StatCardProps {
  label: string
  value: string
  icon?: LucideIcon
  trend?: string
  trendDirection?: 'up' | 'down' | 'neutral'
  className?: string
}

const trendClasses: Record<NonNullable<StatCardProps['trendDirection']>, string> = {
  up: 'text-success',
  down: 'text-danger',
  neutral: 'text-charcoal-500',
}

export function StatCard({
  label,
  value,
  icon: Icon,
  trend,
  trendDirection = 'neutral',
  className,
}: StatCardProps) {
  return (
    <div
      className={cn(
        'rounded-xl border border-charcoal-100 bg-white p-5 shadow-sm',
        className,
      )}
    >
      <div className="flex items-start justify-between">
        <p className="text-sm text-charcoal-500">{label}</p>
        {Icon && (
          <div className="rounded-lg bg-primary-50 p-2 text-primary-700">
            <Icon className="size-4" aria-hidden="true" />
          </div>
        )}
      </div>
      <p className="mt-2 font-heading text-2xl font-semibold text-charcoal-900">
        {value}
      </p>
      {trend && (
        <p className={cn('mt-1 text-xs font-medium', trendClasses[trendDirection])}>
          {trend}
        </p>
      )}
    </div>
  )
}
