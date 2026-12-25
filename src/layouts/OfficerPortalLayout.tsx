import { useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { PortalSidebar } from '../components/portal/PortalSidebar'
import { OfficerTopbar } from '../components/portal/OfficerTopbar'
import { PortalMobileDrawer } from '../components/portal/PortalMobileDrawer'
import { PortalBottomNav } from '../components/portal/PortalBottomNav'
import { ToastContainer } from '../components/ui/Toast'
import { officerNavItems, officerBottomNavItems } from '../data/officerNavigation'

const pageTitles: Record<string, string> = {
  '/officer/dashboard': 'Dashboard',
  '/officer/leads': 'Leads',
  '/officer/customers': 'Customers',
  '/officer/visits': 'Field Visits',
  '/officer/collections': 'Collections',
  '/officer/applications': 'Applications',
  '/officer/commissions': 'Commissions & Referrals',
  '/officer/profile': 'Profile',
}

function resolveTitle(pathname: string): string {
  if (pageTitles[pathname]) return pageTitles[pathname]
  if (pathname.startsWith('/officer/leads/')) return 'Lead Details'
  if (pathname.startsWith('/officer/customers/')) return 'Customer Details'
  if (pathname.startsWith('/officer/visits/')) return 'Visit Details'
  if (pathname.startsWith('/officer/applications/')) return 'Application Details'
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

      <div className="flex min-h-screen flex-1 flex-col">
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
    </div>
  )
}
