import { useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { PortalSidebar } from '../components/portal/PortalSidebar'
import { OfficerTopbar } from '../components/portal/OfficerTopbar'
import { PortalMobileDrawer } from '../components/portal/PortalMobileDrawer'
import { PortalBottomNav } from '../components/portal/PortalBottomNav'
import { ToastContainer } from '../components/ui/Toast'
import { ChatWidget } from '../components/chat/ChatWidget'
import { officerNavItems, officerBottomNavItems } from '../data/officerNavigation'

const pageTitles: Record<string, string> = {
  '/officer/dashboard': 'Dashboard',
  '/officer/leads': 'Leads',
  '/officer/customers': 'Customers',
  '/officer/centres': 'Centres',
  '/officer/groups': 'Groups',
  '/officer/visits': 'Field Visits',
  '/officer/collections': 'Collections',
  '/officer/applications': 'Applications',
  '/officer/commissions': 'Commissions & Referrals',
  '/officer/profile': 'Profile',
  '/officer/tasks': 'Tasks',
  '/officer/work-reports': 'Daily Work Reports',
  '/officer/performance': 'Performance',
  '/officer/cash-deposits': 'Cash Deposits & Daily Closing',
  '/officer/promises': 'Promise to Pay',
}

function resolveTitle(pathname: string): string {
  if (pageTitles[pathname]) return pageTitles[pathname]
  if (pathname.startsWith('/officer/leads/')) return 'Lead Details'
  if (pathname.startsWith('/officer/customers/')) return 'Customer Details'
  if (pathname.startsWith('/officer/visits/')) return 'Visit Details'
  if (pathname.startsWith('/officer/applications/')) return 'Application Details'
  if (pathname.startsWith('/officer/centres/')) return 'Centre Details'
  if (pathname.startsWith('/officer/groups/')) return 'Group Details'
  if (pathname.startsWith('/officer/meetings/')) return 'Meeting Details'
  return 'Field Officer Portal'
}

export function OfficerPortalLayout() {
  const [isDrawerOpen, setIsDrawerOpen] = useState(false)
  const location = useLocation()

  return (
    <div className="flex min-h-screen bg-ivory-100">
      <PortalSidebar navItems={officerNavItems} />
      <PortalMobileDrawer
        open={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        navItems={officerNavItems}
      />

      <div className="flex min-h-screen min-w-0 flex-1 flex-col">
        <OfficerTopbar
          onMenuClick={() => setIsDrawerOpen(true)}
          title={resolveTitle(location.pathname)}
        />
        <main className="flex-1 px-4 py-6 pb-24 sm:px-6 lg:pb-6">
          <Outlet />
        </main>
      </div>

      <PortalBottomNav navItems={officerBottomNavItems} />
      <ToastContainer />
      <ChatWidget scope="officer" title="Officer Assistant" />
    </div>
  )
}
