import type { BadgeVariant } from '../components/ui/Badge'

const statusVariantMap: Record<string, BadgeVariant> = {
  active: 'success',
  closed: 'neutral',
  pending: 'pending',
  verified: 'success',
  rejected: 'danger',
  open: 'info',
  'in-progress': 'pending',
  resolved: 'success',
  paid: 'success',
  due: 'warning',
  upcoming: 'neutral',
  completed: 'success',
  read: 'neutral',
  unread: 'info',
  new: 'info',
  contacted: 'pending',
  qualified: 'success',
  converted: 'success',
  lost: 'neutral',
  scheduled: 'info',
  missed: 'danger',
  rescheduled: 'warning',
  recommend: 'pending',
  recommended_for_review: 'pending',
  return: 'warning',
  returned_to_customer: 'warning',
  reject: 'danger',
  approved: 'success',
  disbursed: 'success',
  submitted: 'info',
  kyc_verification: 'pending',
  credit_assessment: 'pending',
  field_verification: 'pending',
  agreement_pending: 'warning',
  agreement_signed: 'info',
  pending_signature: 'warning',
  signed: 'success',
  declined: 'danger',
  partial: 'warning',
  recorded: 'success',
  reversed: 'danger',
  applied: 'warning',
  waived: 'neutral',
  reconciled: 'success',
  discrepancy: 'danger',
  kept: 'success',
  broken: 'danger',
}

export function statusToVariant(status: string): BadgeVariant {
  return statusVariantMap[status] ?? 'neutral'
}

export function formatStatusLabel(status: string): string {
  return status
    .split(/[-_]/)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ')
}
