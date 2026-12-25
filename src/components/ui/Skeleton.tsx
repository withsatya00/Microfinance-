import { cn } from '../../utils/cn'

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn('animate-pulse rounded-md bg-charcoal-100', className)} />
}

export function SkeletonCard() {
  return (
    <div className="rounded-xl border border-charcoal-100 bg-white p-5">
      <Skeleton className="h-3 w-24" />
      <Skeleton className="mt-3 h-6 w-32" />
    </div>
  )
}
