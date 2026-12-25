export function formatCurrencyINR(amount: number): string {
  if (!Number.isFinite(amount)) return '₹0'
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount)
}

export function formatNumberIN(value: number): string {
  if (!Number.isFinite(value)) return '0'
  return new Intl.NumberFormat('en-IN').format(value)
}

const INDIA_BOUNDS = { latMin: 6, latMax: 37, lngMin: 68, lngMax: 97 }

export function latLngToMapPosition(lat: number, lng: number): { top: string; left: string } {
  const top = ((INDIA_BOUNDS.latMax - lat) / (INDIA_BOUNDS.latMax - INDIA_BOUNDS.latMin)) * 100
  const left = ((lng - INDIA_BOUNDS.lngMin) / (INDIA_BOUNDS.lngMax - INDIA_BOUNDS.lngMin)) * 100
  const clamp = (value: number) => Math.min(92, Math.max(8, value))
  return { top: `${clamp(top)}%`, left: `${clamp(left)}%` }
}

export function formatDate(value: string | Date): string {
  const date = typeof value === 'string' ? new Date(value) : value
  if (Number.isNaN(date.getTime())) return '—'
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date)
}
