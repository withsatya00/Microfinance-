export interface NavLink {
  to: string
  labelKey: string
}

export const primaryNavLinks: NavLink[] = [
  { to: '/', labelKey: 'home' },
  { to: '/about', labelKey: 'about' },
  { to: '/products', labelKey: 'products' },
  { to: '/emi-calculator', labelKey: 'emiCalculator' },
  { to: '/eligibility-checker', labelKey: 'eligibility' },
  { to: '/branch-locator', labelKey: 'branches' },
  { to: '/careers', labelKey: 'careers' },
  { to: '/contact', labelKey: 'contact' },
]
