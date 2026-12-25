import { CheckCircle2, Info, X, XCircle } from 'lucide-react'
import { useToast, type ToastVariant } from '../../context/ToastContext'
import { cn } from '../../utils/cn'

const variantStyles: Record<ToastVariant, string> = {
  success: 'bg-success-bg text-success border-success/20',
  error: 'bg-danger-bg text-danger border-danger/20',
  info: 'bg-info-bg text-info border-info/20',
}

const variantIcons: Record<ToastVariant, typeof Info> = {
  success: CheckCircle2,
  error: XCircle,
  info: Info,
}

export function ToastContainer() {
  const { toasts, dismissToast } = useToast()

  if (toasts.length === 0) return null

  return (
    <div className="fixed bottom-4 right-4 z-[60] flex w-[calc(100%-2rem)] max-w-sm flex-col gap-2">
      {toasts.map((toast) => {
        const Icon = variantIcons[toast.variant]
        return (
          <div
            key={toast.id}
            role="status"
            className={cn(
              'animate-fade-up flex items-start gap-2 rounded-lg border p-3 shadow-elevated text-sm',
              variantStyles[toast.variant],
            )}
          >
            <Icon className="size-4 shrink-0 mt-0.5" aria-hidden="true" />
            <p className="flex-1">{toast.message}</p>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label="Dismiss notification"
              className="cursor-pointer opacity-70 hover:opacity-100"
            >
              <X className="size-4" />
            </button>
          </div>
        )
      })}
    </div>
  )
}
