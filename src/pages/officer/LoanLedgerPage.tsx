import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { Download, RotateCcw } from 'lucide-react'
import { Card } from '../../components/ui/Card'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { ButtonLink } from '../../components/ui/ButtonLink'
import { Modal } from '../../components/ui/Modal'
import { Input, Textarea } from '../../components/ui/FormField'
import { Reveal } from '../../components/ui/Reveal'
import { LoadingState } from '../../components/ui/StateViews'
import { ApiErrorState } from '../../components/ui/ApiErrorState'
import { PortalPageHeader } from '../../components/layout/PortalPageHeader'
import { useAsync } from '../../hooks/useAsync'
import { useToast } from '../../context/ToastContext'
import { ApiClientError } from '../../lib/apiTypes'
import { officerApi, type ApiPayment, type ApiLateCharge } from '../../lib/officerApi'
import { formatCurrencyINR, formatDate } from '../../utils/format'
import { statusToVariant, formatStatusLabel } from '../../utils/statusBadge'

export function LoanLedgerPage() {
  const { id } = useParams<{ id: string }>()
  const { data: ledger, loading, error, retry } = useAsync(() => officerApi.getLoanLedger(id ?? ''), [id])
  const { showToast } = useToast()

  const [reversing, setReversing] = useState<ApiPayment | null>(null)
  const [reverseReason, setReverseReason] = useState('')
  const [waiving, setWaiving] = useState<ApiLateCharge | null>(null)
  const [waiveReason, setWaiveReason] = useState('')
  const [isLateChargeOpen, setIsLateChargeOpen] = useState(false)
  const [lateChargeAmount, setLateChargeAmount] = useState('')
  const [lateChargeReason, setLateChargeReason] = useState('')
  const [isPromiseOpen, setIsPromiseOpen] = useState(false)
  const [promiseDate, setPromiseDate] = useState('')
  const [promiseAmount, setPromiseAmount] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleDownloadReceipt = async (payment: ApiPayment) => {
    try {
      await officerApi.downloadReceipt(payment.id, payment.receiptNo)
    } catch (err) {
      showToast(err instanceof ApiClientError ? err.message : 'Could not download receipt.', 'error')
    }
  }

  const handleReverse = async () => {
    if (!reversing || !reverseReason.trim()) return
    setIsSubmitting(true)
    try {
      await officerApi.reversePayment(reversing.id, reverseReason.trim())
      showToast('Payment reversed successfully.', 'success')
      setReversing(null)
      setReverseReason('')
      retry()
    } catch (err) {
      showToast(err instanceof ApiClientError ? err.message : 'Could not reverse this payment.', 'error')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleWaive = async () => {
    if (!waiving || !waiveReason.trim()) return
    setIsSubmitting(true)
    try {
      await officerApi.waiveLateCharge(waiving.id, waiveReason.trim())
      showToast('Late charge waived.', 'success')
      setWaiving(null)
      setWaiveReason('')
      retry()
    } catch (err) {
      showToast(err instanceof ApiClientError ? err.message : 'Could not waive this late charge.', 'error')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleApplyLateCharge = async () => {
    if (!id || !lateChargeAmount || !lateChargeReason.trim()) return
    setIsSubmitting(true)
    try {
      await officerApi.applyLateCharge(id, {
        amount: Number(lateChargeAmount),
        reason: lateChargeReason.trim(),
      })
      showToast('Late charge applied.', 'success')
      setIsLateChargeOpen(false)
      setLateChargeAmount('')
      setLateChargeReason('')
      retry()
    } catch (err) {
      showToast(err instanceof ApiClientError ? err.message : 'Could not apply a late charge.', 'error')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleCreatePromise = async () => {
    if (!id || !promiseDate || !promiseAmount) return
    setIsSubmitting(true)
    try {
      await officerApi.createPromise(id, {
        promisedDate: new Date(promiseDate).toISOString(),
        promisedAmount: Number(promiseAmount),
      })
      showToast('Promise to pay recorded.', 'success')
      setIsPromiseOpen(false)
      setPromiseDate('')
      setPromiseAmount('')
    } catch (err) {
      showToast(err instanceof ApiClientError ? err.message : 'Could not record this promise.', 'error')
    } finally {
      setIsSubmitting(false)
    }
  }

  if (loading) return <LoadingState label="Loading loan ledger..." />
  if (error) return <ApiErrorState error={error} onRetry={retry} />
  if (!ledger) return null

  const activeLateCharges = ledger.loan.lateCharges.filter((lc) => lc.status === 'applied')

  return (
    <div className="flex flex-col gap-6">
      <PortalPageHeader
        title="Loan Ledger"
        description={`${ledger.loan.product?.name ?? 'Loan'} — ${formatCurrencyINR(ledger.loan.principal)}`}
        actions={
          <>
            <Button variant="outline" onClick={() => setIsLateChargeOpen(true)}>
              Apply Late Charge
            </Button>
            <Button variant="outline" onClick={() => setIsPromiseOpen(true)}>
              Record Promise to Pay
            </Button>
            <ButtonLink to="/officer/collections" variant="ghost">
              Back to Collections
            </ButtonLink>
          </>
        }
      />

      <Reveal>
        <Card>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="font-heading text-base font-semibold text-charcoal-900">
              Ledger Entries
            </h3>
            <Badge variant={statusToVariant(ledger.loan.status)}>
              {formatStatusLabel(ledger.loan.status)}
            </Badge>
          </div>
          <div className="mt-4 overflow-x-auto rounded-lg border border-charcoal-100">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="bg-ivory-100 text-xs text-charcoal-500">
                <tr>
                  <th className="px-3 py-2">Date</th>
                  <th className="px-3 py-2">Description</th>
                  <th className="px-3 py-2 text-right">Debit</th>
                  <th className="px-3 py-2 text-right">Credit</th>
                  <th className="px-3 py-2 text-right">Balance</th>
                </tr>
              </thead>
              <tbody>
                {ledger.entries.map((entry, index) => (
                  <tr key={index} className="border-t border-charcoal-100">
                    <td className="px-3 py-2 text-xs text-charcoal-500">{formatDate(entry.date)}</td>
                    <td className="px-3 py-2 text-charcoal-900">{entry.description}</td>
                    <td className="px-3 py-2 text-right text-charcoal-700">
                      {entry.debit ? formatCurrencyINR(entry.debit) : '—'}
                    </td>
                    <td className="px-3 py-2 text-right text-charcoal-700">
                      {entry.credit ? formatCurrencyINR(entry.credit) : '—'}
                    </td>
                    <td className="px-3 py-2 text-right font-medium text-charcoal-900">
                      {formatCurrencyINR(entry.balanceAfter)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </Reveal>

      <Reveal delayMs={40}>
        <Card>
          <h3 className="font-heading text-base font-semibold text-charcoal-900">Payments</h3>
          <div className="mt-4 flex flex-col gap-3">
            {ledger.loan.payments.length === 0 && (
              <p className="text-sm text-charcoal-500">No payments recorded yet.</p>
            )}
            {ledger.loan.payments.map((payment) => (
              <div
                key={payment.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-charcoal-100 p-3"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-semibold text-charcoal-900">{payment.receiptNo}</p>
                    <Badge variant={statusToVariant(payment.status)}>
                      {formatStatusLabel(payment.status)}
                    </Badge>
                  </div>
                  <p className="mt-0.5 text-xs text-charcoal-500">
                    {formatCurrencyINR(payment.amount)} • {formatStatusLabel(payment.type)} •{' '}
                    {formatDate(payment.createdAt)}
                  </p>
                </div>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" onClick={() => handleDownloadReceipt(payment)}>
                    <Download className="size-3.5" aria-hidden="true" />
                  </Button>
                  {payment.status === 'recorded' && (
                    <Button variant="outline" size="sm" onClick={() => setReversing(payment)}>
                      <RotateCcw className="size-3.5" aria-hidden="true" />
                      Reverse
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </Card>
      </Reveal>

      {activeLateCharges.length > 0 && (
        <Reveal delayMs={60}>
          <Card>
            <h3 className="font-heading text-base font-semibold text-charcoal-900">
              Active Late Charges
            </h3>
            <div className="mt-4 flex flex-col gap-3">
              {activeLateCharges.map((lc) => (
                <div
                  key={lc.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-charcoal-100 p-3"
                >
                  <div>
                    <p className="text-sm font-medium text-charcoal-900">
                      {formatCurrencyINR(lc.amount)}
                    </p>
                    <p className="text-xs text-charcoal-500">{lc.reason}</p>
                  </div>
                  <Button variant="outline" size="sm" onClick={() => setWaiving(lc)}>
                    Waive
                  </Button>
                </div>
              ))}
            </div>
          </Card>
        </Reveal>
      )}

      <Modal open={Boolean(reversing)} onClose={() => setReversing(null)} title="Reverse Payment">
        {reversing && (
          <div>
            <p className="text-sm text-charcoal-700">
              Reversing receipt <strong>{reversing.receiptNo}</strong> of{' '}
              {formatCurrencyINR(reversing.amount)}. This action is logged in the audit history and
              cannot be undone directly — a reason is required.
            </p>
            <Textarea
              label="Reason"
              required
              className="mt-3"
              value={reverseReason}
              onChange={(e) => setReverseReason(e.target.value)}
            />
            <div className="mt-5 flex justify-end gap-3">
              <Button variant="outline" onClick={() => setReversing(null)} disabled={isSubmitting}>
                Cancel
              </Button>
              <Button
                variant="danger"
                onClick={handleReverse}
                loading={isSubmitting}
                disabled={!reverseReason.trim()}
              >
                Reverse Payment
              </Button>
            </div>
          </div>
        )}
      </Modal>

      <Modal open={Boolean(waiving)} onClose={() => setWaiving(null)} title="Waive Late Charge">
        {waiving && (
          <div>
            <p className="text-sm text-charcoal-700">
              Waiving a late charge of <strong>{formatCurrencyINR(waiving.amount)}</strong>. A reason
              is required for the audit trail.
            </p>
            <Textarea
              label="Waiver Reason"
              required
              className="mt-3"
              value={waiveReason}
              onChange={(e) => setWaiveReason(e.target.value)}
            />
            <div className="mt-5 flex justify-end gap-3">
              <Button variant="outline" onClick={() => setWaiving(null)} disabled={isSubmitting}>
                Cancel
              </Button>
              <Button onClick={handleWaive} loading={isSubmitting} disabled={!waiveReason.trim()}>
                Waive Charge
              </Button>
            </div>
          </div>
        )}
      </Modal>

      <Modal
        open={isLateChargeOpen}
        onClose={() => setIsLateChargeOpen(false)}
        title="Apply Late Charge"
      >
        <div>
          <p className="text-sm text-charcoal-700">
            Late charges are never applied automatically — this records an authorized, manual charge.
          </p>
          <div className="mt-3 flex flex-col gap-3">
            <Input
              label="Amount"
              type="number"
              min={1}
              value={lateChargeAmount}
              onChange={(e) => setLateChargeAmount(e.target.value)}
            />
            <Textarea
              label="Reason"
              required
              value={lateChargeReason}
              onChange={(e) => setLateChargeReason(e.target.value)}
            />
          </div>
          <div className="mt-5 flex justify-end gap-3">
            <Button variant="outline" onClick={() => setIsLateChargeOpen(false)} disabled={isSubmitting}>
              Cancel
            </Button>
            <Button
              onClick={handleApplyLateCharge}
              loading={isSubmitting}
              disabled={!lateChargeAmount || !lateChargeReason.trim()}
            >
              Apply Charge
            </Button>
          </div>
        </div>
      </Modal>

      <Modal
        open={isPromiseOpen}
        onClose={() => setIsPromiseOpen(false)}
        title="Record Promise to Pay"
      >
        <div>
          <p className="text-sm text-charcoal-700">
            Record what the customer committed to during a recovery follow-up — this is informational
            only and creates no automatic consequence.
          </p>
          <div className="mt-3 flex flex-col gap-3">
            <Input
              label="Promised Date"
              type="date"
              value={promiseDate}
              onChange={(e) => setPromiseDate(e.target.value)}
            />
            <Input
              label="Promised Amount"
              type="number"
              min={1}
              value={promiseAmount}
              onChange={(e) => setPromiseAmount(e.target.value)}
            />
          </div>
          <div className="mt-5 flex justify-end gap-3">
            <Button variant="outline" onClick={() => setIsPromiseOpen(false)} disabled={isSubmitting}>
              Cancel
            </Button>
            <Button
              onClick={handleCreatePromise}
              loading={isSubmitting}
              disabled={!promiseDate || !promiseAmount}
            >
              Save Promise
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
