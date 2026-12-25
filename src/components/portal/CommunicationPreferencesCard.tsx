import { useEffect, useState } from 'react'
import { MessageSquare } from 'lucide-react'
import { Card } from '../ui/Card'
import { createCommunicationApi, type ApiCommunicationPreference } from '../../lib/communicationApi'
import { useToast } from '../../context/ToastContext'

const HOURS = Array.from({ length: 24 }, (_, h) => h)

interface CommunicationPreferencesCardProps {
  rolePrefix: 'customer' | 'officer' | 'dsa'
}

/** Shared across all three portals — same preference shape, same endpoints under each role prefix. */
export function CommunicationPreferencesCard({ rolePrefix }: CommunicationPreferencesCardProps) {
  const api = useState(() => createCommunicationApi(rolePrefix))[0]
  const [pref, setPref] = useState<ApiCommunicationPreference | null>(null)
  const [saving, setSaving] = useState(false)
  const { showToast } = useToast()

  useEffect(() => {
    api.getPreferences().then(setPref).catch(() => undefined)
  }, [api])

  if (!pref) return null

  const save = async (patch: Partial<ApiCommunicationPreference>) => {
    setSaving(true)
    try {
      const updated = await api.updatePreferences(patch)
      setPref(updated)
    } catch {
      showToast('Could not update communication preferences.', 'error')
    } finally {
      setSaving(false)
    }
  }

  const toggles: { key: keyof ApiCommunicationPreference; label: string }[] = [
    { key: 'whatsappEnabled', label: 'WhatsApp' },
    { key: 'smsEnabled', label: 'SMS' },
    { key: 'emailEnabled', label: 'Email' },
    { key: 'promotionalOptIn', label: 'Promotional messages & offers' },
  ]

  return (
    <Card className="flex flex-col gap-4">
      <div className="flex items-center gap-2">
        <MessageSquare className="size-4 text-primary-700" aria-hidden="true" />
        <p className="text-sm font-semibold text-charcoal-900">Communication Preferences</p>
      </div>
      <p className="text-xs text-charcoal-500">
        Choose how we reach you. Transactional updates about your own account may still use an enabled channel even
        with promotional messages off.
      </p>

      <div className="flex flex-col gap-3">
        {toggles.map((t) => (
          <label key={t.key} className="flex items-center justify-between gap-3 text-sm text-charcoal-700">
            <span>{t.label}</span>
            <input
              type="checkbox"
              checked={Boolean(pref[t.key])}
              disabled={saving}
              onChange={(e) => save({ [t.key]: e.target.checked } as Partial<ApiCommunicationPreference>)}
              className="size-4 cursor-pointer accent-primary-600"
            />
          </label>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-3">
        <label className="flex flex-col gap-1 text-xs text-charcoal-600">
          Quiet hours start
          <select
            value={pref.quietHoursStart}
            disabled={saving}
            onChange={(e) => save({ quietHoursStart: Number(e.target.value) })}
            className="rounded-lg border border-charcoal-200 px-2 py-1.5 text-sm"
          >
            {HOURS.map((h) => (
              <option key={h} value={h}>
                {h}:00
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-xs text-charcoal-600">
          Quiet hours end
          <select
            value={pref.quietHoursEnd}
            disabled={saving}
            onChange={(e) => save({ quietHoursEnd: Number(e.target.value) })}
            className="rounded-lg border border-charcoal-200 px-2 py-1.5 text-sm"
          >
            {HOURS.map((h) => (
              <option key={h} value={h}>
                {h}:00
              </option>
            ))}
          </select>
        </label>
      </div>
      <p className="text-[11px] text-charcoal-400">
        Scheduled reminders are deferred outside this window; messages you trigger yourself (like a payment receipt)
        still arrive right away.
      </p>
    </Card>
  )
}
