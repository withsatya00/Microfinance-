import { cn } from '../../utils/cn'

interface NotificationCategoryFilterProps {
  categories: string[]
  active: string | null
  onChange: (category: string | null) => void
}

/** "All" plus one chip per distinct `type` present in the current list — categories are derived from the data, never hardcoded, so a new automation/event type shows up automatically. */
export function NotificationCategoryFilter({ categories, active, onChange }: NotificationCategoryFilterProps) {
  if (categories.length <= 1) return null

  return (
    <div className="flex flex-wrap gap-2">
      <button
        type="button"
        onClick={() => onChange(null)}
        className={cn(
          'rounded-full border px-3 py-1 text-xs font-medium capitalize cursor-pointer',
          active === null ? 'border-primary-600 bg-primary-600 text-white' : 'border-charcoal-200 text-charcoal-600 hover:bg-ivory-100',
        )}
      >
        All
      </button>
      {categories.map((category) => (
        <button
          key={category}
          type="button"
          onClick={() => onChange(category)}
          className={cn(
            'rounded-full border px-3 py-1 text-xs font-medium capitalize cursor-pointer',
            active === category
              ? 'border-primary-600 bg-primary-600 text-white'
              : 'border-charcoal-200 text-charcoal-600 hover:bg-ivory-100',
          )}
        >
          {category.replace(/_/g, ' ')}
        </button>
      ))}
    </div>
  )
}
