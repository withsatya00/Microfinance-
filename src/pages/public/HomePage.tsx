import { useState } from 'react'
import {
  Banknote,
  Calculator,
  ChevronDown,
  Clock3,
  HandCoins,
  Landmark,
  MapPin,
  ShieldCheck,
  Sprout,
  Tractor,
  TrendingUp,
  Users,
  Wheat,
} from 'lucide-react'
import { ButtonLink } from '../../components/ui/ButtonLink'
import { Card } from '../../components/ui/Card'
import { Input } from '../../components/ui/FormField'
import { Badge } from '../../components/ui/Badge'
import { ProgressBar } from '../../components/ui/ProgressBar'
import { Reveal } from '../../components/ui/Reveal'
import { StatCounter } from '../../components/ui/StatCounter'
import { loanProducts } from '../../data/products'
import { branches } from '../../data/branches'
import { formatCurrencyINR } from '../../utils/format'
import { DEMO_DISCLAIMER } from '../../utils/constants'

const trustStrip = [
  { icon: ShieldCheck, label: 'Secure Process' },
  { icon: Landmark, label: 'Transparent Pricing' },
  { icon: HandCoins, label: 'Responsible Lending' },
  { icon: Users, label: 'Human Assistance' },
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
  { title: 'Check Eligibility', description: 'Use our indicative EMI and eligibility tools online.' },
  { title: 'Submit Application', description: 'Apply online or visit your nearest branch with documents.' },
  { title: 'Verification', description: 'A field officer verifies details as part of our assessment process.' },
  { title: 'Approval & Disbursement', description: 'Upon internal approval, funds are disbursed to your account.' },
]

const faqItems = [
  {
    question: 'Is TechvUnex a real lending platform?',
    answer:
      'No — this is a presentation demo built for TechvUnex Microfinance. No real loans, payments, KYC or credit checks take place anywhere on this site.',
  },
  {
    question: 'How is my EMI calculated?',
    answer:
      'EMI is calculated using the standard reducing-balance formula based on principal, annual interest rate and tenure. Use our EMI Calculator for an illustrative estimate.',
  },
  {
    question: 'Can I repay my loan early?',
    answer:
      'In a real product, most TechvUnex loans would allow prepayment after an initial lock-in period, typically without heavy penalty. Terms would be confirmed at the time of agreement.',
  },
  {
    question: 'What documents are usually required?',
    answer:
      'Typically identity proof, address proof, a recent photograph, and product-specific documents such as business proof or land records. Each product page lists its indicative document checklist.',
  },
  {
    question: 'How do I reach a field officer or branch?',
    answer:
      'Use the Branch Locator to find your nearest branch, or submit an enquiry through Apply Now and a field officer would be assigned to follow up.',
  },
]

const productIcons = [Banknote, Users, Sprout, Users, Wheat, Tractor]

function PreviewEmiCalculator() {
  const [principal, setPrincipal] = useState('500000')
  const [rate, setRate] = useState('18')
  const [tenure, setTenure] = useState('24')

  const p = Number(principal) || 0
  const r = (Number(rate) || 0) / 12 / 100
  const n = Number(tenure) || 1
  const emi = r === 0 ? p / n : (p * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1)

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
      <Card>
        <div className="flex items-center gap-2">
          <Calculator className="size-5 text-primary-700" aria-hidden="true" />
          <h3 className="font-heading text-base font-semibold text-charcoal-900">
            Quick EMI Preview
          </h3>
        </div>
        <div className="mt-5 flex flex-col gap-4">
          <Input
            id="home-emi-principal"
            label="Loan Amount (₹)"
            inputMode="decimal"
            value={principal}
            onChange={(e) => setPrincipal(e.target.value.replace(/[^\d]/g, ''))}
          />
          <Input
            id="home-emi-rate"
            label="Interest Rate (% p.a.)"
            inputMode="decimal"
            value={rate}
            onChange={(e) => setRate(e.target.value.replace(/[^\d.]/g, ''))}
          />
          <Input
            id="home-emi-tenure"
            label="Tenure (months)"
            inputMode="numeric"
            value={tenure}
            onChange={(e) => setTenure(e.target.value.replace(/[^\d]/g, ''))}
          />
        </div>
      </Card>

      <Card variant="dark" className="flex flex-col justify-between">
        <div>
          <p className="text-sm text-primary-100">Estimated Monthly EMI</p>
          <p className="mt-2 font-heading text-4xl font-extrabold">
            {Number.isFinite(emi) && emi > 0 ? formatCurrencyINR(emi) : '—'}
          </p>
          <p className="mt-4 text-sm text-primary-100">
            For {formatCurrencyINR(p)} over {tenure || 0} months at {rate || 0}% p.a.
          </p>
        </div>
        <div className="mt-6 flex flex-col gap-3">
          <ButtonLink to="/emi-calculator" variant="secondary" className="justify-center">
            Open Full Calculator
          </ButtonLink>
          <p className="text-xs text-primary-200">
            Illustrative preview only — see the full EMI Calculator for a detailed,
            validated breakdown.
          </p>
        </div>
      </Card>
    </div>
  )
}

