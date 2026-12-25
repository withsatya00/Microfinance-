import { Landmark } from 'lucide-react'
import { Link } from 'react-router-dom'
import { COMPANY_NAME } from '../../utils/constants'

export function Logo({ onDark = false }: { onDark?: boolean }) {
  return (
    <Link to="/" className="flex items-center gap-2 shrink-0">
      <span className="flex size-9 items-center justify-center rounded-lg bg-primary-700 text-white">
        <Landmark className="size-5" aria-hidden="true" />
      </span>
      <span
        className={`font-heading text-base font-bold leading-tight ${onDark ? 'text-white' : 'text-charcoal-900'}`}
      >
        TechvUnex
        <span className="block text-[11px] font-medium tracking-wide text-gold-500">
          MICROFINANCE
        </span>
      </span>
      <span className="sr-only">{COMPANY_NAME} — Home</span>
    </Link>
  )
}
