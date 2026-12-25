import { Bell, CheckCheck, CreditCard, FileCheck, LifeBuoy, Wallet } from 'lucide-react'
import { Card } from '../../components/ui/Card'
import { Button } from '../../components/ui/Button'
import { EmptyState, LoadingState } from '../../components/ui/StateViews'
import { ApiErrorState } from '../../components/ui/ApiErrorState'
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

export function NotificationsPage() {
  const { items, loading, error, retry, markAsRead, markAllAsRead, unreadCount } =
    useApiNotifications()
  const { showToast } = useToast()

  const handleMarkAllRead = async () => {
    await markAllAsRead()
    showToast('All notifications marked as read.', 'success')
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-heading text-xl font-bold text-charcoal-900">Notifications</h2>
          <p className="text-sm text-charcoal-500">
            {unreadCount > 0
              ? `You have ${unreadCount} unread notifications.`
              : 'You are all caught up.'}
          </p>
        </div>
        {unreadCount > 0 && (
          <Button
            variant="outline"
            size="sm"
            onClick={handleMarkAllRead}
            className="flex items-center gap-1.5"
          >
            <CheckCheck className="size-4" aria-hidden="true" />
            Mark all as read
          </Button>
        )}
      </div>

      {loading && <LoadingState label="Loading notifications..." />}
      {error && <ApiErrorState error={error} onRetry={retry} />}

      {!loading &&
        !error &&
        (items.length === 0 ? (
          <EmptyState title="No notifications" description="You have no notifications yet." />
        ) : (
          <div className="flex flex-col gap-3">
            {items.map((item) => {
              const Icon = typeIcon[item.type] ?? Bell
              return (
                <Card
                  key={item.id}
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
                      <p className="text-sm font-medium text-charcoal-900">{item.title}</p>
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
              )
            })}
          </div>
        ))}
    </div>
  )
}
