import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { Card } from '../../components/ui/Card'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { ButtonLink } from '../../components/ui/ButtonLink'
import { Select, Textarea, Input } from '../../components/ui/FormField'
import { LoadingState } from '../../components/ui/StateViews'
import { ApiErrorState } from '../../components/ui/ApiErrorState'
import { useAsync } from '../../hooks/useAsync'
import { officerApi } from '../../lib/officerApi'
import { ApiClientError } from '../../lib/apiTypes'
import { useToast } from '../../context/ToastContext'
import { statusToVariant, formatStatusLabel } from '../../utils/statusBadge'
import { formatCurrencyINR, formatDate } from '../../utils/format'

const statusOptions = ['new', 'contacted', 'qualified', 'converted', 'lost']
const priorityOptions = ['low', 'medium', 'high']

export function LeadDetailPage() {
  const { id } = useParams<{ id: string }>()
  const { data: lead, loading, error, retry } = useAsync(() => officerApi.getLead(id ?? ''), [id])
  const { showToast } = useToast()

  const [status, setStatus] = useState('')
  const [priority, setPriority] = useState('')
  const [notes, setNotes] = useState('')
  const [nextFollowUpDate, setNextFollowUpDate] = useState('')
  const [isSaving, setIsSaving] = useState(false)

  // Hydrate the editable fields from the fetched lead once it loads (or when
  // navigating to a different lead id). Comparing against state during render
  // and calling setState conditionally is React's documented pattern for this
  // — it is not an effect, so it avoids the set-state-in-effect lint rule.
  const [syncedLeadId, setSyncedLeadId] = useState<string | null>(null)
  if (lead && syncedLeadId !== lead.id) {
    setSyncedLeadId(lead.id)
    setStatus(lead.status)
    setPriority(lead.priority)
    setNotes(lead.notes ?? '')
    setNextFollowUpDate(lead.nextFollowUpDate ? lead.nextFollowUpDate.slice(0, 10) : '')
  }

  if (loading) return <LoadingState label="Loading lead..." />
  if (error) return <ApiErrorState error={error} onRetry={retry} />
  if (!lead) return null

  const handleSave = async () => {
    setIsSaving(true)
    try {
      await officerApi.updateLead(lead.id, {
        status,
        priority,
        notes,
        nextFollowUpDate: nextFollowUpDate || null,
      })
      retry()
      showToast('Lead updated successfully.', 'success')
    } catch (apiError) {
      showToast(
        apiError instanceof ApiClientError ? apiError.message : 'Could not update lead.',
        'error',
      )
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-heading text-xl font-bold text-charcoal-900">{lead.fullName}</h2>
          <p className="mt-1 text-xs text-charcoal-500">Lead created {formatDate(lead.createdAt)}</p>
        </div>
        <Badge variant={statusToVariant(lead.status)}>{formatStatusLabel(lead.status)}</Badge>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <h3 className="font-heading text-base font-semibold text-charcoal-900">
            Contact & Loan Requirement
          </h3>
          <dl className="mt-4 grid grid-cols-2 gap-4 text-sm sm:grid-cols-3">
            <div>
              <dt className="text-xs text-charcoal-500">Mobile</dt>
              <dd className="font-medium text-charcoal-900">{lead.mobile}</dd>
            </div>
            <div>
              <dt className="text-xs text-charcoal-500">City</dt>
              <dd className="font-medium text-charcoal-900">{lead.city}</dd>
            </div>
            <div>
              <dt className="text-xs text-charcoal-500">Interested Product</dt>
              <dd className="font-medium text-charcoal-900">{lead.product?.name ?? '—'}</dd>
            </div>
            <div>
              <dt className="text-xs text-charcoal-500">Requested Amount</dt>
              <dd className="font-medium text-charcoal-900">
                {lead.requestedAmount ? formatCurrencyINR(lead.requestedAmount) : '—'}
              </dd>
            </div>
          </dl>

          <div className="mt-6 flex flex-col gap-4">
            <Textarea
              id="lead-notes"
              label="Notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
            <Input
              id="lead-followup"
              label="Next Follow-up Date"
              type="date"
              value={nextFollowUpDate}
              onChange={(e) => setNextFollowUpDate(e.target.value)}
            />
          </div>
        </Card>

        <Card className="flex flex-col gap-4">
          <h3 className="font-heading text-base font-semibold text-charcoal-900">
            Assign / Follow-up Status
          </h3>
          <Select
            id="lead-status"
            label="Status"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
          >
            {statusOptions.map((s) => (
              <option key={s} value={s}>
                {formatStatusLabel(s)}
              </option>
            ))}
          </Select>
          <Select
            id="lead-priority"
            label="Priority"
            value={priority}
            onChange={(e) => setPriority(e.target.value)}
          >
            {priorityOptions.map((p) => (
              <option key={p} value={p}>
                {formatStatusLabel(p)}
              </option>
            ))}
          </Select>
          <Button onClick={handleSave} loading={isSaving} className="w-full justify-center">
            {isSaving ? 'Saving…' : 'Save Changes'}
          </Button>
          <ButtonLink to="/officer/leads" variant="outline" className="w-full justify-center">
            Back to Leads
          </ButtonLink>
        </Card>
      </div>
    </div>
  )
}
