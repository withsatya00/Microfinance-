import { useState, type FormEvent } from 'react'
import { Card } from '../../components/ui/Card'
import { Button } from '../../components/ui/Button'
import { Textarea, Input } from '../../components/ui/FormField'
import { DataTable } from '../../components/ui/DataTable'
import { Reveal } from '../../components/ui/Reveal'
import { LoadingState } from '../../components/ui/StateViews'
import { ApiErrorState } from '../../components/ui/ApiErrorState'
import { PortalPageHeader } from '../../components/layout/PortalPageHeader'
import { useAsync } from '../../hooks/useAsync'
import { officerApi, type ApiDailyWorkReport } from '../../lib/officerApi'
import { useToast } from '../../context/ToastContext'
import { ApiClientError } from '../../lib/apiTypes'
import { formatCurrencyINR, formatDate } from '../../utils/format'

export function WorkReportsPage() {
  const {
    data: reports,
    loading,
    error,
    retry,
  } = useAsync(() => officerApi.listWorkReports(), [])
  const [reportDate, setReportDate] = useState(() =>
    new Date().toISOString().slice(0, 10),
  )
  const [summary, setSummary] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const { showToast } = useToast()

  const alreadySubmittedToday = (reports ?? []).some(
    (r) => r.reportDate.slice(0, 10) === new Date().toISOString().slice(0, 10),
  )

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    if (!summary.trim()) return
    setIsSubmitting(true)
    try {
      await officerApi.submitWorkReport({
        reportDate: new Date(reportDate).toISOString(),
        summary: summary.trim(),
      })
      setSummary('')
      retry()
      showToast('Daily work report submitted.', 'success')
    } catch (err) {
      showToast(
        err instanceof ApiClientError ? err.message : 'Could not submit report.',
        'error',
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <PortalPageHeader
        title="Daily Work Reports"
        description="Submit a short end-of-day summary — visit, lead and collection counts are filled in automatically."
      />

      <Reveal>
        <Card>
          <h3 className="font-heading text-base font-semibold text-charcoal-900">
            Submit Today's Report
          </h3>
          {alreadySubmittedToday ? (
            <p className="mt-3 text-sm text-charcoal-500">
              You've already submitted a report for this date. Pick a different date below
              if you need to backfill.
            </p>
          ) : null}
          <form className="mt-4 flex flex-col gap-4" onSubmit={handleSubmit} noValidate>
            <Input
              id="report-date"
              label="Report Date"
              type="date"
              value={reportDate}
              onChange={(e) => setReportDate(e.target.value)}
            />
            <Textarea
              id="summary"
              label="Summary"
              required
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="Visited two customers, followed up with three leads, collected one EMI in cash..."
            />
            <Button type="submit" loading={isSubmitting} className="self-start">
              {isSubmitting ? 'Submitting…' : 'Submit Report'}
            </Button>
          </form>
        </Card>
      </Reveal>

      {loading && <LoadingState label="Loading report history..." />}
      {error && <ApiErrorState error={error} onRetry={retry} />}

      {reports && (
        <DataTable<ApiDailyWorkReport>
          columns={[
            { key: 'date', header: 'Date', render: (r) => formatDate(r.reportDate) },
            { key: 'visits', header: 'Visits', render: (r) => r.visitsCompleted },
            { key: 'leads', header: 'Leads Contacted', render: (r) => r.leadsContacted },
            { key: 'apps', header: 'Applications', render: (r) => r.applicationsHandled },
            {
              key: 'collections',
              header: 'Collections',
              render: (r) => formatCurrencyINR(r.collectionsAmount),
            },
            { key: 'summary', header: 'Summary', render: (r) => r.summary },
          ]}
          rows={reports}
          getRowKey={(r) => r.id}
          emptyTitle="No reports submitted yet"
        />
      )}
    </div>
  )
}
