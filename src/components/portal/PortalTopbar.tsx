import { useState } from 'react'
import { Bell, ChevronDown, LogOut, Menu, Settings, User as UserIcon } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { useApiNotifications } from '../../hooks/useApiNotifications'
import { cn } from '../../utils/cn'

interface PortalTopbarProps {
  onMenuClick: () => void
  title: string
}

export function PortalTopbar({ onMenuClick, title }: PortalTopbarProps) {
  const [isProfileOpen, setIsProfileOpen] = useState(false)
  const [isNotifOpen, setIsNotifOpen] = useState(false)
  const { session, logout } = useAuth()
  const navigate = useNavigate()
  const { items: notificationItems, unreadCount } = useApiNotifications()

  const handleLogout = async () => {
    await logout()
    navigate('/login')
  }

  return (
    <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-charcoal-100 bg-white px-4 py-3 sm:px-6">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onMenuClick}
          className="flex items-center justify-center rounded-lg p-2 text-charcoal-700 hover:bg-ivory-100 lg:hidden cursor-pointer"
          aria-label="Open menu"
        >
          <Menu className="size-5" />
        </button>
        <h1 className="font-heading text-base font-semibold text-charcoal-900 sm:text-lg">
          {title}
        </h1>
      </div>

      <div className="flex items-center gap-2">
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
            {unreadCount > 0 && (
              <span className="absolute right-1 top-1 flex size-4 items-center justify-center rounded-full bg-danger text-[9px] font-bold text-white">
                {unreadCount}
              </span>
            )}
          </button>

          {isNotifOpen && (
            <div className="absolute right-0 mt-2 w-80 rounded-xl border border-charcoal-100 bg-white p-2 shadow-lg">
              <div className="flex items-center justify-between px-2 py-1.5">
                <p className="text-sm font-semibold text-charcoal-900">Notifications</p>
                <Link
                  to="/customer/notifications"
                  onClick={() => setIsNotifOpen(false)}
                  className="text-xs font-medium text-primary-700 hover:underline"
                >
                  View all
                </Link>
              </div>
              <div className="max-h-80 overflow-y-auto">
                {notificationItems.slice(0, 4).map((n) => (
                  <div
                    key={n.id}
                    className={cn(
                      'rounded-lg px-2 py-2 text-xs',
                      !n.read && 'bg-primary-50',
                    )}
                  >
                    <p className="font-medium text-charcoal-900">{n.title}</p>
                    <p className="mt-0.5 text-charcoal-500">{n.message}</p>
                  </div>
                ))}
              </div>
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
              {session?.name?.charAt(0).toUpperCase() ?? 'C'}
            </span>
            <span className="hidden text-left sm:block">
              <span className="block text-sm font-medium text-charcoal-900">
                {session?.name ?? 'Customer'}
              </span>
            </span>
            <ChevronDown className="hidden size-4 text-charcoal-500 sm:block" />
          </button>

          {isProfileOpen && (
            <div className="absolute right-0 mt-2 w-56 rounded-xl border border-charcoal-100 bg-white p-2 shadow-lg">
              <Link
                to="/customer/profile"
                onClick={() => setIsProfileOpen(false)}
                className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-charcoal-700 hover:bg-ivory-100"
              >
                <UserIcon className="size-4" />
                My Profile
              </Link>
              <Link
                to="/customer/profile"
                onClick={() => setIsProfileOpen(false)}
                className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-charcoal-700 hover:bg-ivory-100"
              >
                <Settings className="size-4" />
                Preferences
              </Link>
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
