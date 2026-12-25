import { useParams } from 'react-router-dom'
import { Award } from 'lucide-react'
import { Card } from '../../components/ui/Card'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { ButtonLink } from '../../components/ui/ButtonLink'
import { Reveal } from '../../components/ui/Reveal'
import { LoadingState } from '../../components/ui/StateViews'
import { ApiErrorState } from '../../components/ui/ApiErrorState'
import { RequireAdminPermission } from '../../routes/RequireAdminPermission'
import { useAsync } from '../../hooks/useAsync'
import { useToast } from '../../context/ToastContext'
import { adminApi } from '../../lib/adminApi'
import { ApiClientError } from '../../lib/apiTypes'
import { statusToVariant, formatStatusLabel } from '../../utils/statusBadge'
import { formatCurrencyINR, formatDate } from '../../utils/format'

function LoanDetailContent() {
  const { id } = useParams<{ id: string }>()
  const { showToast } = useToast()
  const { data, loading, error, retry } = useAsync(() => adminApi.getLoanDetail(id ?? ''), [id])

  if (loading) return <LoadingState label="Loading loan..." />
  if (error) return <ApiErrorState error={error} onRetry={retry} />
  if (!data) return null

  const { loan, ledger, repayments } = data

  const handleViewNoc = async () => {
    try {
      const noc = await adminApi.getLoanNoc(loan.id)
      showToast(`NOC ${noc.certificateNo} issued ${noc.issuedAt ? formatDate(noc.issuedAt) : ''}.`, 'success')
    } catch (err) {
      showToast(err instanceof ApiClientError ? err.message : 'NOC not available.', 'error')
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <Reveal>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <ButtonLink to="/admin/loans" variant="ghost" size="sm" className="mb-1 -ml-2">
              ← Back to Loans
            </ButtonLink>
            <h2 className="font-heading text-xl font-bold text-charcoal-900">{loan.customer.user.name}</h2>
            <p className="mt-1 text-xs text-charcoal-500">{loan.product.name}</p>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant={statusToVariant(loan.status)}>{formatStatusLabel(loan.status)}</Badge>
            {loan.nocIssued && (
              <Button size="sm" variant="outline" onClick={handleViewNoc} className="flex items-center gap-1.5">
                <Award className="size-3.5" /> View NOC
              </Button>
            )}
          </div>
        </div>
      </Reveal>

      <Reveal delayMs={40}>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Card>
            <p className="text-xs text-charcoal-500">Principal</p>
            <p className="mt-1.5 font-heading text-lg font-semibold text-charcoal-900">{formatCurrencyINR(loan.principal)}</p>
          </Card>
          <Card>
            <p className="text-xs text-charcoal-500">Outstanding</p>
            <p className="mt-1.5 font-heading text-lg font-semibold text-charcoal-900">{formatCurrencyINR(loan.outstandingAmount)}</p>
          </Card>
          <Card>
            <p className="text-xs text-charcoal-500">Disbursed</p>
            <p className="mt-1.5 font-heading text-lg font-semibold text-charcoal-900">{loan.disbursedAt ? formatDate(loan.disbursedAt) : '—'}</p>
          </Card>
        </div>
      </Reveal>

      <Reveal delayMs={80}>
        <Card>
          <h3 className="font-heading text-base font-semibold text-charcoal-900">Repayment Schedule</h3>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[480px] text-left text-sm">
              <thead>
                <tr className="text-xs text-charcoal-500">
                  <th className="py-2 pr-4">#</th>
                  <th className="py-2 pr-4">Due Date</th>
                  <th className="py-2 pr-4">Amount</th>
                  <th className="py-2 pr-4">Status</th>
                </tr>
              </thead>
              <tbody>
                {repayments.map((r) => (
                  <tr key={r.id} className="border-t border-charcoal-100">
                    <td className="py-2 pr-4">{r.installmentNo}</td>
                    <td className="py-2 pr-4">{formatDate(r.dueDate)}</td>
                    <td className="py-2 pr-4">{formatCurrencyINR(r.amount)}</td>
                    <td className="py-2 pr-4">
                      <Badge variant={statusToVariant(r.status)}>{formatStatusLabel(r.status)}</Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </Reveal>

      <Reveal delayMs={120}>
        <Card>
          <h3 className="font-heading text-base font-semibold text-charcoal-900">Ledger</h3>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[560px] text-left text-sm">
              <thead>
                <tr className="text-xs text-charcoal-500">
                  <th className="py-2 pr-4">Date</th>
                  <th className="py-2 pr-4">Description</th>
                  <th className="py-2 pr-4">Debit</th>
                  <th className="py-2 pr-4">Credit</th>
                  <th className="py-2 pr-4">Balance</th>
                </tr>
              </thead>
              <tbody>
                {ledger.map((entry, i) => (
                  <tr key={i} className="border-t border-charcoal-100">
                    <td className="py-2 pr-4">{formatDate(entry.date)}</td>
                    <td className="py-2 pr-4">{entry.description}</td>
                    <td className="py-2 pr-4">{entry.debit ? formatCurrencyINR(entry.debit) : '—'}</td>
                    <td className="py-2 pr-4">{entry.credit ? formatCurrencyINR(entry.credit) : '—'}</td>
                    <td className="py-2 pr-4">{formatCurrencyINR(entry.balanceAfter)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </Reveal>
    </div>
  )
}

export function LoanDetailPage() {
  return (
    <RequireAdminPermission permission="loans.view">
      <LoanDetailContent />
    </RequireAdminPermission>
  )
}
