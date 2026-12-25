import { LayoutDashboard, Users, FileCheck2, Package, ClipboardList, Landmark, type LucideIcon } from 'lucide-react'

export interface AdminNavItem {
  to: string
  label: string
  icon: LucideIcon
  end?: boolean
  /** Permission required to see/use this item. Omit for an item every admin role can access (there are none of those beyond the dashboard today). */
  permission?: string
}

// Phase 12.2 adds real pages for customers, KYC, loan products, applications
// and loans — each nav entry only appears once its page is actually built,
// same discipline as Phase 12.1's single Dashboard entry. Every other
// module named in the overall admin brief (commissions, cash reconciliation,
// DSA approvals, branch/centre management, automation, communication, audit
// log) still has a fully working *backend* only — no nav entry until its
// page ships in a later phase.
export const adminNavItems: AdminNavItem[] = [
  { to: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard, end: true, permission: 'dashboard.view' },
  { to: '/admin/customers', label: 'Customers', icon: Users, permission: 'customers.view' },
  { to: '/admin/kyc', label: 'KYC Queue', icon: FileCheck2, permission: 'kyc.view' },
  { to: '/admin/applications', label: 'Applications', icon: ClipboardList, permission: 'applications.view' },
  { to: '/admin/loans', label: 'Loans', icon: Landmark, permission: 'loans.view' },
  { to: '/admin/products', label: 'Loan Products', icon: Package, permission: 'products.view' },
]
