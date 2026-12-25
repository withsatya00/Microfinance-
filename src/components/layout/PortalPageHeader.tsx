import type { ReactNode } from 'react'

interface PortalPageHeaderProps {
  title: string
  description?: string
  actions?: ReactNode
}

export function PortalPageHeader({ title, description, actions }: PortalPageHeaderProps) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h2 className="font-heading text-xl font-bold text-charcoal-900 sm:text-2xl">{title}</h2>
        {description && <p className="mt-1.5 text-sm text-charcoal-500">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap gap-2">{actions}</div>}
    </div>
  )
}
