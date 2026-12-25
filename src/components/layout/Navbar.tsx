import { useEffect, useState } from 'react'
import { ChevronDown, Languages, LogIn, Menu, X } from 'lucide-react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { Logo } from './Logo'
import { ButtonLink } from '../ui/ButtonLink'
import { simpleNavLinks, resourceNavLinks } from '../../data/navigation'
import { loanProducts } from '../../data/products'
import { useLanguage } from '../../context/LanguageContext'
import { cn } from '../../utils/cn'

export function Navbar() {
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const [openDropdown, setOpenDropdown] = useState<'products' | 'resources' | null>(null)
  const [isScrolled, setIsScrolled] = useState(false)
  const { language, toggleLanguage, t } = useLanguage()
  const location = useLocation()

  const isHome = location.pathname === '/'
  const isBlended = isHome && !isScrolled

  useEffect(() => {
    if (!isHome) return
    const onScroll = () => setIsScrolled(window.scrollY > 32)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [isHome])

  const closeMenu = () => setIsMenuOpen(false)

  const linkClass = (isActive: boolean) =>
    cn(
      'gold-underline rounded-lg px-3 py-2 text-sm font-medium transition-colors',
      isActive && 'gold-underline-active',
      isBlended
        ? isActive
          ? 'text-white'
          : 'text-white/85 hover:text-white'
        : isActive
          ? 'text-primary-700'
          : 'text-charcoal-700 hover:text-primary-700',
    )

  return (
    <header
      className={cn(
        'sticky top-0 z-40 transition-all duration-300',
        isBlended
          ? 'border-b border-transparent bg-primary-900'
          : 'border-b border-charcoal-100 bg-white/95 shadow-soft backdrop-blur',
      )}
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Logo onDark={isBlended} />

        <nav className="hidden items-center gap-1 lg:flex" aria-label="Primary">
          {simpleNavLinks.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.to === '/'}
              className={({ isActive }) => linkClass(isActive)}
            >
              {t('nav', link.labelKey)}
            </NavLink>
          ))}

          <div
            className="relative"
            onMouseEnter={() => setOpenDropdown('products')}
            onMouseLeave={() => setOpenDropdown(null)}
          >
            <button
              type="button"
              className={cn(
                'flex items-center gap-1 rounded-lg px-3 py-2 text-sm font-medium transition-colors cursor-pointer',
                isBlended ? 'text-white/85 hover:text-white' : 'text-charcoal-700 hover:text-primary-700',
              )}
              aria-expanded={openDropdown === 'products'}
            >
              {t('nav', 'products')}
              <ChevronDown className="size-3.5" aria-hidden="true" />
            </button>
            {openDropdown === 'products' && (
              <div className="animate-fade-up absolute left-0 top-full w-72 rounded-xl border border-charcoal-100 bg-white p-2 shadow-elevated">
                {loanProducts.map((product) => (
                  <Link
                    key={product.slug}
                    to={`/products/${product.slug}`}
                    className="block rounded-lg px-3 py-2.5 text-sm text-charcoal-700 hover:bg-primary-50 hover:text-primary-700"
                  >
                    <span className="block font-medium">{product.name}</span>
                    <span className="block text-xs text-charcoal-500">{product.tagline}</span>
                  </Link>
                ))}
                <Link
                  to="/products"
                  className="mt-1 block rounded-lg px-3 py-2 text-sm font-semibold text-primary-700 hover:bg-primary-50"
                >
                  View All Products →
                </Link>
              </div>
            )}
          </div>

          <div
            className="relative"
            onMouseEnter={() => setOpenDropdown('resources')}
            onMouseLeave={() => setOpenDropdown(null)}
          >
            <button
              type="button"
              className={cn(
                'flex items-center gap-1 rounded-lg px-3 py-2 text-sm font-medium transition-colors cursor-pointer',
                isBlended ? 'text-white/85 hover:text-white' : 'text-charcoal-700 hover:text-primary-700',
              )}
              aria-expanded={openDropdown === 'resources'}
            >
              Resources
              <ChevronDown className="size-3.5" aria-hidden="true" />
            </button>
            {openDropdown === 'resources' && (
              <div className="animate-fade-up absolute left-0 top-full w-60 rounded-xl border border-charcoal-100 bg-white p-2 shadow-elevated">
                {resourceNavLinks.map((link) => (
                  <Link
                    key={link.to}
                    to={link.to}
                    className="block rounded-lg px-3 py-2.5 text-sm text-charcoal-700 hover:bg-primary-50 hover:text-primary-700"
                  >
                    {t('nav', link.labelKey)}
                  </Link>
                ))}
              </div>
            )}
          </div>
        </nav>

        <div className="hidden items-center gap-2 lg:flex">
          <button
            type="button"
            onClick={toggleLanguage}
            className={cn(
              'flex items-center gap-1.5 rounded-lg border px-3 py-2 text-sm font-medium cursor-pointer transition-colors',
              isBlended
                ? 'border-white/30 text-white/90 hover:bg-white/10'
                : 'border-charcoal-100 text-charcoal-700 hover:bg-ivory-100',
            )}
            aria-label="Toggle language"
          >
            <Languages className="size-4" aria-hidden="true" />
            {language === 'en' ? 'हिंदी' : 'English'}
          </button>
          <ButtonLink
            to="/login"
            variant="outline"
            size="sm"
            className={cn(
              'flex items-center gap-1.5',
              isBlended && 'border-white/40 text-white hover:bg-white/10',
            )}
          >
            <LogIn className="size-4" aria-hidden="true" />
            {t('nav', 'login')}
          </ButtonLink>
          <ButtonLink to="/apply" size="sm" variant="secondary">
            {t('nav', 'applyNow')}
          </ButtonLink>
        </div>

        <button
          type="button"
          className={cn(
            'flex items-center justify-center rounded-lg p-2 lg:hidden cursor-pointer',
            isBlended ? 'text-white hover:bg-white/10' : 'text-charcoal-700 hover:bg-ivory-100',
          )}
          onClick={() => setIsMenuOpen((open) => !open)}
          aria-expanded={isMenuOpen}
          aria-controls="mobile-menu"
          aria-label={isMenuOpen ? 'Close menu' : 'Open menu'}
        >
          {isMenuOpen ? <X className="size-6" /> : <Menu className="size-6" />}
        </button>
      </div>

      {isMenuOpen && (
        <div
          id="mobile-menu"
          className="animate-drawer-slide border-t border-charcoal-100 bg-white lg:hidden"
        >
          <nav className="flex flex-col gap-1 px-4 py-3" aria-label="Mobile">
            <p className="px-3 pt-1 text-[11px] font-semibold uppercase tracking-wide text-charcoal-300">
              Menu
            </p>
            {simpleNavLinks.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.to === '/'}
                onClick={closeMenu}
                className={({ isActive }) =>
                  cn(
                    'rounded-lg px-3 py-2.5 text-sm font-medium',
                    isActive ? 'bg-primary-50 text-primary-700' : 'text-charcoal-700 hover:bg-ivory-100',
                  )
                }
              >
                {t('nav', link.labelKey)}
              </NavLink>
            ))}

            <p className="mt-2 px-3 pt-1 text-[11px] font-semibold uppercase tracking-wide text-charcoal-300">
              Loan Products
            </p>
            <NavLink
              to="/products"
              onClick={closeMenu}
              className={({ isActive }) =>
                cn(
                  'rounded-lg px-3 py-2.5 text-sm font-medium',
                  isActive ? 'bg-primary-50 text-primary-700' : 'text-charcoal-700 hover:bg-ivory-100',
                )
              }
            >
              {t('nav', 'products')}
            </NavLink>

            <p className="mt-2 px-3 pt-1 text-[11px] font-semibold uppercase tracking-wide text-charcoal-300">
              Resources
            </p>
            {resourceNavLinks.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                onClick={closeMenu}
                className={({ isActive }) =>
                  cn(
                    'rounded-lg px-3 py-2.5 text-sm font-medium',
                    isActive ? 'bg-primary-50 text-primary-700' : 'text-charcoal-700 hover:bg-ivory-100',
                  )
                }
              >
                {t('nav', link.labelKey)}
              </NavLink>
            ))}

            <button
              type="button"
              onClick={toggleLanguage}
              className="mt-2 flex items-center gap-1.5 rounded-lg border border-charcoal-100 px-3 py-2.5 text-sm font-medium text-charcoal-700 cursor-pointer"
            >
              <Languages className="size-4" aria-hidden="true" />
              {language === 'en' ? 'हिंदी में देखें' : 'View in English'}
            </button>

            <div className="mt-2 flex gap-2">
              <ButtonLink to="/login" variant="outline" onClick={closeMenu} className="flex-1">
                {t('nav', 'login')}
              </ButtonLink>
              <ButtonLink to="/apply" variant="secondary" onClick={closeMenu} className="flex-1">
                {t('nav', 'applyNow')}
              </ButtonLink>
            </div>
          </nav>
        </div>
      )}
    </header>
  )
}
