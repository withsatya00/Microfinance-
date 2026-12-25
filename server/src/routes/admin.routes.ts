import { Router } from 'express'
import {
  listApplications,
  getApplicationById,
  decideApplication,
  disburseApplication,
  listCentres,
  createCentre,
  assignCentreOfficer,
  assignGroupOfficer,
  listCashDepositsAdmin,
  reconcileCashDeposit,
  listDsaPartners,
  decideDsaPartner,
  suspendDsaPartner,
  reactivateDsaPartner,
  getDsaPartnerOverview,
  listCommissionRules,
  createCommissionRule,
  updateCommissionRule,
  listCommissionsAdmin,
  patchApproveCommission,
  patchMarkCommissionPayable,
  postPayoutCommission,
  postReverseCommission,
  postAdjustCommission,
  listTargets,
  createOrUpdateTarget,
  listAutomationRules,
  updateAutomationRule,
  listAutomationExecutions,
  postRunAutomationCycle,
} from '../controllers/admin.controller.js'
import {
  listTemplates,
  createTemplate,
  updateTemplate,
  listOutboxMessages,
  postRunOutboxDispatch,
  getOutboxUsage,
} from '../controllers/communication.controller.js'
import { getAdminMe, getBranches, getDashboard as getAdminDashboard } from '../controllers/adminDashboard.controller.js'
import { createTemplateSchema, updateTemplateSchema } from '../schemas/communication.schemas.js'
import {
  listCustomers,
  getCustomerDetail,
  createCustomer,
  updateCustomer,
  exportCustomersCsv,
} from '../controllers/adminCustomers.controller.js'
import { listKycQueue, getCustomerKycHistory, verifyKycDocument } from '../controllers/adminKyc.controller.js'
import { listAdminProducts, createProduct, updateProduct } from '../controllers/adminProducts.controller.js'
import {
  listLoans,
  getLoanDetail,
  getLoanNoc,
  exportLoansCsv,
  exportApplicationsCsv,
} from '../controllers/adminLoans.controller.js'
import {
  createCustomerSchema,
  updateCustomerSchema,
  verifyKycDocumentSchema,
  createLoanProductSchema,
  updateLoanProductSchema,
} from '../schemas/adminCustomers.schemas.js'
import { listAdminBranches, createBranch, updateBranch, getBranchDashboard } from '../controllers/adminBranches.controller.js'
import {
  getAdminCentreById,
  listAdminGroups,
  getAdminGroupById,
  adminSetMemberRole,
  adminExitMember,
  adminTransferMember,
  listAdminOfficers,
  getAdminOfficerById,
  updateAdminOfficer,
  assignAdminTask,
} from '../controllers/adminNetwork.controller.js'
import { listAdminLeads, reassignAdminLead, createAdminLead } from '../controllers/adminLeads.controller.js'
import {
  createBranchSchema,
  updateBranchSchema,
  transferMemberSchema,
  updateOfficerSchema,
  assignTaskSchema,
  reassignLeadSchema,
  createAdminLeadSchema,
  suspendDsaPartnerSchema,
} from '../schemas/adminNetwork.schemas.js'
import { setMemberRoleSchema, exitMemberSchema } from '../schemas/group.schemas.js'
import { requireDemoRole } from '../middleware/demoAuth.js'
import { requirePermission } from '../middleware/adminAuth.js'
import { validateBody } from '../middleware/validate.js'
import {
  applicationDecisionSchema,
  dsaDecisionSchema,
  createCommissionRuleSchema,
  updateCommissionRuleSchema,
  reverseCommissionSchema,
  adjustCommissionSchema,
  payoutCommissionSchema,
  createTargetSchema,
  updateAutomationRuleSchema,
} from '../schemas/admin.schemas.js'
import { createCentreSchema, assignOfficerSchema } from '../schemas/group.schemas.js'
import { reconcileCashDepositSchema } from '../schemas/collections.schemas.js'

