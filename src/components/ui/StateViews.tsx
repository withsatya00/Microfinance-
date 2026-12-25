import type { ReactNode } from 'react'
import { AlertTriangle, Inbox, Loader2 } from 'lucide-react'
import { Button } from './Button'

interface EmptyStateProps {
  icon?: ReactNode
  title: string
  description?: string
  action?: ReactNode
}

export function EmptyState({ icon, title, description, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-charcoal-100 bg-white px-6 py-12 text-center">
      <div className="rounded-full bg-ivory-100 p-3 text-charcoal-500">
        {icon ?? <Inbox className="size-6" aria-hidden="true" />}
      </div>
      <h3 className="font-heading text-base font-semibold text-charcoal-900">{title}</h3>
      {description && <p className="max-w-sm text-sm text-charcoal-500">{description}</p>}
      {action}
    </div>
  )
}

export function LoadingState({ label = 'Loading...' }: { label?: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 py-12 text-charcoal-500">
      <Loader2 className="size-6 animate-spin" aria-hidden="true" />
      <p className="text-sm">{label}</p>
    </div>
  )
}

interface ErrorStateProps {
  title?: string
  description?: string
  onRetry?: () => void
}

export function ErrorState({
  title = 'Something went wrong',
  description = 'Please try again.',
  onRetry,
}: ErrorStateProps) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-xl border border-danger/20 bg-danger-bg px-6 py-12 text-center">
      <AlertTriangle className="size-6 text-danger" aria-hidden="true" />
      <h3 className="font-heading text-base font-semibold text-charcoal-900">{title}</h3>
      <p className="max-w-sm text-sm text-charcoal-700">{description}</p>
      {onRetry && (
        <Button variant="outline" size="sm" onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  )
}
