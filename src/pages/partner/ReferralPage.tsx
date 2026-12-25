import { useEffect, useState } from 'react'
import QRCode from 'qrcode'
import { Copy, Share2 } from 'lucide-react'
import { Card } from '../../components/ui/Card'
import { Button } from '../../components/ui/Button'
import { Reveal } from '../../components/ui/Reveal'
import { LoadingState } from '../../components/ui/StateViews'
import { ApiErrorState } from '../../components/ui/ApiErrorState'
import { PortalPageHeader } from '../../components/layout/PortalPageHeader'
import { useAsync } from '../../hooks/useAsync'
import { useToast } from '../../context/ToastContext'
import { dsaApi } from '../../lib/dsaApi'

export function ReferralPage() {
  const { data: referral, loading, error, retry } = useAsync(() => dsaApi.getReferral(), [])
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null)
  const { showToast } = useToast()

  const fullLink = referral ? `${window.location.origin}${referral.referralPath}` : ''

  useEffect(() => {
    if (!fullLink) return
    let cancelled = false
    QRCode.toDataURL(fullLink, { width: 220, margin: 1 })
      .then((url) => {
        if (!cancelled) setQrDataUrl(url)
      })
      .catch(() => {
        if (!cancelled) setQrDataUrl(null)
      })
    return () => {
      cancelled = true
    }
  }, [fullLink])

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(fullLink)
      showToast('Referral link copied to clipboard.', 'success')
    } catch {
      showToast('Could not copy the link. Please copy it manually.', 'error')
    }
  }

  if (loading) return <LoadingState label="Loading your referral centre..." />
  if (error) return <ApiErrorState error={error} onRetry={retry} />
  if (!referral) return null

  return (
    <div className="flex flex-col gap-6">
      <PortalPageHeader
        title="Referral Centre"
        description="Share your unique code, link or QR with prospects — every submission is automatically attributed to you."
      />

      <Reveal>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <Card>
            <p className="text-xs text-charcoal-500">Your Referral Code</p>
            <p className="mt-2 font-heading text-2xl font-bold text-primary-700">{referral.referralCode}</p>

            <p className="mt-5 text-xs text-charcoal-500">Your Referral Link</p>
            <div className="mt-2 flex items-center gap-2">
              <input
                readOnly
                value={fullLink}
                className="w-full rounded-lg border border-charcoal-100 bg-ivory-50 px-3 py-2.5 text-sm text-charcoal-700"
              />
              <Button variant="outline" size="sm" onClick={handleCopy} className="shrink-0 gap-1.5">
                <Copy className="size-4" aria-hidden="true" />
                Copy
              </Button>
            </div>

            <p className="mt-4 rounded-lg bg-ivory-100 p-3 text-xs text-charcoal-500">
              Demo mode — this link opens the public Apply page. Attribution tracking from the public form to
              your partner account is simulated for this demo and not wired end-to-end.
            </p>
          </Card>

          <Card className="flex flex-col items-center justify-center gap-4">
            <p className="flex items-center gap-1.5 text-xs text-charcoal-500">
              <Share2 className="size-3.5" aria-hidden="true" />
              Scan to open your referral link
            </p>
            {qrDataUrl ? (
              <img src={qrDataUrl} alt="Referral QR code" className="size-48 rounded-lg border border-charcoal-100" />
            ) : (
              <div className="flex size-48 items-center justify-center rounded-lg border border-dashed border-charcoal-200 text-xs text-charcoal-400">
                Generating QR…
              </div>
            )}
          </Card>
        </div>
      </Reveal>
    </div>
  )
}
