import {
  Award,
  Banknote,
  CheckCircle2,
  ClipboardCheck,
  FileSignature,
  FileText,
  Lock,
  MapPin,
  Send,
  ThumbsDown,
  ThumbsUp,
  Undo2,
  Upload,
  Wallet,
  XCircle,
  type LucideIcon,
} from 'lucide-react'
import { formatDate } from '../../utils/format'

export interface TimelineEventLike {
  id: string
  eventType: string
  title: string
  description?: string | null
  createdAt: string
}

const eventIcons: Record<string, LucideIcon> = {
  submitted: Send,
  document_uploaded: Upload,
  document_verified: CheckCircle2,
  document_rejected: XCircle,
  eligibility_checked: ClipboardCheck,
  field_verification_note: MapPin,
  recommended: ThumbsUp,
  returned: Undo2,
  approved: CheckCircle2,
  rejected: ThumbsDown,
  agreement_generated: FileText,
  agreement_signed: FileSignature,
  disbursed: Wallet,
  repayment_received: Banknote,
  loan_closed: Lock,
  noc_issued: Award,
}

export function StatusTimeline({ events }: { events: TimelineEventLike[] }) {
  if (events.length === 0) {
    return <p className="text-sm text-charcoal-500">No timeline events yet.</p>
  }

  return (
    <ol className="flex flex-col">
      {events.map((event, index) => {
        const Icon = eventIcons[event.eventType] ?? CheckCircle2
        const isLast = index === events.length - 1
        return (
          <li key={event.id} className="flex items-start gap-3">
            <div className="flex flex-col items-center">
              <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary-50 text-primary-700">
                <Icon className="size-3.5" aria-hidden="true" />
              </span>
              {!isLast && <span className="mt-1 h-full min-h-6 w-px bg-charcoal-100" />}
            </div>
            <div className="pb-5">
              <p className="text-sm font-medium text-charcoal-900">{event.title}</p>
              {event.description && (
                <p className="mt-0.5 text-xs text-charcoal-500">{event.description}</p>
              )}
              <p className="mt-1 text-[11px] text-charcoal-300">{formatDate(event.createdAt)}</p>
            </div>
          </li>
        )
      })}
    </ol>
  )
}
