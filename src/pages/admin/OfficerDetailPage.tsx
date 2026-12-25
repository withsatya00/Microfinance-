import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { Card } from '../../components/ui/Card'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { ButtonLink } from '../../components/ui/ButtonLink'
import { Input, Select } from '../../components/ui/FormField'
import { Modal } from '../../components/ui/Modal'
import { Reveal } from '../../components/ui/Reveal'
import { LoadingState } from '../../components/ui/StateViews'
import { ApiErrorState } from '../../components/ui/ApiErrorState'
import { RequireAdminPermission } from '../../routes/RequireAdminPermission'
import { useAsync } from '../../hooks/useAsync'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import { adminApi } from '../../lib/adminApi'
import { ApiClientError } from '../../lib/apiTypes'

function OfficerDetailContent() {
  const { id } = useParams<{ id: string }>()
  const { hasPermission } = useAuth()
  const { showToast } = useToast()
  const { data: officer, loading, error, retry } = useAsync(() => adminApi.getAdminOfficer(id ?? ''), [id])

  const [isTaskOpen, setIsTaskOpen] = useState(false)
  const [taskTitle, setTaskTitle] = useState('')
  const [taskPriority, setTaskPriority] = useState('medium')
  const [taskError, setTaskError] = useState('')
  const [isSaving, setIsSaving] = useState(false)

  if (loading) return <LoadingState label="Loading officer..." />
  if (error) return <ApiErrorState error={error} onRetry={retry} />
  if (!officer) return null

  const toggleActive = async () => {
    try {
      await adminApi.updateAdminOfficer(officer.id, { isActive: !officer.officerProfile?.isActive })
      retry()
      showToast(officer.officerProfile?.isActive ? 'Officer suspended.' : 'Officer reactivated.', 'success')
    } catch (err) {
      showToast(err instanceof ApiClientError ? err.message : 'Could not update officer.', 'error')
    }
  }

  const handleAssignTask = async () => {
    if (!taskTitle.trim()) {
      setTaskError('Title is required.')
      return
    }
    setIsSaving(true)
    setTaskError('')
    try {
      await adminApi.assignOfficerTask({ officerId: officer.id, title: taskTitle.trim(), priority: taskPriority })
      setIsTaskOpen(false)
      setTaskTitle('')
      retry()
      showToast('Task assigned.', 'success')
    } catch (err) {
      setTaskError(err instanceof ApiClientError ? err.message : 'Could not assign task.')
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <Reveal>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <ButtonLink to="/admin/officers" variant="ghost" size="sm" className="mb-1 -ml-2">
              ← Back to Officers
            </ButtonLink>
            <h2 className="font-heading text-xl font-bold text-charcoal-900">{officer.name}</h2>
            <p className="mt-1 text-xs text-charcoal-500">
              {officer.officerProfile?.employeeCode} • {officer.officerProfile?.branch?.name ?? 'Unassigned branch'}
            </p>
          </div>
          <Badge variant={officer.officerProfile?.isActive ? 'success' : 'neutral'}>
            {officer.officerProfile?.isActive ? 'Active' : 'Suspended'}
          </Badge>
        </div>
      </Reveal>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Reveal delayMs={40} className="lg:col-span-2">
          <Card>
            <h3 className="font-heading text-base font-semibold text-charcoal-900">Workload</h3>
            <dl className="mt-4 grid grid-cols-3 gap-4 text-sm">
              <div>
                <dt className="text-xs text-charcoal-500">Open Tasks</dt>
                <dd className="font-medium text-charcoal-900">{officer.workload.openTasks}</dd>
              </div>
              <div>
                <dt className="text-xs text-charcoal-500">Visits Today</dt>
                <dd className="font-medium text-charcoal-900">{officer.workload.visitsToday}</dd>
              </div>
              <div>
                <dt className="text-xs text-charcoal-500">Open Leads</dt>
                <dd className="font-medium text-charcoal-900">{officer.workload.leadsOpen}</dd>
              </div>
            </dl>

            <h4 className="mt-6 font-heading text-sm font-semibold text-charcoal-900">Assigned Centres</h4>
            <div className="mt-2 flex flex-wrap gap-2">
              {officer.assignedCentres.length === 0 ? (
                <p className="text-sm text-charcoal-500">None assigned.</p>
              ) : (
                officer.assignedCentres.map((c) => (
                  <span key={c.id} className="rounded-full bg-ivory-100 px-3 py-1 text-xs text-charcoal-700">
                    {c.name}
                  </span>
                ))
              )}
            </div>

            <h4 className="mt-4 font-heading text-sm font-semibold text-charcoal-900">Assigned Customers</h4>
            <div className="mt-2 flex flex-col gap-1.5">
              {officer.assignedCustomers.slice(0, 10).map((c) => (
                <div key={c.id} className="flex items-center justify-between rounded-lg bg-ivory-100 px-3 py-2 text-xs">
                  <span className="text-charcoal-700">{c.user.name}</span>
                  <Badge>{c.kycStatus}</Badge>
                </div>
              ))}
              {officer.assignedCustomers.length === 0 && <p className="text-sm text-charcoal-500">No assigned customers.</p>}
            </div>
          </Card>
        </Reveal>

        {hasPermission('branches.manage') && (
          <Reveal delayMs={80}>
            <Card className="flex flex-col gap-3">
              <h3 className="font-heading text-base font-semibold text-charcoal-900">Actions</h3>
              <Button variant="outline" onClick={toggleActive}>
                {officer.officerProfile?.isActive ? 'Suspend Officer' : 'Reactivate Officer'}
              </Button>
              <Button onClick={() => setIsTaskOpen(true)}>Assign Task</Button>
            </Card>
          </Reveal>
        )}
      </div>

      <Modal open={isTaskOpen} onClose={() => !isSaving && setIsTaskOpen(false)} title="Assign Administrative Task">
        <div className="flex flex-col gap-3">
          <Input id="task-title" label="Title" required value={taskTitle} onChange={(e) => setTaskTitle(e.target.value)} error={taskError} />
          <Select id="task-priority" label="Priority" value={taskPriority} onChange={(e) => setTaskPriority(e.target.value)}>
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
          </Select>
          <div className="flex justify-end gap-3">
            <Button variant="outline" onClick={() => setIsTaskOpen(false)} disabled={isSaving}>
              Cancel
            </Button>
            <Button onClick={handleAssignTask} loading={isSaving}>
              {isSaving ? 'Assigning…' : 'Assign'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}

export function OfficerDetailPage() {
  return (
    <RequireAdminPermission permission="branches.view">
      <OfficerDetailContent />
    </RequireAdminPermission>
  )
}
