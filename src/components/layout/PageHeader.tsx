import type { ReactNode } from 'react'
import { Breadcrumb, type BreadcrumbItem } from '../ui/Breadcrumb'

interface PageHeaderProps {
  title: string
  subtitle?: string
  breadcrumbItems: BreadcrumbItem[]
  actions?: ReactNode
}

export function PageHeader({
  title,
  subtitle,
  breadcrumbItems,
  actions,
}: PageHeaderProps) {
  return (
    <div className="border-b border-charcoal-100 bg-white">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <Breadcrumb items={breadcrumbItems} />
        <div className="mt-3 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="font-heading text-2xl font-bold text-charcoal-900 sm:text-3xl">
              {title}
            </h1>
            {subtitle && (
              <p className="mt-2 max-w-2xl text-sm text-charcoal-500 sm:text-base">
                {subtitle}
              </p>
            )}
          </div>
          {actions}
        </div>
      </div>
    </div>
  )
}
