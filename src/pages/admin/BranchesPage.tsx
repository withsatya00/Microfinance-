import { useState } from 'react'
import { Plus } from 'lucide-react'
import { Card } from '../../components/ui/Card'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { ButtonLink } from '../../components/ui/ButtonLink'
import { Input } from '../../components/ui/FormField'
import { Modal } from '../../components/ui/Modal'
import { Reveal } from '../../components/ui/Reveal'
import { LoadingState } from '../../components/ui/StateViews'
import { ApiErrorState } from '../../components/ui/ApiErrorState'
import { PortalPageHeader } from '../../components/layout/PortalPageHeader'
import { RequireAdminPermission } from '../../routes/RequireAdminPermission'
import { useAsync } from '../../hooks/useAsync'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import { adminApi, type ApiAdminBranchDetail, type CreateBranchInput } from '../../lib/adminApi'
import { ApiClientError } from '../../lib/apiTypes'

const emptyForm: CreateBranchInput = { name: '', city: '', state: '', address: '', phone: '', hours: '', lat: 0, lng: 0 }

function BranchesContent() {
  const { hasPermission } = useAuth()
  const { showToast } = useToast()
  const { data: branches, loading, error, retry } = useAsync(() => adminApi.listBranchDirectory(), [])

  const [isCreateOpen, setIsCreateOpen] = useState(false)
  const [form, setForm] = useState<CreateBranchInput>(emptyForm)
  const [formError, setFormError] = useState('')
  const [isSaving, setIsSaving] = useState(false)

  const handleCreate = async () => {
    setIsSaving(true)
    setFormError('')
    try {
      await adminApi.createBranch(form)
      setIsCreateOpen(false)
      setForm(emptyForm)
      retry()
      showToast('Branch created.', 'success')
    } catch (err) {
      setFormError(err instanceof ApiClientError ? err.message : 'Could not create branch.')
    } finally {
      setIsSaving(false)
    }
  }

  const toggleActive = async (branch: ApiAdminBranchDetail) => {
    try {
      await adminApi.updateBranch(branch.id, { isActive: !branch.isActive })
      retry()
      showToast(branch.isActive ? 'Branch deactivated.' : 'Branch reactivated.', 'success')
    } catch (err) {
      showToast(err instanceof ApiClientError ? err.message : 'Could not update branch.', 'error')
    }
  }

  if (loading) return <LoadingState label="Loading branches..." />
  if (error) return <ApiErrorState error={error} onRetry={retry} />

  return (
    <div className="flex flex-col gap-6">
      <PortalPageHeader
        title="Branches"
        description="Branch directory, activation, and per-branch portfolio dashboards."
        actions={
          hasPermission('branches.manage') && (
            <Button size="sm" onClick={() => setIsCreateOpen(true)} className="flex items-center gap-1.5">
              <Plus className="size-4" /> New Branch
            </Button>
          )
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {(branches ?? []).map((branch, index) => (
          <Reveal key={branch.id} delayMs={Math.min(index * 30, 300)}>
            <Card className={`flex h-full flex-col ${!branch.isActive ? 'opacity-60' : ''}`}>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-heading text-sm font-semibold text-charcoal-900">{branch.name}</p>
                  <p className="text-xs text-charcoal-500">{branch.city}, {branch.state}</p>
                </div>
                <Badge variant={branch.isActive ? 'success' : 'neutral'}>{branch.isActive ? 'Active' : 'Inactive'}</Badge>
              </div>
              <p className="mt-3 text-xs text-charcoal-500">
                {branch._count.officers} officer{branch._count.officers === 1 ? '' : 's'} • {branch._count.centres} centre{branch._count.centres === 1 ? '' : 's'}
              </p>
              <div className="mt-4 flex gap-2">
                <ButtonLink to={`/admin/branches/${branch.id}`} variant="outline" size="sm" className="flex-1 justify-center">
                  Dashboard
                </ButtonLink>
                {hasPermission('branches.manage') && (
                  <Button variant="outline" size="sm" onClick={() => toggleActive(branch)} className="flex-1">
                    {branch.isActive ? 'Deactivate' : 'Activate'}
                  </Button>
                )}
              </div>
            </Card>
          </Reveal>
        ))}
      </div>

      <Modal open={isCreateOpen} onClose={() => !isSaving && setIsCreateOpen(false)} title="New Branch">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Input id="branch-name" label="Name" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="sm:col-span-2" />
          <Input id="branch-city" label="City" required value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
          <Input id="branch-state" label="State" required value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} />
          <Input id="branch-address" label="Address" required value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className="sm:col-span-2" />
          <Input id="branch-phone" label="Phone" required value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          <Input id="branch-hours" label="Hours" required value={form.hours} onChange={(e) => setForm({ ...form, hours: e.target.value })} />
          <Input id="branch-lat" label="Latitude" type="number" value={form.lat} onChange={(e) => setForm({ ...form, lat: Number(e.target.value) })} />
          <Input id="branch-lng" label="Longitude" type="number" value={form.lng} onChange={(e) => setForm({ ...form, lng: Number(e.target.value) })} />
        </div>
        {formError && <p className="mt-3 text-sm text-danger">{formError}</p>}
        <div className="mt-5 flex justify-end gap-3">
          <Button variant="outline" onClick={() => setIsCreateOpen(false)} disabled={isSaving}>
            Cancel
          </Button>
          <Button onClick={handleCreate} loading={isSaving}>
            {isSaving ? 'Saving…' : 'Create Branch'}
          </Button>
        </div>
      </Modal>
    </div>
  )
}

export function BranchesPage() {
  return (
    <RequireAdminPermission permission="branches.view">
      <BranchesContent />
    </RequireAdminPermission>
  )
}