// Admin-only endpoints for the loan approval and disbursement authority.
// These intentionally have no corresponding frontend UI in this phase — the
// Admin / Super Admin Panel is a later phase. They exist so the full loan
// lifecycle is implemented end-to-end and are exercised only via backend
// test fixtures (vitest logging in as the seeded "admin" demo user).
export const adminRouter = Router()

adminRouter.use('/admin', requireDemoRole('admin'))

// Phase 12.1: current admin session (id/name/adminRole/branchId/permissions
// — the frontend's single source of truth for permission-aware nav), the
// branch list (for the branch filter), and the executive dashboard. Every
// authenticated admin can read their own "/admin/me" regardless of role;
// the dashboard itself still requires dashboard.view.
adminRouter.get('/admin/me', getAdminMe)
adminRouter.get('/admin/branches', requirePermission('dashboard.view'), getBranches)
adminRouter.get('/admin/dashboard', requirePermission('dashboard.view'), getAdminDashboard)

// Phase 12.1: every endpoint below now additionally requires a specific
// granular permission — having the flat "admin" role is no longer
// sufficient on its own. The permission matrix (ROLE_PERMISSIONS in
// services/admin/permissions.ts) is what actually separates approval,
// disbursement, reversal and payout authority; see Phase 12.1 in README.
adminRouter.get('/admin/applications', requirePermission('applications.view'), listApplications)
// Registered before ":id" — otherwise Express would match "export.csv" as an application id.
adminRouter.get('/admin/applications/export.csv', requirePermission('applications.view'), exportApplicationsCsv)
adminRouter.get('/admin/applications/:id', requirePermission('applications.view'), getApplicationById)
adminRouter.patch(
  '/admin/applications/:id/decision',
  requirePermission('applications.decide'),
  validateBody(applicationDecisionSchema),
  decideApplication,
)
adminRouter.post('/admin/applications/:id/disburse', requirePermission('loans.disburse'), disburseApplication)

// Phase 7: centre/group setup is privileged (back-office territory and
// officer-assignment decisions) — no frontend UI, fixture-tested only.
adminRouter.get('/admin/centres', requirePermission('branches.view'), listCentres)
adminRouter.post('/admin/centres', requirePermission('branches.manage'), validateBody(createCentreSchema), createCentre)
adminRouter.get('/admin/centres/:id', requirePermission('branches.view'), getAdminCentreById)
adminRouter.patch(
  '/admin/centres/:id/assign-officer',
  requirePermission('branches.manage'),
  validateBody(assignOfficerSchema),
  assignCentreOfficer,
)
adminRouter.get('/admin/groups', requirePermission('branches.view'), listAdminGroups)
adminRouter.get('/admin/groups/:id', requirePermission('branches.view'), getAdminGroupById)
adminRouter.patch(
  '/admin/groups/:id/assign-officer',
  requirePermission('branches.manage'),
  validateBody(assignOfficerSchema),
  assignGroupOfficer,
)
adminRouter.patch(
  '/admin/groups/:id/members/:memberId/role',
  requirePermission('branches.manage'),
  validateBody(setMemberRoleSchema),
  adminSetMemberRole,
)
adminRouter.post(
  '/admin/groups/:id/members/:memberId/exit',
  requirePermission('branches.manage'),
  validateBody(exitMemberSchema),
  adminExitMember,
)
adminRouter.post(
  '/admin/groups/:id/members/:memberId/transfer',
  requirePermission('branches.manage'),
  validateBody(transferMemberSchema),
  adminTransferMember,
)

// Phase 12.3: branch directory, CRUD, activation/deactivation, and a
// branch-specific dashboard (same KPI shape as the executive dashboard).
adminRouter.get('/admin/branch-directory', requirePermission('branches.view'), listAdminBranches)
adminRouter.post('/admin/branch-directory', requirePermission('branches.manage'), validateBody(createBranchSchema), createBranch)
adminRouter.patch('/admin/branch-directory/:id', requirePermission('branches.manage'), validateBody(updateBranchSchema), updateBranch)
adminRouter.get('/admin/branch-directory/:id/dashboard', requirePermission('dashboard.view'), getBranchDashboard)

