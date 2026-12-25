import { useEffect, useRef, useState } from 'react'
import { useCountUp } from '../../hooks/useCountUp'

interface StatCounterProps {
  value: number
  prefix?: string
  suffix?: string
  label: string
  formatter?: (value: number) => string
}

export function StatCounter({ value, prefix = '', suffix = '', label, formatter }: StatCounterProps) {
  const ref = useRef<HTMLDivElement | null>(null)
  const [start, setStart] = useState(false)

  useEffect(() => {
    const node = ref.current
    if (!node) return
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setStart(true)
          observer.disconnect()
        }
      },
      { threshold: 0.3 },
    )
    observer.observe(node)
    return () => observer.disconnect()
  }, [])

  const current = useCountUp(value, 1400, start)
  const displayValue = formatter ? formatter(current) : current.toLocaleString('en-IN')

  return (
    <div ref={ref}>
      <p className="font-heading text-3xl font-extrabold text-white sm:text-4xl">
        {prefix}
        {displayValue}
        {suffix}
      </p>
      <p className="mt-1 text-xs text-primary-100 sm:text-sm">{label}</p>
    </div>
  )
}
