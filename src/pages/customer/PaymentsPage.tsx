import { useState } from 'react'
import { CheckCircle2, Download, Info, Wallet } from 'lucide-react'
import { Card } from '../../components/ui/Card'
import { Button } from '../../components/ui/Button'
import { Modal } from '../../components/ui/Modal'
import { DataTable } from '../../components/ui/DataTable'
import { Select, Input } from '../../components/ui/FormField'
import { Reveal } from '../../components/ui/Reveal'
import { EmptyState, LoadingState } from '../../components/ui/StateViews'
import { ApiErrorState } from '../../components/ui/ApiErrorState'
import { PortalPageHeader } from '../../components/layout/PortalPageHeader'
import { formatCurrencyINR, formatDate } from '../../utils/format'
import { useToast } from '../../context/ToastContext'
import { useAsync } from '../../hooks/useAsync'
import { ApiClientError } from '../../lib/apiTypes'
import { customerApi, type ApiRepayment, type PaymentMode } from '../../lib/customerApi'

const PAYMENT_MODE_LABELS: Record<PaymentMode, string> = {
  upi: 'UPI (Demo)',
  cash: 'Cash (Demo)',
  bank_transfer: 'Bank Transfer (Demo)',
}

interface ReceiptState {
  paymentId: string
  amount: number
  date: string
  method: string
  receiptNo: string
}

