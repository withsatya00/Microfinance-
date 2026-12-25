import type { ReactNode } from 'react'
import { EmptyState } from './StateViews'

export interface DataTableColumn<T> {
  key: string
  header: string
  render: (row: T) => ReactNode
  className?: string
}

interface DataTableProps<T> {
  columns: DataTableColumn<T>[]
  rows: T[]
  getRowKey: (row: T) => string
  emptyTitle?: string
  emptyDescription?: string
}

export function DataTable<T>({
  columns,
  rows,
  getRowKey,
  emptyTitle = 'No records found',
  emptyDescription,
}: DataTableProps<T>) {
  if (rows.length === 0) {
    return <EmptyState title={emptyTitle} description={emptyDescription} />
  }

  return (
    <div className="overflow-x-auto rounded-xl border border-charcoal-100 bg-white shadow-soft">
      <table className="w-full min-w-[640px] text-left text-sm">
        <thead className="border-b border-charcoal-100 bg-ivory-100">
          <tr>
            {columns.map((column) => (
              <th
                key={column.key}
                className="px-4 py-3.5 font-heading text-xs font-semibold uppercase tracking-wide text-charcoal-500"
              >
                {column.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr
              key={getRowKey(row)}
              className={`border-b border-charcoal-100 transition-colors last:border-0 hover:bg-primary-50/40 ${
                index % 2 === 1 ? 'bg-ivory-50/60' : ''
              }`}
            >
              {columns.map((column) => (
                <td
                  key={column.key}
                  className={`px-4 py-3.5 text-charcoal-700 ${column.className ?? ''}`}
                >
                  {column.render(row)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