// Phase 12.3: field officer directory, profile, branch assignment,
// activation/suspension, and administrative task assignment.
adminRouter.get('/admin/officers', requirePermission('branches.view'), listAdminOfficers)
adminRouter.get('/admin/officers/:id', requirePermission('branches.view'), getAdminOfficerById)
adminRouter.patch('/admin/officers/:id', requirePermission('branches.manage'), validateBody(updateOfficerSchema), updateAdminOfficer)
adminRouter.post('/admin/officers/tasks', requirePermission('branches.manage'), validateBody(assignTaskSchema), assignAdminTask)

// Phase 12.3: centralized lead directory, filters, and reassignment —
// reuses the existing duplicate-lead guard and lead model, not a parallel one.
adminRouter.get('/admin/leads', requirePermission('leads.view'), listAdminLeads)
adminRouter.post('/admin/leads', requirePermission('leads.manage'), validateBody(createAdminLeadSchema), createAdminLead)
adminRouter.patch(
  '/admin/leads/:id/reassign',
  requirePermission('leads.manage'),
  validateBody(reassignLeadSchema),
  reassignAdminLead,
)

// Phase 8: cash deposit reconciliation is a back-office action — fixture-tested only.
adminRouter.get('/admin/cash-deposits', requirePermission('cash.view'), listCashDepositsAdmin)
adminRouter.patch(
  '/admin/cash-deposits/:id/reconcile',
  requirePermission('cash.reconcile'),
  validateBody(reconcileCashDepositSchema),
  reconcileCashDeposit,
)

// Phase 9: DSA partner approval — privileged, fixture-tested only.
adminRouter.get('/admin/dsa-partners', requirePermission('dsa.view'), listDsaPartners)
adminRouter.patch(
  '/admin/dsa-partners/:id/decision',
  requirePermission('dsa.approve'),
  validateBody(dsaDecisionSchema),
  decideDsaPartner,
)
adminRouter.patch(
  '/admin/dsa-partners/:id/suspend',
  requirePermission('dsa.approve'),
  validateBody(suspendDsaPartnerSchema),
  suspendDsaPartner,
)
adminRouter.patch('/admin/dsa-partners/:id/reactivate', requirePermission('dsa.approve'), reactivateDsaPartner)
adminRouter.get('/admin/dsa-partners/:id/overview', requirePermission('dsa.view'), getDsaPartnerOverview)

// Phase 9: commission rule configuration — privileged, fixture-tested only.
adminRouter.get('/admin/commission-rules', requirePermission('commissions.configure'), listCommissionRules)
adminRouter.post(
  '/admin/commission-rules',
  requirePermission('commissions.configure'),
  validateBody(createCommissionRuleSchema),
  createCommissionRule,
)
adminRouter.patch(
  '/admin/commission-rules/:id',
  requirePermission('commissions.configure'),
  validateBody(updateCommissionRuleSchema),
  updateCommissionRule,
)

// Phase 9: commission ledger approval/payout/reversal/adjustment — privileged, fixture-tested only.
adminRouter.get('/admin/commissions', requirePermission('commissions.view'), listCommissionsAdmin)
adminRouter.patch('/admin/commissions/:id/approve', requirePermission('commissions.approve'), patchApproveCommission)
adminRouter.patch(
  '/admin/commissions/:id/mark-payable',
  requirePermission('commissions.approve'),
  patchMarkCommissionPayable,
)
adminRouter.post(
  '/admin/commissions/:id/payout',
  requirePermission('commissions.payout'),
  validateBody(payoutCommissionSchema),
  postPayoutCommission,
)
adminRouter.post(
  '/admin/commissions/:id/reverse',
  requirePermission('commissions.reverse'),
  validateBody(reverseCommissionSchema),
  postReverseCommission,
)
adminRouter.post(
  '/admin/commissions/:id/adjust',
  requirePermission('commissions.configure'),
  validateBody(adjustCommissionSchema),
  postAdjustCommission,
)

