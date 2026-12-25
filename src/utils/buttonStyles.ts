import { cn } from './cn'

export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger'
export type ButtonSize = 'sm' | 'md' | 'lg'

export const variantClasses: Record<ButtonVariant, string> = {
  primary:
    'bg-primary-700 text-white hover:bg-primary-800 focus-visible:outline-primary-700 disabled:bg-primary-300',
  secondary:
    'bg-gold-400 text-charcoal-900 hover:bg-gold-500 focus-visible:outline-gold-500 disabled:bg-gold-100 disabled:text-charcoal-300',
  outline:
    'border border-primary-700 text-primary-700 hover:bg-primary-50 disabled:border-charcoal-100 disabled:text-charcoal-300',
  ghost: 'text-primary-700 hover:bg-primary-50 disabled:text-charcoal-300',
  danger: 'bg-danger text-white hover:opacity-90 disabled:opacity-50',
}

export const sizeClasses: Record<ButtonSize, string> = {
  sm: 'text-sm px-3 py-1.5 gap-1.5 rounded-lg',
  md: 'text-sm px-4 py-2.5 gap-2 rounded-lg',
  lg: 'text-base px-6 py-3 gap-2 rounded-xl',
}

export function buttonClasses(
  variant: ButtonVariant = 'primary',
  size: ButtonSize = 'md',
) {
  return cn(
    'inline-flex items-center justify-center font-medium transition-colors cursor-pointer disabled:cursor-not-allowed',
    variantClasses[variant],
    sizeClasses[size],
  )
}
