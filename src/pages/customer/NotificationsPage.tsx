import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Bell, CheckCheck, CreditCard, FileCheck, LifeBuoy, Wallet } from 'lucide-react'
import { Card } from '../../components/ui/Card'
import { Button } from '../../components/ui/Button'
import { Reveal } from '../../components/ui/Reveal'
import { EmptyState, LoadingState } from '../../components/ui/StateViews'
import { ApiErrorState } from '../../components/ui/ApiErrorState'
import { PortalPageHeader } from '../../components/layout/PortalPageHeader'
import { NotificationCategoryFilter } from '../../components/portal/NotificationCategoryFilter'
import { formatDate } from '../../utils/format'
import { cn } from '../../utils/cn'
import { useApiNotifications } from '../../hooks/useApiNotifications'
import { useToast } from '../../context/ToastContext'

const typeIcon: Record<string, typeof Bell> = {
  loan: CreditCard,
  payment: Wallet,
  kyc: FileCheck,
  support: LifeBuoy,
  general: Bell,
}

// Deep links are scoped to this customer's own portal routes only — never
// an id-specific URL built from notification content, since this customer
// is only authorized to view their own loans/documents/tickets anyway.
const deepLinkByType: Record<string, string> = {
  loan: '/customer/loans',
  payment: '/customer/loans',
  kyc: '/customer/documents',
  support: '/customer/support',
  collection: '/customer/loans',
}

export function NotificationsPage() {
  const { items, loading, error, retry, markAsRead, markAllAsRead, unreadCount } =
    useApiNotifications()
  const { showToast } = useToast()
  const [activeCategory, setActiveCategory] = useState<string | null>(null)

  const categories = useMemo(() => [...new Set(items.map((item) => item.type))], [items])
  const filteredItems = activeCategory ? items.filter((item) => item.type === activeCategory) : items

  const handleMarkAllRead = async () => {
    await markAllAsRead()
    showToast('All notifications marked as read.', 'success')
  }

  return (
    <div className="flex flex-col gap-6">
      <PortalPageHeader
        title="Notifications"
        description={
          unreadCount > 0
            ? `You have ${unreadCount} unread notifications.`
            : 'You are all caught up.'
        }
        actions={
          unreadCount > 0 && (
            <Button
              variant="outline"
              size="sm"
              onClick={handleMarkAllRead}
              className="flex items-center gap-1.5"
            >
              <CheckCheck className="size-4" aria-hidden="true" />
              Mark all as read
            </Button>
          )
        }
      />

      <NotificationCategoryFilter categories={categories} active={activeCategory} onChange={setActiveCategory} />

      {loading && <LoadingState label="Loading notifications..." />}
      {error && <ApiErrorState error={error} onRetry={retry} />}

      {!loading &&
        !error &&
        (filteredItems.length === 0 ? (
          <EmptyState title="No notifications" description="You have no notifications yet." />
        ) : (
          <div className="flex flex-col gap-3">
            {filteredItems.map((item, index) => {
              const Icon = typeIcon[item.type] ?? Bell
              const deepLink = deepLinkByType[item.type]
              return (
                <Reveal key={item.id} delayMs={Math.min(index * 40, 400)}>
                  <Card
                    className={cn(
                      'flex items-start gap-3',
                      !item.read && 'border-primary-200 bg-primary-50',
                    )}
                  >
                    <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-white text-primary-700">
                      <Icon className="size-4" aria-hidden="true" />
                    </div>
                    <div className="flex-1">
                      <div className="flex items-start justify-between gap-3">
                        {deepLink ? (
                          <Link to={deepLink} className="text-sm font-medium text-charcoal-900 hover:underline">
                            {item.title}
                          </Link>
                        ) : (
                          <p className="text-sm font-medium text-charcoal-900">{item.title}</p>
                        )}
                        <span className="shrink-0 text-xs text-charcoal-500">
                          {formatDate(item.createdAt)}
                        </span>
                      </div>
                      <p className="mt-1 text-sm text-charcoal-500">{item.message}</p>
                      {!item.read && (
                        <button
                          type="button"
                          onClick={() => markAsRead(item.id)}
                          className="mt-2 text-xs font-medium text-primary-700 hover:underline cursor-pointer"
                        >
                          Mark as read
                        </button>
                      )}
                    </div>
                  </Card>
                </Reveal>
              )
            })}
          </div>
        ))}
    </div>
  )
}
