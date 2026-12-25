interface ProgressBarProps {
  percent: number
  label?: string
}

export function ProgressBar({ percent, label }: ProgressBarProps) {
  const clamped = Math.max(0, Math.min(100, percent))

  return (
    <div>
      {label && (
        <div className="mb-1.5 flex items-center justify-between text-xs text-charcoal-500">
          <span>{label}</span>
          <span className="font-medium text-charcoal-900">{clamped}%</span>
        </div>
      )}
      <div
        className="h-2 w-full overflow-hidden rounded-full bg-ivory-200"
        role="progressbar"
        aria-valuenow={clamped}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div
          className="h-full rounded-full bg-primary-700 transition-all"
          style={{ width: `${clamped}%` }}
        />
      </div>
    </div>
  )
}
