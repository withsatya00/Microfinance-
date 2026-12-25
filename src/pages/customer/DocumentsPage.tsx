import { useEffect, useState } from 'react'
import { CheckCircle2, Clock3, Info, Upload, XCircle } from 'lucide-react'
import { Card } from '../../components/ui/Card'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { ProgressBar } from '../../components/ui/ProgressBar'
import { Reveal } from '../../components/ui/Reveal'
import { LoadingState } from '../../components/ui/StateViews'
import { ApiErrorState } from '../../components/ui/ApiErrorState'
import { PortalPageHeader } from '../../components/layout/PortalPageHeader'
import { statusToVariant, formatStatusLabel } from '../../utils/statusBadge'
import { formatDate } from '../../utils/format'
import { useToast } from '../../context/ToastContext'
import { ApiClientError } from '../../lib/apiTypes'
import { customerApi, type ApiDocument } from '../../lib/customerApi'

const statusIcon: Record<string, typeof CheckCircle2> = {
  verified: CheckCircle2,
  pending: Clock3,
  rejected: XCircle,
}

interface KycStep {
  step: string
  status: 'completed' | 'in-progress' | 'pending'
  date: string | null
}

function buildKycSteps(documents: ApiDocument[]): KycStep[] {
  const anyUploaded = documents.some((doc) => doc.uploadedAt)
  const allUploaded = documents.length > 0 && documents.every((doc) => doc.uploadedAt)
  const anyReviewed = documents.some((doc) => doc.status === 'verified' || doc.status === 'rejected')
  const allReviewed = documents.length > 0 && documents.every((doc) => doc.status !== 'pending')
  const allVerified = documents.length > 0 && documents.every((doc) => doc.status === 'verified')

  const latestUploadDate = documents
    .map((doc) => doc.uploadedAt)
    .filter((date): date is string => Boolean(date))
    .sort()
    .at(-1)
  const latestReviewDate = documents
    .map((doc) => doc.verifiedAt)
    .filter((date): date is string => Boolean(date))
    .sort()
    .at(-1)

  return [
    {
      step: 'Documents Uploaded',
      status: allUploaded ? 'completed' : anyUploaded ? 'in-progress' : 'pending',
      date: latestUploadDate ?? null,
    },
    {
      step: 'Officer Review',
      status: allReviewed ? 'completed' : anyReviewed ? 'in-progress' : 'pending',
      date: latestReviewDate ?? null,
    },
    {
      step: 'KYC Verified',
      status: allVerified ? 'completed' : 'pending',
      date: allVerified ? (latestReviewDate ?? null) : null,
    },
  ]
}

export function DocumentsPage() {
  const [documents, setDocuments] = useState<ApiDocument[] | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<ApiClientError | null>(null)
  const [attempt, setAttempt] = useState(0)
  const [uploadingType, setUploadingType] = useState<string | null>(null)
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

  const handleUpload = async (type: string) => {
    setUploadingType(type)
    try {
      const updated = await customerApi.uploadDocument({ type })
      setDocuments((docs) => {
        const existingIndex = (docs ?? []).findIndex((doc) => doc.type === type)
        if (existingIndex === -1) return [...(docs ?? []), updated]
        const next = [...(docs ?? [])]
        next[existingIndex] = updated
        return next
      })
      showToast(
        'Document uploaded (demo). It will be reviewed by your assigned field officer.',
        'success',
      )
    } catch (err) {
      showToast(
        err instanceof ApiClientError ? err.message : 'Could not upload this document.',
        'error',
      )
    } finally {
      setUploadingType(null)
    }
  }

  const kycSteps = buildKycSteps(documents ?? [])
  const completedSteps = kycSteps.filter((step) => step.status === 'completed').length
  const kycPercent = Math.round((completedSteps / kycSteps.length) * 100)

  return (
    <div className="flex flex-col gap-6">
      <PortalPageHeader
        title="KYC & Documents"
        description="Track your KYC progress and manage your submitted documents."
      />

      {documents && (
        <Reveal>
          <Card>
            <div className="flex items-center justify-between gap-3">
              <h3 className="font-heading text-base font-semibold text-charcoal-900">
                KYC Timeline
              </h3>
              <span className="text-xs font-medium text-charcoal-500">
                {completedSteps} of {kycSteps.length} steps complete
              </span>
            </div>
            <div className="mt-3">
              <ProgressBar percent={kycPercent} label="Overall KYC Progress" />
            </div>
            <ol className="mt-5 flex flex-col gap-4">
              {kycSteps.map((step, index) => (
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
                    {index < kycSteps.length - 1 && (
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
        </Reveal>
      )}

      {loading && <LoadingState label="Loading your documents..." />}
      {error && <ApiErrorState error={error} onRetry={retry} />}

      {documents && (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          {documents.map((doc, index) => {
            const Icon = statusIcon[doc.status] ?? Clock3
            return (
              <Reveal key={doc.id} delayMs={index * 60}>
                <Card>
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
                        <p className="text-sm font-medium text-charcoal-900">
                          {doc.type}
                        </p>
                        {doc.fileName && (
                          <p className="text-xs text-charcoal-500">{doc.fileName}</p>
                        )}
                        {doc.uploadedAt && (
                          <p className="text-xs text-charcoal-500">
                            Uploaded {formatDate(doc.uploadedAt)}
                          </p>
                        )}
                        {doc.status === 'rejected' && doc.rejectionReason && (
                          <p className="mt-1 text-xs text-danger">{doc.rejectionReason}</p>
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
                      loading={uploadingType === doc.type}
                      onClick={() => handleUpload(doc.type)}
                    >
                      <Upload className="size-4" aria-hidden="true" />
                      {uploadingType === doc.type
                        ? 'Uploading…'
                        : 'Upload / Re-upload (Demo)'}
                    </Button>
                  )}
                </Card>
              </Reveal>
            )
          })}
        </div>
      )}

      <div className="flex items-start gap-2 rounded-xl bg-ivory-200 p-4 text-xs text-charcoal-500">
        <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
        <p>
          <strong className="text-charcoal-700">
            Document upload is simulated in this demo.
          </strong>{' '}
          No files are actually stored or scanned — your assigned field officer reviews and
          verifies each document status through the Officer Portal, but no real Aadhaar, PAN
          or KYC verification takes place.
        </p>
      </div>
    </div>
  )
}
