import { Banknote, Calculator, Sprout, Tractor, Users, Wheat } from 'lucide-react'
import { PageHeader } from '../../components/layout/PageHeader'
import { Card } from '../../components/ui/Card'
import { ButtonLink } from '../../components/ui/ButtonLink'
import { Reveal } from '../../components/ui/Reveal'
import { LoadingState } from '../../components/ui/StateViews'
import { ApiErrorState } from '../../components/ui/ApiErrorState'
import { useAsync } from '../../hooks/useAsync'
import { publicApi } from '../../lib/publicApi'
import { formatCurrencyINR } from '../../utils/format'

const productIcons = [Banknote, Users, Sprout, Users, Wheat, Tractor]

export function ProductsPage() {
  const {
    data: products,
    loading,
    error,
    retry,
  } = useAsync(() => publicApi.listProducts(), [])

  return (
    <div>
      <PageHeader
        title="Loan Products"
        subtitle="Explore our five loan categories, each designed for a specific need and repayment pattern."
        breadcrumbItems={[{ label: 'Loan Products' }]}
        actions={
          <ButtonLink
            to="/eligibility-checker"
            variant="outline"
            className="flex items-center gap-2"
          >
            <Calculator className="size-4" aria-hidden="true" />
            Check Eligibility
          </ButtonLink>
        }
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
                  <Reveal key={product.slug} delayMs={index * 60}>
                    <Card interactive className="flex h-full flex-col">
                      <div className="flex size-11 items-center justify-center rounded-lg bg-primary-50 text-primary-700">
                        <Icon className="size-5" aria-hidden="true" />
                      </div>
                      <h2 className="mt-4 font-heading text-lg font-semibold text-charcoal-900">
                        {product.name}
                      </h2>
                      <p className="mt-1.5 flex-1 text-sm text-charcoal-500">
                        {product.tagline}
                      </p>

                      <dl className="mt-4 space-y-1.5 border-t border-charcoal-100 pt-4 text-xs text-charcoal-500">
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
                        <div className="flex justify-between gap-2">
                          <dt>Rate (indicative)</dt>
                          <dd className="font-medium text-gold-600">
                            {product.indicativeRateMin}% – {product.indicativeRateMax}%
                            p.a.
                          </dd>
                        </div>
                      </dl>

                      <div className="mt-5 flex gap-2">
                        <ButtonLink
                          to={`/products/${product.slug}`}
                          variant="outline"
                          size="sm"
                          className="flex-1 justify-center"
                        >
                          View Details
                        </ButtonLink>
                        <ButtonLink
                          to="/apply"
                          size="sm"
                          className="flex-1 justify-center"
                        >
                          Apply
                        </ButtonLink>
                      </div>
                    </Card>
                  </Reveal>
                )
              })}
            </div>

            <Reveal delayMs={100}>
              <div className="mt-10 flex flex-col items-center gap-4 rounded-xl border border-charcoal-100 bg-ivory-200/60 px-6 py-8 text-center sm:flex-row sm:justify-between sm:text-left">
                <div>
                  <h3 className="font-heading text-base font-semibold text-charcoal-900">
                    Not sure which loan fits you?
                  </h3>
                  <p className="mt-1 text-sm text-charcoal-500">
                    Use our EMI calculator and eligibility checker to compare options
                    before you apply.
                  </p>
                </div>
                <div className="flex shrink-0 gap-2">
                  <ButtonLink to="/emi-calculator" variant="outline" size="sm">
                    EMI Calculator
                  </ButtonLink>
                  <ButtonLink to="/eligibility-checker" size="sm">
                    Check Eligibility
                  </ButtonLink>
                </div>
              </div>
            </Reveal>

            <p className="mt-6 text-center text-xs text-charcoal-300">
              Loan amount, tenure and rate ranges shown are indicative. Final terms depend
              on internal credit assessment and are not guaranteed.
            </p>
          </>
        )}
      </section>
    </div>
  )
}