export function PaymentsPage() {
  const [isConfirmOpen, setIsConfirmOpen] = useState(false)
  const [isProcessing, setIsProcessing] = useState(false)
  const [receipt, setReceipt] = useState<ReceiptState | null>(null)
  const [mode, setMode] = useState<PaymentMode>('upi')
  const [amountInput, setAmountInput] = useState('')
  const { showToast } = useToast()

  const {
    data: loans,
    loading: loansLoading,
    error: loansError,
    retry: retryLoans,
  } = useAsync(() => customerApi.listLoans(), [])
  const {
    data: repayments,
    loading: repaymentsLoading,
    error: repaymentsError,
    retry: retryRepayments,
  } = useAsync(() => customerApi.listRepayments(), [])

  const activeLoanIds = new Set((loans ?? []).filter((loan) => loan.status === 'active').map((l) => l.id))
  const paidRepayments = (repayments ?? []).filter((r) => r.status === 'paid' || r.status === 'partial')
  // Pick the nearest-due installment across every active loan, not just the
  // first active loan in the list — with more than one active loan, the
  // first one may already be fully paid up while another still has an EMI due.
  const nextDueRepayment = (repayments ?? [])
    .filter((r) => activeLoanIds.has(r.loanId) && (r.status === 'due' || r.status === 'partial'))
    .sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime())[0]
  const activeLoan = nextDueRepayment
    ? loans?.find((loan) => loan.id === nextDueRepayment.loanId)
    : loans?.find((loan) => loan.status === 'active')
  const dueOnInstallment = nextDueRepayment
    ? nextDueRepayment.amount - (nextDueRepayment.paidAmount ?? 0)
    : 0

  const openConfirm = () => {
    setMode('upi')
    setAmountInput(dueOnInstallment > 0 ? String(dueOnInstallment) : '')
    setIsConfirmOpen(true)
  }

  const handleConfirmPayment = async () => {
    if (!activeLoan || !nextDueRepayment) return
    const amount = Number(amountInput)
    if (!amount || amount <= 0) {
      showToast('Enter a valid amount greater than zero.', 'error')
      return
    }
    setIsProcessing(true)
    try {
      const result = await customerApi.payRepayment(activeLoan.id, nextDueRepayment.id, {
        mode,
        amount,
      })
      setIsConfirmOpen(false)
      setReceipt({
        paymentId: result.payment.id,
        amount,
        date: new Date().toISOString().slice(0, 10),
        method: result.method,
        receiptNo: result.receiptNo,
      })
      showToast(
        'Demo payment flow — no real transaction is processed. Payment marked successful.',
        'success',
      )
      retryLoans()
      retryRepayments()
    } catch (err) {
      showToast(
        err instanceof ApiClientError ? err.message : 'Could not process this payment.',
        'error',
      )
    } finally {
      setIsProcessing(false)
    }
  }

  const handleDownloadReceipt = async (paymentId: string, receiptNo: string) => {
    try {
      await customerApi.downloadReceipt(paymentId, receiptNo)
    } catch (err) {
      showToast(
        err instanceof ApiClientError ? err.message : 'Could not download this receipt.',
        'error',
      )
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <PortalPageHeader
        title="Payments"
        description="View your upcoming EMI, make a demo payment and review your payment history."
      />

      {receipt && (
        <Reveal>
          <Card className="border-success/30 bg-success-bg">
            <div className="flex items-start gap-3">
              <CheckCircle2
                className="mt-0.5 size-6 shrink-0 text-success"
                aria-hidden="true"
              />
              <div className="flex-1">
                <h3 className="font-heading text-base font-semibold text-charcoal-900">
                  Payment Successful
                </h3>
                <dl className="mt-3 grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
                  <div>
                    <dt className="text-xs text-charcoal-500">Receipt No.</dt>
                    <dd className="font-medium text-charcoal-900">{receipt.receiptNo}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-charcoal-500">Amount</dt>
                    <dd className="font-medium text-charcoal-900">
                      {formatCurrencyINR(receipt.amount)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-charcoal-500">Date</dt>
                    <dd className="font-medium text-charcoal-900">
                      {formatDate(receipt.date)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-charcoal-500">Method</dt>
                    <dd className="font-medium text-charcoal-900">{receipt.method}</dd>
                  </div>
                </dl>
                <Button
                  variant="outline"
                  size="sm"
                  className="mt-4 flex items-center gap-1.5"
                  onClick={() => handleDownloadReceipt(receipt.paymentId, receipt.receiptNo)}
                >
                  <Download className="size-4" aria-hidden="true" />
                  Download Receipt
                </Button>
              </div>
            </div>
          </Card>
        </Reveal>
      )}

      {loansLoading && <LoadingState label="Loading your upcoming EMI..." />}
      {loansError && <ApiErrorState error={loansError} onRetry={retryLoans} />}

      {loans &&
        (activeLoan ? (
          <Reveal delayMs={40}>
            <Card variant="accent">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="text-xs text-charcoal-500">
                    Upcoming EMI — {activeLoan.product?.name ?? 'Loan'}
                  </p>
                  <p className="mt-1 font-heading text-2xl font-bold text-charcoal-900">
                    {activeLoan.nextEmiAmount
                      ? formatCurrencyINR(activeLoan.nextEmiAmount)
                      : '—'}
                  </p>
                  <p className="mt-1 text-sm text-charcoal-500">
                    Due{' '}
                    {activeLoan.nextEmiDate ? formatDate(activeLoan.nextEmiDate) : '—'}
                  </p>
                </div>
                <Button
                  onClick={openConfirm}
                  disabled={!nextDueRepayment}
                  className="flex items-center gap-1.5"
                >
                  <Wallet className="size-4" aria-hidden="true" />
                  Pay EMI Now
                </Button>
              </div>
            </Card>
          </Reveal>
        ) : (
          <EmptyState
            title="No active loan"
            description="You don't have an active loan with an upcoming EMI."
          />
        ))}

      <Reveal delayMs={80}>
        <Card>
          <h3 className="font-heading text-base font-semibold text-charcoal-900">
            Payment History
          </h3>
          <div className="mt-4">
            {repaymentsLoading && <LoadingState label="Loading payment history..." />}
            {repaymentsError && (
              <ApiErrorState error={repaymentsError} onRetry={retryRepayments} />
            )}
            {repayments && (
              <DataTable<ApiRepayment>
                columns={[
                  {
                    key: 'date',
                    header: 'Date',
                    render: (r) => (r.paidDate ? formatDate(r.paidDate) : '—'),
                  },
                  {
                    key: 'amount',
                    header: 'Amount',
                    render: (r) => formatCurrencyINR(r.amount),
                  },
                  { key: 'method', header: 'Method', render: (r) => r.method ?? '—' },
                  {
                    key: 'receipt',
                    header: 'Receipt No.',
                    render: (r) => r.receiptNo ?? '—',
                  },
                ]}
                rows={paidRepayments}
                getRowKey={(r) => r.id}
                emptyTitle="No payments yet"
              />
            )}
          </div>
        </Card>
      </Reveal>

      <div className="flex items-start gap-2 rounded-xl bg-ivory-200 p-4 text-xs text-charcoal-500">
        <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
        <p>
          <strong className="text-charcoal-700">
            Demo payment flow — no real transaction is processed.
          </strong>{' '}
          This demo does not use a real payment gateway. All payments, receipts and
          confirmations shown here are simulated for presentation purposes only.
        </p>
      </div>

      <Modal
        open={isConfirmOpen}
        onClose={() => !isProcessing && setIsConfirmOpen(false)}
        title="Confirm EMI Payment"
      >
        {activeLoan && nextDueRepayment && (
          <div>
            <p className="text-sm text-charcoal-700">
              Installment #{nextDueRepayment.installmentNo} for your{' '}
              {activeLoan.product?.name ?? 'loan'} — {formatCurrencyINR(dueOnInstallment)} due.
              You may pay the full amount or a partial amount.
            </p>
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Select
                label="Payment Mode"
                value={mode}
                onChange={(e) => setMode(e.target.value as PaymentMode)}
              >
                {Object.entries(PAYMENT_MODE_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </Select>
              <Input
                label="Amount"
                type="number"
                min={1}
                max={dueOnInstallment}
                step="0.01"
                value={amountInput}
                onChange={(e) => setAmountInput(e.target.value)}
                hint={`Maximum ${formatCurrencyINR(dueOnInstallment)} for this installment.`}
              />
            </div>
            <p className="mt-4 rounded-lg bg-ivory-100 p-3 text-xs text-charcoal-500">
              This is a simulated payment. No real money is transferred and no real
              payment gateway is used.
            </p>
            <div className="mt-5 flex justify-end gap-3">
              <Button
                variant="outline"
                onClick={() => setIsConfirmOpen(false)}
                disabled={isProcessing}
              >
                Cancel
              </Button>
              <Button onClick={handleConfirmPayment} loading={isProcessing}>
                {isProcessing ? 'Processing…' : 'Confirm Payment'}
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
