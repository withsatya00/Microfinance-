import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { CalendarCheck, Check, X } from 'lucide-react'
import { Card } from '../../components/ui/Card'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { ButtonLink } from '../../components/ui/ButtonLink'
import { Reveal } from '../../components/ui/Reveal'
import { LoadingState } from '../../components/ui/StateViews'
import { ApiErrorState } from '../../components/ui/ApiErrorState'
import { useAsync } from '../../hooks/useAsync'
import { officerApi } from '../../lib/officerApi'
import { ApiClientError } from '../../lib/apiTypes'
import { useToast } from '../../context/ToastContext'
import { formatDate } from '../../utils/format'
import { statusToVariant, formatStatusLabel } from '../../utils/statusBadge'
import { cn } from '../../utils/cn'

export function MeetingDetailPage() {
  const { id } = useParams<{ id: string }>()
  const { data: meeting, loading, error, retry } = useAsync(() => officerApi.getMeeting(id ?? ''), [id])
  const { showToast } = useToast()

  const [presence, setPresence] = useState<Record<string, boolean>>({})
  const [syncedMeetingId, setSyncedMeetingId] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)

  if (meeting && syncedMeetingId !== meeting.id) {
    setSyncedMeetingId(meeting.id)
    const initial: Record<string, boolean> = {}
    for (const entry of meeting.attendance ?? []) {
      initial[entry.customerId] = entry.present
    }
    setPresence(initial)
  }

  if (loading) return <LoadingState label="Loading meeting..." />
  if (error) return <ApiErrorState error={error} onRetry={retry} />
  if (!meeting) return null

  const members = (meeting.centre?.groups ?? []).flatMap((g) => g.members)

  const handleToggle = (customerId: string) => {
    setPresence((p) => ({ ...p, [customerId]: !p[customerId] }))
  }

  const handleSave = async () => {
    setIsSaving(true)
    try {
      await officerApi.recordAttendance(
        meeting.id,
        members.map((m) => ({ customerId: m.customerId, present: Boolean(presence[m.customerId]) })),
      )
      showToast('Attendance recorded successfully.', 'success')
      retry()
    } catch (err) {
      showToast(err instanceof ApiClientError ? err.message : 'Could not record attendance.', 'error')
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <Reveal>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <ButtonLink
              to={`/officer/centres/${meeting.centreId}`}
              variant="ghost"
              size="sm"
              className="mb-1 -ml-2"
            >
              ← Back to Centre
            </ButtonLink>
            <h2 className="font-heading text-xl font-bold text-charcoal-900">
              {formatDate(meeting.scheduledDate)}
            </h2>
            {meeting.agenda && <p className="mt-1 text-sm text-charcoal-500">{meeting.agenda}</p>}
          </div>
          <Badge variant={statusToVariant(meeting.status)}>{formatStatusLabel(meeting.status)}</Badge>
        </div>
      </Reveal>

      <Reveal delayMs={60}>
        <Card>
          <h3 className="flex items-center gap-2 font-heading text-base font-semibold text-charcoal-900">
            <CalendarCheck className="size-4 text-primary-700" aria-hidden="true" />
            Attendance
          </h3>
          {members.length === 0 ? (
            <p className="mt-3 text-sm text-charcoal-500">No active group members in this centre yet.</p>
          ) : (
            <div className="mt-4 flex flex-col gap-2">
              {members.map((member) => {
                const present = Boolean(presence[member.customerId])
                return (
                  <button
                    key={member.id}
                    type="button"
                    onClick={() => handleToggle(member.customerId)}
                    className={cn(
                      'flex items-center justify-between gap-3 rounded-lg border p-3 text-left transition-colors cursor-pointer',
                      present
                        ? 'border-success/40 bg-success-bg'
                        : 'border-charcoal-100 hover:border-primary-200',
                    )}
                  >
                    <span className="text-sm font-medium text-charcoal-900">
                      {member.customer?.user.name ?? 'Member'}
                    </span>
                    <span
                      className={cn(
                        'flex size-7 items-center justify-center rounded-full',
                        present ? 'bg-success text-white' : 'bg-charcoal-100 text-charcoal-500',
                      )}
                    >
                      {present ? (
                        <Check className="size-4" aria-hidden="true" />
                      ) : (
                        <X className="size-4" aria-hidden="true" />
                      )}
                    </span>
                  </button>
                )
              })}
              <Button onClick={handleSave} loading={isSaving} className="mt-2 self-start">
                {isSaving ? 'Saving…' : 'Save Attendance'}
              </Button>
            </div>
          )}
        </Card>
      </Reveal>

      {meeting.notes && (
        <Reveal delayMs={80}>
          <Card>
            <h3 className="font-heading text-base font-semibold text-charcoal-900">Notes</h3>
            <p className="mt-2 text-sm text-charcoal-500">{meeting.notes}</p>
          </Card>
        </Reveal>
      )}
    </div>
  )
}
