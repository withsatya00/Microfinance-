import { useState, type FormEvent } from 'react'
import { Plus } from 'lucide-react'
import { Card } from '../../components/ui/Card'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Modal } from '../../components/ui/Modal'
import { Input, Select, Textarea } from '../../components/ui/FormField'
import { ButtonLink } from '../../components/ui/ButtonLink'
import { Reveal } from '../../components/ui/Reveal'
import { EmptyState, LoadingState } from '../../components/ui/StateViews'
import { ApiErrorState } from '../../components/ui/ApiErrorState'
import { PortalPageHeader } from '../../components/layout/PortalPageHeader'
import { formatDate } from '../../utils/format'
import { statusToVariant, formatStatusLabel } from '../../utils/statusBadge'
import { useToast } from '../../context/ToastContext'
import { useAsync } from '../../hooks/useAsync'
import { dsaApi } from '../../lib/dsaApi'
import { ApiClientError } from '../../lib/apiTypes'

interface TicketForm {
  subject: string
  category: string
  priority: string
  description: string
}

const initialTicketForm: TicketForm = { subject: '', category: '', priority: '', description: '' }

export function SupportPage() {
  const { data: tickets, loading, error, retry } = useAsync(() => dsaApi.listSupportTickets(), [])
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [form, setForm] = useState<TicketForm>(initialTicketForm)
  const [errors, setErrors] = useState<Partial<TicketForm>>({})
  const [isSubmitting, setIsSubmitting] = useState(false)
  const { showToast } = useToast()

  const validate = () => {
    const nextErrors: Partial<TicketForm> = {}
    if (!form.subject.trim()) nextErrors.subject = 'Subject is required.'
    if (!form.category) nextErrors.category = 'Please select a category.'
    if (!form.priority) nextErrors.priority = 'Please select a priority.'
    if (!form.description.trim()) nextErrors.description = 'Please describe your issue.'
    setErrors(nextErrors)
    return Object.keys(nextErrors).length === 0
  }

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    if (isSubmitting || !validate()) return
    setIsSubmitting(true)
    try {
      const ticket = await dsaApi.createSupportTicket(form)
      setIsModalOpen(false)
      setForm(initialTicketForm)
      retry()
      showToast(`Support ticket ${ticket.ticketCode} raised successfully.`, 'success')
    } catch (apiError) {
      if (apiError instanceof ApiClientError && apiError.kind === 'validation' && apiError.fields) {
        setErrors((e) => ({ ...e, ...apiError.fields }))
      } else if (apiError instanceof ApiClientError) {
        showToast(apiError.message, 'error')
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <PortalPageHeader
        title="Support"
        description="Raise a ticket about referrals, commissions or your partner account."
        actions={
          <Button onClick={() => setIsModalOpen(true)} className="flex items-center gap-1.5">
            <Plus className="size-4" aria-hidden="true" />
            Raise a Ticket
          </Button>
        }
      />

      {loading && <LoadingState label="Loading your support tickets..." />}
      {error && <ApiErrorState error={error} onRetry={retry} />}

      {tickets &&
        (tickets.length === 0 ? (
          <EmptyState
            title="No support tickets yet"
            description="Raise a ticket if you need help with referrals, commissions or your account."
            action={
              <Button onClick={() => setIsModalOpen(true)} size="sm">
                Raise a Ticket
              </Button>
            }
          />
        ) : (
          <div className="flex flex-col gap-4">
            {tickets.map((ticket, index) => (
              <Reveal key={ticket.id} delayMs={index * 50}>
                <Card interactive className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-heading text-sm font-semibold text-charcoal-900">{ticket.subject}</p>
                      <Badge variant={statusToVariant(ticket.status)}>{formatStatusLabel(ticket.status)}</Badge>
                    </div>
                    <p className="mt-1 text-xs text-charcoal-500">
                      {ticket.ticketCode} • {ticket.category} • Raised {formatDate(ticket.createdAt)}
                    </p>
                  </div>
                  <ButtonLink to={`/partner/support/${ticket.id}`} variant="outline" size="sm">
                    View Details
                  </ButtonLink>
                </Card>
              </Reveal>
            ))}
          </div>
        ))}

      <Modal open={isModalOpen} onClose={() => setIsModalOpen(false)} title="Raise a Support Ticket">
        <form className="flex flex-col gap-4" onSubmit={handleSubmit} noValidate>
          <Input
            id="ticket-subject"
            label="Subject"
            required
            value={form.subject}
            onChange={(e) => setForm((f) => ({ ...f, subject: e.target.value }))}
            error={errors.subject}
          />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Select
              id="ticket-category"
              label="Category"
              required
              value={form.category}
              onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
              error={errors.category}
            >
              <option value="">Select category</option>
              <option value="Referrals">Referrals</option>
              <option value="Commissions">Commissions</option>
              <option value="Account">Account</option>
              <option value="Other">Other</option>
            </Select>
            <Select
              id="ticket-priority"
              label="Priority"
              required
              value={form.priority}
              onChange={(e) => setForm((f) => ({ ...f, priority: e.target.value }))}
              error={errors.priority}
            >
              <option value="">Select priority</option>
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </Select>
          </div>
          <Textarea
            id="ticket-description"
            label="Description"
            required
            value={form.description}
            onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
            error={errors.description}
          />
          <div className="mt-1 flex justify-end gap-3">
            <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)} disabled={isSubmitting}>
              Cancel
            </Button>
            <Button type="submit" loading={isSubmitting}>
              {isSubmitting ? 'Submitting…' : 'Submit Ticket'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
