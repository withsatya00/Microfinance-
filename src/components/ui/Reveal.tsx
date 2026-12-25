import { useEffect, useRef, useState, type ReactNode } from 'react'
import { cn } from '../../utils/cn'

interface RevealProps {
  children: ReactNode
  className?: string
  delayMs?: number
  as?: 'div' | 'section' | 'li'
}

export function Reveal({ children, className, delayMs = 0, as = 'div' }: RevealProps) {
  const ref = useRef<HTMLDivElement | null>(null)
  const [isVisible, setIsVisible] = useState(false)

  useEffect(() => {
    const node = ref.current
    if (!node) return

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true)
          observer.disconnect()
        }
      },
      { threshold: 0.1, rootMargin: '0px 0px -5% 0px' },
    )
    observer.observe(node)

    // Safety net: never let content stay permanently hidden if the observer
    // doesn't fire for any reason (automated tooling, fast programmatic
    // scrolling, or an edge case in a particular browser).
    const fallback = window.setTimeout(() => setIsVisible(true), 500)

    return () => {
      observer.disconnect()
      window.clearTimeout(fallback)
    }
  }, [])

  const Tag = as
  return (
    <Tag
      ref={ref as never}
      className={cn('reveal', isVisible && 'reveal-visible', className)}
      style={isVisible && delayMs ? { transitionDelay: `${delayMs}ms` } : undefined}
    >
      {children}
    </Tag>
  )
}
