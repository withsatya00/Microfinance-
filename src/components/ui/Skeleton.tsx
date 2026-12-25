import { cn } from '../../utils/cn'

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn('skeleton-shimmer rounded-md', className)} />
}

export function SkeletonCard() {
  return (
    <div className="rounded-xl border border-charcoal-100 bg-white p-5 shadow-soft">
      <Skeleton className="h-3 w-24" />
      <Skeleton className="mt-3 h-6 w-32" />
    </div>
  )
}