// Phase 9: officer target configuration — privileged, fixture-tested only.
adminRouter.get('/admin/targets', requirePermission('branches.view'), listTargets)
adminRouter.post('/admin/targets', requirePermission('branches.manage'), validateBody(createTargetSchema), createOrUpdateTarget)

// Phase 10: automation rule configuration + manual trigger — privileged, fixture-tested only.
adminRouter.get('/admin/automation/rules', requirePermission('automation.manage'), listAutomationRules)
adminRouter.patch(
  '/admin/automation/rules/:type',
  requirePermission('automation.manage'),
  validateBody(updateAutomationRuleSchema),
  updateAutomationRule,
)
adminRouter.get('/admin/automation/executions', requirePermission('automation.manage'), listAutomationExecutions)
adminRouter.post('/admin/automation/run', requirePermission('automation.manage'), postRunAutomationCycle)

// Phase 11: communication templates, outbox visibility/usage, and manual
// dispatch trigger — privileged, fixture-tested only, no Admin UI.
adminRouter.get('/admin/communication/templates', requirePermission('communication.manage'), listTemplates)
adminRouter.post(
  '/admin/communication/templates',
  requirePermission('communication.manage'),
  validateBody(createTemplateSchema),
  createTemplate,
)
adminRouter.patch(
  '/admin/communication/templates/:id',
  requirePermission('communication.manage'),
  validateBody(updateTemplateSchema),
  updateTemplate,
)
adminRouter.get('/admin/communication/messages', requirePermission('communication.manage'), listOutboxMessages)
adminRouter.get('/admin/communication/usage', requirePermission('communication.manage'), getOutboxUsage)
adminRouter.post('/admin/communication/run', requirePermission('communication.manage'), postRunOutboxDispatch)

// ---------- Phase 12.2: Admin Customer, KYC & Loan Management ----------

adminRouter.get('/admin/customers', requirePermission('customers.view'), listCustomers)
adminRouter.get('/admin/customers/export.csv', requirePermission('customers.view'), exportCustomersCsv)
adminRouter.get('/admin/customers/:id', requirePermission('customers.view'), getCustomerDetail)
adminRouter.post('/admin/customers', requirePermission('customers.manage'), validateBody(createCustomerSchema), createCustomer)
adminRouter.patch(
  '/admin/customers/:id',
  requirePermission('customers.manage'),
  validateBody(updateCustomerSchema),
  updateCustomer,
)

adminRouter.get('/admin/kyc/queue', requirePermission('kyc.view'), listKycQueue)
adminRouter.get('/admin/kyc/customers/:customerId/history', requirePermission('kyc.view'), getCustomerKycHistory)
adminRouter.patch(
  '/admin/kyc/documents/:docId/verify',
  requirePermission('kyc.verify'),
  validateBody(verifyKycDocumentSchema),
  verifyKycDocument,
)

adminRouter.get('/admin/products', requirePermission('products.view'), listAdminProducts)
adminRouter.post('/admin/products', requirePermission('products.manage'), validateBody(createLoanProductSchema), createProduct)
adminRouter.patch(
  '/admin/products/:id',
  requirePermission('products.manage'),
  validateBody(updateLoanProductSchema),
  updateProduct,
)

adminRouter.get('/admin/loans', requirePermission('loans.view'), listLoans)
adminRouter.get('/admin/loans/export.csv', requirePermission('loans.view'), exportLoansCsv)
adminRouter.get('/admin/loans/:id', requirePermission('loans.view'), getLoanDetail)
adminRouter.get('/admin/loans/:id/noc', requirePermission('loans.view'), getLoanNoc)
