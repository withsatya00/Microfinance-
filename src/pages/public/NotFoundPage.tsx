import { Calculator, Home, MapPin, Search } from 'lucide-react'
import { ButtonLink } from '../../components/ui/ButtonLink'
import { Card } from '../../components/ui/Card'
import { Reveal } from '../../components/ui/Reveal'

const quickLinks = [
  { to: '/products', icon: Search, label: 'Browse Loan Products' },
  { to: '/emi-calculator', icon: Calculator, label: 'EMI Calculator' },
  { to: '/branch-locator', icon: MapPin, label: 'Find a Branch' },
]

export function NotFoundPage() {
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-xl flex-col items-center justify-center px-4 py-16 text-center">
      <Reveal className="flex flex-col items-center">
        <span className="font-heading text-6xl font-extrabold text-primary-700">404</span>
        <h1 className="mt-4 font-heading text-2xl font-bold text-charcoal-900">
          This page could not be found
        </h1>
        <p className="mt-2 text-sm text-charcoal-500">
          The page you are looking for may have been moved, renamed, or does not exist in
          this demo site. Try going back to the homepage or exploring our loan products.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <ButtonLink to="/" className="flex items-center gap-2">
            <Home className="size-4" aria-hidden="true" />
            Back to Home
          </ButtonLink>
          <ButtonLink to="/products" variant="outline" className="flex items-center gap-2">
            <Search className="size-4" aria-hidden="true" />
            Browse Products
          </ButtonLink>
        </div>
      </Reveal>

      <Reveal delayMs={80} className="mt-10 w-full">
        <Card>
          <p className="text-xs font-medium uppercase tracking-wide text-charcoal-500">
            Or try one of these
          </p>
          <div className="mt-3 flex flex-col gap-2 sm:flex-row">
            {quickLinks.map((link) => {
              const Icon = link.icon
              return (
                <ButtonLink
                  key={link.to}
                  to={link.to}
                  variant="outline"
                  size="sm"
                  className="flex flex-1 items-center justify-center gap-1.5"
                >
                  <Icon className="size-3.5" aria-hidden="true" />
                  {link.label}
                </ButtonLink>
              )
            })}
          </div>
        </Card>
      </Reveal>
    </div>
  )
}
