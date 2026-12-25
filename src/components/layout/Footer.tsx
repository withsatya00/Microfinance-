import { Mail, MapPin, Phone } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Logo } from './Logo'
import { loanProducts } from '../../data/products'
import { useLanguage } from '../../context/LanguageContext'
import { COMPANY_NAME, DEMO_DISCLAIMER } from '../../utils/constants'

export function Footer() {
  const { t } = useLanguage()
  const year = new Date().getFullYear()

  return (
    <footer className="border-t border-charcoal-100 bg-white">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <Logo />
            <p className="mt-4 text-sm leading-relaxed text-charcoal-500">
              {t('footer', 'tagline')}
            </p>
          </div>

          <div>
            <h3 className="font-heading text-sm font-semibold text-charcoal-900">
              {t('footer', 'quickLinks')}
            </h3>
            <ul className="mt-4 space-y-2 text-sm text-charcoal-500">
              <li>
                <Link to="/about" className="hover:text-primary-700">
                  About Us
                </Link>
              </li>
              <li>
                <Link to="/emi-calculator" className="hover:text-primary-700">
                  EMI Calculator
                </Link>
              </li>
              <li>
                <Link to="/eligibility-checker" className="hover:text-primary-700">
                  Eligibility Checker
                </Link>
              </li>
              <li>
                <Link to="/branch-locator" className="hover:text-primary-700">
                  Branch Locator
                </Link>
              </li>
              <li>
                <Link to="/careers" className="hover:text-primary-700">
                  Careers
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="font-heading text-sm font-semibold text-charcoal-900">
              {t('footer', 'products')}
            </h3>
            <ul className="mt-4 space-y-2 text-sm text-charcoal-500">
              {loanProducts.map((product) => (
                <li key={product.slug}>
                  <Link
                    to={`/products/${product.slug}`}
                    className="hover:text-primary-700"
                  >
                    {product.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="font-heading text-sm font-semibold text-charcoal-900">
              {t('footer', 'contactUs')}
            </h3>
            <ul className="mt-4 space-y-3 text-sm text-charcoal-500">
              <li className="flex items-start gap-2">
                <MapPin
                  className="mt-0.5 size-4 shrink-0 text-primary-700"
                  aria-hidden="true"
                />
                <span>Gomti Nagar, Lucknow, Uttar Pradesh, India</span>
              </li>
              <li className="flex items-center gap-2">
                <Phone className="size-4 shrink-0 text-primary-700" aria-hidden="true" />
                <span>1800-123-4567 (Toll-free, demo)</span>
              </li>
              <li className="flex items-center gap-2">
                <Mail className="size-4 shrink-0 text-primary-700" aria-hidden="true" />
                <span>support@techvunex-demo.in</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col gap-3 border-t border-charcoal-100 pt-6 text-xs text-charcoal-500 sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {year} {COMPANY_NAME}. {t('footer', 'rights')}
          </p>
          <p className="font-medium text-gold-600">{t('footer', 'demoNotice')}</p>
        </div>
        <p className="mt-3 text-[11px] leading-relaxed text-charcoal-300">
          {DEMO_DISCLAIMER}
        </p>
      </div>
    </footer>
  )
}
