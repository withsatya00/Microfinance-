export interface NavLink {
  to: string
  labelKey: string
}

/** @deprecated kept for backward compatibility; Navbar now uses the grouped structure below. */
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

export const simpleNavLinks: NavLink[] = [
  { to: '/', labelKey: 'home' },
  { to: '/about', labelKey: 'about' },
]

export const resourceNavLinks: NavLink[] = [
  { to: '/emi-calculator', labelKey: 'emiCalculator' },
  { to: '/eligibility-checker', labelKey: 'eligibility' },
  { to: '/branch-locator', labelKey: 'branches' },
  { to: '/careers', labelKey: 'careers' },
  { to: '/contact', labelKey: 'contact' },
]
