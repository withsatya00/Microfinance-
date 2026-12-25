import { useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { PortalSidebar } from '../components/portal/PortalSidebar'
import { DsaTopbar } from '../components/portal/DsaTopbar'
import { PortalMobileDrawer } from '../components/portal/PortalMobileDrawer'
import { PortalBottomNav } from '../components/portal/PortalBottomNav'
import { ToastContainer } from '../components/ui/Toast'
import { ChatWidget } from '../components/chat/ChatWidget'
import { dsaNavItems, dsaBottomNavItems } from '../data/dsaNavigation'

const pageTitles: Record<string, string> = {
  '/partner/dashboard': 'Dashboard',
  '/partner/leads': 'My Leads',
  '/partner/applications': 'Loan Applications',
  '/partner/referral': 'Referral Centre',
  '/partner/commissions': 'My Commissions',
  '/partner/payouts': 'Payout History',
  '/partner/performance': 'Performance',
  '/partner/notifications': 'Notifications',
  '/partner/support': 'Support',
  '/partner/profile': 'Profile',
}

function resolveTitle(pathname: string): string {
  if (pageTitles[pathname]) return pageTitles[pathname]
  if (pathname.startsWith('/partner/support/')) return 'Support Ticket'
  return 'Partner Portal'
}

export function DsaPortalLayout() {
  const [isDrawerOpen, setIsDrawerOpen] = useState(false)
  const location = useLocation()

  return (
    <div className="flex min-h-screen bg-ivory-100">
      <PortalSidebar navItems={dsaNavItems} />
      <PortalMobileDrawer open={isDrawerOpen} onClose={() => setIsDrawerOpen(false)} navItems={dsaNavItems} />

      <div className="flex min-h-screen min-w-0 flex-1 flex-col">
        <DsaTopbar onMenuClick={() => setIsDrawerOpen(true)} title={resolveTitle(location.pathname)} />
        <main className="flex-1 px-4 py-6 pb-24 sm:px-6 lg:pb-6">
          <Outlet />
        </main>
      </div>

      <PortalBottomNav navItems={dsaBottomNavItems} />
      <ToastContainer />
      <ChatWidget scope="dsa" title="Partner Assistant" />
    </div>
  )
}
