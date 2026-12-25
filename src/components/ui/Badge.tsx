import type { HTMLAttributes } from 'react'
import { cn } from '../../utils/cn'

export type BadgeVariant =
  'success' | 'warning' | 'danger' | 'info' | 'neutral' | 'pending'

const variantClasses: Record<BadgeVariant, string> = {
  success: 'bg-success-bg text-success',
  warning: 'bg-warning-bg text-warning',
  danger: 'bg-danger-bg text-danger',
  info: 'bg-info-bg text-info',
  neutral: 'bg-charcoal-100 text-charcoal-700',
  pending: 'bg-gold-50 text-gold-600',
}

interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant
}

export function Badge({ className, variant = 'neutral', ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-md px-2.5 py-1 text-xs font-medium',
        variantClasses[variant],
        className,
      )}
      {...props}
    />
  )
}
