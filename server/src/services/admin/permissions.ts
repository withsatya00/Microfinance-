export const ADMIN_ROLES = [
  'super_admin',
  'operations_admin',
  'branch_manager',
  'credit_manager',
  'finance_manager',
  'collection_manager',
  'support_staff',
  'auditor',
] as const
export type AdminRole = (typeof ADMIN_ROLES)[number]

// Deliberately granular: approval, disbursement, reversal and payout are
// four distinct permissions, never bundled, so a role can be given one
// without the others (the explicit "separate approval/disbursement/
// reversal/payout" requirement for this phase).
export const PERMISSIONS = [
  'dashboard.view',
  'customers.view',
  'customers.manage', // assisted onboarding + authorized profile edits
  'kyc.view',
  'kyc.verify',
  'products.view',
  'products.manage',
  'applications.view',
  'applications.decide', // approve, reject, or return-for-correction
  'loans.view',
  'loans.disburse',
  'payments.view',
  'payments.reverse',
  'commissions.view',
  'commissions.approve',
  'commissions.payout',
  'commissions.reverse',
  'commissions.configure', // rule CRUD + manual adjustment
  'cash.view',
  'cash.reconcile',
  'dsa.view',
  'dsa.approve',
  'branches.view', // branch/centre/group/officer directory, read-only
  'branches.manage', // branch/centre/group CRUD, officer assignment/suspension, targets, admin tasks
  'leads.view',
  'leads.manage', // reassignment, admin lead creation
  'automation.manage',
  'communication.manage',
  'audit.view',
] as const
export type Permission = (typeof PERMISSIONS)[number]

const ALL_PERMISSIONS: readonly Permission[] = PERMISSIONS

/** Every branch-scoped role sees only its own branch's data; every other role sees the whole org. Foundation note: no role is branch-scoped AND lacks a branch — see seed data / AdminProfile.branchId. */
export const BRANCH_SCOPED_ROLES: readonly AdminRole[] = ['branch_manager']

export const ROLE_PERMISSIONS: Record<AdminRole, readonly Permission[]> = {
  super_admin: ALL_PERMISSIONS,
  operations_admin: [
    'dashboard.view',
    'customers.view',
    'customers.manage',
    'kyc.view',
    'kyc.verify',
    'products.view',
    'products.manage',
    'applications.view',
    'applications.decide',
    'loans.view',
    'loans.disburse',
    'payments.view',
    'dsa.view',
    'dsa.approve',
    'branches.view',
    'branches.manage',
    'leads.view',
    'leads.manage',
    'automation.manage',
    'communication.manage',
    'cash.view',
    'cash.reconcile',
    'audit.view',
  ],
  branch_manager: [
    'dashboard.view',
    'customers.view',
    'customers.manage',
    'kyc.view',
    'kyc.verify',
    'applications.view',
    'applications.decide',
    'loans.view',
    'loans.disburse',
    'payments.view',
    'dsa.view',
    'cash.view',
    'cash.reconcile',
    // A branch manager runs their own branch's network — centres, groups,
    // officer assignment/suspension, targets and leads — but resolveBranchScope
    // still confines every one of these to their own branch; the permission
    // grant alone never widens their reach.
    'branches.view',
    'branches.manage',
    'leads.view',
    'leads.manage',
  ],
  // Credit manager decides applications but deliberately cannot onboard
  // customers, verify KYC, or configure products — separation of duties
  // between "who originates/KYCs a customer" and "who decides credit".
  credit_manager: ['dashboard.view', 'customers.view', 'kyc.view', 'products.view', 'applications.view', 'applications.decide', 'payments.view', 'branches.view'],
  finance_manager: [
    'dashboard.view',
    'products.view',
    'loans.view',
    'payments.view',
    'loans.disburse',
    'commissions.view',
    'commissions.approve',
    'commissions.payout',
    'commissions.reverse',
    'commissions.configure',
    'cash.view',
    'cash.reconcile',
  ],
  collection_manager: ['dashboard.view', 'customers.view', 'loans.view', 'payments.view', 'payments.reverse', 'cash.view', 'commissions.view', 'branches.view'],
  support_staff: ['dashboard.view', 'customers.view'],
  // Read-only by construction: every permission granted here ends in
  // ".view"/".audit" and nothing else — there is no mutate permission an
  // auditor could ever be given without editing this list, which is the
  // point of a dedicated read-only role.
  auditor: [
    'dashboard.view',
    'customers.view',
    'kyc.view',
    'products.view',
    'applications.view',
    'loans.view',
    'payments.view',
    'commissions.view',
    'cash.view',
    'dsa.view',
    'branches.view',
    'leads.view',
    'audit.view',
  ],
}

export function hasPermission(adminRole: string, permission: Permission): boolean {
  const granted = ROLE_PERMISSIONS[adminRole as AdminRole]
  return granted ? granted.includes(permission) : false
}

export function isBranchScoped(adminRole: string): boolean {
  return BRANCH_SCOPED_ROLES.includes(adminRole as AdminRole)
}

export function permissionsForRole(adminRole: string): readonly Permission[] {
  return ROLE_PERMISSIONS[adminRole as AdminRole] ?? []
}
