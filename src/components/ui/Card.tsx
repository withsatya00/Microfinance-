import type { HTMLAttributes } from 'react'
import { cn } from '../../utils/cn'

type CardVariant = 'default' | 'elevated' | 'accent' | 'dark'

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  variant?: CardVariant
  interactive?: boolean
}

const variantClasses: Record<CardVariant, string> = {
  default: 'bg-white border border-charcoal-100 shadow-soft',
  elevated: 'bg-white border border-charcoal-100/60 shadow-elevated',
  accent: 'bg-white border border-charcoal-100 shadow-soft border-t-2 border-t-gold-400',
  dark: 'bg-primary-900 border border-primary-800 text-white shadow-elevated',
}

export function Card({ className, variant = 'default', interactive = false, ...props }: CardProps) {
  return (
    <div
      className={cn(
        'rounded-xl p-6',
        variantClasses[variant],
        interactive && 'hover-lift hover:shadow-elevated cursor-pointer',
        className,
      )}
      {...props}
    />
  )
}
