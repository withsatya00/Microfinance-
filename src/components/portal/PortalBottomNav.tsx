import { NavLink } from 'react-router-dom'
import { cn } from '../../utils/cn'
import type { PortalNavItem } from '../../data/customerNavigation'

export function PortalBottomNav({ navItems }: { navItems: PortalNavItem[] }) {
  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-30 flex border-t border-charcoal-100 bg-white pb-[env(safe-area-inset-bottom,0px)] lg:hidden"
      aria-label="Bottom navigation"
    >
      {navItems.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          end={item.end}
          className={({ isActive }) =>
            cn(
              'flex flex-1 flex-col items-center gap-1 py-2.5 text-[11px] font-medium',
              isActive ? 'text-primary-700' : 'text-charcoal-500',
            )
          }
        >
          <item.icon className="size-5" aria-hidden="true" />
          {item.label}
        </NavLink>
      ))}
    </nav>
  )
}
