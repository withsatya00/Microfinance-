import { cn } from './cn'

export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger'
export type ButtonSize = 'sm' | 'md' | 'lg'

export const variantClasses: Record<ButtonVariant, string> = {
  primary:
    'bg-primary-700 text-white shadow-soft hover:bg-primary-800 hover:shadow-elevated hover:-translate-y-0.5 focus-visible:outline-primary-700 disabled:bg-primary-300 disabled:shadow-none disabled:translate-y-0',
  secondary:
    'bg-gold-400 text-charcoal-900 shadow-soft hover:bg-gold-500 hover:shadow-elevated hover:-translate-y-0.5 focus-visible:outline-gold-500 disabled:bg-gold-100 disabled:text-charcoal-300 disabled:shadow-none disabled:translate-y-0',
  outline:
    'border border-primary-700 text-primary-700 hover:bg-primary-50 disabled:border-charcoal-100 disabled:text-charcoal-300',
  ghost: 'text-primary-700 hover:bg-primary-50 disabled:text-charcoal-300',
  danger:
    'bg-danger text-white shadow-soft hover:opacity-90 hover:-translate-y-0.5 disabled:opacity-50 disabled:translate-y-0',
}

export const sizeClasses: Record<ButtonSize, string> = {
  sm: 'text-sm px-3 py-1.5 gap-1.5 rounded-lg',
  md: 'text-sm px-4 py-2.5 gap-2 rounded-lg',
  lg: 'text-base px-6 py-3 gap-2 rounded-xl',
}

export function buttonClasses(variant: ButtonVariant = 'primary', size: ButtonSize = 'md') {
  return cn(
    'inline-flex items-center justify-center font-medium transition-all duration-200 cursor-pointer active:translate-y-0 disabled:cursor-not-allowed',
    variantClasses[variant],
    sizeClasses[size],
  )
}
