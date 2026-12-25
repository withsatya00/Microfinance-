import { useState } from 'react'
import { CheckCircle2, Info, Wallet } from 'lucide-react'
import { Card } from '../../components/ui/Card'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Modal } from '../../components/ui/Modal'
import { EmptyState, LoadingState } from '../../components/ui/StateViews'
import { ApiErrorState } from '../../components/ui/ApiErrorState'
import { useAsync } from '../../hooks/useAsync'
import { officerApi, type ApiCollection } from '../../lib/officerApi'
import { ApiClientError } from '../../lib/apiTypes'
import { useToast } from '../../context/ToastContext'
import { statusToVariant, formatStatusLabel } from '../../utils/statusBadge'
import { formatCurrencyINR, formatDate } from '../../utils/format'

export function CollectionsPage() {
  const { data: collections, loading, error, retry } = useAsync(() => officerApi.listCollections(), [])
  const [selected, setSelected] = useState<ApiCollection | null>(null)
  const [isProcessing, setIsProcessing] = useState(false)
  const [receipt, setReceipt] = useState<ApiCollection | null>(null)
  const { showToast } = useToast()

  const handleConfirm = async () => {
    if (!selected) return
    setIsProcessing(true)
    try {
      const updated = await officerApi.simulateCollection(selected.id)
      setReceipt({ ...selected, ...updated })
      setSelected(null)
      retry()
      showToast('Demo collection recorded. No real payment was processed.', 'success')
    } catch (apiError) {
      showToast(
        apiError instanceof ApiClientError ? apiError.message : 'Could not record collection.',
        'error',
      )
    } finally {
      setIsProcessing(false)
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h2 className="font-heading text-xl font-bold text-charcoal-900">Collections</h2>
        <p className="text-sm text-charcoal-500">EMI collections due from your assigned customers.</p>
      </div>

      {receipt && (
        <Card className="border-success/30 bg-success-bg">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="mt-0.5 size-6 shrink-0 text-success" aria-hidden="true" />
            <div>
              <h3 className="font-heading text-base font-semibold text-charcoal-900">
                Collection Recorded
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
                  <dt className="text-xs text-charcoal-500">Customer</dt>
                  <dd className="font-medium text-charcoal-900">
                    {receipt.loan.customer.user.name}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-charcoal-500">Method</dt>
                  <dd className="font-medium text-charcoal-900">{receipt.method ?? 'Cash (Demo)'}</dd>
                </div>
              </dl>
            </div>
          </div>
        </Card>
      )}

      {loading && <LoadingState label="Loading due collections..." />}
      {error && <ApiErrorState error={error} onRetry={retry} />}

      {collections &&
        (collections.length === 0 ? (
          <EmptyState title="No collections due" description="You have no pending collections right now." />
        ) : (
          <div className="flex flex-col gap-3">
            {collections.map((collection) => (
              <Card key={collection.id} className="flex flex-wrap items-center justify-between gap-3">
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
                    {collection.loan.product.name} • Due {formatDate(collection.dueDate)}
                  </p>
                  <p className="mt-1 font-heading text-base font-semibold text-charcoal-900">
                    {formatCurrencyINR(collection.amount)}
                  </p>
                </div>
                <Button
                  size="sm"
                  onClick={() => setSelected(collection)}
                  className="flex items-center gap-1.5"
                >
                  <Wallet className="size-4" aria-hidden="true" />
                  Collect Payment
                </Button>
              </Card>
            ))}
          </div>
        ))}

      <div className="flex items-start gap-2 rounded-xl bg-ivory-200 p-4 text-xs text-charcoal-500">
        <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
        <p>
          <strong className="text-charcoal-700">Demo payment flow — no real transaction is processed.</strong>{' '}
          This demo does not use a real payment gateway or cash handling system.
        </p>
      </div>

      <Modal open={Boolean(selected)} onClose={() => setSelected(null)} title="Confirm Collection">
        {selected && (
          <div>
            <p className="text-sm text-charcoal-700">
              Confirm collection of <strong>{formatCurrencyINR(selected.amount)}</strong> from{' '}
              <strong>{selected.loan.customer.user.name}</strong> for {selected.loan.product.name}.
            </p>
            <p className="mt-2 rounded-lg bg-ivory-100 p-3 text-xs text-charcoal-500">
              This is a simulated collection. No real money is collected and no real payment
              gateway is used.
            </p>
            <div className="mt-5 flex justify-end gap-3">
              <Button variant="outline" onClick={() => setSelected(null)} disabled={isProcessing}>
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
