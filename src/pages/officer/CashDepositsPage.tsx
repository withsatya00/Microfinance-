import { useState, type FormEvent } from 'react'
import { Plus } from 'lucide-react'
import { Card } from '../../components/ui/Card'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Modal } from '../../components/ui/Modal'
import { Input } from '../../components/ui/FormField'
import { DataTable } from '../../components/ui/DataTable'
import { Reveal } from '../../components/ui/Reveal'
import { LoadingState } from '../../components/ui/StateViews'
import { ApiErrorState } from '../../components/ui/ApiErrorState'
import { PortalPageHeader } from '../../components/layout/PortalPageHeader'
import { useAsync } from '../../hooks/useAsync'
import { officerApi, type ApiCashDeposit } from '../../lib/officerApi'
import { useToast } from '../../context/ToastContext'
import { ApiClientError } from '../../lib/apiTypes'
import { formatCurrencyINR, formatDate } from '../../utils/format'
import { statusToVariant, formatStatusLabel } from '../../utils/statusBadge'

export function CashDepositsPage() {
  const {
    data: deposits,
    loading,
    error,
    retry,
  } = useAsync(() => officerApi.listCashDeposits(), [])
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [depositDate, setDepositDate] = useState(() =>
    new Date().toISOString().slice(0, 10),
  )
  const [depositReference, setDepositReference] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const { showToast } = useToast()

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setIsSubmitting(true)
    try {
      const deposit = await officerApi.createCashDeposit({
        depositDate: new Date(depositDate).toISOString(),
        depositReference: depositReference || undefined,
      })
      setIsModalOpen(false)
      setDepositReference('')
      retry()
      showToast(
        `Cash deposit of ${formatCurrencyINR(deposit.totalCashCollected)} submitted for reconciliation.`,
        'success',
      )
    } catch (err) {
      showToast(
        err instanceof ApiClientError ? err.message : 'Could not submit this deposit.',
        'error',
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <PortalPageHeader
        title="Cash Deposits & Daily Closing"
        description="Submit your daily cash-in-hand for reconciliation. The total is computed from your own recorded cash collections — not something you type in."
        actions={
          <Button
            onClick={() => setIsModalOpen(true)}
            className="flex items-center gap-1.5"
          >
            <Plus className="size-4" aria-hidden="true" />
            Submit Daily Closing
          </Button>
        }
      />

      {loading && <LoadingState label="Loading deposit history..." />}
      {error && <ApiErrorState error={error} onRetry={retry} />}

      {deposits && (
        <DataTable<ApiCashDeposit>
          columns={[
            {
              key: 'date',
              header: 'Deposit Date',
              render: (d) => formatDate(d.depositDate),
            },
            {
              key: 'amount',
              header: 'Cash Collected',
              render: (d) => formatCurrencyINR(d.totalCashCollected),
            },
            {
              key: 'reference',
              header: 'Reference',
              render: (d) => d.depositReference ?? '—',
            },
            {
              key: 'status',
              header: 'Status',
              render: (d) => (
                <Badge variant={statusToVariant(d.status)}>
                  {formatStatusLabel(d.status)}
                </Badge>
              ),
            },
            {
              key: 'notes',
              header: 'Reconciliation Notes',
              render: (d) => d.notes ?? '—',
            },
          ]}
          rows={deposits}
          getRowKey={(d) => d.id}
          emptyTitle="No deposits submitted yet"
          emptyDescription="Submit your first daily cash closing once you've collected a cash payment."
        />
      )}

      <Reveal delayMs={60}>
        <Card className="bg-ivory-100 text-xs text-charcoal-500">
          Demo mode — deposit totals and reconciliation are simulated. No real cash
          handling or bank transfer occurs. Reconciliation is performed by an admin and
          has no frontend screen in this phase.
        </Card>
      </Reveal>

      <Modal
        open={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Submit Daily Cash Closing"
      >
        <form className="flex flex-col gap-4" onSubmit={handleSubmit} noValidate>
          <Input
            id="deposit-date"
            label="Deposit Date"
            type="date"
            value={depositDate}
            onChange={(e) => setDepositDate(e.target.value)}
          />
          <Input
            id="deposit-reference-optional"
            label="Deposit Reference (optional)"
            value={depositReference}
            onChange={(e) => setDepositReference(e.target.value)}
            placeholder="Bank slip / reference number"
          />
          <p className="rounded-lg bg-ivory-100 p-3 text-xs text-charcoal-500">
            The total will be computed automatically from your cash payments recorded on
            this date. A second submission for the same date is not allowed.
          </p>
          <div className="mt-1 flex justify-end gap-3">
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsModalOpen(false)}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button type="submit" loading={isSubmitting}>
              {isSubmitting ? 'Submitting…' : 'Submit'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
