import { ShieldAlert } from 'lucide-react'
import { Card } from '../ui/Card'

interface AccessDeniedStateProps {
  permission: string
}

export function AccessDeniedState({ permission }: AccessDeniedStateProps) {
  return (
    <Card className="flex flex-col items-center gap-3 py-12 text-center">
      <span className="flex size-12 items-center justify-center rounded-full bg-danger-bg text-danger">
        <ShieldAlert className="size-6" aria-hidden="true" />
      </span>
      <p className="font-heading text-base font-semibold text-charcoal-900">Access denied</p>
      <p className="max-w-sm text-sm text-charcoal-500">
        Your admin role doesn&apos;t include the <code className="rounded bg-ivory-100 px-1.5 py-0.5 text-xs">{permission}</code>{' '}
        permission required for this page.
      </p>
    </Card>
  )
}
