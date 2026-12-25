import { CheckCircle2, FileText, ListChecks } from 'lucide-react'
import { Navigate, useParams } from 'react-router-dom'
import { PageHeader } from '../../components/layout/PageHeader'
import { Card } from '../../components/ui/Card'
import { ButtonLink } from '../../components/ui/ButtonLink'
import { LoadingState } from '../../components/ui/StateViews'
import { ApiErrorState } from '../../components/ui/ApiErrorState'
import { useAsync } from '../../hooks/useAsync'
import { publicApi } from '../../lib/publicApi'
import { getProductBySlug } from '../../data/products'
import { formatCurrencyINR } from '../../utils/format'

export function ProductDetailPage() {
  const { slug } = useParams<{ slug: string }>()
  const {
    data: product,
    loading,
    error,
    retry,
  } = useAsync(() => publicApi.getProduct(slug ?? ''), [slug])

  const localContent = slug ? getProductBySlug(slug) : undefined

  if (error?.kind === 'not_found') {
    return <Navigate to="/products" replace />
  }

  return (
    <div>
      <PageHeader
        title={product?.name ?? 'Loan Product'}
        subtitle={product?.tagline ?? ''}
        breadcrumbItems={[
          { label: 'Loan Products', to: '/products' },
          { label: product?.name ?? 'Details' },
        ]}
        actions={
          <ButtonLink to="/eligibility-checker" size="md">
            Check Eligibility
          </ButtonLink>
        }
      />

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        {loading && <LoadingState label="Loading product details..." />}
        {error && <ApiErrorState error={error} onRetry={retry} />}

        {product && (
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
            <div className="lg:col-span-2">
              <Card>
                <h2 className="font-heading text-lg font-semibold text-charcoal-900">Overview</h2>
                <p className="mt-2 text-sm leading-relaxed text-charcoal-500">
                  {product.description}
                </p>

                {localContent && (
                  <>
                    <h3 className="mt-6 flex items-center gap-2 font-heading text-base font-semibold text-charcoal-900">
                      <CheckCircle2 className="size-4 text-primary-700" aria-hidden="true" />
                      Key Features
                    </h3>
                    <ul className="mt-3 space-y-2">
                      {localContent.features.map((feature) => (
                        <li key={feature} className="flex items-start gap-2 text-sm text-charcoal-700">
                          <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-gold-400" />
                          {feature}
                        </li>
                      ))}
                    </ul>

                    <h3 className="mt-6 flex items-center gap-2 font-heading text-base font-semibold text-charcoal-900">
                      <ListChecks className="size-4 text-primary-700" aria-hidden="true" />
                      Application Process
                    </h3>
                    <ol className="mt-3 space-y-2">
                      {localContent.processSteps.map((step, index) => (
                        <li key={step} className="flex items-start gap-3 text-sm text-charcoal-700">
                          <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-primary-50 text-xs font-semibold text-primary-700">
                            {index + 1}
                          </span>
                          {step}
                        </li>
                      ))}
                    </ol>

                    <h3 className="mt-6 flex items-center gap-2 font-heading text-base font-semibold text-charcoal-900">
                      <FileText className="size-4 text-primary-700" aria-hidden="true" />
                      Documents Required
                    </h3>
                    <ul className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {localContent.documentsRequired.map((doc) => (
                        <li key={doc} className="rounded-lg bg-ivory-100 px-3 py-2 text-xs text-charcoal-700">
                          {doc}
                        </li>
                      ))}
                    </ul>
                  </>
                )}
              </Card>
            </div>

            <div className="flex flex-col gap-5">
              <Card>
                <h3 className="font-heading text-base font-semibold text-charcoal-900">
                  Indicative Terms
                </h3>
                <dl className="mt-4 space-y-3 text-sm">
                  <div className="flex justify-between gap-3">
                    <dt className="text-charcoal-500">Loan Amount</dt>
                    <dd className="text-right font-medium text-charcoal-900">
                      {formatCurrencyINR(product.loanAmountMin)} –{' '}
                      {formatCurrencyINR(product.loanAmountMax)}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-charcoal-500">Tenure</dt>
                    <dd className="text-right font-medium text-charcoal-900">
                      {product.tenureMonthsMin} – {product.tenureMonthsMax} months
                    </dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-charcoal-500">Interest Rate</dt>
                    <dd className="text-right font-medium text-charcoal-900">
                      {product.indicativeRateMin}% – {product.indicativeRateMax}% p.a.
                    </dd>
                  </div>
                </dl>
              </Card>

              {localContent && (
                <Card>
                  <h3 className="font-heading text-base font-semibold text-charcoal-900">
                    Ideal For
                  </h3>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {localContent.idealFor.map((item) => (
                      <span
                        key={item}
                        className="rounded-md bg-primary-50 px-2.5 py-1 text-xs font-medium text-primary-700"
                      >
                        {item}
                      </span>
                    ))}
                  </div>
                </Card>
              )}

              <ButtonLink to="/apply" size="lg" className="w-full justify-center">
                Apply for {product.name}
              </ButtonLink>
              <ButtonLink to="/products" variant="outline" size="sm" className="w-full justify-center">
                Back to Products
              </ButtonLink>
            </div>
          </div>
        )}

        {product && (
          <p className="mt-8 text-xs text-charcoal-300">
            Rates and amounts are indicative and subject to internal credit assessment. This
            is not a guarantee of approval or disbursement.
          </p>
        )}
      </section>
    </div>
  )
}
