export type AccountType = 'super_admin' | 'admin' | 'employee' | 'seller';

export type AdminPermission =
  | 'admin:overview'
  | 'admin:orders'
  | 'admin:shipments'
  | 'admin:tickets'
  | 'admin:rates'
  | 'admin:barcodes'
  | 'admin:transactions'
  | 'admin:wallet_adjust'
  | 'admin:users'
  | 'admin:audit';

export interface AccountTypeMeta {
  value: AccountType;
  label: string;
  shortLabel: string;
  description: string;
  badgeClass: string;
  dotClass: string;
  sidebarTitle: string;
}

export const ACCOUNT_TYPE_META: Record<AccountType, AccountTypeMeta> = {
  super_admin: {
    value: 'super_admin',
    label: 'Super Admin',
    shortLabel: 'Super Admin',
    description: 'Full platform owner — manages admins, employees, permissions, rates & finance.',
    badgeClass: 'bg-brand-950 text-cyanbrand-400',
    dotClass: 'bg-cyanbrand-500',
    sidebarTitle: 'Super Admin Mode',
  },
  admin: {
    value: 'admin',
    label: 'Admin',
    shortLabel: 'Admin',
    description: 'Full operational access to all admin tabs, cannot change Super Admin accounts.',
    badgeClass: 'bg-indigo-100 text-indigo-800',
    dotClass: 'bg-indigo-500',
    sidebarTitle: 'Admin Mode',
  },
  employee: {
    value: 'employee',
    label: 'Employee',
    shortLabel: 'Employee',
    description: 'Limited staff access — can only use the specific admin modules enabled below.',
    badgeClass: 'bg-sky-100 text-sky-800',
    dotClass: 'bg-sky-500',
    sidebarTitle: 'Employee Access',
  },
  seller: {
    value: 'seller',
    label: 'Seller',
    shortLabel: 'Seller',
    description: 'Standard customer workspace with no access to the admin control panel.',
    badgeClass: 'bg-emerald-50 text-emerald-700',
    dotClass: 'bg-emerald-500',
    sidebarTitle: 'Active Workspace',
  },
};

export interface AdminPermissionOption {
  key: AdminPermission;
  label: string;
  description: string;
  route: string;
  group: 'Operations' | 'Rates & Finance' | 'Security';
}

export const ADMIN_PERMISSION_OPTIONS: AdminPermissionOption[] = [
  {
    key: 'admin:overview',
    label: 'Admin Overview',
    description: 'View KPI summary, revenue trend & system health',
    route: '/dashboard/admin',
    group: 'Operations',
  },
  {
    key: 'admin:orders',
    label: 'All Orders Received',
    description: 'View, search & edit seller orders',
    route: '/dashboard/admin/orders',
    group: 'Operations',
  },
  {
    key: 'admin:shipments',
    label: 'All Shipments',
    description: 'View shipments, update status & print labels/invoices',
    route: '/dashboard/admin/shipments',
    group: 'Operations',
  },
  {
    key: 'admin:tickets',
    label: 'Support Tickets',
    description: 'Create, assign & resolve customer tickets',
    route: '/dashboard/admin/tickets',
    group: 'Operations',
  },
  {
    key: 'admin:rates',
    label: 'Rate & Markup Rules',
    description: 'Configure courier pricing, categories & markup %',
    route: '/dashboard/admin/rates',
    group: 'Rates & Finance',
  },
  {
    key: 'admin:barcodes',
    label: 'Barcode Inventory',
    description: 'Import, export, void & manage AWB barcode pools',
    route: '/dashboard/admin/barcodes',
    group: 'Rates & Finance',
  },
  {
    key: 'admin:transactions',
    label: 'Transaction Logs (View)',
    description: 'View wallet ledger & export CSV reports',
    route: '/dashboard/admin/transactions',
    group: 'Rates & Finance',
  },
  {
    key: 'admin:wallet_adjust',
    label: 'Manual Wallet Credit/Debit',
    description: 'Post manual wallet adjustments to seller balances',
    route: '/dashboard/admin/transactions',
    group: 'Rates & Finance',
  },
  {
    key: 'admin:users',
    label: 'Users & Organizations',
    description: 'View user accounts, orgs, orders & spend',
    route: '/dashboard/admin/users',
    group: 'Security',
  },
  {
    key: 'admin:audit',
    label: 'Audit Logs',
    description: 'View security & admin activity trail',
    route: '/dashboard/admin/audit',
    group: 'Security',
  },
];

