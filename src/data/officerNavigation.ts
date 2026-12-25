import {
  LayoutDashboard,
  Users,
  Users2,
  Building2,
  UserCheck,
  MapPinned,
  Wallet,
  FileBarChart,
  FileCheck,
  BadgeIndianRupee,
  CheckSquare,
  Banknote,
  HandCoins,
  User,
  Bell,
} from 'lucide-react'
import type { PortalNavItem } from './customerNavigation'

export const officerNavItems: PortalNavItem[] = [
  { to: '/officer/dashboard', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/officer/leads', label: 'Leads', icon: Users },
  { to: '/officer/customers', label: 'Customers', icon: UserCheck },
  { to: '/officer/centres', label: 'Centres', icon: Building2 },
  { to: '/officer/groups', label: 'Groups', icon: Users2 },
  { to: '/officer/visits', label: 'Field Visits', icon: MapPinned },
  { to: '/officer/tasks', label: 'Tasks', icon: CheckSquare },
  { to: '/officer/collections', label: 'Collections', icon: Wallet },
  { to: '/officer/collections/reports', label: 'Collection Reports', icon: FileBarChart },
  { to: '/officer/cash-deposits', label: 'Cash Deposits', icon: Banknote },
  { to: '/officer/promises', label: 'Promise to Pay', icon: HandCoins },
  { to: '/officer/applications', label: 'Applications', icon: FileCheck },
  { to: '/officer/commissions', label: 'Commissions', icon: BadgeIndianRupee },
  { to: '/officer/notifications', label: 'Notifications', icon: Bell },
  { to: '/officer/profile', label: 'Profile', icon: User },
]

export const officerBottomNavItems: PortalNavItem[] = [
  { to: '/officer/dashboard', label: 'Home', icon: LayoutDashboard, end: true },
  { to: '/officer/leads', label: 'Leads', icon: Users },
  { to: '/officer/visits', label: 'Visits', icon: MapPinned },
  { to: '/officer/applications', label: 'Apps', icon: FileCheck },
  { to: '/officer/profile', label: 'Profile', icon: User },
]
