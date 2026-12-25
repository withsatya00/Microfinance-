import {
  LayoutDashboard,
  Users,
  ClipboardList,
  Share2,
  BadgeIndianRupee,
  History,
  BarChart3,
  Bell,
  LifeBuoy,
  User,
} from 'lucide-react'
import type { PortalNavItem } from './customerNavigation'

export const dsaNavItems: PortalNavItem[] = [
  { to: '/partner/dashboard', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/partner/leads', label: 'My Leads', icon: Users },
  { to: '/partner/applications', label: 'Loan Applications', icon: ClipboardList },
  { to: '/partner/referral', label: 'Referral Centre', icon: Share2 },
  { to: '/partner/commissions', label: 'My Commissions', icon: BadgeIndianRupee },
  { to: '/partner/payouts', label: 'Payout History', icon: History },
  { to: '/partner/performance', label: 'Performance', icon: BarChart3 },
  { to: '/partner/notifications', label: 'Notifications', icon: Bell },
  { to: '/partner/support', label: 'Support', icon: LifeBuoy },
  { to: '/partner/profile', label: 'Profile', icon: User },
]

export const dsaBottomNavItems: PortalNavItem[] = [
  { to: '/partner/dashboard', label: 'Home', icon: LayoutDashboard, end: true },
  { to: '/partner/leads', label: 'Leads', icon: Users },
  { to: '/partner/referral', label: 'Referral', icon: Share2 },
  { to: '/partner/commissions', label: 'Earnings', icon: BadgeIndianRupee },
  { to: '/partner/profile', label: 'Profile', icon: User },
]
