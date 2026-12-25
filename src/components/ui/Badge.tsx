import type { HTMLAttributes } from 'react'
import { cn } from '../../utils/cn'

export type BadgeVariant =
  'success' | 'warning' | 'danger' | 'info' | 'neutral' | 'pending'

const variantClasses: Record<BadgeVariant, string> = {
  success: 'bg-success-bg text-success ring-1 ring-inset ring-success/15',
  warning: 'bg-warning-bg text-warning ring-1 ring-inset ring-warning/15',
  danger: 'bg-danger-bg text-danger ring-1 ring-inset ring-danger/15',
  info: 'bg-info-bg text-info ring-1 ring-inset ring-info/15',
  neutral: 'bg-charcoal-100/60 text-charcoal-700 ring-1 ring-inset ring-charcoal-300/30',
  pending: 'bg-gold-50 text-gold-600 ring-1 ring-inset ring-gold-400/20',
}

interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant
}

export function Badge({ className, variant = 'neutral', ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-md px-2.5 py-1 text-xs font-semibold',
        variantClasses[variant],
        className,
      )}
      {...props}
    />
  )
}
