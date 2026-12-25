import { useState, type FormEvent } from 'react'
import { Plus, Search } from 'lucide-react'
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
import { useAsync } from '../../hooks/useAsync'
import { officerApi, type CreateLeadInput } from '../../lib/officerApi'
import { ApiClientError } from '../../lib/apiTypes'
import { useToast } from '../../context/ToastContext'
import { statusToVariant, formatStatusLabel } from '../../utils/statusBadge'
import { formatCurrencyINR, formatDate } from '../../utils/format'
import { loanProducts } from '../../data/products'

const priorityVariant: Record<string, 'danger' | 'warning' | 'neutral'> = {
  high: 'danger',
  medium: 'warning',
  low: 'neutral',
}

const statusOptions = ['new', 'contacted', 'qualified', 'converted', 'lost']

const initialForm: CreateLeadInput = {
  fullName: '',
  mobile: '',
  city: '',
  priority: 'medium',
  productSlug: '',
  requestedAmount: undefined,
  notes: '',
}

export function LeadsPage() {
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const {
    data: leads,
    loading,
    error,
    retry,
  } = useAsync(
    () =>
      officerApi.listLeads({ q: query || undefined, status: statusFilter || undefined }),
    [query, statusFilter],
  )

  const [isModalOpen, setIsModalOpen] = useState(false)
  const [form, setForm] = useState<CreateLeadInput>(initialForm)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [isSubmitting, setIsSubmitting] = useState(false)
  const { showToast } = useToast()

  const mobilePattern = /^[6-9]\d{9}$/

  const validate = () => {
    const nextErrors: Record<string, string> = {}
    if (!form.fullName.trim()) nextErrors.fullName = 'Full name is required.'
    if (!mobilePattern.test(form.mobile.trim())) {
      nextErrors.mobile = 'Enter a valid 10-digit Indian mobile number.'
    }
    if (!form.city.trim()) nextErrors.city = 'City is required.'
    setErrors(nextErrors)
    return Object.keys(nextErrors).length === 0
  }

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    if (isSubmitting) return
    if (!validate()) return

    setIsSubmitting(true)
    try {
      const payload: CreateLeadInput = {
        ...form,
        productSlug: form.productSlug || undefined,
        requestedAmount: form.requestedAmount ? Number(form.requestedAmount) : undefined,
      }
      await officerApi.createLead(payload)
      setIsModalOpen(false)
      setForm(initialForm)
      retry()
      showToast('Lead created successfully.', 'success')
    } catch (apiError) {
      if (
        apiError instanceof ApiClientError &&
        apiError.kind === 'validation' &&
        apiError.fields
      ) {
        setErrors(apiError.fields)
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
        title="Leads"
        description="Manage and follow up on your assigned leads."
        actions={
          <Button
            onClick={() => setIsModalOpen(true)}
            className="flex items-center gap-1.5"
          >
            <Plus className="size-4" aria-hidden="true" />
            Add New Lead
          </Button>
        }
      />

      <Reveal>
        <Card className="flex flex-wrap gap-3">
          <div className="relative max-w-xs flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-charcoal-300" />
            <Input
              id="lead-search"
              placeholder="Search by name, mobile or city"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="pl-9"
            />
          </div>
          <Select
            id="lead-status-filter"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="max-w-[180px]"
          >
            <option value="">All Statuses</option>
            {statusOptions.map((s) => (
              <option key={s} value={s}>
                {formatStatusLabel(s)}
              </option>
            ))}
          </Select>
        </Card>
      </Reveal>

      {loading && <LoadingState label="Loading leads..." />}
      {error && <ApiErrorState error={error} onRetry={retry} />}

      {leads &&
        (leads.length === 0 ? (
          <EmptyState
            title="No leads found"
            description="Try adjusting your search or filters."
          />
        ) : (
          <div className="flex flex-col gap-3">
            {leads.map((lead, index) => (
              <Reveal key={lead.id} delayMs={Math.min(index * 40, 320)}>
                <Card
                  interactive
                  className="flex flex-wrap items-center justify-between gap-3"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-heading text-sm font-semibold text-charcoal-900">
                        {lead.fullName}
                      </p>
                      <Badge variant={priorityVariant[lead.priority] ?? 'neutral'}>
                        {formatStatusLabel(lead.priority)} priority
                      </Badge>
                      <Badge variant={statusToVariant(lead.status)}>
                        {formatStatusLabel(lead.status)}
                      </Badge>
                    </div>
                    <p className="mt-1 text-xs text-charcoal-500">
                      {lead.mobile} • {lead.city}
                      {lead.product ? ` • ${lead.product.name}` : ''}
                      {lead.requestedAmount
                        ? ` • ${formatCurrencyINR(lead.requestedAmount)}`
                        : ''}
                    </p>
                    {lead.nextFollowUpDate && (
                      <p className="mt-1 text-xs text-gold-600">
                        Next follow-up: {formatDate(lead.nextFollowUpDate)}
                      </p>
                    )}
                  </div>
                  <ButtonLink
                    to={`/officer/leads/${lead.id}`}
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
        title="Add New Lead"
      >
        <form className="flex flex-col gap-4" onSubmit={handleSubmit} noValidate>
          <Input
            id="new-lead-name"
            label="Full Name"
            required
            value={form.fullName}
            onChange={(e) => setForm((f) => ({ ...f, fullName: e.target.value }))}
            error={errors.fullName}
          />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              id="new-lead-mobile"
              label="Mobile Number"
              required
              inputMode="numeric"
              maxLength={10}
              value={form.mobile}
              onChange={(e) =>
                setForm((f) => ({ ...f, mobile: e.target.value.replace(/\D/g, '') }))
              }
              error={errors.mobile}
            />
            <Input
              id="new-lead-city"
              label="City"
              required
              value={form.city}
              onChange={(e) => setForm((f) => ({ ...f, city: e.target.value }))}
              error={errors.city}
            />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Select
              id="new-lead-product"
              label="Interested Product"
              value={form.productSlug}
              onChange={(e) => setForm((f) => ({ ...f, productSlug: e.target.value }))}
            >
              <option value="">Not specified</option>
              {loanProducts.map((p) => (
                <option key={p.slug} value={p.slug}>
                  {p.name}
                </option>
              ))}
            </Select>
            <Select
              id="new-lead-priority"
              label="Priority"
              value={form.priority}
              onChange={(e) => setForm((f) => ({ ...f, priority: e.target.value }))}
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </Select>
          </div>
          <Input
            id="new-lead-amount"
            label="Requested Amount (₹, optional)"
            inputMode="decimal"
            value={form.requestedAmount ?? ''}
            onChange={(e) =>
              setForm((f) => ({
                ...f,
                requestedAmount: e.target.value ? Number(e.target.value) : undefined,
              }))
            }
            error={errors.requestedAmount}
          />
          <Textarea
            id="new-lead-notes"
            label="Notes"
            value={form.notes}
            onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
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
              {isSubmitting ? 'Saving…' : 'Create Lead'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
