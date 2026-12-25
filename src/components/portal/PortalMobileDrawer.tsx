import { X } from 'lucide-react'
import { NavLink } from 'react-router-dom'
import { Logo } from '../layout/Logo'
import { cn } from '../../utils/cn'
import type { PortalNavItem } from '../../data/customerNavigation'

interface PortalMobileDrawerProps {
  open: boolean
  onClose: () => void
  navItems: PortalNavItem[]
}

export function PortalMobileDrawer({ open, onClose, navItems }: PortalMobileDrawerProps) {
  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 flex lg:hidden">
      <div className="absolute inset-0 bg-charcoal-900/50" onClick={onClose} />
      <div className="relative flex w-72 max-w-[85%] flex-col bg-white shadow-lg">
        <div className="flex items-center justify-between border-b border-charcoal-100 px-5 py-4">
          <Logo />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close menu"
            className="rounded-lg p-1.5 text-charcoal-500 hover:bg-ivory-100 cursor-pointer"
          >
            <X className="size-5" />
          </button>
        </div>
        <nav className="flex-1 space-y-1 px-3 py-4" aria-label="Portal mobile">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={onClose}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium',
                  isActive
                    ? 'bg-primary-50 text-primary-700'
                    : 'text-charcoal-500 hover:bg-ivory-100',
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
      </div>
    </div>
  )
}
