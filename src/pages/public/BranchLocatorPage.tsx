import { useState } from 'react'
import { MapPin, Phone, Clock3, Search } from 'lucide-react'
import { PageHeader } from '../../components/layout/PageHeader'
import { Card } from '../../components/ui/Card'
import { Input } from '../../components/ui/FormField'
import { Reveal } from '../../components/ui/Reveal'
import { EmptyState, LoadingState } from '../../components/ui/StateViews'
import { ApiErrorState } from '../../components/ui/ApiErrorState'
import { useAsync } from '../../hooks/useAsync'
import { publicApi } from '../../lib/publicApi'
import { latLngToMapPosition } from '../../utils/format'
import { cn } from '../../utils/cn'

export function BranchLocatorPage() {
  const [query, setQuery] = useState('')
  const [selectedId, setSelectedId] = useState<string | undefined>()
  const { data: branches, loading, error, retry } = useAsync(() => publicApi.listBranches(), [])

  const filteredBranches = (branches ?? []).filter((branch) => {
    const term = query.trim().toLowerCase()
    if (!term) return true
    return (
      branch.city.toLowerCase().includes(term) ||
      branch.state.toLowerCase().includes(term) ||
      branch.name.toLowerCase().includes(term)
    )
  })

  const activeId = selectedId ?? branches?.[0]?.id
  const selectedBranch = filteredBranches.find((branch) => branch.id === activeId)

  return (
    <div>
      <PageHeader
        title="Branch Locator"
        subtitle="Find a TechvUnex branch near you. Map shown is a stylised placeholder for this demo."
        breadcrumbItems={[{ label: 'Branch Locator' }]}
      />

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <Reveal>
          <Card className="mb-6 max-w-md">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-charcoal-300" />
              <Input
                id="branch-search"
                placeholder="Search by city or state"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                className="pl-9"
              />
            </div>
          </Card>
        </Reveal>

        {loading && <LoadingState label="Loading branches..." />}
        {error && <ApiErrorState error={error} onRetry={retry} />}

        {branches && (
          <Reveal delayMs={60}>
            {selectedBranch && (
              <Card variant="accent" className="mb-6 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-xs text-charcoal-500">Selected Branch</p>
                  <h3 className="mt-0.5 font-heading text-base font-semibold text-charcoal-900">
                    {selectedBranch.name}
                  </h3>
                  <p className="mt-1 text-sm text-charcoal-500">{selectedBranch.address}</p>
                </div>
                <div className="flex flex-col gap-1 text-sm text-charcoal-700 sm:text-right">
                  <span className="flex items-center gap-1.5 sm:justify-end">
                    <Phone className="size-3.5 shrink-0" aria-hidden="true" />
                    {selectedBranch.phone}
                  </span>
                  <span className="flex items-center gap-1.5 sm:justify-end">
                    <Clock3 className="size-3.5 shrink-0" aria-hidden="true" />
                    {selectedBranch.hours}
                  </span>
                </div>
              </Card>
            )}

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
              <div className="relative h-80 overflow-hidden rounded-xl border border-charcoal-100 bg-primary-50 lg:col-span-3 lg:h-auto">
                <div
                  className="absolute inset-0 opacity-40"
                  style={{
                    backgroundImage:
                      'linear-gradient(to right, rgba(27,94,60,0.12) 1px, transparent 1px), linear-gradient(to bottom, rgba(27,94,60,0.12) 1px, transparent 1px)',
                    backgroundSize: '32px 32px',
                  }}
                  aria-hidden="true"
                />
                <p className="absolute left-3 top-3 rounded-md bg-white/90 px-2.5 py-1 text-[11px] font-medium text-charcoal-500">
                  Illustrative map placeholder — not a live map
                </p>
                {filteredBranches.map((branch) => {
                  const position = latLngToMapPosition(branch.lat, branch.lng)
                  return (
                    <button
                      key={branch.id}
                      type="button"
                      onClick={() => setSelectedId(branch.id)}
                      aria-label={`Select ${branch.name}`}
                      className="absolute flex -translate-x-1/2 -translate-y-full flex-col items-center cursor-pointer"
                      style={{ top: position.top, left: position.left }}
                    >
                      <span
                        className={cn(
                          'flex size-8 items-center justify-center rounded-full border-2 border-white shadow-md transition-transform',
                          activeId === branch.id
                            ? 'scale-110 bg-gold-400 text-charcoal-900'
                            : 'bg-primary-700 text-white',
                        )}
                      >
                        <MapPin className="size-4" aria-hidden="true" />
                      </span>
                    </button>
                  )
                })}
              </div>

              <div className="flex flex-col gap-3 lg:col-span-2">
                {filteredBranches.length === 0 ? (
                  <EmptyState
                    icon={<Search className="size-6" aria-hidden="true" />}
                    title="No branches found"
                    description="Try searching with a different city or state name."
                  />
                ) : (
                  filteredBranches.map((branch) => (
                    <Card
                      key={branch.id}
                      interactive
                      onClick={() => setSelectedId(branch.id)}
                      className={cn(
                        selectedBranch?.id === branch.id &&
                          'border-primary-700 ring-1 ring-primary-700',
                      )}
                    >
                      <h3 className="font-heading text-sm font-semibold text-charcoal-900">
                        {branch.name}
                      </h3>
                      <p className="mt-1 flex items-start gap-1.5 text-xs text-charcoal-500">
                        <MapPin className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                        {branch.address}
                      </p>
                      <p className="mt-1.5 flex items-center gap-1.5 text-xs text-charcoal-500">
                        <Phone className="size-3.5 shrink-0" aria-hidden="true" />
                        {branch.phone}
                      </p>
                      <p className="mt-1.5 flex items-center gap-1.5 text-xs text-charcoal-500">
                        <Clock3 className="size-3.5 shrink-0" aria-hidden="true" />
                        {branch.hours}
                      </p>
                    </Card>
                  ))
                )}
              </div>
            </div>
          </Reveal>
        )}
      </section>
    </div>
  )
}
