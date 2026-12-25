import {
  LayoutDashboard,
  Users,
  UserCheck,
  MapPinned,
  Wallet,
  FileCheck,
  BadgeIndianRupee,
  User,
} from 'lucide-react'
import type { PortalNavItem } from './customerNavigation'

export const officerNavItems: PortalNavItem[] = [
  { to: '/officer/dashboard', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/officer/leads', label: 'Leads', icon: Users },
  { to: '/officer/customers', label: 'Customers', icon: UserCheck },
  { to: '/officer/visits', label: 'Field Visits', icon: MapPinned },
  { to: '/officer/collections', label: 'Collections', icon: Wallet },
  { to: '/officer/applications', label: 'Applications', icon: FileCheck },
  { to: '/officer/commissions', label: 'Commissions', icon: BadgeIndianRupee },
  { to: '/officer/profile', label: 'Profile', icon: User },
]

export const officerBottomNavItems: PortalNavItem[] = [
  { to: '/officer/dashboard', label: 'Home', icon: LayoutDashboard, end: true },
  { to: '/officer/leads', label: 'Leads', icon: Users },
  { to: '/officer/visits', label: 'Visits', icon: MapPinned },
  { to: '/officer/applications', label: 'Apps', icon: FileCheck },
  { to: '/officer/profile', label: 'Profile', icon: User },
]
