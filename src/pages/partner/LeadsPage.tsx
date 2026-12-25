import { useState, type FormEvent } from 'react'
import { Plus } from 'lucide-react'
import { Card } from '../../components/ui/Card'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Modal } from '../../components/ui/Modal'
import { Input, Select, Textarea } from '../../components/ui/FormField'
import { DataTable } from '../../components/ui/DataTable'
import { Reveal } from '../../components/ui/Reveal'
import { LoadingState } from '../../components/ui/StateViews'
import { ApiErrorState } from '../../components/ui/ApiErrorState'
import { PortalPageHeader } from '../../components/layout/PortalPageHeader'
import { formatDate, formatCurrencyINR } from '../../utils/format'
import { statusToVariant, formatStatusLabel } from '../../utils/statusBadge'
import { useToast } from '../../context/ToastContext'
import { useAsync } from '../../hooks/useAsync'
import { dsaApi, type ApiDsaLead } from '../../lib/dsaApi'
import { publicApi, type ApiLoanProduct } from '../../lib/publicApi'
import { ApiClientError } from '../../lib/apiTypes'

interface LeadForm {
  fullName: string
  mobile: string
  email: string
  productSlug: string
  requestedAmount: string
  city: string
  notes: string
}

const initialForm: LeadForm = {
  fullName: '',
  mobile: '',
  email: '',
  productSlug: '',
  requestedAmount: '',
  city: '',
  notes: '',
}

export function LeadsPage() {
  const { data: leads, loading, error, retry } = useAsync(() => dsaApi.listLeads(), [])
  const { data: dashboard } = useAsync(() => dsaApi.getDashboard(), [])
  const { data: products } = useAsync(() => publicApi.listProducts(), [])
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [form, setForm] = useState<LeadForm>(initialForm)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [isSubmitting, setIsSubmitting] = useState(false)
  const { showToast } = useToast()

  const isApproved = dashboard?.status === 'approved'

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    if (isSubmitting) return
    setIsSubmitting(true)
    setErrors({})
    try {
      await dsaApi.submitLead({
        fullName: form.fullName,
        mobile: form.mobile,
        email: form.email || undefined,
        productSlug: form.productSlug || undefined,
        requestedAmount: form.requestedAmount ? Number(form.requestedAmount) : undefined,
        city: form.city,
        notes: form.notes || undefined,
      })
      setIsModalOpen(false)
      setForm(initialForm)
      retry()
      showToast('Referral submitted. Your assigned officer will follow up.', 'success')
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
        title="My Leads"
        description="Prospects you have referred, and their current pipeline status."
        actions={
          <Button
            onClick={() => setIsModalOpen(true)}
            disabled={!isApproved}
            className="flex items-center gap-1.5"
          >
            <Plus className="size-4" aria-hidden="true" />
            Submit a Referral
          </Button>
        }
      />

      {!isApproved && dashboard && (
        <Reveal>
          <Card className="border-warning/30 bg-warning-bg">
            <p className="text-sm text-charcoal-700">
              Referral submission unlocks once your partner application is approved
              (currently <strong>{formatStatusLabel(dashboard.status)}</strong>).
            </p>
          </Card>
        </Reveal>
      )}

      {loading && <LoadingState label="Loading your referrals..." />}
      {error && <ApiErrorState error={error} onRetry={retry} />}

      {leads && (
        <DataTable<ApiDsaLead>
          columns={[
            { key: 'name', header: 'Name', render: (l) => l.fullName },
            { key: 'mobile', header: 'Mobile', render: (l) => l.mobile },
            { key: 'city', header: 'City', render: (l) => l.city },
            { key: 'product', header: 'Product', render: (l) => l.product?.name ?? '—' },
            {
              key: 'amount',
              header: 'Requested',
              render: (l) =>
                l.requestedAmount ? formatCurrencyINR(l.requestedAmount) : '—',
            },
            {
              key: 'status',
              header: 'Status',
              render: (l) => (
                <Badge variant={statusToVariant(l.status)}>
                  {formatStatusLabel(l.status)}
                </Badge>
              ),
            },
            { key: 'date', header: 'Submitted', render: (l) => formatDate(l.createdAt) },
          ]}
          rows={leads}
          getRowKey={(l) => l.id}
          emptyTitle="No referrals yet"
          emptyDescription="Submit your first referral to start earning commissions."
        />
      )}

      <Modal
        open={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Submit a Referral"
      >
        <form className="flex flex-col gap-4" onSubmit={handleSubmit} noValidate>
          <Input
            id="full-name"
            label="Full Name"
            required
            value={form.fullName}
            onChange={(e) => setForm((f) => ({ ...f, fullName: e.target.value }))}
            error={errors.fullName}
          />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              id="mobile-number"
              label="Mobile Number"
              required
              value={form.mobile}
              onChange={(e) =>
                setForm((f) => ({ ...f, mobile: e.target.value.replace(/\D/g, '') }))
              }
              error={errors.mobile}
              maxLength={10}
            />
            <Input
              id="email-optional"
              label="Email (optional)"
              type="email"
              value={form.email}
              onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
              error={errors.email}
            />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Select
              id="interested-product-optional"
              label="Interested Product (optional)"
              value={form.productSlug}
              onChange={(e) => setForm((f) => ({ ...f, productSlug: e.target.value }))}
            >
              <option value="">Not sure yet</option>
              {products?.map((p: ApiLoanProduct) => (
                <option key={p.slug} value={p.slug}>
                  {p.name}
                </option>
              ))}
            </Select>
            <Input
              id="requested-amount-optional"
              label="Requested Amount (optional)"
              type="number"
              value={form.requestedAmount}
              onChange={(e) =>
                setForm((f) => ({ ...f, requestedAmount: e.target.value }))
              }
              error={errors.requestedAmount}
            />
          </div>
          <Input
            id="city"
            label="City"
            required
            value={form.city}
            onChange={(e) => setForm((f) => ({ ...f, city: e.target.value }))}
            error={errors.city}
          />
          <Textarea
            id="notes-optional"
            label="Notes (optional)"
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
              {isSubmitting ? 'Submitting…' : 'Submit Referral'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
