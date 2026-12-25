import { useEffect, useState } from 'react'
import { Plus } from 'lucide-react'
import { Card } from '../../components/ui/Card'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Input, Select } from '../../components/ui/FormField'
import { Modal } from '../../components/ui/Modal'
import { Reveal } from '../../components/ui/Reveal'
import { EmptyState, LoadingState } from '../../components/ui/StateViews'
import { ApiErrorState } from '../../components/ui/ApiErrorState'
import { PortalPageHeader } from '../../components/layout/PortalPageHeader'
import { AdminPagination } from '../../components/admin/AdminPagination'
import { RequireAdminPermission } from '../../routes/RequireAdminPermission'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import { adminApi, type ApiAdminLead, type CreateAdminLeadInput } from '../../lib/adminApi'
import { ApiClientError } from '../../lib/apiTypes'
import { statusToVariant, formatStatusLabel } from '../../utils/statusBadge'
import { formatDate } from '../../utils/format'

const emptyForm: CreateAdminLeadInput = { fullName: '', mobile: '', city: '', assignedOfficerId: '', priority: 'medium' }

function LeadsContent() {
  const { hasPermission } = useAuth()
  const { showToast } = useToast()
  const [items, setItems] = useState<ApiAdminLead[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [status, setStatus] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<ApiClientError | null>(null)
  const [reloadToken, setReloadToken] = useState(0)

  const [isCreateOpen, setIsCreateOpen] = useState(false)
  const [form, setForm] = useState<CreateAdminLeadInput>(emptyForm)
  const [formError, setFormError] = useState('')
  const [isSaving, setIsSaving] = useState(false)
  const [reassigning, setReassigning] = useState<ApiAdminLead | null>(null)
  const [newOfficerId, setNewOfficerId] = useState('')

  const pageSize = 15

  useEffect(() => {
    adminApi
      .listAdminLeads({ status: status || undefined, page, pageSize })
      .then((result) => {
        setItems(result.items)
        setTotal(result.total)
      })
      .catch((err: unknown) => setError(err instanceof ApiClientError ? err : new ApiClientError('server', 0, 'UNKNOWN_ERROR', 'Something went wrong.')))
      .finally(() => setLoading(false))
  }, [reloadToken, page])

  const applyFilters = () => {
    setLoading(true)
    setError(null)
    setPage(1)
    setReloadToken((t) => t + 1)
  }

  const handleCreate = async () => {
    if (!form.fullName.trim() || !form.mobile.trim() || !form.assignedOfficerId.trim()) {
      setFormError('Full name, mobile and officer are required.')
      return
    }
    setIsSaving(true)
    setFormError('')
    try {
      await adminApi.createAdminLead(form)
      setIsCreateOpen(false)
      setForm(emptyForm)
      setReloadToken((t) => t + 1)
      showToast('Lead created.', 'success')
    } catch (err) {
      setFormError(err instanceof ApiClientError ? err.message : 'Could not create lead.')
    } finally {
      setIsSaving(false)
    }
  }

  const handleReassign = async () => {
    if (!reassigning || !newOfficerId.trim()) return
    try {
      await adminApi.reassignAdminLead(reassigning.id, newOfficerId.trim())
      setReassigning(null)
      setNewOfficerId('')
      setReloadToken((t) => t + 1)
      showToast('Lead reassigned.', 'success')
    } catch (err) {
      showToast(err instanceof ApiClientError ? err.message : 'Could not reassign lead.', 'error')
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <PortalPageHeader
        title="Leads"
        description="Centralized lead directory, filters, assignment and follow-ups."
        actions={
          hasPermission('leads.manage') && (
            <Button size="sm" onClick={() => setIsCreateOpen(true)} className="flex items-center gap-1.5">
              <Plus className="size-4" /> New Lead
            </Button>
          )
        }
      />

      <Card className="flex flex-wrap items-end gap-3">
        <Select id="lead-status-filter" label="Status" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">All</option>
          <option value="new">New</option>
          <option value="contacted">Contacted</option>
          <option value="qualified">Qualified</option>
          <option value="converted">Converted</option>
          <option value="lost">Lost</option>
        </Select>
        <Button size="sm" onClick={applyFilters}>
          Apply
        </Button>
      </Card>

      {loading && <LoadingState label="Loading leads..." />}
      {error && <ApiErrorState error={error} onRetry={applyFilters} />}

      {!loading &&
        !error &&
        (items.length === 0 ? (
          <EmptyState title="No leads found" description="Try adjusting your filters." />
        ) : (
          <div className="flex flex-col gap-3">
            {items.map((lead, index) => (
              <Reveal key={lead.id} delayMs={Math.min(index * 30, 300)}>
                <Card className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-heading text-sm font-semibold text-charcoal-900">{lead.fullName}</p>
                      <Badge variant={statusToVariant(lead.status)}>{formatStatusLabel(lead.status)}</Badge>
                    </div>
                    <p className="mt-1 text-xs text-charcoal-500">
                      {lead.mobile} • {lead.city} • Officer: {lead.assignedOfficer.name}
                      {lead.referredByPartner ? ` • DSA: ${lead.referredByPartner.user.name}` : ''}
                    </p>
                    {lead.nextFollowUpDate && <p className="mt-1 text-xs text-charcoal-400">Follow up: {formatDate(lead.nextFollowUpDate)}</p>}
                  </div>
                  {hasPermission('leads.manage') && lead.status !== 'converted' && (
                    <Button size="sm" variant="outline" onClick={() => setReassigning(lead)}>
                      Reassign
                    </Button>
                  )}
                </Card>
              </Reveal>
            ))}
          </div>
        ))}

      <AdminPagination page={page} pageSize={pageSize} total={total} onPageChange={setPage} />

      <Modal open={isCreateOpen} onClose={() => !isSaving && setIsCreateOpen(false)} title="New Lead">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Input id="lead-name" label="Full Name" required value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} />
          <Input id="lead-mobile" label="Mobile" required value={form.mobile} onChange={(e) => setForm({ ...form, mobile: e.target.value })} />
          <Input id="lead-city" label="City" required value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
          <Input id="lead-officer" label="Officer ID" required value={form.assignedOfficerId} onChange={(e) => setForm({ ...form, assignedOfficerId: e.target.value })} />
        </div>
        {formError && <p className="mt-3 text-sm text-danger">{formError}</p>}
        <div className="mt-5 flex justify-end gap-3">
          <Button variant="outline" onClick={() => setIsCreateOpen(false)} disabled={isSaving}>
            Cancel
          </Button>
          <Button onClick={handleCreate} loading={isSaving}>
            {isSaving ? 'Saving…' : 'Create Lead'}
          </Button>
        </div>
      </Modal>

      <Modal open={Boolean(reassigning)} onClose={() => setReassigning(null)} title="Reassign Lead">
        <div className="flex flex-col gap-4">
          <Input id="reassign-officer-id" label="New Officer ID" required value={newOfficerId} onChange={(e) => setNewOfficerId(e.target.value)} />
          <div className="flex justify-end gap-3">
            <Button variant="outline" onClick={() => setReassigning(null)}>
              Cancel
            </Button>
            <Button onClick={handleReassign}>Reassign</Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}

export function LeadsPage() {
  return (
    <RequireAdminPermission permission="leads.view">
      <LeadsContent />
    </RequireAdminPermission>
  )
}
