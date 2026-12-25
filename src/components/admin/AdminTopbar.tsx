import { useMemo, useState } from 'react'
import { Bell, ChevronDown, ChevronRight, LogOut, Menu, Search, User as UserIcon } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { adminNavItems } from '../../data/adminNavigation'

interface Crumb {
  label: string
  to?: string
}

interface AdminTopbarProps {
  onMenuClick: () => void
  breadcrumbs: Crumb[]
}

export function AdminTopbar({ onMenuClick, breadcrumbs }: AdminTopbarProps) {
  const [isProfileOpen, setIsProfileOpen] = useState(false)
  const [isNotifOpen, setIsNotifOpen] = useState(false)
  const [search, setSearch] = useState('')
  const { session, logout, hasPermission } = useAuth()
  const navigate = useNavigate()

  const handleLogout = async () => {
    await logout()
    navigate('/login')
  }

  // Foundation only: filters the admin's own visible nav by label as they
  // type. Real cross-entity search (customers/applications/loans/etc.) is
  // a Phase 12.2+ module once those admin pages exist — this never
  // pretends to search data that has no admin page to land on yet.
  const searchResults = useMemo(() => {
    if (!search.trim()) return []
    const query = search.trim().toLowerCase()
    return adminNavItems.filter((item) => (!item.permission || hasPermission(item.permission)) && item.label.toLowerCase().includes(query))
  }, [search, hasPermission])

  return (
    <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-charcoal-100 bg-white px-4 py-3 sm:px-6">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onMenuClick}
          className="flex items-center justify-center rounded-lg p-2 text-charcoal-700 hover:bg-ivory-100 lg:hidden cursor-pointer"
          aria-label="Open menu"
        >
          <Menu className="size-5" />
        </button>
        <nav aria-label="Breadcrumb" className="hidden min-w-0 items-center gap-1.5 text-sm sm:flex">
          {breadcrumbs.map((crumb, index) => (
            <span key={`${crumb.label}-${index}`} className="flex items-center gap-1.5">
              {index > 0 && <ChevronRight className="size-3.5 text-charcoal-300" aria-hidden="true" />}
              {crumb.to ? (
                <Link to={crumb.to} className="text-charcoal-500 hover:text-primary-700">
                  {crumb.label}
                </Link>
              ) : (
                <span className="truncate font-semibold text-charcoal-900">{crumb.label}</span>
              )}
            </span>
          ))}
        </nav>
      </div>

      <div className="flex min-w-0 flex-1 items-center justify-end gap-2">
        <div className="relative hidden max-w-xs flex-1 sm:block">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-charcoal-300" aria-hidden="true" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search admin modules…"
            aria-label="Global search"
            className="w-full rounded-lg border border-charcoal-200 bg-ivory-50 py-2 pl-9 pr-3 text-sm text-charcoal-900 placeholder:text-charcoal-400"
          />
          {search.trim() && (
            <div className="absolute left-0 right-0 top-full mt-1 rounded-lg border border-charcoal-100 bg-white p-1.5 shadow-lg">
              {searchResults.length === 0 ? (
                <p className="px-2 py-1.5 text-xs text-charcoal-400">No matching module.</p>
              ) : (
                searchResults.map((item) => (
                  <Link
                    key={item.to}
                    to={item.to}
                    onClick={() => setSearch('')}
                    className="flex items-center gap-2 rounded-md px-2 py-1.5 text-sm text-charcoal-700 hover:bg-ivory-100"
                  >
                    <item.icon className="size-4" aria-hidden="true" />
                    {item.label}
                  </Link>
                ))
              )}
            </div>
          )}
        </div>

        <span className="hidden rounded-full bg-gold-50 px-2.5 py-1 text-[11px] font-medium text-gold-700 sm:inline-flex">
          Demo Mode
        </span>

        <div className="relative">
          <button
            type="button"
            onClick={() => {
              setIsNotifOpen((open) => !open)
              setIsProfileOpen(false)
            }}
            className="relative flex items-center justify-center rounded-lg p-2 text-charcoal-700 hover:bg-ivory-100 cursor-pointer"
            aria-label="Notifications"
          >
            <Bell className="size-5" />
          </button>
          {isNotifOpen && (
            <div className="absolute right-0 mt-2 w-72 rounded-xl border border-charcoal-100 bg-white p-3 shadow-lg">
              <p className="text-sm font-semibold text-charcoal-900">Admin Notifications</p>
              <p className="mt-2 text-xs text-charcoal-500">
                Administrative notifications (e.g. a new pending approval) are a Phase 12.2+ module — the admin
                account model doesn&apos;t receive any today.
              </p>
            </div>
          )}
        </div>

        <div className="relative">
          <button
            type="button"
            onClick={() => {
              setIsProfileOpen((open) => !open)
              setIsNotifOpen(false)
            }}
            className="flex items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-ivory-100 cursor-pointer"
          >
            <span className="flex size-8 items-center justify-center rounded-full bg-primary-100 text-sm font-semibold text-primary-700">
              {session?.name?.charAt(0).toUpperCase() ?? 'A'}
            </span>
            <span className="hidden text-left sm:block">
              <span className="block text-sm font-medium text-charcoal-900">{session?.name ?? 'Admin'}</span>
            </span>
            <ChevronDown className="hidden size-4 text-charcoal-500 sm:block" />
          </button>

          {isProfileOpen && (
            <div className="absolute right-0 mt-2 w-56 rounded-xl border border-charcoal-100 bg-white p-2 shadow-lg">
              <div className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-charcoal-500">
                <UserIcon className="size-4" />
                {session?.email}
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-danger hover:bg-danger-bg cursor-pointer"
              >
                <LogOut className="size-4" />
                Logout
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}
