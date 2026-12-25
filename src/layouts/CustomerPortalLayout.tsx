import { useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { PortalSidebar } from '../components/portal/PortalSidebar'
import { PortalTopbar } from '../components/portal/PortalTopbar'
import { PortalMobileDrawer } from '../components/portal/PortalMobileDrawer'
import { PortalBottomNav } from '../components/portal/PortalBottomNav'
import { ToastContainer } from '../components/ui/Toast'
import { ChatWidget } from '../components/chat/ChatWidget'
import { customerNavItems, customerBottomNavItems } from '../data/customerNavigation'

const pageTitles: Record<string, string> = {
  '/customer/dashboard': 'Dashboard',
  '/customer/loans': 'My Loans',
  '/customer/applications': 'My Applications',
  '/customer/payments': 'Payments',
  '/customer/documents': 'KYC & Documents',
  '/customer/support': 'Support',
  '/customer/profile': 'Profile',
  '/customer/notifications': 'Notifications',
  '/customer/group': 'My Group',
}

function resolveTitle(pathname: string): string {
  if (pageTitles[pathname]) return pageTitles[pathname]
  if (pathname.startsWith('/customer/loans/apply')) return 'Apply for Loan'
  if (pathname.startsWith('/customer/loans/')) return 'Loan Details'
  if (pathname.startsWith('/customer/applications/')) return 'Application Details'
  if (pathname.startsWith('/customer/support/')) return 'Support Ticket'
  return 'Customer Portal'
}

export function CustomerPortalLayout() {
  const [isDrawerOpen, setIsDrawerOpen] = useState(false)
  const location = useLocation()

  return (
    <div className="flex min-h-screen bg-ivory-100">
      <PortalSidebar navItems={customerNavItems} />
      <PortalMobileDrawer
        open={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        navItems={customerNavItems}
      />

      <div className="flex min-h-screen min-w-0 flex-1 flex-col">
        <PortalTopbar
          onMenuClick={() => setIsDrawerOpen(true)}
          title={resolveTitle(location.pathname)}
        />
        <main className="flex-1 px-4 py-6 pb-24 sm:px-6 lg:pb-6">
          <Outlet />
        </main>
      </div>

      <PortalBottomNav navItems={customerBottomNavItems} />
      <ToastContainer />
      <ChatWidget scope="customer" title="My Assistant" />
    </div>
  )
}
