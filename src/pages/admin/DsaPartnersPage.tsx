import { useState } from 'react'
import { Card } from '../../components/ui/Card'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Textarea } from '../../components/ui/FormField'
import { Modal } from '../../components/ui/Modal'
import { Reveal } from '../../components/ui/Reveal'
import { EmptyState, LoadingState } from '../../components/ui/StateViews'
import { ApiErrorState } from '../../components/ui/ApiErrorState'
import { PortalPageHeader } from '../../components/layout/PortalPageHeader'
import { RequireAdminPermission } from '../../routes/RequireAdminPermission'
import { useAsync } from '../../hooks/useAsync'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import { adminApi, type ApiAdminDsaPartner, type ApiDsaPartnerOverview } from '../../lib/adminApi'
import { ApiClientError } from '../../lib/apiTypes'
import { statusToVariant, formatStatusLabel } from '../../utils/statusBadge'
import { formatCurrencyINR } from '../../utils/format'

function DsaPartnersContent() {
  const { hasPermission } = useAuth()
  const { showToast } = useToast()
  const { data: partners, loading, error, retry } = useAsync(() => adminApi.listAdminDsaPartners(), [])

  const [decisionTarget, setDecisionTarget] = useState<ApiAdminDsaPartner | null>(null)
  const [reason, setReason] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [overview, setOverview] = useState<{ partner: ApiAdminDsaPartner; data: ApiDsaPartnerOverview } | null>(null)

  const decide = async (decision: 'approve' | 'reject') => {
    if (!decisionTarget) return
    if (decision === 'reject' && !reason.trim()) {
      showToast('A reason is required to reject a partner.', 'error')
      return
    }
    setIsSubmitting(true)
    try {
      await adminApi.decideDsaPartner(decisionTarget.id, decision, reason.trim() || undefined)
      setDecisionTarget(null)
      setReason('')
      retry()
      showToast(`Partner ${decision === 'approve' ? 'approved' : 'rejected'}.`, 'success')
    } catch (err) {
      showToast(err instanceof ApiClientError ? err.message : 'Action failed.', 'error')
    } finally {
      setIsSubmitting(false)
    }
  }

  const toggleSuspend = async (partner: ApiAdminDsaPartner) => {
    try {
      if (partner.status === 'approved') {
        await adminApi.suspendDsaPartner(partner.id)
        showToast('Partner suspended.', 'success')
      } else if (partner.status === 'suspended') {
        await adminApi.reactivateDsaPartner(partner.id)
        showToast('Partner reactivated.', 'success')
      }
      retry()
    } catch (err) {
      showToast(err instanceof ApiClientError ? err.message : 'Could not update partner status.', 'error')
    }
  }

  const viewOverview = async (partner: ApiAdminDsaPartner) => {
    try {
      const data = await adminApi.getDsaPartnerOverview(partner.id)
      setOverview({ partner, data })
    } catch (err) {
      showToast(err instanceof ApiClientError ? err.message : 'Could not load overview.', 'error')
    }
  }

  if (loading) return <LoadingState label="Loading DSA partners..." />
  if (error) return <ApiErrorState error={error} onRetry={retry} />

  return (
    <div className="flex flex-col gap-6">
      <PortalPageHeader title="DSA Partners" description="Partner directory, registration review, suspension, and referral/commission overview." />

      {(partners ?? []).length === 0 ? (
        <EmptyState title="No DSA partners" description="No partners registered yet." />
      ) : (
        <div className="flex flex-col gap-3">
          {(partners ?? []).map((partner, index) => (
            <Reveal key={partner.id} delayMs={Math.min(index * 30, 300)}>
              <Card className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-heading text-sm font-semibold text-charcoal-900">{partner.user.name}</p>
                    <Badge variant={statusToVariant(partner.status)}>{formatStatusLabel(partner.status)}</Badge>
                  </div>
                  <p className="mt-1 text-xs text-charcoal-500">
                    {partner.firmName ?? 'Individual'} • {partner.mobile} • Referral: {partner.referralCode}
                  </p>
                </div>
                <div className="flex gap-2">
                  {partner.status === 'pending' && hasPermission('dsa.approve') && (
                    <Button size="sm" onClick={() => setDecisionTarget(partner)}>
                      Review
                    </Button>
                  )}
                  {(partner.status === 'approved' || partner.status === 'suspended') && hasPermission('dsa.approve') && (
                    <Button size="sm" variant="outline" onClick={() => toggleSuspend(partner)}>
                      {partner.status === 'approved' ? 'Suspend' : 'Reactivate'}
                    </Button>
                  )}
                  <Button size="sm" variant="outline" onClick={() => viewOverview(partner)}>
                    Overview
                  </Button>
                </div>
              </Card>
            </Reveal>
          ))}
        </div>
      )}

      <Modal open={Boolean(decisionTarget)} onClose={() => !isSubmitting && setDecisionTarget(null)} title="Review Partner Application">
        <div className="flex flex-col gap-4">
          <Textarea id="dsa-decision-reason" label="Reason (required to reject)" value={reason} onChange={(e) => setReason(e.target.value)} />
          <div className="flex justify-end gap-3">
            <Button variant="outline" onClick={() => setDecisionTarget(null)} disabled={isSubmitting}>
              Cancel
            </Button>
            <Button variant="danger" onClick={() => decide('reject')} loading={isSubmitting}>
              Reject
            </Button>
            <Button onClick={() => decide('approve')} loading={isSubmitting}>
              Approve
            </Button>
          </div>
        </div>
      </Modal>

      <Modal open={Boolean(overview)} onClose={() => setOverview(null)} title={`${overview?.partner.user.name ?? ''} — Overview`}>
        {overview && (
          <div className="flex flex-col gap-3 text-sm">
            <p>Leads referred: <strong>{overview.data.referrals.leads}</strong></p>
            <p>Applications: <strong>{overview.data.referrals.applications}</strong></p>
            <p>Converted: <strong>{overview.data.referrals.converted}</strong></p>
            <p>Paid out: <strong>{formatCurrencyINR(overview.data.commissionStatement.totals.paid)}</strong></p>
            <p>Net payable: <strong>{formatCurrencyINR(overview.data.commissionStatement.netPayable)}</strong></p>
          </div>
        )}
      </Modal>
    </div>
  )
}

export function DsaPartnersPage() {
  return (
    <RequireAdminPermission permission="dsa.view">
      <DsaPartnersContent />
    </RequireAdminPermission>
  )
}
