import { ChevronRight, Home } from 'lucide-react'
import { Link } from 'react-router-dom'

export interface BreadcrumbItem {
  label: string
  to?: string
}

export function Breadcrumb({ items }: { items: BreadcrumbItem[] }) {
  return (
    <nav
      aria-label="Breadcrumb"
      className="flex items-center gap-1.5 text-sm text-charcoal-500"
    >
      <Link to="/" className="flex items-center gap-1 hover:text-primary-700">
        <Home className="size-3.5" aria-hidden="true" />
        <span className="sr-only">Home</span>
      </Link>
      {items.map((item, index) => {
        const isLast = index === items.length - 1
        return (
          <span key={item.label} className="flex items-center gap-1.5">
            <ChevronRight className="size-3.5 text-charcoal-300" aria-hidden="true" />
            {item.to && !isLast ? (
              <Link to={item.to} className="hover:text-primary-700">
                {item.label}
              </Link>
            ) : (
              <span
                aria-current={isLast ? 'page' : undefined}
                className="text-charcoal-900"
              >
                {item.label}
              </span>
            )}
          </span>
        )
      })}
    </nav>
  )
}
