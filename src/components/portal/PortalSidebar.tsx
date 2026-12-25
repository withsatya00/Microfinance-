import { NavLink } from 'react-router-dom'
import { Logo } from '../layout/Logo'
import { cn } from '../../utils/cn'
import type { PortalNavItem } from '../../data/customerNavigation'

interface PortalSidebarProps {
  navItems: PortalNavItem[]
  className?: string
}

export function PortalSidebar({ navItems, className }: PortalSidebarProps) {
  return (
    <aside
      className={cn(
        'hidden w-64 shrink-0 flex-col border-r border-charcoal-100 bg-white lg:flex',
        className,
      )}
    >
      <div className="border-b border-charcoal-100 px-5 py-5">
        <Logo />
      </div>
      <nav className="flex-1 space-y-1 px-3 py-4" aria-label="Portal">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
                isActive
                  ? 'bg-primary-50 text-primary-700'
                  : 'text-charcoal-500 hover:bg-ivory-100 hover:text-charcoal-900',
              )
            }
          >
            <item.icon className="size-5 shrink-0" aria-hidden="true" />
            {item.label}
          </NavLink>
        ))}
      </nav>
      <div className="border-t border-charcoal-100 px-4 py-4">
        <p className="rounded-lg bg-gold-50 px-3 py-2 text-[11px] leading-relaxed text-gold-700">
          Demo mode — no real financial data or transactions.
        </p>
      </div>
    </aside>
  )
}
