import { useState, type FormEvent } from 'react'
import { Plus } from 'lucide-react'
import { Card } from '../../components/ui/Card'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { ButtonLink } from '../../components/ui/ButtonLink'
import { Modal } from '../../components/ui/Modal'
import { Select, Input, Textarea } from '../../components/ui/FormField'
import { Reveal } from '../../components/ui/Reveal'
import { EmptyState, LoadingState } from '../../components/ui/StateViews'
import { ApiErrorState } from '../../components/ui/ApiErrorState'
import { PortalPageHeader } from '../../components/layout/PortalPageHeader'
import { useAsync } from '../../hooks/useAsync'
import { officerApi } from '../../lib/officerApi'
import { useToast } from '../../context/ToastContext'
import { ApiClientError } from '../../lib/apiTypes'
import { statusToVariant, formatStatusLabel } from '../../utils/statusBadge'
import { formatDate } from '../../utils/format'

export function VisitsPage() {
  const {
    data: visits,
    loading,
    error,
    retry,
  } = useAsync(() => officerApi.listVisits(), [])
  const { data: customers } = useAsync(() => officerApi.listCustomers(), [])
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [customerId, setCustomerId] = useState('')
  const [purpose, setPurpose] = useState('')
  const [scheduledDate, setScheduledDate] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const { showToast } = useToast()

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    if (!customerId || !purpose || !scheduledDate) return
    setIsSubmitting(true)
    try {
      await officerApi.scheduleVisit({
        customerId,
        purpose,
        scheduledDate: new Date(scheduledDate).toISOString(),
      })
      setIsModalOpen(false)
      setCustomerId('')
      setPurpose('')
      setScheduledDate('')
      retry()
      showToast('Field visit scheduled.', 'success')
    } catch (err) {
      showToast(
        err instanceof ApiClientError ? err.message : 'Could not schedule this visit.',
        'error',
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <PortalPageHeader
        title="Field Visits"
        description="Your scheduled and past customer visits."
        actions={
          <Button
            onClick={() => setIsModalOpen(true)}
            className="flex items-center gap-1.5"
          >
            <Plus className="size-4" aria-hidden="true" />
            Schedule Visit
          </Button>
        }
      />

      {loading && <LoadingState label="Loading visits..." />}
      {error && <ApiErrorState error={error} onRetry={retry} />}

      {visits &&
        (visits.length === 0 ? (
          <EmptyState
            title="No visits scheduled"
            description="You have no field visits yet."
          />
        ) : (
          <div className="flex flex-col gap-3">
            {visits.map((visit, index) => (
              <Reveal key={visit.id} delayMs={Math.min(index * 40, 320)}>
                <Card
                  interactive
                  className="flex flex-wrap items-center justify-between gap-3"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-heading text-sm font-semibold text-charcoal-900">
                        {visit.customer?.user.name ?? 'Customer'}
                      </p>
                      <Badge variant={statusToVariant(visit.status)}>
                        {formatStatusLabel(visit.status)}
                      </Badge>
                    </div>
                    <p className="mt-1 text-xs text-charcoal-500">{visit.purpose}</p>
                    <p className="mt-1 text-xs text-charcoal-500">
                      {formatDate(visit.scheduledDate)}
                    </p>
                  </div>
                  <ButtonLink
                    to={`/officer/visits/${visit.id}`}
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

      <Modal
        open={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Schedule a Field Visit"
      >
        <form className="flex flex-col gap-4" onSubmit={handleSubmit} noValidate>
          <Select
            id="customer"
            label="Customer"
            required
            value={customerId}
            onChange={(e) => setCustomerId(e.target.value)}
          >
            <option value="">Select a customer</option>
            {customers?.map((c) => (
              <option key={c.id} value={c.id}>
                {c.user.name} — {c.mobile}
              </option>
            ))}
          </Select>
          <Textarea
            id="purpose"
            label="Purpose"
            required
            value={purpose}
            onChange={(e) => setPurpose(e.target.value)}
          />
          <Input
            id="scheduled-date-time"
            label="Scheduled Date & Time"
            type="datetime-local"
            required
            value={scheduledDate}
            onChange={(e) => setScheduledDate(e.target.value)}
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
              {isSubmitting ? 'Scheduling…' : 'Confirm Schedule'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
