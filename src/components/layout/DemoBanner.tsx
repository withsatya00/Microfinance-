import { Info } from 'lucide-react'

export function DemoBanner() {
  return (
    <div className="bg-primary-900 px-4 py-2 text-center text-xs text-primary-50 sm:text-sm">
      <span className="inline-flex items-center gap-1.5">
        <Info className="size-3.5 shrink-0" aria-hidden="true" />
        Demo presentation only — no real KYC, payments or loan disbursement occur on this
        site.
      </span>
    </div>
  )
}
