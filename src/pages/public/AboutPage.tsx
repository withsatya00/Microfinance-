import { Eye, Handshake, ShieldCheck, Target, Users2 } from 'lucide-react'
import { PageHeader } from '../../components/layout/PageHeader'
import { Card } from '../../components/ui/Card'
import { ButtonLink } from '../../components/ui/ButtonLink'

const values = [
  {
    icon: ShieldCheck,
    title: 'Integrity',
    description:
      'We disclose terms transparently and never promise guaranteed approvals.',
  },
  {
    icon: Handshake,
    title: 'Respect',
    description:
      'Every customer interaction is conducted with dignity, regardless of loan size.',
  },
  {
    icon: Target,
    title: 'Responsibility',
    description:
      'Loan sizing is based on repayment capacity, assessed through fair credit checks.',
  },
  {
    icon: Users2,
    title: 'Community',
    description: 'We invest in financial literacy for the communities we serve.',
  },
]

const milestones = [
  {
    year: '2014',
    text: 'TechvUnex Microfinance founded with a single branch in Lucknow (illustrative).',
  },
  {
    year: '2017',
    text: 'Expanded Joint Liability Group lending to 5 states (illustrative).',
  },
  {
    year: '2020',
    text: 'Introduced digital loan tracking for existing customers (illustrative).',
  },
  {
    year: '2024',
    text: 'Crossed 180 branches across North and Central India (illustrative).',
  },
]

export function AboutPage() {
  return (
    <div>
      <PageHeader
        title="About TechvUnex Microfinance"
        subtitle="Building responsible, transparent access to credit for underserved communities across India."
        breadcrumbItems={[{ label: 'About Us' }]}
      />

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-2">
          <Card>
            <div className="flex size-11 items-center justify-center rounded-lg bg-primary-50 text-primary-700">
              <Eye className="size-5" aria-hidden="true" />
            </div>
            <h2 className="mt-4 font-heading text-lg font-semibold text-charcoal-900">
              Our Vision
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-charcoal-500">
              To be a trusted microfinance partner that enables small businesses,
              women-led groups and farming households to build sustainable livelihoods
              through responsible access to credit.
            </p>
          </Card>
          <Card>
            <div className="flex size-11 items-center justify-center rounded-lg bg-primary-50 text-primary-700">
              <Target className="size-5" aria-hidden="true" />
            </div>
            <h2 className="mt-4 font-heading text-lg font-semibold text-charcoal-900">
              Our Mission
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-charcoal-500">
              Deliver transparent loan products with clear terms, fair assessment
              practices and doorstep field support — never compromising responsible
              lending standards for growth.
            </p>
          </Card>
        </div>
      </section>

      <section className="bg-white py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <h2 className="text-center font-heading text-2xl font-bold text-charcoal-900">
            What We Stand For
          </h2>
          <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {values.map((value) => (
              <div key={value.title} className="flex flex-col items-center text-center">
                <div className="flex size-12 items-center justify-center rounded-full bg-primary-50 text-primary-700">
                  <value.icon className="size-6" aria-hidden="true" />
                </div>
                <h3 className="mt-3 font-heading text-base font-semibold text-charcoal-900">
                  {value.title}
                </h3>
                <p className="mt-2 text-sm text-charcoal-500">{value.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <h2 className="text-center font-heading text-2xl font-bold text-charcoal-900">
          Our Journey
        </h2>
        <div className="mx-auto mt-8 flex max-w-3xl flex-col gap-4">
          {milestones.map((milestone) => (
            <div
              key={milestone.year}
              className="flex gap-4 rounded-xl border border-charcoal-100 bg-white p-5"
            >
              <span className="font-heading text-lg font-bold text-primary-700">
                {milestone.year}
              </span>
              <p className="text-sm text-charcoal-500">{milestone.text}</p>
            </div>
          ))}
        </div>
        <p className="mx-auto mt-4 max-w-3xl text-center text-xs text-charcoal-300">
          All figures and milestones on this page are illustrative, created for this demo
          presentation.
        </p>
      </section>

      <section className="bg-primary-50 py-12 text-center">
        <h2 className="font-heading text-xl font-bold text-charcoal-900 sm:text-2xl">
          Want to know more about our loan products?
        </h2>
        <div className="mt-5">
          <ButtonLink to="/products">Explore Loan Products</ButtonLink>
        </div>
      </section>
    </div>
  )
}
