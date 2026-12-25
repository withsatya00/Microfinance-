import { ChevronLeft, ChevronRight } from 'lucide-react'

interface AdminPaginationProps {
  page: number
  pageSize: number
  total: number
  onPageChange: (page: number) => void
}

/** Reusable across every paginated admin list (customers, KYC queue, applications, loans). */
export function AdminPagination({ page, pageSize, total, onPageChange }: AdminPaginationProps) {
  const totalPages = Math.max(1, Math.ceil(total / pageSize))
  if (totalPages <= 1) return null

  return (
    <div className="flex items-center justify-between gap-3 text-sm text-charcoal-600">
      <span>
        Page {page} of {totalPages} ({total} total)
      </span>
      <div className="flex items-center gap-2">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          className="flex items-center gap-1 rounded-lg border border-charcoal-200 px-2.5 py-1.5 disabled:cursor-not-allowed disabled:opacity-40 hover:bg-ivory-100 cursor-pointer"
        >
          <ChevronLeft className="size-4" /> Prev
        </button>
        <button
          type="button"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
          className="flex items-center gap-1 rounded-lg border border-charcoal-200 px-2.5 py-1.5 disabled:cursor-not-allowed disabled:opacity-40 hover:bg-ivory-100 cursor-pointer"
        >
          Next <ChevronRight className="size-4" />
        </button>
      </div>
    </div>
  )
}