export const EMPLOYEE_PRESETS: Array<{
  id: string;
  label: string;
  permissions: AdminPermission[];
}> = [
  {
    id: 'operations',
    label: 'Operations Staff',
    permissions: ['admin:overview', 'admin:orders', 'admin:shipments', 'admin:barcodes'],
  },
  {
    id: 'support',
    label: 'Support Desk',
    permissions: ['admin:overview', 'admin:orders', 'admin:shipments', 'admin:tickets'],
  },
  {
    id: 'finance',
    label: 'Finance (View)',
    permissions: ['admin:overview', 'admin:orders', 'admin:transactions'],
  },
];

export function resolveClientAccountType(user?: {
  accountType?: AccountType;
  isSuperAdmin?: boolean;
} | null): AccountType {
  if (!user) return 'seller';
  if (user.isSuperAdmin) return 'super_admin';
  if (
    user.accountType === 'super_admin' ||
    user.accountType === 'admin' ||
    user.accountType === 'employee' ||
    user.accountType === 'seller'
  ) {
    return user.accountType;
  }
  return 'seller';
}

export function isStaffAccount(user?: {
  accountType?: AccountType;
  isSuperAdmin?: boolean;
} | null): boolean {
  const type = resolveClientAccountType(user);
  return type === 'super_admin' || type === 'admin' || type === 'employee';
}

export function userHasAdminPermission(
  user: { accountType?: AccountType; isSuperAdmin?: boolean; adminPermissions?: string[] } | null | undefined,
  permission: AdminPermission,
): boolean {
  if (!user) return false;
  const type = resolveClientAccountType(user);
  if (type === 'super_admin' || type === 'admin') return true;
  if (type !== 'employee') return false;
  return Array.isArray(user.adminPermissions) && user.adminPermissions.includes(permission);
}

export function getRequiredPermissionForPath(pathname: string): AdminPermission | null {
  if (pathname === '/dashboard/admin') return 'admin:overview';
  if (pathname.startsWith('/dashboard/admin/orders')) return 'admin:orders';
  if (pathname.startsWith('/dashboard/admin/shipments')) return 'admin:shipments';
  if (pathname.startsWith('/dashboard/admin/tickets')) return 'admin:tickets';
  if (pathname.startsWith('/dashboard/admin/rates')) return 'admin:rates';
  if (pathname.startsWith('/dashboard/admin/barcodes')) return 'admin:barcodes';
  if (pathname.startsWith('/dashboard/admin/transactions')) return 'admin:transactions';
  if (pathname.startsWith('/dashboard/admin/users')) return 'admin:users';
  if (pathname.startsWith('/dashboard/admin/audit')) return 'admin:audit';
  return null;
}

export function getDefaultHomeRoute(
  user: { accountType?: AccountType; isSuperAdmin?: boolean; adminPermissions?: string[] } | null | undefined,
): string {
  const type = resolveClientAccountType(user);
  if (type === 'super_admin' || type === 'admin') return '/dashboard/admin';
  if (type === 'employee') {
    const firstAllowed = ADMIN_PERMISSION_OPTIONS.find((opt) =>
      userHasAdminPermission(user, opt.key),
    );
    return firstAllowed?.route ?? '/dashboard/profile';
  }
  return '/dashboard';
}
