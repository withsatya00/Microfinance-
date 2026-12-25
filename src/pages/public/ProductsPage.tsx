import { Banknote, Sprout, Tractor, Users, Wheat } from 'lucide-react'
import { PageHeader } from '../../components/layout/PageHeader'
import { Card } from '../../components/ui/Card'
import { ButtonLink } from '../../components/ui/ButtonLink'
import { LoadingState } from '../../components/ui/StateViews'
import { ApiErrorState } from '../../components/ui/ApiErrorState'
import { useAsync } from '../../hooks/useAsync'
import { publicApi } from '../../lib/publicApi'
import { formatCurrencyINR } from '../../utils/format'

const productIcons = [Banknote, Users, Sprout, Users, Wheat, Tractor]

export function ProductsPage() {
  const { data: products, loading, error, retry } = useAsync(() => publicApi.listProducts(), [])

  return (
    <div>
      <PageHeader
        title="Loan Products"
        subtitle="Explore our five loan categories, each designed for a specific need and repayment pattern."
        breadcrumbItems={[{ label: 'Loan Products' }]}
      />

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        {loading && <LoadingState label="Loading loan products..." />}
        {error && <ApiErrorState error={error} onRetry={retry} />}

        {products && (
          <>
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {products.map((product, index) => {
                const Icon = productIcons[index % productIcons.length]
                return (
                  <Card key={product.slug} className="flex flex-col">
                    <div className="flex size-11 items-center justify-center rounded-lg bg-primary-50 text-primary-700">
                      <Icon className="size-5" aria-hidden="true" />
                    </div>
                    <h2 className="mt-4 font-heading text-lg font-semibold text-charcoal-900">
                      {product.name}
                    </h2>
                    <p className="mt-1.5 text-sm text-charcoal-500">{product.tagline}</p>

                    <dl className="mt-4 space-y-1.5 text-xs text-charcoal-500">
                      <div className="flex justify-between gap-2">
                        <dt>Loan Amount</dt>
                        <dd className="font-medium text-charcoal-900">
                          {formatCurrencyINR(product.loanAmountMin)} –{' '}
                          {formatCurrencyINR(product.loanAmountMax)}
                        </dd>
                      </div>
                      <div className="flex justify-between gap-2">
                        <dt>Tenure</dt>
                        <dd className="font-medium text-charcoal-900">
                          {product.tenureMonthsMin} – {product.tenureMonthsMax} months
                        </dd>
                      </div>
                    </dl>

                    <ButtonLink to={`/products/${product.slug}`} size="sm" className="mt-5">
                      View Details
                    </ButtonLink>
                  </Card>
                )
              })}
            </div>

            <p className="mt-8 text-center text-xs text-charcoal-300">
              Loan amount, tenure and rate ranges shown are indicative. Final terms depend on
              internal credit assessment and are not guaranteed.
            </p>
          </>
        )}
      </section>
    </div>
  )
}
