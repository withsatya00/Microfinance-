import {
  LayoutDashboard,
  Landmark,
  Wallet,
  FileCheck,
  LifeBuoy,
  User,
  type LucideIcon,
} from 'lucide-react'

export interface PortalNavItem {
  to: string
  label: string
  icon: LucideIcon
  end?: boolean
}

export const customerNavItems: PortalNavItem[] = [
  { to: '/customer/dashboard', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/customer/loans', label: 'My Loans', icon: Landmark },
  { to: '/customer/payments', label: 'Payments', icon: Wallet },
  { to: '/customer/documents', label: 'KYC & Documents', icon: FileCheck },
  { to: '/customer/support', label: 'Support', icon: LifeBuoy },
  { to: '/customer/profile', label: 'Profile', icon: User },
]

export const customerBottomNavItems: PortalNavItem[] = [
  { to: '/customer/dashboard', label: 'Home', icon: LayoutDashboard, end: true },
  { to: '/customer/loans', label: 'Loans', icon: Landmark },
  { to: '/customer/payments', label: 'Payments', icon: Wallet },
  { to: '/customer/support', label: 'Support', icon: LifeBuoy },
  { to: '/customer/profile', label: 'Profile', icon: User },
]
