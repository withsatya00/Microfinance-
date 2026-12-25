import { useEffect, useState } from 'react'
import { CheckCircle2, Clock3, Info, Upload, XCircle } from 'lucide-react'
import { Card } from '../../components/ui/Card'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { LoadingState } from '../../components/ui/StateViews'
import { ApiErrorState } from '../../components/ui/ApiErrorState'
import { statusToVariant, formatStatusLabel } from '../../utils/statusBadge'
import { formatDate } from '../../utils/format'
import { useToast } from '../../context/ToastContext'
import { ApiClientError } from '../../lib/apiTypes'
import { customerApi, type ApiDocument } from '../../lib/customerApi'
import { kycTimeline } from '../../data/customerMockData'

const statusIcon: Record<string, typeof CheckCircle2> = {
  verified: CheckCircle2,
  pending: Clock3,
  rejected: XCircle,
}

export function DocumentsPage() {
  const [documents, setDocuments] = useState<ApiDocument[] | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<ApiClientError | null>(null)
  const [attempt, setAttempt] = useState(0)
  const [uploadingId, setUploadingId] = useState<string | null>(null)
  const { showToast } = useToast()

  useEffect(() => {
    let cancelled = false

    customerApi
      .listDocuments()
      .then((result) => {
        if (!cancelled) {
          setDocuments(result)
          setLoading(false)
        }
      })
      .catch((err: unknown) => {
        if (cancelled) return
        setError(
          err instanceof ApiClientError
            ? err
            : new ApiClientError('server', 0, 'UNKNOWN_ERROR', 'Something went wrong.'),
        )
        setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [attempt])

  const retry = () => {
    setLoading(true)
    setError(null)
    setAttempt((a) => a + 1)
  }

  const handleMockUpload = (docId: string) => {
    setUploadingId(docId)
    window.setTimeout(() => {
      setDocuments((docs) =>
        (docs ?? []).map((doc) =>
          doc.id === docId
            ? {
                ...doc,
                status: 'pending',
                uploadedAt: new Date().toISOString().slice(0, 10),
                fileName: 'uploaded_document.pdf',
              }
            : doc,
        ),
      )
      setUploadingId(null)
      showToast('Document upload is simulated in this demo. It will be reviewed shortly.', 'success')
    }, 1000)
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h2 className="font-heading text-xl font-bold text-charcoal-900">KYC & Documents</h2>
        <p className="text-sm text-charcoal-500">
          Track your KYC progress and manage your submitted documents.
        </p>
      </div>

      <Card>
        <h3 className="font-heading text-base font-semibold text-charcoal-900">KYC Timeline</h3>
        <ol className="mt-4 flex flex-col gap-4">
          {kycTimeline.map((step, index) => (
            <li key={step.step} className="flex items-start gap-3">
              <div className="flex flex-col items-center">
                <span
                  className={`flex size-6 items-center justify-center rounded-full text-xs font-semibold ${
                    step.status === 'completed'
                      ? 'bg-success-bg text-success'
                      : step.status === 'in-progress'
                        ? 'bg-gold-50 text-gold-600'
                        : 'bg-charcoal-100 text-charcoal-500'
                  }`}
                >
                  {index + 1}
                </span>
                {index < kycTimeline.length - 1 && (
                  <span className="mt-1 h-6 w-px bg-charcoal-100" />
                )}
              </div>
              <div>
                <p className="text-sm font-medium text-charcoal-900">{step.step}</p>
                <p className="text-xs text-charcoal-500">
                  {step.date ? formatDate(step.date) : 'Pending'}
                </p>
              </div>
            </li>
          ))}
        </ol>
      </Card>

      {loading && <LoadingState label="Loading your documents..." />}
      {error && <ApiErrorState error={error} onRetry={retry} />}

      {documents && (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          {documents.map((doc) => {
            const Icon = statusIcon[doc.status] ?? Clock3
            return (
              <Card key={doc.id}>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <Icon
                      className={`mt-0.5 size-5 shrink-0 ${
                        doc.status === 'verified'
                          ? 'text-success'
                          : doc.status === 'rejected'
                            ? 'text-danger'
                            : 'text-gold-600'
                      }`}
                      aria-hidden="true"
                    />
                    <div>
                      <p className="text-sm font-medium text-charcoal-900">{doc.type}</p>
                      {doc.fileName && (
                        <p className="text-xs text-charcoal-500">{doc.fileName}</p>
                      )}
                      {doc.uploadedAt && (
                        <p className="text-xs text-charcoal-500">
                          Uploaded {formatDate(doc.uploadedAt)}
                        </p>
                      )}
                    </div>
                  </div>
                  <Badge variant={statusToVariant(doc.status)}>
                    {formatStatusLabel(doc.status)}
                  </Badge>
                </div>

                {doc.status !== 'verified' && (
                  <Button
                    variant="outline"
                    size="sm"
                    className="mt-4 flex w-full items-center justify-center gap-1.5"
                    loading={uploadingId === doc.id}
                    onClick={() => handleMockUpload(doc.id)}
                  >
                    <Upload className="size-4" aria-hidden="true" />
                    {uploadingId === doc.id ? 'Uploading…' : 'Upload / Re-upload (Demo)'}
                  </Button>
                )}
              </Card>
            )
          })}
        </div>
      )}

      <div className="flex items-start gap-2 rounded-xl bg-ivory-200 p-4 text-xs text-charcoal-500">
        <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
        <p>
          <strong className="text-charcoal-700">Document upload is simulated in this demo.</strong>{' '}
          No files are actually stored or verified — no real Aadhaar, PAN or KYC verification
          takes place.
        </p>
      </div>
    </div>
  )
}
