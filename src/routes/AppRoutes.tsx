import { Routes, Route } from 'react-router-dom'
import { PublicLayout } from '../layouts/PublicLayout'
import { AuthLayout } from '../layouts/AuthLayout'
import { CustomerPortalLayout } from '../layouts/CustomerPortalLayout'
import { OfficerPortalLayout } from '../layouts/OfficerPortalLayout'
import { DsaPortalLayout } from '../layouts/DsaPortalLayout'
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
import { DsaRegisterPage } from '../pages/public/DsaRegisterPage'
import { NotFoundPage } from '../pages/public/NotFoundPage'
import { LoginPage } from '../pages/auth/LoginPage'
import { ProtectedRoute } from './ProtectedRoute'
import { AdminPortalLayout } from '../layouts/AdminPortalLayout'
import { DashboardPage as AdminDashboardPage } from '../pages/admin/DashboardPage'
import { CustomersPage as AdminCustomersPage } from '../pages/admin/CustomersPage'
import { CustomerDetailPage as AdminCustomerDetailPage } from '../pages/admin/CustomerDetailPage'
import { KycQueuePage } from '../pages/admin/KycQueuePage'
import { ProductsPage as AdminProductsPage } from '../pages/admin/ProductsPage'
import { ApplicationsPage as AdminApplicationsPage } from '../pages/admin/ApplicationsPage'
import { ApplicationDetailPage as AdminApplicationDetailPage } from '../pages/admin/ApplicationDetailPage'
import { LoansPage as AdminLoansPage } from '../pages/admin/LoansPage'
import { LoanDetailPage as AdminLoanDetailPage } from '../pages/admin/LoanDetailPage'
import { DashboardPage as CustomerDashboardPage } from '../pages/customer/DashboardPage'
import { LoansPage } from '../pages/customer/LoansPage'
import { LoanDetailPage } from '../pages/customer/LoanDetailPage'
import { MyApplicationsPage } from '../pages/customer/MyApplicationsPage'
import { ApplicationDetailPage as CustomerApplicationDetailPage } from '../pages/customer/ApplicationDetailPage'
import { ApplyLoanWizardPage } from '../pages/customer/ApplyLoanWizardPage'
import { DocumentsPage } from '../pages/customer/DocumentsPage'
import { PaymentsPage } from '../pages/customer/PaymentsPage'
import { SupportPage } from '../pages/customer/SupportPage'
import { SupportTicketDetailPage } from '../pages/customer/SupportTicketDetailPage'
import { ProfilePage as CustomerProfilePage } from '../pages/customer/ProfilePage'
import { NotificationsPage } from '../pages/customer/NotificationsPage'
import { MyGroupPage } from '../pages/customer/MyGroupPage'
import { DashboardPage as OfficerDashboardPage } from '../pages/officer/DashboardPage'
import { LeadsPage } from '../pages/officer/LeadsPage'
import { LeadDetailPage } from '../pages/officer/LeadDetailPage'
import { CustomersPage as OfficerCustomersPage } from '../pages/officer/CustomersPage'
import { CustomerDetailPage as OfficerCustomerDetailPage } from '../pages/officer/CustomerDetailPage'
import { VisitsPage } from '../pages/officer/VisitsPage'
import { VisitDetailPage } from '../pages/officer/VisitDetailPage'
import { CollectionsPage } from '../pages/officer/CollectionsPage'
import { CollectionReportsPage } from '../pages/officer/CollectionReportsPage'
import { LoanLedgerPage } from '../pages/officer/LoanLedgerPage'
import { ApplicationsPage } from '../pages/officer/ApplicationsPage'
import { ApplicationDetailPage } from '../pages/officer/ApplicationDetailPage'
import { CommissionsPage } from '../pages/officer/CommissionsPage'
import { ProfilePage as OfficerProfilePage } from '../pages/officer/ProfilePage'
import { NotificationsPage as OfficerNotificationsPage } from '../pages/officer/NotificationsPage'
import { CentresPage } from '../pages/officer/CentresPage'
import { CentreDetailPage } from '../pages/officer/CentreDetailPage'
import { GroupsPage } from '../pages/officer/GroupsPage'
import { GroupDetailPage } from '../pages/officer/GroupDetailPage'
import { MeetingDetailPage } from '../pages/officer/MeetingDetailPage'
import { TasksPage } from '../pages/officer/TasksPage'
import { WorkReportsPage } from '../pages/officer/WorkReportsPage'
import { PerformancePage as OfficerPerformancePage } from '../pages/officer/PerformancePage'
import { CashDepositsPage } from '../pages/officer/CashDepositsPage'
import { PromisesPage } from '../pages/officer/PromisesPage'
import { DashboardPage as DsaDashboardPage } from '../pages/partner/DashboardPage'
import { LeadsPage as DsaLeadsPage } from '../pages/partner/LeadsPage'
import { ApplicationsPage as DsaApplicationsPage } from '../pages/partner/ApplicationsPage'
import { ReferralPage } from '../pages/partner/ReferralPage'
import { CommissionsPage as DsaCommissionsPage } from '../pages/partner/CommissionsPage'
import { PayoutHistoryPage } from '../pages/partner/PayoutHistoryPage'
import { PerformancePage as DsaPerformancePage } from '../pages/partner/PerformancePage'
import { NotificationsPage as DsaNotificationsPage } from '../pages/partner/NotificationsPage'
import { SupportPage as DsaSupportPage } from '../pages/partner/SupportPage'
import { SupportTicketDetailPage as DsaSupportTicketDetailPage } from '../pages/partner/SupportTicketDetailPage'
import { ProfilePage as DsaProfilePage } from '../pages/partner/ProfilePage'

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
        <Route path="/partner/register" element={<DsaRegisterPage />} />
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
          <Route path="/customer/applications" element={<MyApplicationsPage />} />
          <Route path="/customer/applications/:id" element={<CustomerApplicationDetailPage />} />
          <Route path="/customer/payments" element={<PaymentsPage />} />
          <Route path="/customer/documents" element={<DocumentsPage />} />
          <Route path="/customer/support" element={<SupportPage />} />
          <Route path="/customer/support/:id" element={<SupportTicketDetailPage />} />
          <Route path="/customer/profile" element={<CustomerProfilePage />} />
          <Route path="/customer/notifications" element={<NotificationsPage />} />
          <Route path="/customer/group" element={<MyGroupPage />} />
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
          <Route path="/officer/collections/reports" element={<CollectionReportsPage />} />
          <Route path="/officer/loans/:id/ledger" element={<LoanLedgerPage />} />
          <Route path="/officer/applications" element={<ApplicationsPage />} />
          <Route path="/officer/applications/:id" element={<ApplicationDetailPage />} />
          <Route path="/officer/commissions" element={<CommissionsPage />} />
          <Route path="/officer/notifications" element={<OfficerNotificationsPage />} />
          <Route path="/officer/profile" element={<OfficerProfilePage />} />
          <Route path="/officer/centres" element={<CentresPage />} />
          <Route path="/officer/centres/:id" element={<CentreDetailPage />} />
          <Route path="/officer/groups" element={<GroupsPage />} />
          <Route path="/officer/groups/:id" element={<GroupDetailPage />} />
          <Route path="/officer/meetings/:id" element={<MeetingDetailPage />} />
          <Route path="/officer/tasks" element={<TasksPage />} />
          <Route path="/officer/work-reports" element={<WorkReportsPage />} />
          <Route path="/officer/performance" element={<OfficerPerformancePage />} />
          <Route path="/officer/cash-deposits" element={<CashDepositsPage />} />
          <Route path="/officer/promises" element={<PromisesPage />} />
        </Route>
      </Route>

      <Route element={<ProtectedRoute allowedRole="admin" />}>
        <Route element={<AdminPortalLayout />}>
          <Route path="/admin/dashboard" element={<AdminDashboardPage />} />
          <Route path="/admin/customers" element={<AdminCustomersPage />} />
          <Route path="/admin/customers/:id" element={<AdminCustomerDetailPage />} />
          <Route path="/admin/kyc" element={<KycQueuePage />} />
          <Route path="/admin/applications" element={<AdminApplicationsPage />} />
          <Route path="/admin/applications/:id" element={<AdminApplicationDetailPage />} />
          <Route path="/admin/loans" element={<AdminLoansPage />} />
          <Route path="/admin/loans/:id" element={<AdminLoanDetailPage />} />
          <Route path="/admin/products" element={<AdminProductsPage />} />
        </Route>
      </Route>

      <Route element={<ProtectedRoute allowedRole="dsa" />}>
        <Route element={<DsaPortalLayout />}>
          <Route path="/partner/dashboard" element={<DsaDashboardPage />} />
          <Route path="/partner/leads" element={<DsaLeadsPage />} />
          <Route path="/partner/applications" element={<DsaApplicationsPage />} />
          <Route path="/partner/referral" element={<ReferralPage />} />
          <Route path="/partner/commissions" element={<DsaCommissionsPage />} />
          <Route path="/partner/payouts" element={<PayoutHistoryPage />} />
          <Route path="/partner/performance" element={<DsaPerformancePage />} />
          <Route path="/partner/notifications" element={<DsaNotificationsPage />} />
          <Route path="/partner/support" element={<DsaSupportPage />} />
          <Route path="/partner/support/:id" element={<DsaSupportTicketDetailPage />} />
          <Route path="/partner/profile" element={<DsaProfilePage />} />
        </Route>
      </Route>
    </Routes>
  )
}
