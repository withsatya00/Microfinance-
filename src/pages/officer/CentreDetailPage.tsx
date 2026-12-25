import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { CalendarPlus, MapPin, Plus, Users } from 'lucide-react'
import { Card } from '../../components/ui/Card'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { ButtonLink } from '../../components/ui/ButtonLink'
import { Input, Textarea } from '../../components/ui/FormField'
import { Modal } from '../../components/ui/Modal'
import { Reveal } from '../../components/ui/Reveal'
import { EmptyState, LoadingState } from '../../components/ui/StateViews'
import { ApiErrorState } from '../../components/ui/ApiErrorState'
import { useAsync } from '../../hooks/useAsync'
import { officerApi } from '../../lib/officerApi'
import { ApiClientError } from '../../lib/apiTypes'
import { useToast } from '../../context/ToastContext'
import { formatDate } from '../../utils/format'
import { statusToVariant, formatStatusLabel } from '../../utils/statusBadge'

export function CentreDetailPage() {
  const { id } = useParams<{ id: string }>()
  const { data: centre, loading, error, retry } = useAsync(() => officerApi.getCentre(id ?? ''), [id])
  const { showToast } = useToast()

  const [isScheduleOpen, setIsScheduleOpen] = useState(false)
  const [scheduledDate, setScheduledDate] = useState('')
  const [agenda, setAgenda] = useState('')
  const [dateError, setDateError] = useState('')
  const [isScheduling, setIsScheduling] = useState(false)

  if (loading) return <LoadingState label="Loading centre..." />
  if (error) return <ApiErrorState error={error} onRetry={retry} />
  if (!centre) return null

  const handleSchedule = async () => {
    if (!scheduledDate) {
      setDateError('Please select a date and time.')
      return
    }
    setIsScheduling(true)
    setDateError('')
    try {
      await officerApi.createMeeting(centre.id, new Date(scheduledDate).toISOString(), agenda || undefined)
      showToast('Meeting scheduled successfully.', 'success')
      setIsScheduleOpen(false)
      setScheduledDate('')
      setAgenda('')
      retry()
    } catch (err) {
      setDateError(err instanceof ApiClientError ? err.message : 'Could not schedule meeting.')
    } finally {
      setIsScheduling(false)
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <Reveal>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <ButtonLink to="/officer/centres" variant="ghost" size="sm" className="mb-1 -ml-2">
              ← Back to Centres
            </ButtonLink>
            <p className="text-xs text-charcoal-500">{centre.code}</p>
            <h2 className="mt-0.5 font-heading text-xl font-bold text-charcoal-900">{centre.name}</h2>
            <p className="mt-1 flex items-center gap-1.5 text-xs text-charcoal-500">
              <MapPin className="size-3.5 shrink-0" aria-hidden="true" />
              {centre.village}, {centre.area} • {centre.branch.name}
            </p>
          </div>
          <Badge variant={statusToVariant(centre.status)}>{formatStatusLabel(centre.status)}</Badge>
        </div>
      </Reveal>

      <Reveal delayMs={60}>
        <Card>
          <div className="flex items-center justify-between gap-3">
            <h3 className="flex items-center gap-2 font-heading text-base font-semibold text-charcoal-900">
              <Users className="size-4 text-primary-700" aria-hidden="true" />
              Groups
            </h3>
            <ButtonLink to={`/officer/groups?centreId=${centre.id}`} variant="outline" size="sm">
              Manage Groups
            </ButtonLink>
          </div>
          {centre.groups.length === 0 ? (
            <div className="mt-4">
              <EmptyState
                title="No groups yet"
                description="Create a JLG/SHG group for this centre from the Groups page."
              />
            </div>
          ) : (
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {centre.groups.map((group) => (
                <ButtonLink
                  key={group.id}
                  to={`/officer/groups/${group.id}`}
                  variant="outline"
                  className="flex h-full flex-col items-start gap-1 whitespace-normal rounded-lg border border-charcoal-100 p-3 text-left normal-case"
                >
                  <div className="flex w-full items-center justify-between gap-2">
                    <span className="font-heading text-sm font-semibold text-charcoal-900">
                      {group.name}
                    </span>
                    <Badge variant={statusToVariant(group.status)}>
                      {formatStatusLabel(group.status)}
                    </Badge>
                  </div>
                  <span className="text-xs text-charcoal-500">
                    {group.code} • {group.type}
                  </span>
                </ButtonLink>
              ))}
            </div>
          )}
        </Card>
      </Reveal>

      <Reveal delayMs={80}>
        <Card>
          <div className="flex items-center justify-between gap-3">
            <h3 className="font-heading text-base font-semibold text-charcoal-900">
              Centre Meetings
            </h3>
            <Button
              size="sm"
              onClick={() => setIsScheduleOpen(true)}
              className="flex items-center gap-1.5"
            >
              <CalendarPlus className="size-4" aria-hidden="true" />
              Schedule Meeting
            </Button>
          </div>
          {!centre.meetings || centre.meetings.length === 0 ? (
            <div className="mt-4">
              <EmptyState
                title="No meetings scheduled"
                description="Schedule the first centre meeting."
              />
            </div>
          ) : (
            <ul className="mt-4 flex flex-col gap-3">
              {centre.meetings.map((meeting) => (
                <li key={meeting.id}>
                  <ButtonLink
                    to={`/officer/meetings/${meeting.id}`}
                    variant="outline"
                    className="flex w-full items-center justify-between gap-3 whitespace-normal rounded-lg border border-charcoal-100 p-3 text-left normal-case"
                  >
                    <div>
                      <p className="text-sm font-medium text-charcoal-900">
                        {formatDate(meeting.scheduledDate)}
                      </p>
                      {meeting.agenda && (
                        <p className="mt-0.5 text-xs text-charcoal-500">{meeting.agenda}</p>
                      )}
                    </div>
                    <Badge variant={statusToVariant(meeting.status)}>
                      {formatStatusLabel(meeting.status)}
                    </Badge>
                  </ButtonLink>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </Reveal>

      <Modal
        open={isScheduleOpen}
        onClose={() => !isScheduling && setIsScheduleOpen(false)}
        title="Schedule Centre Meeting"
      >
        <div className="flex flex-col gap-4">
          <Input
            id="meeting-date"
            type="datetime-local"
            label="Date & Time"
            required
            value={scheduledDate}
            onChange={(e) => setScheduledDate(e.target.value)}
            error={dateError}
          />
          <Textarea
            id="meeting-agenda"
            label="Agenda (optional)"
            value={agenda}
            onChange={(e) => setAgenda(e.target.value)}
          />
          <div className="flex justify-end gap-3">
            <Button
              variant="outline"
              onClick={() => setIsScheduleOpen(false)}
              disabled={isScheduling}
            >
              Cancel
            </Button>
            <Button onClick={handleSchedule} loading={isScheduling} className="flex items-center gap-1.5">
              <Plus className="size-4" aria-hidden="true" />
              {isScheduling ? 'Scheduling…' : 'Schedule'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
