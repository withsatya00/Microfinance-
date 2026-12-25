import { Routes, Route } from 'react-router-dom'
import { PublicLayout } from '../layouts/PublicLayout'
import { AuthLayout } from '../layouts/AuthLayout'
import { CustomerPortalLayout } from '../layouts/CustomerPortalLayout'
import { OfficerPortalLayout } from '../layouts/OfficerPortalLayout'
import { HomePage } from '../pages/public/HomePage'
import { AboutPage } from '../pages/public/AboutPage'
import { ProductsPage } from '../pages/public/ProductsPage'
import { ProductDetailPage } from '../pages/public/ProductDetailPage'
import { EmiCalculatorPage } from '../pages/public/EmiCalculatorPage'
import { EligibilityCheckerPage } from '../pages/public/EligibilityCheckerPage'
import { BranchLocatorPage } from '../pages/public/BranchLocatorPage'
import { CareersPage } from '../pages/public/CareersPage'
import { ContactPage } from '../pages/public/ContactPage'
import { ApplyPage } from '../pages/public/ApplyPage'
import { NotFoundPage } from '../pages/public/NotFoundPage'
import { LoginPage } from '../pages/auth/LoginPage'
import { ProtectedRoute } from './ProtectedRoute'
import { AdminDashboardPlaceholder } from '../pages/placeholder/AdminDashboardPlaceholder'
import { DashboardPage as CustomerDashboardPage } from '../pages/customer/DashboardPage'
import { LoansPage } from '../pages/customer/LoansPage'
import { LoanDetailPage } from '../pages/customer/LoanDetailPage'
import { ApplyLoanWizardPage } from '../pages/customer/ApplyLoanWizardPage'
import { DocumentsPage } from '../pages/customer/DocumentsPage'
import { PaymentsPage } from '../pages/customer/PaymentsPage'
import { SupportPage } from '../pages/customer/SupportPage'
import { SupportTicketDetailPage } from '../pages/customer/SupportTicketDetailPage'
import { ProfilePage as CustomerProfilePage } from '../pages/customer/ProfilePage'
import { NotificationsPage } from '../pages/customer/NotificationsPage'
import { DashboardPage as OfficerDashboardPage } from '../pages/officer/DashboardPage'
import { LeadsPage } from '../pages/officer/LeadsPage'
import { LeadDetailPage } from '../pages/officer/LeadDetailPage'
import { CustomersPage as OfficerCustomersPage } from '../pages/officer/CustomersPage'
import { CustomerDetailPage as OfficerCustomerDetailPage } from '../pages/officer/CustomerDetailPage'
import { VisitsPage } from '../pages/officer/VisitsPage'
import { VisitDetailPage } from '../pages/officer/VisitDetailPage'
import { CollectionsPage } from '../pages/officer/CollectionsPage'
import { ApplicationsPage } from '../pages/officer/ApplicationsPage'
import { ApplicationDetailPage } from '../pages/officer/ApplicationDetailPage'
import { CommissionsPage } from '../pages/officer/CommissionsPage'
import { ProfilePage as OfficerProfilePage } from '../pages/officer/ProfilePage'

export function AppRoutes() {
  return (
    <Routes>
      <Route element={<PublicLayout />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/products" element={<ProductsPage />} />
        <Route path="/products/:slug" element={<ProductDetailPage />} />
        <Route path="/emi-calculator" element={<EmiCalculatorPage />} />
        <Route path="/eligibility-checker" element={<EligibilityCheckerPage />} />
        <Route path="/branch-locator" element={<BranchLocatorPage />} />
        <Route path="/careers" element={<CareersPage />} />
        <Route path="/contact" element={<ContactPage />} />
        <Route path="/apply" element={<ApplyPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>

      <Route element={<AuthLayout />}>
        <Route path="/login" element={<LoginPage />} />
      </Route>

      <Route element={<ProtectedRoute allowedRole="customer" />}>
        <Route element={<CustomerPortalLayout />}>
          <Route path="/customer/dashboard" element={<CustomerDashboardPage />} />
          <Route path="/customer/loans" element={<LoansPage />} />
          <Route path="/customer/loans/apply" element={<ApplyLoanWizardPage />} />
          <Route path="/customer/loans/:id" element={<LoanDetailPage />} />
          <Route path="/customer/payments" element={<PaymentsPage />} />
          <Route path="/customer/documents" element={<DocumentsPage />} />
          <Route path="/customer/support" element={<SupportPage />} />
          <Route path="/customer/support/:id" element={<SupportTicketDetailPage />} />
          <Route path="/customer/profile" element={<CustomerProfilePage />} />
          <Route path="/customer/notifications" element={<NotificationsPage />} />
        </Route>
      </Route>

      <Route element={<ProtectedRoute allowedRole="officer" />}>
        <Route element={<OfficerPortalLayout />}>
          <Route path="/officer/dashboard" element={<OfficerDashboardPage />} />
          <Route path="/officer/leads" element={<LeadsPage />} />
          <Route path="/officer/leads/:id" element={<LeadDetailPage />} />
          <Route path="/officer/customers" element={<OfficerCustomersPage />} />
          <Route path="/officer/customers/:id" element={<OfficerCustomerDetailPage />} />
          <Route path="/officer/visits" element={<VisitsPage />} />
          <Route path="/officer/visits/:id" element={<VisitDetailPage />} />
          <Route path="/officer/collections" element={<CollectionsPage />} />
          <Route path="/officer/applications" element={<ApplicationsPage />} />
          <Route path="/officer/applications/:id" element={<ApplicationDetailPage />} />
          <Route path="/officer/commissions" element={<CommissionsPage />} />
          <Route path="/officer/profile" element={<OfficerProfilePage />} />
        </Route>
      </Route>

      <Route element={<ProtectedRoute allowedRole="admin" />}>
        <Route path="/admin/dashboard" element={<AdminDashboardPlaceholder />} />
      </Route>
    </Routes>
  )
}
