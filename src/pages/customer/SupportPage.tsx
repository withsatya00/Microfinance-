import { useState, type FormEvent } from 'react'
import { ChevronDown, Plus } from 'lucide-react'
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
import { customerApi, type SupportTicketInput } from '../../lib/customerApi'
import { ApiClientError } from '../../lib/apiTypes'
import { faqItems } from '../../data/customerMockData'

interface TicketForm {
  subject: string
  category: string
  priority: string
  description: string
}

const initialTicketForm: TicketForm = {
  subject: '',
  category: '',
  priority: '',
  description: '',
}

export function SupportPage() {
  const {
    data: tickets,
    loading,
    error,
    retry,
  } = useAsync(() => customerApi.listSupportTickets(), [])
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [form, setForm] = useState<TicketForm>(initialTicketForm)
  const [errors, setErrors] = useState<Partial<TicketForm>>({})
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [openFaqId, setOpenFaqId] = useState<number | null>(null)
  const { showToast } = useToast()

  const validate = () => {
    const nextErrors: Partial<TicketForm> = {}
    if (!form.subject.trim()) nextErrors.subject = 'Subject is required.'
    if (!form.category) nextErrors.category = 'Please select a category.'
    if (!form.priority) nextErrors.priority = 'Please select a priority.'
    if (!form.description.trim()) {
      nextErrors.description = 'Please describe your issue.'
    } else if (form.description.trim().length < 10) {
      nextErrors.description = 'Description should be at least 10 characters.'
    }
    setErrors(nextErrors)
    return Object.keys(nextErrors).length === 0
  }

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    if (isSubmitting) return
    if (!validate()) return

    setIsSubmitting(true)
    try {
      const ticket = await customerApi.createSupportTicket(form as SupportTicketInput)
      setIsModalOpen(false)
      setForm(initialTicketForm)
      retry()
      showToast(`Support ticket ${ticket.ticketCode} raised successfully.`, 'success')
    } catch (apiError) {
      if (
        apiError instanceof ApiClientError &&
        apiError.kind === 'validation' &&
        apiError.fields
      ) {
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
        description="Raise a ticket or browse frequently asked questions."
        actions={
          <Button
            onClick={() => setIsModalOpen(true)}
            className="flex items-center gap-1.5"
          >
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
            description="Raise a ticket if you need help with your loan, payments or documents."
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
                <Card
                  interactive
                  className="flex flex-wrap items-center justify-between gap-3"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-heading text-sm font-semibold text-charcoal-900">
                        {ticket.subject}
                      </p>
                      <Badge variant={statusToVariant(ticket.status)}>
                        {formatStatusLabel(ticket.status)}
                      </Badge>
                    </div>
                    <p className="mt-1 text-xs text-charcoal-500">
                      {ticket.ticketCode} • {ticket.category} • Raised{' '}
                      {formatDate(ticket.createdAt)}
                    </p>
                  </div>
                  <ButtonLink
                    to={`/customer/support/${ticket.id}`}
                    variant="outline"
                    size="sm"
                  >
                    View Details
                  </ButtonLink>
                </Card>
              </Reveal>
            ))}
          </div>
        ))}

      <Reveal delayMs={80}>
        <Card>
          <h3 className="font-heading text-base font-semibold text-charcoal-900">
            Frequently Asked Questions
          </h3>
          <div className="mt-3 flex flex-col divide-y divide-charcoal-100">
            {faqItems.map((faq, index) => (
              <div key={faq.question} className="py-3">
                <button
                  type="button"
                  onClick={() => setOpenFaqId(openFaqId === index ? null : index)}
                  className="flex w-full items-center justify-between gap-3 text-left cursor-pointer"
                  aria-expanded={openFaqId === index}
                >
                  <span className="text-sm font-medium text-charcoal-900">
                    {faq.question}
                  </span>
                  <ChevronDown
                    className={`size-4 shrink-0 text-charcoal-500 transition-transform ${
                      openFaqId === index ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {openFaqId === index && (
                  <p className="mt-2 text-sm text-charcoal-500">{faq.answer}</p>
                )}
              </div>
            ))}
          </div>
        </Card>
      </Reveal>

      <Modal
        open={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Raise a Support Ticket"
      >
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
              <option value="Loan Account">Loan Account</option>
              <option value="Payments">Payments</option>
              <option value="Documents">Documents</option>
              <option value="KYC">KYC</option>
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
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsModalOpen(false)}
              disabled={isSubmitting}
            >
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