export function HomePage() {
  const [openFaq, setOpenFaq] = useState<number | null>(0)

  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden bg-primary-900 text-white">
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage:
              'radial-gradient(circle at 1px 1px, white 1px, transparent 0)',
            backgroundSize: '28px 28px',
          }}
          aria-hidden="true"
        />
        <div className="relative mx-auto grid max-w-7xl grid-cols-1 items-center gap-12 px-4 py-16 sm:px-6 lg:grid-cols-2 lg:py-28 lg:px-8">
          <div className="animate-fade-up">
            <span className="inline-flex items-center gap-2 rounded-full bg-primary-800 px-3 py-1 text-xs font-medium text-gold-200 ring-1 ring-inset ring-gold-400/20">
              Trusted Microfinance Partner
            </span>
            <h1 className="mt-5 font-heading text-4xl font-extrabold leading-[1.1] sm:text-5xl lg:text-[3.25rem]">
              Responsible financing for India&apos;s small businesses and families
            </h1>
            <p className="mt-5 max-w-xl text-base text-primary-100 sm:text-lg">
              TechvUnex Microfinance offers business, personal, gold, group and
              agriculture loans designed around real repayment capacity — backed by
              transparent terms and doorstep field support.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <ButtonLink to="/apply" size="lg" variant="secondary">
                Apply Now
              </ButtonLink>
              <ButtonLink
                to="/products"
                size="lg"
                variant="outline"
                className="border-white/40 text-white hover:bg-white/10"
              >
                Explore Products
              </ButtonLink>
            </div>
            <p className="mt-6 text-xs text-primary-200">{DEMO_DISCLAIMER}</p>
          </div>

          <div
            className="animate-fade-up hidden max-w-sm flex-col gap-4 lg:flex"
            style={{ animationDelay: '120ms' }}
          >
            <div className="flex w-fit items-center gap-2 self-start rounded-xl bg-white p-3.5 text-charcoal-900 shadow-elevated">
              <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary-50 text-primary-700">
                <Landmark className="size-4" aria-hidden="true" />
              </span>
              <div>
                <p className="font-heading text-sm font-bold leading-none">180+</p>
                <p className="mt-0.5 text-[11px] text-charcoal-500">Branches (illustrative)</p>
              </div>
            </div>

            <div className="rounded-2xl bg-white p-5 text-charcoal-900 shadow-floating">
              <div className="flex items-center justify-between">
                <p className="text-xs text-charcoal-500">Active Loan — Business Loan</p>
                <Badge variant="success">Active</Badge>
              </div>
              <p className="mt-2 font-heading text-2xl font-bold">{formatCurrencyINR(300000)}</p>
              <div className="mt-4">
                <ProgressBar percent={42} label="Repayment Progress" />
              </div>
              <div className="mt-4 flex items-center justify-between border-t border-charcoal-100 pt-3 text-xs text-charcoal-500">
                <span>Next EMI</span>
                <span className="font-semibold text-charcoal-900">
                  {formatCurrencyINR(15128)} • 10 Jan
                </span>
              </div>
            </div>

            <div className="flex w-fit items-center gap-2 self-end rounded-xl bg-white p-3.5 text-charcoal-900 shadow-elevated">
              <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-gold-50 text-gold-600">
                <Clock3 className="size-4" aria-hidden="true" />
              </span>
              <div>
                <p className="font-heading text-sm font-bold leading-none">Doorstep Visits</p>
                <p className="mt-0.5 text-[11px] text-charcoal-500">Field officers available</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Trust strip */}
      <section className="border-b border-charcoal-100 bg-white">
        <div className="mx-auto grid max-w-7xl grid-cols-2 gap-6 px-4 py-6 sm:px-6 lg:grid-cols-4 lg:px-8">
          {trustStrip.map((item) => (
            <div key={item.label} className="flex items-center justify-center gap-2 sm:justify-start">
              <item.icon className="size-4 shrink-0 text-primary-700" aria-hidden="true" />
              <span className="text-sm font-medium text-charcoal-700">{item.label}</span>
            </div>
          ))}
        </div>
      </section>

      {/* Loan products */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <Reveal className="flex flex-col gap-2 text-center" as="div">
          <h2 className="font-heading text-2xl font-bold text-charcoal-900 sm:text-3xl">
            Loan Products Built Around You
          </h2>
          <p className="mx-auto max-w-2xl text-sm text-charcoal-500 sm:text-base">
            Five focused loan categories covering business, personal, gold-backed, group
            and agricultural financing needs.
          </p>
        </Reveal>

        <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {loanProducts.map((product, index) => {
            const Icon = productIcons[index % productIcons.length]
            return (
              <Reveal key={product.slug} delayMs={index * 60}>
                <Card interactive className="flex h-full flex-col">
                  <div className="flex size-11 items-center justify-center rounded-lg bg-primary-50 text-primary-700">
                    <Icon className="size-5" aria-hidden="true" />
                  </div>
                  <h3 className="mt-4 font-heading text-lg font-semibold text-charcoal-900">
                    {product.name}
                  </h3>
                  <p className="mt-1.5 flex-1 text-sm text-charcoal-500">{product.tagline}</p>
                  <div className="mt-3 flex items-center justify-between text-xs">
                    <span className="font-medium text-gold-600">{product.loanAmountRange}</span>
                    <span className="text-charcoal-500">{product.tenureRange}</span>
                  </div>
                  <div className="mt-4 flex gap-2">
                    <ButtonLink
                      to={`/products/${product.slug}`}
                      variant="outline"
                      size="sm"
                      className="flex-1 justify-center"
                    >
                      View Details
                    </ButtonLink>
                    <ButtonLink to="/apply" size="sm" className="flex-1 justify-center">
                      Apply
                    </ButtonLink>
                  </div>
                </Card>
              </Reveal>
            )
          })}
        </div>
      </section>

      {/* EMI calculator preview */}
      <section className="bg-white py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Reveal className="flex flex-col gap-2 text-center">
            <h2 className="font-heading text-2xl font-bold text-charcoal-900 sm:text-3xl">
              See Your Estimated EMI Instantly
            </h2>
            <p className="mx-auto max-w-2xl text-sm text-charcoal-500 sm:text-base">
              Adjust the numbers below for a quick, illustrative monthly instalment estimate.
            </p>
          </Reveal>
          <Reveal className="mt-10" delayMs={100}>
            <PreviewEmiCalculator />
          </Reveal>
        </div>
      </section>

      {/* Why choose us */}
      <section className="bg-ivory-200/60 py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Reveal className="flex flex-col gap-2 text-center">
            <h2 className="font-heading text-2xl font-bold text-charcoal-900 sm:text-3xl">
              Why Choose TechvUnex
            </h2>
          </Reveal>
          <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-3">
            {whyChooseUs.map((item, index) => (
              <Reveal key={item.title} delayMs={index * 80}>
                <div className="flex flex-col items-center text-center">
                  <div className="flex size-12 items-center justify-center rounded-full bg-primary-50 text-primary-700">
                    <item.icon className="size-6" aria-hidden="true" />
                  </div>
                  <h3 className="mt-4 font-heading text-base font-semibold text-charcoal-900">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm text-charcoal-500">{item.description}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <Reveal className="flex flex-col gap-2 text-center">
          <h2 className="font-heading text-2xl font-bold text-charcoal-900 sm:text-3xl">
            How It Works
          </h2>
        </Reveal>
        <div className="relative mt-12 grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
          <div className="absolute top-6 right-0 left-0 hidden h-px bg-charcoal-100 lg:block" aria-hidden="true" />
          {processSteps.map((step, index) => (
            <Reveal key={step.title} delayMs={index * 90}>
              <div className="relative flex flex-col items-center text-center lg:items-start lg:text-left">
                <span className="relative z-10 flex size-12 items-center justify-center rounded-full bg-primary-700 font-heading text-base font-bold text-white shadow-soft">
                  {index + 1}
                </span>
                <h3 className="mt-4 font-heading text-base font-semibold text-charcoal-900">
                  {step.title}
                </h3>
                <p className="mt-2 text-sm text-charcoal-500">{step.description}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* Statistics */}
      <section className="bg-primary-900 py-16 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Reveal className="text-center">
            <h2 className="font-heading text-2xl font-bold sm:text-3xl">Our Impact So Far</h2>
            <p className="mt-2 text-sm text-primary-100">
              Illustrative figures for presentation purposes only.
            </p>
          </Reveal>
          <div className="mt-10 grid grid-cols-2 gap-8 lg:grid-cols-4">
            <StatCounter value={240000} suffix="+" label="Active Members Served" />
            <StatCounter value={180} suffix="+" label="Branches Across States" />
            <StatCounter
              value={1850}
              prefix="₹"
              suffix=" Cr+"
              label="Loans Disbursed To Date"
            />
            <StatCounter value={68} suffix="%" label="Women Borrowers" />
          </div>
        </div>
      </section>

      {/* Field service / branch network */}
      <section className="bg-white py-16">
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-10 px-4 sm:px-6 lg:grid-cols-2 lg:px-8">
          <Reveal>
            <h2 className="font-heading text-2xl font-bold text-charcoal-900 sm:text-3xl">
              Support That Comes to Your Doorstep
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-charcoal-500 sm:text-base">
              Our field officers visit customers directly for verification, document
              collection and repayment support — so you don&apos;t always need to travel
              to a branch. Every branch is staffed with trained relationship managers who
              can walk you through loan options in person.
            </p>
            <ul className="mt-6 flex flex-col gap-3 text-sm text-charcoal-700">
              <li className="flex items-center gap-2">
                <TrendingUp className="size-4 shrink-0 text-primary-700" aria-hidden="true" />
                Dedicated field officer for application follow-up
              </li>
              <li className="flex items-center gap-2">
                <MapPin className="size-4 shrink-0 text-primary-700" aria-hidden="true" />
                Branches across multiple states (illustrative network)
              </li>
              <li className="flex items-center gap-2">
                <Users className="size-4 shrink-0 text-primary-700" aria-hidden="true" />
                In-person support for group and agriculture loans
              </li>
            </ul>
            <div className="mt-7">
              <ButtonLink to="/branch-locator" variant="outline" className="flex w-fit items-center gap-2">
                <MapPin className="size-4" aria-hidden="true" />
                Find a Branch Near You
              </ButtonLink>
            </div>
          </Reveal>

          <Reveal delayMs={100}>
            <div className="flex flex-col gap-3">
              {branches.slice(0, 3).map((branch) => (
                <div
                  key={branch.id}
                  className="flex items-center justify-between rounded-xl border border-charcoal-100 bg-ivory-50 p-4"
                >
                  <div>
                    <p className="text-sm font-semibold text-charcoal-900">{branch.name}</p>
                    <p className="text-xs text-charcoal-500">
                      {branch.city}, {branch.state}
                    </p>
                  </div>
                  <Badge variant="neutral">{branch.hours.split(',')[0]}</Badge>
                </div>
              ))}
            </div>
          </Reveal>
        </div>
      </section>

      {/* FAQ */}
      <section className="bg-ivory-200/60 py-16">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          <Reveal className="text-center">
            <h2 className="font-heading text-2xl font-bold text-charcoal-900 sm:text-3xl">
              Frequently Asked Questions
            </h2>
          </Reveal>
          <Reveal delayMs={80}>
            <div className="mt-8 flex flex-col divide-y divide-charcoal-100 rounded-xl border border-charcoal-100 bg-white px-5 shadow-soft">
              {faqItems.map((faq, index) => (
                <div key={faq.question} className="py-4">
                  <button
                    type="button"
                    onClick={() => setOpenFaq(openFaq === index ? null : index)}
                    className="flex w-full items-center justify-between gap-3 text-left cursor-pointer"
                    aria-expanded={openFaq === index}
                  >
                    <span className="font-medium text-charcoal-900">{faq.question}</span>
                    <ChevronDown
                      className={`size-4 shrink-0 text-charcoal-500 transition-transform duration-200 ${
                        openFaq === index ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {openFaq === index && (
                    <p className="animate-fade-up mt-2 text-sm text-charcoal-500">{faq.answer}</p>
                  )}
                </div>
              ))}
            </div>
          </Reveal>
        </div>
      </section>

      {/* Final CTA */}
      <section className="relative overflow-hidden bg-primary-900">
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.06]"
          style={{
            backgroundImage: 'radial-gradient(circle at 1px 1px, white 1px, transparent 0)',
            backgroundSize: '24px 24px',
          }}
          aria-hidden="true"
        />
        <Reveal className="relative mx-auto flex max-w-4xl flex-col items-center gap-4 px-4 py-16 text-center text-white sm:px-6 lg:px-8">
          <h2 className="font-heading text-2xl font-bold sm:text-3xl">
            Ready to take the next step?
          </h2>
          <p className="max-w-xl text-sm text-primary-100 sm:text-base">
            Apply in minutes, or check your indicative eligibility first — our field team
            will guide you the rest of the way.
          </p>
          <div className="mt-2 flex flex-wrap justify-center gap-3">
            <ButtonLink to="/apply" size="lg" variant="secondary">
              Apply Now
            </ButtonLink>
            <ButtonLink
              to="/eligibility-checker"
              size="lg"
              variant="outline"
              className="border-white/40 text-white hover:bg-white/10"
            >
              Check Eligibility
            </ButtonLink>
          </div>
        </Reveal>
      </section>
    </div>
  )
}
