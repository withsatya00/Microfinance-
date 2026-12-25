import { Download } from 'lucide-react'
import { useParams } from 'react-router-dom'
import { Card } from '../../components/ui/Card'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { ButtonLink } from '../../components/ui/ButtonLink'
import { ProgressBar } from '../../components/ui/ProgressBar'
import { DataTable } from '../../components/ui/DataTable'
import { LoadingState } from '../../components/ui/StateViews'
import { ApiErrorState } from '../../components/ui/ApiErrorState'
import { formatCurrencyINR, formatDate } from '../../utils/format'
import { statusToVariant, formatStatusLabel } from '../../utils/statusBadge'
import { useToast } from '../../context/ToastContext'
import { useAsync } from '../../hooks/useAsync'
import { customerApi, type ApiRepayment } from '../../lib/customerApi'

export function LoanDetailPage() {
  const { id } = useParams<{ id: string }>()
  const { showToast } = useToast()
  const {
    data: loan,
    loading,
    error,
    retry,
  } = useAsync(() => customerApi.getLoan(id ?? ''), [id])

  const handleDownloadStatement = () => {
    showToast('Demo statement generated. No real document is downloaded in this demo.', 'info')
  }

  if (loading) return <LoadingState label="Loading loan details..." />
  if (error) return <ApiErrorState error={error} onRetry={retry} />
  if (!loan) return null

  const schedule = loan.repayments ?? []

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs text-charcoal-500">{loan.id.slice(0, 10).toUpperCase()}</p>
          <h2 className="mt-0.5 font-heading text-xl font-bold text-charcoal-900">
            {loan.product?.name ?? 'Loan'}
          </h2>
        </div>
        <Badge variant={statusToVariant(loan.status)}>{formatStatusLabel(loan.status)}</Badge>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <h3 className="font-heading text-base font-semibold text-charcoal-900">Loan Summary</h3>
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
            onClick={handleDownloadStatement}
          >
            <Download className="size-4" aria-hidden="true" />
            Download Statement
          </Button>
          <ButtonLink to="/customer/loans" variant="ghost" className="w-full justify-center">
            Back to My Loans
          </ButtonLink>
        </Card>
      </div>

      {schedule.length > 0 && (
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
              ]}
              rows={schedule}
              getRowKey={(r) => r.id}
            />
          </div>
        </Card>
      )}
    </div>
  )
}
