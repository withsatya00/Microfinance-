import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { Card } from '../../components/ui/Card'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { ButtonLink } from '../../components/ui/ButtonLink'
import { Input } from '../../components/ui/FormField'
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
import { statusToVariant, formatStatusLabel } from '../../utils/statusBadge'

function GroupDetailContent() {
  const { id } = useParams<{ id: string }>()
  const { hasPermission } = useAuth()
  const { showToast } = useToast()
  const { data: group, loading, error, retry } = useAsync(() => adminApi.getAdminGroup(id ?? ''), [id])

  const [transferringMemberId, setTransferringMemberId] = useState<string | null>(null)
  const [toGroupId, setToGroupId] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  if (loading) return <LoadingState label="Loading group..." />
  if (error) return <ApiErrorState error={error} onRetry={retry} />
  if (!group) return null

  const setRole = async (memberId: string, role: 'leader' | 'member') => {
    try {
      await adminApi.setGroupMemberRole(group.id, memberId, role)
      retry()
      showToast('Member role updated.', 'success')
    } catch (err) {
      showToast(err instanceof ApiClientError ? err.message : 'Could not update role.', 'error')
    }
  }

  const exitMember = async (memberId: string) => {
    try {
      await adminApi.exitGroupMember(group.id, memberId)
      retry()
      showToast('Member exited.', 'success')
    } catch (err) {
      showToast(err instanceof ApiClientError ? err.message : 'Could not exit member.', 'error')
    }
  }

  const handleTransfer = async () => {
    if (!transferringMemberId || !toGroupId.trim()) return
    setIsSubmitting(true)
    try {
      await adminApi.transferGroupMember(group.id, transferringMemberId, toGroupId.trim())
      setTransferringMemberId(null)
      setToGroupId('')
      retry()
      showToast('Member transferred.', 'success')
    } catch (err) {
      showToast(err instanceof ApiClientError ? err.message : 'Could not transfer member.', 'error')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <Reveal>
        <ButtonLink to={`/admin/centres`} variant="ghost" size="sm" className="mb-1 -ml-2">
          ← Back to Centres
        </ButtonLink>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-heading text-xl font-bold text-charcoal-900">{group.name}</h2>
            <p className="mt-1 text-xs text-charcoal-500">
              {group.code} • {group.centre.name} • Officer: {group.assignedOfficer?.name ?? 'Unassigned'}
            </p>
          </div>
          <Badge variant={group.status === 'active' ? 'success' : 'neutral'}>{group.status}</Badge>
        </div>
      </Reveal>

      <Reveal delayMs={40}>
        <Card>
          <h3 className="font-heading text-base font-semibold text-charcoal-900">Members</h3>
          <div className="mt-3 flex flex-col gap-2">
            {group.members.map((member) => (
              <div key={member.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-ivory-100 px-3 py-2">
                <div className="flex items-center gap-2 text-sm">
                  <span className="text-charcoal-900">{member.customer.user.name}</span>
                  <Badge variant={member.role === 'leader' ? 'info' : 'neutral'}>{member.role}</Badge>
                  <Badge variant={statusToVariant(member.status)}>{formatStatusLabel(member.status)}</Badge>
                </div>
                {hasPermission('branches.manage') && member.status === 'active' && (
                  <div className="flex gap-2">
                    {member.role !== 'leader' && (
                      <Button size="sm" variant="outline" onClick={() => setRole(member.id, 'leader')}>
                        Make Leader
                      </Button>
                    )}
                    {member.role === 'leader' && (
                      <Button size="sm" variant="outline" onClick={() => setRole(member.id, 'member')}>
                        Demote
                      </Button>
                    )}
                    <Button size="sm" variant="outline" onClick={() => setTransferringMemberId(member.id)}>
                      Transfer
                    </Button>
                    <Button size="sm" variant="danger" onClick={() => exitMember(member.id)}>
                      Exit
                    </Button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </Card>
      </Reveal>

      <Modal open={Boolean(transferringMemberId)} onClose={() => !isSubmitting && setTransferringMemberId(null)} title="Transfer Member">
        <div className="flex flex-col gap-4">
          <Input id="transfer-to-group" label="Destination Group ID" required value={toGroupId} onChange={(e) => setToGroupId(e.target.value)} />
          <div className="flex justify-end gap-3">
            <Button variant="outline" onClick={() => setTransferringMemberId(null)} disabled={isSubmitting}>
              Cancel
            </Button>
            <Button onClick={handleTransfer} loading={isSubmitting}>
              {isSubmitting ? 'Transferring…' : 'Transfer'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}

export function GroupDetailPage() {
  return (
    <RequireAdminPermission permission="branches.view">
      <GroupDetailContent />
    </RequireAdminPermission>
  )
}
