import { useMemo, useState } from 'react'
import { NavLink } from 'react-router-dom'
import { ChevronsLeft, ChevronsRight, ShieldCheck } from 'lucide-react'
import { Logo } from '../layout/Logo'
import { cn } from '../../utils/cn'
import { useAuth } from '../../context/AuthContext'
import { adminNavItems } from '../../data/adminNavigation'

const adminRoleLabels: Record<string, string> = {
  super_admin: 'Super Admin',
  operations_admin: 'Operations Admin',
  branch_manager: 'Branch Manager',
  credit_manager: 'Credit Manager',
  finance_manager: 'Finance Manager',
  collection_manager: 'Collection Manager',
  support_staff: 'Support Staff',
  auditor: 'Auditor',
}

interface AdminSidebarProps {
  className?: string
}

export function AdminSidebar({ className }: AdminSidebarProps) {
  const [collapsed, setCollapsed] = useState(false)
  const { session, hasPermission } = useAuth()

  // Deny by default on the client too: an item with a permission the
  // current session doesn't have is never rendered, not just disabled —
  // the real enforcement is still server-side (every endpoint checks its
  // own permission), this is purely a navigation-clutter reduction.
  const visibleItems = useMemo(() => adminNavItems.filter((item) => !item.permission || hasPermission(item.permission)), [hasPermission])

  return (
    <aside
      className={cn(
        'hidden shrink-0 flex-col border-r border-charcoal-100 bg-white transition-[width] duration-200 lg:flex',
        collapsed ? 'w-20' : 'w-64',
        className,
      )}
    >
      <div className="flex items-center justify-between border-b border-charcoal-100 px-4 py-5">
        {!collapsed && <Logo />}
        <button
          type="button"
          onClick={() => setCollapsed((c) => !c)}
          className="flex size-8 shrink-0 items-center justify-center rounded-lg text-charcoal-500 hover:bg-ivory-100 cursor-pointer"
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {collapsed ? <ChevronsRight className="size-4" /> : <ChevronsLeft className="size-4" />}
        </button>
      </div>

      <nav className="flex-1 space-y-1 px-3 py-4" aria-label="Admin">
        {visibleItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            title={collapsed ? item.label : undefined}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
                collapsed && 'justify-center px-2',
                isActive ? 'bg-primary-50 text-primary-700' : 'text-charcoal-500 hover:bg-ivory-100 hover:text-charcoal-900',
              )
            }
          >
            <item.icon className="size-5 shrink-0" aria-hidden="true" />
            {!collapsed && item.label}
          </NavLink>
        ))}
      </nav>

      <div className="border-t border-charcoal-100 px-3 py-4">
        {!collapsed && (
          <div className="flex items-center gap-2 rounded-lg bg-ivory-100 px-3 py-2">
            <ShieldCheck className="size-4 shrink-0 text-primary-700" aria-hidden="true" />
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-charcoal-900">
                {adminRoleLabels[session?.adminRole ?? ''] ?? 'Admin'}
              </p>
              <p className="truncate text-[11px] text-charcoal-500">
                {session?.branchId ? 'Branch-scoped' : 'Org-wide access'}
              </p>
            </div>
          </div>
        )}
        <p className={cn('mt-3 rounded-lg bg-gold-50 px-3 py-2 text-[11px] leading-relaxed text-gold-700', collapsed && 'hidden')}>
          Demo mode — no real financial data or transactions.
        </p>
      </div>
    </aside>
  )
}
