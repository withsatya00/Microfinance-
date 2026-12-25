import { useEffect, useState } from 'react'

const prefersReducedMotion = () =>
  typeof window !== 'undefined' &&
  window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

export function useCountUp(target: number, durationMs = 1200, start = false): number {
  const [value, setValue] = useState(start ? 0 : target)

  useEffect(() => {
    if (!start) return

    const reduceMotion = prefersReducedMotion()
    const startTime = performance.now()
    let frame: number

    const tick = (now: number) => {
      const progress = reduceMotion ? 1 : Math.min(1, (now - startTime) / durationMs)
      const eased = 1 - Math.pow(1 - progress, 3)
      setValue(Math.round(eased * target))
      if (progress < 1) {
        frame = requestAnimationFrame(tick)
      }
    }

    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [start, target, durationMs])

  return value
}
