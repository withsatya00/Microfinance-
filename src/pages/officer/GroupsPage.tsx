import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Plus, Users2 } from 'lucide-react'
import { Card } from '../../components/ui/Card'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { ButtonLink } from '../../components/ui/ButtonLink'
import { Input, Select } from '../../components/ui/FormField'
import { Modal } from '../../components/ui/Modal'
import { Reveal } from '../../components/ui/Reveal'
import { EmptyState, LoadingState } from '../../components/ui/StateViews'
import { ApiErrorState } from '../../components/ui/ApiErrorState'
import { PortalPageHeader } from '../../components/layout/PortalPageHeader'
import { useAsync } from '../../hooks/useAsync'
import { officerApi } from '../../lib/officerApi'
import { ApiClientError } from '../../lib/apiTypes'
import { useToast } from '../../context/ToastContext'
import { statusToVariant, formatStatusLabel } from '../../utils/statusBadge'

export function GroupsPage() {
  const [searchParams] = useSearchParams()
  const centreId = searchParams.get('centreId') ?? undefined
  const { data: groups, loading, error, retry } = useAsync(() => officerApi.listGroups(centreId), [centreId])
  const { data: centres } = useAsync(() => officerApi.listCentres(), [])
  const { showToast } = useToast()

  const [isCreateOpen, setIsCreateOpen] = useState(false)
  const [form, setForm] = useState({ centreId: centreId ?? '', name: '', type: 'JLG', minMembers: '5', maxMembers: '10' })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [isCreating, setIsCreating] = useState(false)

  const handleCreate = async () => {
    const nextErrors: Record<string, string> = {}
    if (!form.centreId) nextErrors.centreId = 'Please select a centre.'
    if (!form.name.trim()) nextErrors.name = 'Group name is required.'
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    setIsCreating(true)
    try {
      await officerApi.createGroup({
        centreId: form.centreId,
        name: form.name.trim(),
        type: form.type as 'JLG' | 'SHG',
        minMembers: Number(form.minMembers),
        maxMembers: Number(form.maxMembers),
      })
      showToast('Group created successfully.', 'success')
      setIsCreateOpen(false)
      setForm({ centreId: centreId ?? '', name: '', type: 'JLG', minMembers: '5', maxMembers: '10' })
      retry()
    } catch (err) {
      if (err instanceof ApiClientError && err.kind === 'validation' && err.fields) {
        setErrors(err.fields)
      } else {
        showToast(err instanceof ApiClientError ? err.message : 'Could not create group.', 'error')
      }
    } finally {
      setIsCreating(false)
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <PortalPageHeader
        title="Groups"
        description="JLG/SHG groups you manage across your assigned centres."
        actions={
          <Button onClick={() => setIsCreateOpen(true)} className="flex items-center gap-1.5">
            <Plus className="size-4" aria-hidden="true" />
            Create Group
          </Button>
        }
      />

      {loading && <LoadingState label="Loading groups..." />}
      {error && <ApiErrorState error={error} onRetry={retry} />}

      {groups &&
        (groups.length === 0 ? (
          <EmptyState
            icon={<Users2 className="size-6" aria-hidden="true" />}
            title="No groups found"
            description="Create a group to start enrolling members."
            action={
              <Button onClick={() => setIsCreateOpen(true)} size="sm">
                Create Group
              </Button>
            }
          />
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {groups.map((group, index) => (
              <Reveal key={group.id} delayMs={Math.min(index * 50, 300)}>
                <Card interactive className="flex h-full flex-col">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-xs text-charcoal-500">{group.code}</p>
                      <h3 className="mt-0.5 font-heading text-base font-semibold text-charcoal-900">
                        {group.name}
                      </h3>
                    </div>
                    <Badge variant={statusToVariant(group.status)}>
                      {formatStatusLabel(group.status)}
                    </Badge>
                  </div>
                  <p className="mt-2 text-xs text-charcoal-500">
                    {group.type} • {group.centre?.name ?? 'Centre'}
                  </p>
                  <p className="mt-3 flex-1 text-xs text-charcoal-500">
                    {group.members.filter((m) => m.status === 'active').length} of {group.maxMembers}{' '}
                    members active
                  </p>
                  <ButtonLink
                    to={`/officer/groups/${group.id}`}
                    variant="outline"
                    size="sm"
                    className="mt-4 w-full justify-center"
                  >
                    View Details
                  </ButtonLink>
                </Card>
              </Reveal>
            ))}
          </div>
        ))}

      <Modal open={isCreateOpen} onClose={() => !isCreating && setIsCreateOpen(false)} title="Create Group">
        <div className="flex flex-col gap-4">
          <Select
            id="new-group-centre"
            label="Centre"
            required
            value={form.centreId}
            onChange={(e) => setForm((f) => ({ ...f, centreId: e.target.value }))}
            error={errors.centreId}
          >
            <option value="">Select centre</option>
            {(centres ?? []).map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </Select>
          <Input
            id="new-group-name"
            label="Group Name"
            required
            value={form.name}
            onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
            error={errors.name}
          />
          <Select
            id="new-group-type"
            label="Group Type"
            value={form.type}
            onChange={(e) => setForm((f) => ({ ...f, type: e.target.value }))}
          >
            <option value="JLG">JLG (Joint Liability Group)</option>
            <option value="SHG">SHG (Self-Help Group)</option>
          </Select>
          <div className="grid grid-cols-2 gap-4">
            <Input
              id="new-group-min"
              label="Minimum Members"
              type="number"
              min={2}
              value={form.minMembers}
              onChange={(e) => setForm((f) => ({ ...f, minMembers: e.target.value }))}
            />
            <Input
              id="new-group-max"
              label="Maximum Members"
              type="number"
              min={2}
              value={form.maxMembers}
              onChange={(e) => setForm((f) => ({ ...f, maxMembers: e.target.value }))}
            />
          </div>
          <p className="text-xs text-charcoal-500">
            Membership rules are configurable per group — these are not fixed regulatory limits.
          </p>
          <div className="flex justify-end gap-3">
            <Button variant="outline" onClick={() => setIsCreateOpen(false)} disabled={isCreating}>
              Cancel
            </Button>
            <Button onClick={handleCreate} loading={isCreating}>
              {isCreating ? 'Creating…' : 'Create Group'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
