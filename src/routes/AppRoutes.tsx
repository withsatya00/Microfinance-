import { Routes, Route } from 'react-router-dom'
import { PublicLayout } from '../layouts/PublicLayout'
import { AuthLayout } from '../layouts/AuthLayout'
import { CustomerPortalLayout } from '../layouts/CustomerPortalLayout'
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
import { OfficerDashboardPlaceholder } from '../pages/placeholder/OfficerDashboardPlaceholder'
import { AdminDashboardPlaceholder } from '../pages/placeholder/AdminDashboardPlaceholder'
import { DashboardPage } from '../pages/customer/DashboardPage'
import { LoansPage } from '../pages/customer/LoansPage'
import { LoanDetailPage } from '../pages/customer/LoanDetailPage'
import { ApplyLoanWizardPage } from '../pages/customer/ApplyLoanWizardPage'
import { DocumentsPage } from '../pages/customer/DocumentsPage'
import { PaymentsPage } from '../pages/customer/PaymentsPage'
import { SupportPage } from '../pages/customer/SupportPage'
import { SupportTicketDetailPage } from '../pages/customer/SupportTicketDetailPage'
import { ProfilePage } from '../pages/customer/ProfilePage'
import { NotificationsPage } from '../pages/customer/NotificationsPage'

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
          <Route path="/customer/dashboard" element={<DashboardPage />} />
          <Route path="/customer/loans" element={<LoansPage />} />
          <Route path="/customer/loans/apply" element={<ApplyLoanWizardPage />} />
          <Route path="/customer/loans/:id" element={<LoanDetailPage />} />
          <Route path="/customer/payments" element={<PaymentsPage />} />
          <Route path="/customer/documents" element={<DocumentsPage />} />
          <Route path="/customer/support" element={<SupportPage />} />
          <Route path="/customer/support/:id" element={<SupportTicketDetailPage />} />
          <Route path="/customer/profile" element={<ProfilePage />} />
          <Route path="/customer/notifications" element={<NotificationsPage />} />
        </Route>
      </Route>

      <Route element={<ProtectedRoute allowedRole="officer" />}>
        <Route path="/officer/dashboard" element={<OfficerDashboardPlaceholder />} />
      </Route>
      <Route element={<ProtectedRoute allowedRole="admin" />}>
        <Route path="/admin/dashboard" element={<AdminDashboardPlaceholder />} />
      </Route>
    </Routes>
  )
}
