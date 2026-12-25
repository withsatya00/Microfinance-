import { useState } from 'react'
import { CheckCircle2, Download, Info, Wallet } from 'lucide-react'
import { Card } from '../../components/ui/Card'
import { Button } from '../../components/ui/Button'
import { Modal } from '../../components/ui/Modal'
import { DataTable } from '../../components/ui/DataTable'
import { EmptyState, LoadingState } from '../../components/ui/StateViews'
import { ApiErrorState } from '../../components/ui/ApiErrorState'
import { formatCurrencyINR, formatDate } from '../../utils/format'
import { useToast } from '../../context/ToastContext'
import { useAsync } from '../../hooks/useAsync'
import { customerApi, type ApiRepayment } from '../../lib/customerApi'

interface ReceiptState {
  amount: number
  date: string
  method: string
  receiptNo: string
}

export function PaymentsPage() {
  const [isConfirmOpen, setIsConfirmOpen] = useState(false)
  const [isProcessing, setIsProcessing] = useState(false)
  const [receipt, setReceipt] = useState<ReceiptState | null>(null)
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

  const activeLoan = loans?.find((loan) => loan.status === 'active')
  const paidRepayments = (repayments ?? []).filter((r) => r.status === 'paid')

  const handleConfirmPayment = () => {
    setIsProcessing(true)
    window.setTimeout(() => {
      setIsProcessing(false)
      setIsConfirmOpen(false)
      if (activeLoan) {
        setReceipt({
          amount: activeLoan.nextEmiAmount ?? activeLoan.emi,
          date: new Date().toISOString().slice(0, 10),
          method: 'UPI (Demo)',
          receiptNo: `RCPT-${Math.floor(10000 + Math.random() * 90000)}`,
        })
      }
      showToast(
        'Demo payment flow — no real transaction is processed. Payment marked successful.',
        'success',
      )
    }, 1200)
  }

  const handleDownloadReceipt = () => {
    showToast('Demo receipt generated. No real file is downloaded in this demo.', 'info')
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h2 className="font-heading text-xl font-bold text-charcoal-900">Payments</h2>
        <p className="text-sm text-charcoal-500">
          View your upcoming EMI, make a demo payment and review your payment history.
        </p>
      </div>

      {receipt && (
        <Card className="border-success/30 bg-success-bg">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="mt-0.5 size-6 shrink-0 text-success" aria-hidden="true" />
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
                  <dd className="font-medium text-charcoal-900">{formatDate(receipt.date)}</dd>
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
                onClick={handleDownloadReceipt}
              >
                <Download className="size-4" aria-hidden="true" />
                Download Receipt
              </Button>
            </div>
          </div>
        </Card>
      )}

      {loansLoading && <LoadingState label="Loading your upcoming EMI..." />}
      {loansError && <ApiErrorState error={loansError} onRetry={retryLoans} />}

      {loans &&
        (activeLoan ? (
          <Card>
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-xs text-charcoal-500">
                  Upcoming EMI — {activeLoan.product?.name ?? 'Loan'}
                </p>
                <p className="mt-1 font-heading text-2xl font-bold text-charcoal-900">
                  {activeLoan.nextEmiAmount ? formatCurrencyINR(activeLoan.nextEmiAmount) : '—'}
                </p>
                <p className="mt-1 text-sm text-charcoal-500">
                  Due {activeLoan.nextEmiDate ? formatDate(activeLoan.nextEmiDate) : '—'}
                </p>
              </div>
              <Button onClick={() => setIsConfirmOpen(true)} className="flex items-center gap-1.5">
                <Wallet className="size-4" aria-hidden="true" />
                Pay EMI Now
              </Button>
            </div>
          </Card>
        ) : (
          <EmptyState
            title="No active loan"
            description="You don't have an active loan with an upcoming EMI."
          />
        ))}

      <Card>
        <h3 className="font-heading text-base font-semibold text-charcoal-900">
          Payment History
        </h3>
        <div className="mt-4">
          {repaymentsLoading && <LoadingState label="Loading payment history..." />}
          {repaymentsError && <ApiErrorState error={repaymentsError} onRetry={retryRepayments} />}
          {repayments && (
            <DataTable<ApiRepayment>
              columns={[
                {
                  key: 'date',
                  header: 'Date',
                  render: (r) => (r.paidDate ? formatDate(r.paidDate) : '—'),
                },
                { key: 'amount', header: 'Amount', render: (r) => formatCurrencyINR(r.amount) },
                { key: 'method', header: 'Method', render: (r) => r.method ?? '—' },
                { key: 'receipt', header: 'Receipt No.', render: (r) => r.receiptNo ?? '—' },
              ]}
              rows={paidRepayments}
              getRowKey={(r) => r.id}
              emptyTitle="No payments yet"
            />
          )}
        </div>
      </Card>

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
        {activeLoan && (
          <div>
            <p className="text-sm text-charcoal-700">
              You are about to pay{' '}
              <strong>
                {activeLoan.nextEmiAmount ? formatCurrencyINR(activeLoan.nextEmiAmount) : '—'}
              </strong>{' '}
              towards your {activeLoan.product?.name ?? 'loan'}.
            </p>
            <p className="mt-2 rounded-lg bg-ivory-100 p-3 text-xs text-charcoal-500">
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
