import { useState } from 'react'
import { Award, CalendarClock, CheckCircle2, Download, ScrollText } from 'lucide-react'
import { useParams } from 'react-router-dom'
import { Card } from '../../components/ui/Card'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { ButtonLink } from '../../components/ui/ButtonLink'
import { ProgressBar } from '../../components/ui/ProgressBar'
import { DataTable } from '../../components/ui/DataTable'
import { Modal } from '../../components/ui/Modal'
import { Reveal } from '../../components/ui/Reveal'
import { LoadingState } from '../../components/ui/StateViews'
import { ApiErrorState } from '../../components/ui/ApiErrorState'
import { formatCurrencyINR, formatDate } from '../../utils/format'
import { statusToVariant, formatStatusLabel } from '../../utils/statusBadge'
import { useToast } from '../../context/ToastContext'
import { ApiClientError } from '../../lib/apiTypes'
import { useAsync } from '../../hooks/useAsync'
import {
  customerApi,
  type ApiRepayment,
  type NocDetails,
  type ApiLoanLedger,
} from '../../lib/customerApi'

export function LoanDetailPage() {
  const { id } = useParams<{ id: string }>()
  const { showToast } = useToast()
  const {
    data: loan,
    loading,
    error,
    retry,
  } = useAsync(() => customerApi.getLoan(id ?? ''), [id])

  const [noc, setNoc] = useState<NocDetails | null>(null)
  const [isNocOpen, setIsNocOpen] = useState(false)
  const [isLoadingNoc, setIsLoadingNoc] = useState(false)
  const [ledger, setLedger] = useState<ApiLoanLedger | null>(null)
  const [isLedgerOpen, setIsLedgerOpen] = useState(false)
  const [isLoadingLedger, setIsLoadingLedger] = useState(false)

  const handleViewLedger = async () => {
    if (!id) return
    setIsLoadingLedger(true)
    try {
      const result = await customerApi.getLoanLedger(id)
      setLedger(result)
      setIsLedgerOpen(true)
    } catch (err) {
      showToast(
        err instanceof ApiClientError ? err.message : 'Could not load the loan ledger.',
        'error',
      )
    } finally {
      setIsLoadingLedger(false)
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

  const handleViewNoc = async () => {
    if (!id) return
    setIsLoadingNoc(true)
    try {
      const result = await customerApi.getNoc(id)
      setNoc(result)
      setIsNocOpen(true)
    } catch (err) {
      showToast(
        err instanceof ApiClientError ? err.message : 'Could not load the NOC certificate.',
        'error',
      )
    } finally {
      setIsLoadingNoc(false)
    }
  }

  if (loading) return <LoadingState label="Loading loan details..." />
  if (error) return <ApiErrorState error={error} onRetry={retry} />
  if (!loan) return null

  const schedule = loan.repayments ?? []
  const nextDue = schedule.find((r) => r.status !== 'paid')

  return (
    <div className="flex flex-col gap-6">
      <Reveal>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <ButtonLink to="/customer/loans" variant="ghost" size="sm" className="mb-1 -ml-2">
              ← Back to My Loans
            </ButtonLink>
            <p className="text-xs text-charcoal-500">{loan.id.slice(0, 10).toUpperCase()}</p>
            <h2 className="mt-0.5 font-heading text-xl font-bold text-charcoal-900">
              {loan.product?.name ?? 'Loan'}
            </h2>
          </div>
          <Badge variant={statusToVariant(loan.status)}>{formatStatusLabel(loan.status)}</Badge>
        </div>
      </Reveal>

      {loan.status === 'closed' && loan.nocIssued && (
        <Reveal delayMs={40}>
          <Card variant="accent" className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary-50 text-primary-700">
                <Award className="size-4.5" aria-hidden="true" />
              </span>
              <div>
                <p className="text-xs text-charcoal-500">Loan Closed</p>
                <p className="mt-0.5 font-heading text-base font-semibold text-charcoal-900">
                  No Objection Certificate issued
                </p>
              </div>
            </div>
            <Button size="sm" loading={isLoadingNoc} onClick={handleViewNoc}>
              {isLoadingNoc ? 'Loading…' : 'View NOC'}
            </Button>
          </Card>
        </Reveal>
      )}

      {nextDue && loan.status === 'active' && (
        <Reveal delayMs={40}>
          <Card variant="accent" className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary-50 text-primary-700">
                <CalendarClock className="size-4.5" aria-hidden="true" />
              </span>
              <div>
                <p className="text-xs text-charcoal-500">Next Payment Due</p>
                <p className="mt-0.5 font-heading text-base font-semibold text-charcoal-900">
                  {formatCurrencyINR(nextDue.amount)} on {formatDate(nextDue.dueDate)}
                </p>
              </div>
            </div>
            <ButtonLink to="/customer/payments" size="sm">
              Pay Now
            </ButtonLink>
          </Card>
        </Reveal>
      )}

      <Reveal delayMs={60}>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <Card className="lg:col-span-2">
            <h3 className="font-heading text-base font-semibold text-charcoal-900">
              Loan Summary
            </h3>
            <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3">
              <div>
                <p className="text-xs text-charcoal-500">Principal Amount</p>
                <p className="mt-1 font-medium text-charcoal-900">
                  {formatCurrencyINR(loan.principal)}
                </p>
              </div>
              <div>
                <p className="text-xs text-charcoal-500">Interest Rate</p>
                <p className="mt-1 font-medium text-charcoal-900">{loan.interestRate}% p.a.</p>
              </div>
              <div>
                <p className="text-xs text-charcoal-500">Tenure</p>
                <p className="mt-1 font-medium text-charcoal-900">{loan.tenureMonths} months</p>
              </div>
              <div>
                <p className="text-xs text-charcoal-500">EMI</p>
                <p className="mt-1 font-medium text-charcoal-900">
                  {loan.emi ? formatCurrencyINR(loan.emi) : '—'}
                </p>
              </div>
              <div>
                <p className="text-xs text-charcoal-500">Paid Amount</p>
                <p className="mt-1 font-medium text-charcoal-900">
                  {formatCurrencyINR(loan.paidAmount)}
                </p>
              </div>
              <div>
                <p className="text-xs text-charcoal-500">Outstanding Amount</p>
                <p className="mt-1 font-medium text-charcoal-900">
                  {formatCurrencyINR(loan.outstandingAmount)}
                </p>
              </div>
            </div>

            {loan.status !== 'pending' && (
              <div className="mt-5">
                <ProgressBar percent={loan.repaymentProgressPercent} label="Repayment Progress" />
              </div>
            )}
          </Card>

          <Card className="flex flex-col gap-3">
            <h3 className="font-heading text-base font-semibold text-charcoal-900">Actions</h3>
            {loan.status === 'active' && (
              <ButtonLink to="/customer/payments" className="w-full justify-center">
                Pay EMI
              </ButtonLink>
            )}
            <Button
              variant="outline"
              className="w-full justify-center gap-2"
              loading={isLoadingLedger}
              onClick={handleViewLedger}
            >
              <ScrollText className="size-4" aria-hidden="true" />
              {isLoadingLedger ? 'Loading…' : 'View Loan Ledger'}
            </Button>
            <ButtonLink to="/customer/loans" variant="ghost" className="w-full justify-center">
              Back to My Loans
            </ButtonLink>
          </Card>
        </div>
      </Reveal>

      {schedule.length > 0 && (
        <Reveal delayMs={80}>
          <Card>
            <h3 className="font-heading text-base font-semibold text-charcoal-900">
              Repayment Schedule
            </h3>
            <div className="mt-4">
              <DataTable<ApiRepayment>
                columns={[
                  { key: 'no', header: '#', render: (r) => r.installmentNo },
                  { key: 'due', header: 'Due Date', render: (r) => formatDate(r.dueDate) },
                  { key: 'amount', header: 'Amount', render: (r) => formatCurrencyINR(r.amount) },
                  {
                    key: 'status',
                    header: 'Status',
                    render: (r) => (
                      <Badge variant={statusToVariant(r.status)}>
                        {formatStatusLabel(r.status)}
                      </Badge>
                    ),
                  },
                  {
                    key: 'receipt',
                    header: 'Receipt',
                    render: (r) =>
                      r.receiptNo ? (
                        <button
                          type="button"
                          onClick={() => handleViewLedger()}
                          className="font-medium text-primary-700 hover:underline cursor-pointer"
                        >
                          {r.receiptNo}
                        </button>
                      ) : (
                        '—'
                      ),
                  },
                ]}
                rows={schedule}
                getRowKey={(r) => r.id}
              />
            </div>
          </Card>
        </Reveal>
      )}

      <Modal open={isNocOpen} onClose={() => setIsNocOpen(false)} title="No Objection Certificate">
        {noc && (
          <div className="flex flex-col gap-4">
            <div className="flex items-start gap-3 rounded-lg bg-success-bg p-4">
              <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-success" aria-hidden="true" />
              <div>
                <p className="font-heading text-sm font-semibold text-charcoal-900">
                  Certificate {noc.certificateNo}
                </p>
                <p className="mt-1 text-xs text-charcoal-500">
                  Issued {noc.issuedAt ? formatDate(noc.issuedAt) : '—'}
                </p>
              </div>
            </div>
            <dl className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <dt className="text-xs text-charcoal-500">Product</dt>
                <dd className="font-medium text-charcoal-900">{noc.product}</dd>
              </div>
              <div>
                <dt className="text-xs text-charcoal-500">Principal</dt>
                <dd className="font-medium text-charcoal-900">{formatCurrencyINR(noc.principal)}</dd>
              </div>
              <div>
                <dt className="text-xs text-charcoal-500">Closed On</dt>
                <dd className="font-medium text-charcoal-900">
                  {noc.closedAt ? formatDate(noc.closedAt) : '—'}
                </dd>
              </div>
            </dl>
            <p className="rounded-lg bg-ivory-100 p-3 text-xs text-charcoal-500">{noc.disclaimer}</p>
          </div>
        )}
      </Modal>

      <Modal
        open={isLedgerOpen}
        onClose={() => setIsLedgerOpen(false)}
        title="Loan Ledger"
        className="max-w-2xl"
      >
        {ledger && (
          <div className="flex flex-col gap-4">
            <div className="max-h-[50vh] overflow-y-auto rounded-lg border border-charcoal-100">
              <table className="w-full text-left text-sm">
                <thead className="sticky top-0 bg-ivory-100 text-xs text-charcoal-500">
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
                      <td className="px-3 py-2 text-xs text-charcoal-500">
                        {formatDate(entry.date)}
                      </td>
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

            {ledger.loan.payments.length > 0 && (
              <div>
                <h4 className="text-xs font-semibold text-charcoal-500">Receipts</h4>
                <div className="mt-2 flex flex-wrap gap-2">
                  {ledger.loan.payments
                    .filter((p) => p.status === 'recorded')
                    .map((p) => (
                      <Button
                        key={p.id}
                        variant="outline"
                        size="sm"
                        className="gap-1.5"
                        onClick={() => handleDownloadReceipt(p.id, p.receiptNo)}
                      >
                        <Download className="size-3.5" aria-hidden="true" />
                        {p.receiptNo}
                      </Button>
                    ))}
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  )
}
