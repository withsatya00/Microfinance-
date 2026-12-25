import { useState, type FormEvent } from 'react'
import { Navigate, useParams } from 'react-router-dom'
import { Card } from '../../components/ui/Card'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { ButtonLink } from '../../components/ui/ButtonLink'
import { Textarea } from '../../components/ui/FormField'
import { Reveal } from '../../components/ui/Reveal'
import { LoadingState } from '../../components/ui/StateViews'
import { ApiErrorState } from '../../components/ui/ApiErrorState'
import { formatDate } from '../../utils/format'
import { statusToVariant, formatStatusLabel } from '../../utils/statusBadge'
import { useToast } from '../../context/ToastContext'
import { useAsync } from '../../hooks/useAsync'
import { customerApi, type ApiSupportTicket } from '../../lib/customerApi'
import { ApiClientError } from '../../lib/apiTypes'
import { cn } from '../../utils/cn'

export function SupportTicketDetailPage() {
  const { id } = useParams<{ id: string }>()
  const { data: tickets, loading, error, retry } = useAsync(() => customerApi.listSupportTickets(), [])
  const [localTicket, setLocalTicket] = useState<ApiSupportTicket | undefined>()
  const [reply, setReply] = useState('')
  const [replyError, setReplyError] = useState('')
  const [isSending, setIsSending] = useState(false)
  const { showToast } = useToast()

  const ticket = localTicket ?? tickets?.find((t) => t.id === id)

  if (loading) return <LoadingState label="Loading support ticket..." />
  if (error) return <ApiErrorState error={error} onRetry={retry} />
  if (tickets && !ticket) return <Navigate to="/customer/support" replace />
  if (!ticket) return null

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    if (isSending) return
    if (!reply.trim()) {
      setReplyError('Please enter a message before sending.')
      return
    }

    setIsSending(true)
    setReplyError('')
    try {
      const updated = await customerApi.addTicketMessage(ticket.id, reply.trim())
      setLocalTicket(updated)
      setReply('')
      showToast('Reply sent. Our team would respond shortly (demo flow).', 'success')
    } catch (apiError) {
      setReplyError(
        apiError instanceof ApiClientError ? apiError.message : 'Could not send your reply.',
      )
    } finally {
      setIsSending(false)
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <Reveal>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <ButtonLink to="/customer/support" variant="ghost" size="sm" className="mb-1 -ml-2">
              ← Back to Support
            </ButtonLink>
            <p className="text-xs text-charcoal-500">{ticket.ticketCode}</p>
            <h2 className="mt-0.5 font-heading text-xl font-bold text-charcoal-900">
              {ticket.subject}
            </h2>
            <p className="mt-1 text-xs text-charcoal-500">
              {ticket.category} • Priority: {formatStatusLabel(ticket.priority)} • Raised{' '}
              {formatDate(ticket.createdAt)}
            </p>
          </div>
          <Badge variant={statusToVariant(ticket.status)}>
            {formatStatusLabel(ticket.status)}
          </Badge>
        </div>
      </Reveal>

      <Reveal delayMs={60}>
        <Card>
          <h3 className="font-heading text-base font-semibold text-charcoal-900">
            Conversation
          </h3>
          <div className="mt-4 flex flex-col gap-3">
            {ticket.messages.map((message) => (
              <div
                key={message.id}
                className={cn(
                  'max-w-[85%] rounded-xl p-3 text-sm',
                  message.sender === 'customer'
                    ? 'self-end bg-primary-50 text-charcoal-900'
                    : 'self-start bg-ivory-100 text-charcoal-900',
                )}
              >
                <p>{message.text}</p>
                <p className="mt-1 text-[11px] text-charcoal-500">
                  {message.sender === 'customer' ? 'You' : 'Support Team'} •{' '}
                  {formatDate(message.sentAt)}
                </p>
              </div>
            ))}
          </div>

          <form className="mt-5 flex flex-col gap-3" onSubmit={handleSubmit} noValidate>
            <Textarea
              id="ticket-reply"
              label="Add a reply"
              value={reply}
              onChange={(e) => setReply(e.target.value)}
              error={replyError}
            />
            <Button type="submit" loading={isSending} className="self-start">
              {isSending ? 'Sending…' : 'Send Reply'}
            </Button>
          </form>
        </Card>
      </Reveal>
    </div>
  )
}
