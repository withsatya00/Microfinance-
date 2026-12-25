import { useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { AdminSidebar } from '../components/admin/AdminSidebar'
import { AdminTopbar } from '../components/admin/AdminTopbar'
import { PortalMobileDrawer } from '../components/portal/PortalMobileDrawer'
import { ToastContainer } from '../components/ui/Toast'
import { adminNavItems } from '../data/adminNavigation'

const pageTitles: Record<string, string> = {
  '/admin/dashboard': 'Dashboard',
  '/admin/customers': 'Customers',
  '/admin/kyc': 'KYC Verification Queue',
  '/admin/applications': 'Loan Applications',
  '/admin/loans': 'Loans',
  '/admin/products': 'Loan Products',
}

function resolveTitle(pathname: string): string {
  if (pageTitles[pathname]) return pageTitles[pathname]
  if (pathname.startsWith('/admin/customers/')) return 'Customer Details'
  if (pathname.startsWith('/admin/applications/')) return 'Application Details'
  if (pathname.startsWith('/admin/loans/')) return 'Loan Details'
  return 'Admin Portal'
}

function resolveBreadcrumbs(pathname: string): { label: string; to?: string }[] {
  return [{ label: 'Admin', to: '/admin/dashboard' }, { label: resolveTitle(pathname) }]
}

export function AdminPortalLayout() {
  const [isDrawerOpen, setIsDrawerOpen] = useState(false)
  const location = useLocation()

  return (
    <div className="flex min-h-screen bg-ivory-100">
      <AdminSidebar />
      <PortalMobileDrawer open={isDrawerOpen} onClose={() => setIsDrawerOpen(false)} navItems={adminNavItems} />

      <div className="flex min-h-screen min-w-0 flex-1 flex-col">
        <AdminTopbar onMenuClick={() => setIsDrawerOpen(true)} breadcrumbs={resolveBreadcrumbs(location.pathname)} />
        <main className="flex-1 px-4 py-6 sm:px-6">
          <Outlet />
        </main>
      </div>

      <ToastContainer />
    </div>
  )
}
