import { useState } from 'react'
import { CheckCircle2, Info, Wallet } from 'lucide-react'
import { Card } from '../../components/ui/Card'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { ButtonLink } from '../../components/ui/ButtonLink'
import { Modal } from '../../components/ui/Modal'
import { Select, Input } from '../../components/ui/FormField'
import { Reveal } from '../../components/ui/Reveal'
import { EmptyState, LoadingState } from '../../components/ui/StateViews'
import { ApiErrorState } from '../../components/ui/ApiErrorState'
import { PortalPageHeader } from '../../components/layout/PortalPageHeader'
import { useAsync } from '../../hooks/useAsync'
import { officerApi, type ApiCollection, type ApiPayment, type PaymentMode } from '../../lib/officerApi'
import { ApiClientError } from '../../lib/apiTypes'
import { useToast } from '../../context/ToastContext'
import { statusToVariant, formatStatusLabel } from '../../utils/statusBadge'
import { formatCurrencyINR, formatDate } from '../../utils/format'

const PAYMENT_MODE_LABELS: Record<PaymentMode, string> = {
  upi: 'UPI (Demo)',
  cash: 'Cash (Demo)',
  bank_transfer: 'Bank Transfer (Demo)',
}

export function CollectionsPage() {
  const {
    data: collections,
    loading,
    error,
    retry,
  } = useAsync(() => officerApi.listCollections(), [])
  const { data: dashboard } = useAsync(() => officerApi.getCollectionsDashboard(), [])
  const [selected, setSelected] = useState<ApiCollection | null>(null)
  const [mode, setMode] = useState<PaymentMode>('cash')
  const [amountInput, setAmountInput] = useState('')
  const [isProcessing, setIsProcessing] = useState(false)
  const [receipt, setReceipt] = useState<{ collection: ApiCollection; payment: ApiPayment } | null>(
    null,
  )
  const { showToast } = useToast()

  const openCollect = (collection: ApiCollection) => {
    setSelected(collection)
    setMode('cash')
    setAmountInput(String(collection.amount))
  }

  const handleConfirm = async () => {
    if (!selected) return
    const amount = Number(amountInput)
    if (!amount || amount <= 0) {
      showToast('Enter a valid amount greater than zero.', 'error')
      return
    }
    setIsProcessing(true)
    try {
      const result = await officerApi.collectPayment(selected.loanId, { amount, mode })
      setReceipt({ collection: selected, payment: result.payment })
      setSelected(null)
      retry()
      showToast('Demo collection recorded. No real payment was processed.', 'success')
    } catch (apiError) {
      showToast(
        apiError instanceof ApiClientError
          ? apiError.message
          : 'Could not record collection.',
        'error',
      )
    } finally {
      setIsProcessing(false)
    }
  }

  const handleDownloadReceipt = async (paymentId: string, receiptNo: string) => {
    try {
      await officerApi.downloadReceipt(paymentId, receiptNo)
    } catch (err) {
      showToast(err instanceof ApiClientError ? err.message : 'Could not download receipt.', 'error')
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <PortalPageHeader
        title="Collections"
        description="EMI collections due from your assigned customers."
        actions={<ButtonLink to="/officer/collections/reports">Collection Reports</ButtonLink>}
      />

      {dashboard && (
        <Reveal>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <Card>
              <p className="text-xs text-charcoal-500">Due Today</p>
              <p className="mt-1.5 font-heading text-lg font-bold text-charcoal-900">
                {formatCurrencyINR(dashboard.dueTodayAmount)}
              </p>
              <p className="text-xs text-charcoal-500">{dashboard.dueTodayCount} installments</p>
            </Card>
            <Card variant="accent">
              <p className="text-xs text-charcoal-500">Collected Today</p>
              <p className="mt-1.5 font-heading text-lg font-bold text-primary-700">
                {formatCurrencyINR(dashboard.collectedTodayAmount)}
              </p>
              <p className="text-xs text-charcoal-500">{dashboard.collectedTodayCount} payments</p>
            </Card>
            <Card>
              <p className="text-xs text-charcoal-500">Pending</p>
              <p className="mt-1.5 font-heading text-lg font-bold text-charcoal-900">
                {formatCurrencyINR(dashboard.pendingAmount)}
              </p>
              <p className="text-xs text-charcoal-500">{dashboard.pendingCount} installments</p>
            </Card>
            <Card className="border-danger/30">
              <p className="text-xs text-charcoal-500">Overdue</p>
              <p className="mt-1.5 font-heading text-lg font-bold text-danger">
                {formatCurrencyINR(dashboard.overdueAmount)}
              </p>
              <p className="text-xs text-charcoal-500">{dashboard.overdueCount} installments</p>
            </Card>
          </div>
        </Reveal>
      )}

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
                  Collection Recorded
                </h3>
                <dl className="mt-3 grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
                  <div>
                    <dt className="text-xs text-charcoal-500">Receipt No.</dt>
                    <dd className="font-medium text-charcoal-900">{receipt.payment.receiptNo}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-charcoal-500">Amount</dt>
                    <dd className="font-medium text-charcoal-900">
                      {formatCurrencyINR(receipt.payment.amount)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-charcoal-500">Customer</dt>
                    <dd className="font-medium text-charcoal-900">
                      {receipt.collection.loan.customer.user.name}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-charcoal-500">Type</dt>
                    <dd className="font-medium text-charcoal-900">
                      {formatStatusLabel(receipt.payment.type)}
                    </dd>
                  </div>
                </dl>
                <Button
                  variant="outline"
                  size="sm"
                  className="mt-4"
                  onClick={() =>
                    handleDownloadReceipt(receipt.payment.id, receipt.payment.receiptNo)
                  }
                >
                  Download Receipt
                </Button>
              </div>
            </div>
          </Card>
        </Reveal>
      )}

      {loading && <LoadingState label="Loading due collections..." />}
      {error && <ApiErrorState error={error} onRetry={retry} />}

      {collections &&
        (collections.length === 0 ? (
          <EmptyState
            title="No collections due"
            description="You have no pending collections right now."
          />
        ) : (
          <div className="flex flex-col gap-3">
            {collections.map((collection, index) => (
              <Reveal key={collection.id} delayMs={Math.min(index * 40, 320)}>
                <Card
                  interactive
                  className="flex flex-wrap items-center justify-between gap-3"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-heading text-sm font-semibold text-charcoal-900">
                        {collection.loan.customer.user.name}
                      </p>
                      <Badge variant={statusToVariant(collection.status)}>
                        {formatStatusLabel(collection.status)}
                      </Badge>
                    </div>
                    <p className="mt-1 text-xs text-charcoal-500">
                      {collection.loan.product.name} • Due{' '}
                      {formatDate(collection.dueDate)}
                    </p>
                    <p className="mt-1 font-heading text-base font-semibold text-charcoal-900">
                      {formatCurrencyINR(collection.amount)}
                    </p>
                  </div>
                  <Button
                    size="sm"
                    onClick={() => openCollect(collection)}
                    className="flex items-center gap-1.5"
                  >
                    <Wallet className="size-4" aria-hidden="true" />
                    Collect Payment
                  </Button>
                </Card>
              </Reveal>
            ))}
          </div>
        ))}

      <div className="flex items-start gap-2 rounded-xl bg-ivory-200 p-4 text-xs text-charcoal-500">
        <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
        <p>
          <strong className="text-charcoal-700">
            Demo payment flow — no real transaction is processed.
          </strong>{' '}
          This demo does not use a real payment gateway or cash handling system.
        </p>
      </div>

      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title="Confirm Collection"
      >
        {selected && (
          <div>
            <p className="text-sm text-charcoal-700">
              Collecting from <strong>{selected.loan.customer.user.name}</strong> for{' '}
              {selected.loan.product.name} (due {formatCurrencyINR(selected.amount)}). You may
              record a full or partial payment.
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
                step="0.01"
                value={amountInput}
                onChange={(e) => setAmountInput(e.target.value)}
                hint={`EMI amount is ${formatCurrencyINR(selected.amount)}.`}
              />
            </div>
            <p className="mt-4 rounded-lg bg-ivory-100 p-3 text-xs text-charcoal-500">
              This is a simulated collection. No real money is collected and no real
              payment gateway is used.
            </p>
            <div className="mt-5 flex justify-end gap-3">
              <Button
                variant="outline"
                onClick={() => setSelected(null)}
                disabled={isProcessing}
              >
                Cancel
              </Button>
              <Button onClick={handleConfirm} loading={isProcessing}>
                {isProcessing ? 'Processing…' : 'Confirm Collection'}
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
