import { CalendarCheck, Check, Crown, Users2, X } from 'lucide-react'
import { Card } from '../../components/ui/Card'
import { Badge } from '../../components/ui/Badge'
import { Reveal } from '../../components/ui/Reveal'
import { EmptyState, LoadingState } from '../../components/ui/StateViews'
import { ApiErrorState } from '../../components/ui/ApiErrorState'
import { PortalPageHeader } from '../../components/layout/PortalPageHeader'
import { useAsync } from '../../hooks/useAsync'
import { customerApi } from '../../lib/customerApi'
import { formatDate } from '../../utils/format'
import { statusToVariant, formatStatusLabel } from '../../utils/statusBadge'
import { cn } from '../../utils/cn'

export function MyGroupPage() {
  const { data: membership, loading, error, retry } = useAsync(() => customerApi.getMyGroup(), [])
  const { data: meetings } = useAsync(() => customerApi.listMyMeetings(), [])

  return (
    <div className="flex flex-col gap-6">
      <PortalPageHeader
        title="My Group"
        description="Your JLG/SHG group membership, fellow members and centre meeting schedule."
      />

      {loading && <LoadingState label="Loading your group..." />}
      {error &&
        (error.kind === 'not_found' ? (
          <EmptyState
            icon={<Users2 className="size-6" aria-hidden="true" />}
            title="Not part of a group"
            description="You are not currently enrolled in a lending group. Your field officer can enroll you during a centre visit."
          />
        ) : (
          <ApiErrorState error={error} onRetry={retry} />
        ))}

      {membership && (
        <>
          <Reveal>
            <Card variant="accent">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-xs text-charcoal-500">
                    {membership.group.code} • {membership.group.type}
                  </p>
                  <h3 className="mt-0.5 font-heading text-lg font-semibold text-charcoal-900">
                    {membership.group.name}
                  </h3>
                  <p className="mt-1 text-xs text-charcoal-500">
                    {membership.group.centre.name} — {membership.group.centre.village},{' '}
                    {membership.group.centre.area}
                  </p>
                </div>
                <div className="flex gap-2">
                  <Badge variant={statusToVariant(membership.myStatus)}>
                    {formatStatusLabel(membership.myStatus)}
                  </Badge>
                  {membership.myRole === 'leader' && (
                    <Badge variant="pending">
                      <Crown className="mr-1 inline size-3" aria-hidden="true" />
                      Leader
                    </Badge>
                  )}
                </div>
              </div>
            </Card>
          </Reveal>

          <Reveal delayMs={60}>
            <Card>
              <h3 className="font-heading text-base font-semibold text-charcoal-900">Group Members</h3>
              <div className="mt-4 flex flex-col gap-2">
                {membership.members.map((member) => (
                  <div
                    key={member.id}
                    className={cn(
                      'flex items-center justify-between gap-3 rounded-lg border p-3',
                      member.isMe ? 'border-primary-200 bg-primary-50' : 'border-charcoal-100',
                    )}
                  >
                    <div className="flex items-center gap-2">
                      {member.role === 'leader' && (
                        <Crown className="size-4 shrink-0 text-gold-600" aria-hidden="true" />
                      )}
                      <p className="text-sm font-medium text-charcoal-900">
                        {member.name}
                        {member.isMe && <span className="text-xs text-charcoal-500"> (You)</span>}
                      </p>
                    </div>
                    <Badge variant={statusToVariant(member.status)}>
                      {formatStatusLabel(member.status)}
                    </Badge>
                  </div>
                ))}
              </div>
              <p className="mt-4 text-xs text-charcoal-300">
                Only member names and status are shown — fellow members' contact or financial
                details are never shared.
              </p>
            </Card>
          </Reveal>
        </>
      )}

      {meetings && meetings.length > 0 && (
        <Reveal delayMs={80}>
          <Card>
            <h3 className="flex items-center gap-2 font-heading text-base font-semibold text-charcoal-900">
              <CalendarCheck className="size-4 text-primary-700" aria-hidden="true" />
              Meeting Schedule
            </h3>
            <div className="mt-4 flex flex-col gap-3">
              {meetings.map((meeting) => (
                <div
                  key={meeting.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-charcoal-100 p-3"
                >
                  <div>
                    <p className="text-sm font-medium text-charcoal-900">
                      {formatDate(meeting.scheduledDate)}
                    </p>
                    {meeting.agenda && (
                      <p className="mt-0.5 text-xs text-charcoal-500">{meeting.agenda}</p>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant={statusToVariant(meeting.status)}>
                      {formatStatusLabel(meeting.status)}
                    </Badge>
                    {meeting.myAttendance && (
                      <span
                        className={cn(
                          'flex items-center gap-1 text-xs font-medium',
                          meeting.myAttendance.present ? 'text-success' : 'text-charcoal-500',
                        )}
                      >
                        {meeting.myAttendance.present ? (
                          <Check className="size-3.5" aria-hidden="true" />
                        ) : (
                          <X className="size-3.5" aria-hidden="true" />
                        )}
                        {meeting.myAttendance.present ? 'Attended' : 'Absent'}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </Reveal>
      )}
    </div>
  )
}
