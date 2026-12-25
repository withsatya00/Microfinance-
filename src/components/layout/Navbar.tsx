import { useState } from 'react'
import { Languages, LogIn, Menu, X } from 'lucide-react'
import { NavLink } from 'react-router-dom'
import { Logo } from './Logo'
import { ButtonLink } from '../ui/ButtonLink'
import { primaryNavLinks } from '../../data/navigation'
import { useLanguage } from '../../context/LanguageContext'
import { cn } from '../../utils/cn'

export function Navbar() {
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const { language, toggleLanguage, t } = useLanguage()

  const closeMenu = () => setIsMenuOpen(false)

  return (
    <header className="sticky top-0 z-40 border-b border-charcoal-100 bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Logo />

        <nav className="hidden items-center gap-1 lg:flex" aria-label="Primary">
          {primaryNavLinks.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.to === '/'}
              className={({ isActive }) =>
                cn(
                  'rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                  isActive
                    ? 'text-primary-700 bg-primary-50'
                    : 'text-charcoal-700 hover:bg-ivory-100 hover:text-primary-700',
                )
              }
            >
              {t('nav', link.labelKey)}
            </NavLink>
          ))}
        </nav>

        <div className="hidden items-center gap-2 lg:flex">
          <button
            type="button"
            onClick={toggleLanguage}
            className="flex items-center gap-1.5 rounded-lg border border-charcoal-100 px-3 py-2 text-sm font-medium text-charcoal-700 hover:bg-ivory-100 cursor-pointer"
            aria-label="Toggle language"
          >
            <Languages className="size-4" aria-hidden="true" />
            {language === 'en' ? 'हिंदी' : 'English'}
          </button>
          <ButtonLink
            to="/login"
            variant="outline"
            size="sm"
            className="flex items-center gap-1.5"
          >
            <LogIn className="size-4" aria-hidden="true" />
            {t('nav', 'login')}
          </ButtonLink>
          <ButtonLink to="/apply" size="sm">
            {t('nav', 'applyNow')}
          </ButtonLink>
        </div>

        <button
          type="button"
          className="flex items-center justify-center rounded-lg p-2 text-charcoal-700 hover:bg-ivory-100 lg:hidden cursor-pointer"
          onClick={() => setIsMenuOpen((open) => !open)}
          aria-expanded={isMenuOpen}
          aria-controls="mobile-menu"
          aria-label={isMenuOpen ? 'Close menu' : 'Open menu'}
        >
          {isMenuOpen ? <X className="size-6" /> : <Menu className="size-6" />}
        </button>
      </div>

      {isMenuOpen && (
        <div id="mobile-menu" className="border-t border-charcoal-100 bg-white lg:hidden">
          <nav className="flex flex-col gap-1 px-4 py-3" aria-label="Mobile">
            {primaryNavLinks.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.to === '/'}
                onClick={closeMenu}
                className={({ isActive }) =>
                  cn(
                    'rounded-lg px-3 py-2.5 text-sm font-medium',
                    isActive
                      ? 'text-primary-700 bg-primary-50'
                      : 'text-charcoal-700 hover:bg-ivory-100',
                  )
                }
              >
                {t('nav', link.labelKey)}
              </NavLink>
            ))}

            <button
              type="button"
              onClick={toggleLanguage}
              className="mt-1 flex items-center gap-1.5 rounded-lg border border-charcoal-100 px-3 py-2.5 text-sm font-medium text-charcoal-700 cursor-pointer"
            >
              <Languages className="size-4" aria-hidden="true" />
              {language === 'en' ? 'हिंदी में देखें' : 'View in English'}
            </button>

            <div className="mt-2 flex gap-2">
              <ButtonLink
                to="/login"
                variant="outline"
                onClick={closeMenu}
                className="flex-1"
              >
                {t('nav', 'login')}
              </ButtonLink>
              <ButtonLink to="/apply" onClick={closeMenu} className="flex-1">
                {t('nav', 'applyNow')}
              </ButtonLink>
            </div>
          </nav>
        </div>
      )}
    </header>
  )
}
