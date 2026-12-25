import {
  Banknote,
  CheckCircle2,
  HandCoins,
  ShieldCheck,
  Sprout,
  Tractor,
  Users,
  Wheat,
} from 'lucide-react'
import { ButtonLink } from '../../components/ui/ButtonLink'
import { Card } from '../../components/ui/Card'
import { loanProducts } from '../../data/products'
import { DEMO_DISCLAIMER } from '../../utils/constants'

const impactStats = [
  { label: 'Active Members Served (illustrative)', value: '2,40,000+' },
  { label: 'Branches Across States (illustrative)', value: '180+' },
  { label: 'Loans Disbursed To Date (illustrative)', value: '₹1,850 Cr+' },
  { label: 'Women Borrowers (illustrative)', value: '68%' },
]

const whyChooseUs = [
  {
    icon: ShieldCheck,
    title: 'Transparent Terms',
    description:
      'Clear, upfront disclosure of interest rates, fees and repayment schedules — no hidden charges.',
  },
  {
    icon: Users,
    title: 'Community-First Approach',
    description:
      'Field officers trained to support rural and semi-urban communities with respect and financial literacy.',
  },
  {
    icon: HandCoins,
    title: 'Responsible Lending',
    description:
      'Loan amounts are sized to repayment capacity through credit assessment — never guaranteed approvals.',
  },
]

const processSteps = [
  {
    title: 'Check Eligibility',
    description: 'Use our indicative EMI and eligibility tools online.',
  },
  {
    title: 'Submit Application',
    description: 'Apply online or visit your nearest branch with documents.',
  },
  {
    title: 'Verification',
    description: 'A field officer verifies details as part of our assessment process.',
  },
  {
    title: 'Approval & Disbursement',
    description: 'Upon internal approval, funds are disbursed to your account.',
  },
]

const productIcons = [Banknote, Users, Sprout, Users, Wheat, Tractor]

export function HomePage() {
  return (
    <div>
      <section className="bg-primary-900 text-white">
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-10 px-4 py-16 sm:px-6 lg:grid-cols-2 lg:px-8 lg:py-24">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full bg-primary-800 px-3 py-1 text-xs font-medium text-gold-200">
              Trusted Microfinance Partner
            </span>
            <h1 className="mt-4 font-heading text-3xl font-extrabold leading-tight sm:text-4xl lg:text-5xl">
              Responsible financing for India&apos;s small businesses and families
            </h1>
            <p className="mt-4 max-w-xl text-sm text-primary-100 sm:text-base">
              TechvUnex Microfinance offers business, personal, gold, group and
              agriculture loans designed around real repayment capacity — backed by
              transparent terms and doorstep field support.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <ButtonLink to="/apply" size="lg" variant="secondary">
                Apply Now
              </ButtonLink>
              <ButtonLink
                to="/emi-calculator"
                size="lg"
                variant="outline"
                className="border-white/40 text-white hover:bg-white/10"
              >
                Calculate EMI
              </ButtonLink>
            </div>
            <p className="mt-6 text-xs text-primary-200">{DEMO_DISCLAIMER}</p>
          </div>

          <div className="grid grid-cols-2 gap-4">
            {impactStats.map((stat) => (
              <div key={stat.label} className="rounded-xl bg-white/10 p-5 backdrop-blur">
                <p className="font-heading text-2xl font-bold text-white sm:text-3xl">
                  {stat.value}
                </p>
                <p className="mt-1 text-xs text-primary-100">{stat.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-2 text-center">
          <h2 className="font-heading text-2xl font-bold text-charcoal-900 sm:text-3xl">
            Loan Products Built Around You
          </h2>
          <p className="mx-auto max-w-2xl text-sm text-charcoal-500 sm:text-base">
            Five focused loan categories covering business, personal, gold-backed, group
            and agricultural financing needs.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {loanProducts.map((product, index) => {
            const Icon = productIcons[index % productIcons.length]
            return (
              <Card key={product.slug} className="flex flex-col">
                <div className="flex size-11 items-center justify-center rounded-lg bg-primary-50 text-primary-700">
                  <Icon className="size-5" aria-hidden="true" />
                </div>
                <h3 className="mt-4 font-heading text-lg font-semibold text-charcoal-900">
                  {product.name}
                </h3>
                <p className="mt-1.5 flex-1 text-sm text-charcoal-500">
                  {product.tagline}
                </p>
                <p className="mt-3 text-xs font-medium text-gold-600">
                  {product.loanAmountRange}
                </p>
                <ButtonLink
                  to={`/products/${product.slug}`}
                  variant="ghost"
                  size="sm"
                  className="mt-4 justify-start px-0"
                >
                  View Details →
                </ButtonLink>
              </Card>
            )
          })}
        </div>
      </section>

      <section className="bg-white py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-2 text-center">
            <h2 className="font-heading text-2xl font-bold text-charcoal-900 sm:text-3xl">
              Why Choose TechvUnex
            </h2>
          </div>
          <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-3">
            {whyChooseUs.map((item) => (
              <div key={item.title} className="flex flex-col items-center text-center">
                <div className="flex size-12 items-center justify-center rounded-full bg-primary-50 text-primary-700">
                  <item.icon className="size-6" aria-hidden="true" />
                </div>
                <h3 className="mt-4 font-heading text-base font-semibold text-charcoal-900">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm text-charcoal-500">{item.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-2 text-center">
          <h2 className="font-heading text-2xl font-bold text-charcoal-900 sm:text-3xl">
            How It Works
          </h2>
        </div>
        <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {processSteps.map((step, index) => (
            <div
              key={step.title}
              className="relative rounded-xl border border-charcoal-100 bg-white p-5"
            >
              <span className="font-heading text-sm font-bold text-gold-500">
                Step {index + 1}
              </span>
              <h3 className="mt-2 font-heading text-base font-semibold text-charcoal-900">
                {step.title}
              </h3>
              <p className="mt-2 text-sm text-charcoal-500">{step.description}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-primary-50">
        <div className="mx-auto flex max-w-7xl flex-col items-center gap-4 px-4 py-14 text-center sm:px-6 lg:px-8">
          <CheckCircle2 className="size-8 text-primary-700" aria-hidden="true" />
          <h2 className="font-heading text-2xl font-bold text-charcoal-900 sm:text-3xl">
            Ready to check your eligibility?
          </h2>
          <p className="max-w-xl text-sm text-charcoal-500 sm:text-base">
            Get an indicative estimate in minutes — no documents needed for the
            preliminary check.
          </p>
          <ButtonLink to="/eligibility-checker" size="lg">
            Check Eligibility
          </ButtonLink>
        </div>
      </section>
    </div>
  )
}
