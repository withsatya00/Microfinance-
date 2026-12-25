import { useState } from 'react'
import { useParams } from 'react-router-dom'
import {
  AlertTriangle,
  Crown,
  LogOut,
  Plus,
  ShieldCheck,
  UserPlus,
  Wallet,
  XCircle,
} from 'lucide-react'
import { Card } from '../../components/ui/Card'
import { Badge, type BadgeVariant } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { ButtonLink } from '../../components/ui/ButtonLink'
import { Select, Textarea } from '../../components/ui/FormField'
import { Modal } from '../../components/ui/Modal'
import { Reveal } from '../../components/ui/Reveal'
import { EmptyState, LoadingState } from '../../components/ui/StateViews'
import { ApiErrorState } from '../../components/ui/ApiErrorState'
import { useAsync } from '../../hooks/useAsync'
import { officerApi, type ApiGroupMember } from '../../lib/officerApi'
import { ApiClientError } from '../../lib/apiTypes'
import { useToast } from '../../context/ToastContext'
import { formatCurrencyINR, formatDate } from '../../utils/format'
import { statusToVariant, formatStatusLabel } from '../../utils/statusBadge'

const riskVariant: Record<string, BadgeVariant> = { low: 'success', medium: 'warning', high: 'danger' }

export function GroupDetailPage() {
  const { id } = useParams<{ id: string }>()
  const { data: group, loading, error, retry } = useAsync(() => officerApi.getGroup(id ?? ''), [id])
  const { data: customers } = useAsync(() => officerApi.listCustomers(), [])
  const {
    data: collections,
    retry: retryCollections,
  } = useAsync(() => officerApi.listGroupCollections(id ?? ''), [id])
  const { showToast } = useToast()

  const [isEnrollOpen, setIsEnrollOpen] = useState(false)
  const [enrollCustomerId, setEnrollCustomerId] = useState('')
  const [enrollRole, setEnrollRole] = useState<'leader' | 'member'>('member')
  const [enrollError, setEnrollError] = useState('')
  const [isEnrolling, setIsEnrolling] = useState(false)

  const [rejectTarget, setRejectTarget] = useState<ApiGroupMember | null>(null)
  const [rejectReason, setRejectReason] = useState('')
  const [rejectError, setRejectError] = useState('')
  const [isRejecting, setIsRejecting] = useState(false)

  const [actingMemberId, setActingMemberId] = useState<string | null>(null)
  const [payingId, setPayingId] = useState<string | null>(null)

  if (loading) return <LoadingState label="Loading group..." />
  if (error) return <ApiErrorState error={error} onRetry={retry} />
  if (!group) return null

  const eligibleCustomers = (customers ?? []).filter(
    (c) => !group.members.some((m) => m.customerId === c.id && m.status !== 'exited' && m.status !== 'rejected'),
  )

  const handleEnroll = async () => {
    if (!enrollCustomerId) {
      setEnrollError('Please select a customer.')
      return
    }
    setIsEnrolling(true)
    setEnrollError('')
    try {
      await officerApi.enrollMember(group.id, enrollCustomerId, enrollRole)
      showToast('Member enrolled. Pending verification.', 'success')
      setIsEnrollOpen(false)
      setEnrollCustomerId('')
      setEnrollRole('member')
      retry()
    } catch (err) {
      setEnrollError(err instanceof ApiClientError ? err.message : 'Could not enroll member.')
    } finally {
      setIsEnrolling(false)
    }
  }

  const handleVerify = async (memberId: string) => {
    setActingMemberId(memberId)
    try {
      await officerApi.verifyMember(group.id, memberId, 'active')
      showToast('Member verified and activated.', 'success')
      retry()
    } catch (err) {
      showToast(err instanceof ApiClientError ? err.message : 'Could not verify member.', 'error')
    } finally {
      setActingMemberId(null)
    }
  }

  const handleReject = async () => {
    if (!rejectTarget) return
    if (!rejectReason.trim()) {
      setRejectError('Please provide a reason for rejecting this member.')
      return
    }
    setIsRejecting(true)
    try {
      await officerApi.verifyMember(group.id, rejectTarget.id, 'rejected', rejectReason.trim())
      showToast('Member rejected.', 'success')
      setRejectTarget(null)
      setRejectReason('')
      setRejectError('')
      retry()
    } catch (err) {
      setRejectError(err instanceof ApiClientError ? err.message : 'Could not reject member.')
    } finally {
      setIsRejecting(false)
    }
  }

  const handleSetLeader = async (memberId: string) => {
    setActingMemberId(memberId)
    try {
      await officerApi.setMemberRole(group.id, memberId, 'leader')
      showToast('Member promoted to leader.', 'success')
      retry()
    } catch (err) {
      showToast(err instanceof ApiClientError ? err.message : 'Could not update role.', 'error')
    } finally {
      setActingMemberId(null)
    }
  }

  const handleDemote = async (memberId: string) => {
    setActingMemberId(memberId)
    try {
      await officerApi.setMemberRole(group.id, memberId, 'member')
      showToast('Leader demoted to member.', 'success')
      retry()
    } catch (err) {
      showToast(err instanceof ApiClientError ? err.message : 'Could not update role.', 'error')
    } finally {
      setActingMemberId(null)
    }
  }

  const handleExit = async (memberId: string) => {
    setActingMemberId(memberId)
    try {
      await officerApi.exitMember(group.id, memberId)
      showToast('Member exited from the group.', 'success')
      retry()
    } catch (err) {
      showToast(err instanceof ApiClientError ? err.message : 'Could not exit member.', 'error')
    } finally {
      setActingMemberId(null)
    }
  }

  const handleCollect = async (repaymentId: string) => {
    setPayingId(repaymentId)
    try {
      await officerApi.simulateCollection(repaymentId)
      showToast('Demo collection recorded successfully.', 'success')
      retryCollections()
    } catch (err) {
      showToast(err instanceof ApiClientError ? err.message : 'Could not record collection.', 'error')
    } finally {
      setPayingId(null)
    }
  }

  const metrics = group.metrics
  const hasLeader = group.members.some(
    (m) => m.role === 'leader' && m.status !== 'exited' && m.status !== 'rejected',
  )

  return (
    <div className="flex flex-col gap-6">
      <Reveal>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <ButtonLink to="/officer/groups" variant="ghost" size="sm" className="mb-1 -ml-2">
              ← Back to Groups
            </ButtonLink>
            <p className="text-xs text-charcoal-500">
              {group.code} • {group.centre?.name}
            </p>
            <h2 className="mt-0.5 font-heading text-xl font-bold text-charcoal-900">{group.name}</h2>
          </div>
          <div className="flex gap-2">
            <Badge variant={statusToVariant(group.status)}>{formatStatusLabel(group.status)}</Badge>
            {metrics && (
              <Badge variant={riskVariant[metrics.riskLevel]}>{formatStatusLabel(metrics.riskLevel)} Risk</Badge>
            )}
          </div>
        </div>
      </Reveal>

      {metrics && (
        <Reveal delayMs={40}>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <Card>
              <p className="text-xs text-charcoal-500">Active Members</p>
              <p className="mt-1.5 font-heading text-xl font-bold text-charcoal-900">
                {metrics.activeMemberCount} / {group.maxMembers}
              </p>
            </Card>
            <Card>
              <p className="text-xs text-charcoal-500">Outstanding</p>
              <p className="mt-1.5 font-heading text-xl font-bold text-charcoal-900">
                {formatCurrencyINR(metrics.totalOutstanding)}
              </p>
            </Card>
            <Card>
              <p className="text-xs text-charcoal-500">Overdue</p>
              <p className="mt-1.5 font-heading text-xl font-bold text-danger">
                {metrics.overdueCount > 0 ? formatCurrencyINR(metrics.overdueAmount) : '—'}
              </p>
            </Card>
            <Card>
              <p className="text-xs text-charcoal-500">Attendance Rate</p>
              <p className="mt-1.5 font-heading text-xl font-bold text-charcoal-900">
                {metrics.attendanceRatePercent !== null ? `${metrics.attendanceRatePercent}%` : '—'}
              </p>
            </Card>
          </div>
        </Reveal>
      )}

      <Reveal delayMs={60}>
        <Card>
          <div className="flex items-center justify-between gap-3">
            <h3 className="font-heading text-base font-semibold text-charcoal-900">Members</h3>
            <Button
              size="sm"
              onClick={() => setIsEnrollOpen(true)}
              className="flex items-center gap-1.5"
            >
              <UserPlus className="size-4" aria-hidden="true" />
              Enroll Member
            </Button>
          </div>

          <div className="mt-4 flex flex-col gap-3">
            {group.members.map((member) => (
              <div
                key={member.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-charcoal-100 p-3"
              >
                <div className="flex items-center gap-2">
                  {member.role === 'leader' && (
                    <Crown className="size-4 shrink-0 text-gold-600" aria-hidden="true" />
                  )}
                  <div>
                    <p className="text-sm font-medium text-charcoal-900">
                      {member.customer?.user.name ?? 'Member'}
                    </p>
                    <p className="text-xs text-charcoal-500">
                      {formatStatusLabel(member.role)} • Joined {formatDate(member.joinedAt)}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant={statusToVariant(member.status)}>
                    {formatStatusLabel(member.status)}
                  </Badge>
                  {member.status === 'pending' && (
                    <>
                      <Button
                        size="sm"
                        loading={actingMemberId === member.id}
                        onClick={() => handleVerify(member.id)}
                        className="flex items-center gap-1.5"
                      >
                        <ShieldCheck className="size-3.5" aria-hidden="true" />
                        Verify
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => setRejectTarget(member)}>
                        <XCircle className="size-3.5" aria-hidden="true" />
                      </Button>
                    </>
                  )}
                  {member.status === 'active' && member.role === 'member' && (
                    <Button
                      size="sm"
                      variant="outline"
                      loading={actingMemberId === member.id}
                      onClick={() => handleSetLeader(member.id)}
                      disabled={hasLeader}
                      title={hasLeader ? 'Demote the current leader first' : undefined}
                    >
                      Make Leader
                    </Button>
                  )}
                  {member.status === 'active' && member.role === 'leader' && (
                    <Button
                      size="sm"
                      variant="outline"
                      loading={actingMemberId === member.id}
                      onClick={() => handleDemote(member.id)}
                    >
                      Demote
                    </Button>
                  )}
                  {(member.status === 'active' || member.status === 'pending') && (
                    <Button
                      size="sm"
                      variant="outline"
                      loading={actingMemberId === member.id}
                      onClick={() => handleExit(member.id)}
                      className="flex items-center gap-1.5"
                    >
                      <LogOut className="size-3.5" aria-hidden="true" />
                      Exit
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </Card>
      </Reveal>

      <Reveal delayMs={80}>
        <Card>
          <h3 className="flex items-center gap-2 font-heading text-base font-semibold text-charcoal-900">
            <Wallet className="size-4 text-primary-700" aria-hidden="true" />
            Member-wise Due Collections
          </h3>
          {!collections || collections.length === 0 ? (
            <div className="mt-4">
              <EmptyState title="No due collections" description="No installments currently due for this group's loans." />
            </div>
          ) : (
            <div className="mt-4 flex flex-col gap-3">
              {collections.map((collection) => (
                <div
                  key={collection.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-charcoal-100 p-3"
                >
                  <div>
                    <p className="text-sm font-medium text-charcoal-900">
                      {collection.loan.customer.user.name}
                    </p>
                    <p className="text-xs text-charcoal-500">
                      Installment #{collection.installmentNo} • Due {formatDate(collection.dueDate)} •{' '}
                      {formatCurrencyINR(collection.amount)}
                    </p>
                  </div>
                  <Button
                    size="sm"
                    loading={payingId === collection.id}
                    onClick={() => handleCollect(collection.id)}
                  >
                    Collect Payment
                  </Button>
                </div>
              ))}
            </div>
          )}
        </Card>
      </Reveal>

      {group.loanApplications && group.loanApplications.length > 0 && (
        <Reveal delayMs={100}>
          <Card>
            <h3 className="font-heading text-base font-semibold text-charcoal-900">
              Group-Linked Loan Applications
            </h3>
            <div className="mt-4 flex flex-col gap-2">
              {group.loanApplications.map((app) => (
                <ButtonLink
                  key={app.id}
                  to={`/officer/applications/${app.id}`}
                  variant="outline"
                  className="flex w-full items-center justify-between gap-3 whitespace-normal rounded-lg border border-charcoal-100 p-3 text-left normal-case"
                >
                  <div>
                    <p className="text-sm font-medium text-charcoal-900">
                      {app.fullName} — {app.product.name}
                    </p>
                    <p className="text-xs text-charcoal-500">
                      {app.referenceCode} • {formatCurrencyINR(app.requestedAmount)}
                    </p>
                  </div>
                  <Badge variant={statusToVariant(app.currentStage)}>
                    {formatStatusLabel(app.currentStage)}
                  </Badge>
                </ButtonLink>
              ))}
            </div>
          </Card>
        </Reveal>
      )}

      {metrics && metrics.riskLevel === 'high' && (
        <Reveal delayMs={120}>
          <div className="flex items-start gap-2 rounded-xl bg-danger-bg p-4 text-xs text-charcoal-700">
            <AlertTriangle className="mt-0.5 size-4 shrink-0 text-danger" aria-hidden="true" />
            <p>
              This group has a high share of overdue group-linked principal. This is an indicative,
              display-only flag for field follow-up — not a credit-policy decision.
            </p>
          </div>
        </Reveal>
      )}

      <Modal
        open={isEnrollOpen}
        onClose={() => !isEnrolling && setIsEnrollOpen(false)}
        title="Enroll Member"
      >
        <div className="flex flex-col gap-4">
          <Select
            id="enroll-customer"
            label="Customer"
            required
            value={enrollCustomerId}
            onChange={(e) => setEnrollCustomerId(e.target.value)}
            error={enrollError}
          >
            <option value="">Select customer</option>
            {eligibleCustomers.map((c) => (
              <option key={c.id} value={c.id}>
                {c.user.name} ({c.mobile})
              </option>
            ))}
          </Select>
          <Select
            id="enroll-role"
            label="Role"
            value={enrollRole}
            onChange={(e) => setEnrollRole(e.target.value as 'leader' | 'member')}
          >
            <option value="member">Member</option>
            <option value="leader">Leader</option>
          </Select>
          <div className="flex justify-end gap-3">
            <Button variant="outline" onClick={() => setIsEnrollOpen(false)} disabled={isEnrolling}>
              Cancel
            </Button>
            <Button onClick={handleEnroll} loading={isEnrolling} className="flex items-center gap-1.5">
              <Plus className="size-4" aria-hidden="true" />
              {isEnrolling ? 'Enrolling…' : 'Enroll'}
            </Button>
          </div>
        </div>
      </Modal>

      <Modal
        open={Boolean(rejectTarget)}
        onClose={() => {
          setRejectTarget(null)
          setRejectReason('')
          setRejectError('')
        }}
        title={rejectTarget ? `Reject ${rejectTarget.customer?.user.name ?? 'Member'}` : undefined}
      >
        <div className="flex flex-col gap-4">
          <Textarea
            id="member-reject-reason"
            label="Reason"
            required
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
            error={rejectError}
          />
          <div className="flex justify-end gap-3">
            <Button
              variant="outline"
              onClick={() => {
                setRejectTarget(null)
                setRejectReason('')
                setRejectError('')
              }}
              disabled={isRejecting}
            >
              Cancel
            </Button>
            <Button onClick={handleReject} loading={isRejecting} variant="danger">
              {isRejecting ? 'Rejecting…' : 'Reject Member'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
