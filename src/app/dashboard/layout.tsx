'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  AlertTriangle,
  Barcode,
  Calculator,
  ChevronDown,
  ClipboardList,
  ExternalLink,
  LayoutDashboard,
  LifeBuoy,
  LogOut,
  Menu,
  Package,
  ReceiptIndianRupee,
  ScrollText,
  Search,
  Settings,
  ShieldAlert,
  SlidersHorizontal,
  Truck,
  UserCircle2,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { BrandLogo } from '@/components/BrandLogo';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { useAuthStore } from '@/store/authStore';
import {
  ACCOUNT_TYPE_META,
  getDefaultHomeRoute,
  getRequiredPermissionForPath,
  isStaffAccount,
  resolveClientAccountType,
  userHasAdminPermission,
  type AdminPermission,
} from '@/lib/permissions';
import { cn, formatCurrency, formatStatusLabel } from '@/lib/utils';

interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  permission?: AdminPermission;
}

interface NavGroup {
  id: string;
  title: string;
  accent?: 'cyan' | 'slate';
  items: NavItem[];
}

const ADMIN_GROUPS: NavGroup[] = [
  {
    id: 'admin-ops',
    title: 'Admin Operations',
    accent: 'cyan',
    items: [
      { href: '/dashboard/admin', label: 'Admin Overview', icon: ShieldAlert, permission: 'admin:overview' },
      { href: '/dashboard/admin/orders', label: 'All Orders Received', icon: ClipboardList, permission: 'admin:orders' },
      { href: '/dashboard/admin/shipments', label: 'All Shipments', icon: Truck, permission: 'admin:shipments' },
      { href: '/dashboard/admin/tickets', label: 'Support Tickets', icon: LifeBuoy, permission: 'admin:tickets' },
    ],
  },
  {
    id: 'admin-finance',
    title: 'Rates & Finance',
    accent: 'cyan',
    items: [
      { href: '/dashboard/admin/rates', label: 'Rate & Markup Rules', icon: SlidersHorizontal, permission: 'admin:rates' },
      { href: '/dashboard/admin/barcodes', label: 'Barcode Inventory', icon: Barcode, permission: 'admin:barcodes' },
      { href: '/dashboard/admin/transactions', label: 'Transaction Logs', icon: ReceiptIndianRupee, permission: 'admin:transactions' },
    ],
  },
  {
    id: 'admin-system',
    title: 'Access & Security',
    accent: 'cyan',
    items: [
      { href: '/dashboard/admin/users', label: 'Users & Orgs', icon: Users, permission: 'admin:users' },
      { href: '/dashboard/admin/audit', label: 'Audit Logs', icon: ScrollText, permission: 'admin:audit' },
    ],
  },
];

const SELLER_GROUPS: NavGroup[] = [
  {
    id: 'seller-shipping',
    title: 'Shipping Desk',
    accent: 'slate',
    items: [
      { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { href: '/dashboard/orders', label: 'Orders', icon: Package },
      { href: '/dashboard/shipments', label: 'Shipments', icon: Truck },
      { href: '/dashboard/rates', label: 'Rate Calculator', icon: Calculator },
      { href: '/dashboard/ndr', label: 'NDR & Returns', icon: AlertTriangle },
    ],
  },
  {
    id: 'seller-account',
    title: 'Billing & Settings',
    accent: 'slate',
    items: [
      { href: '/dashboard/profile', label: 'My Profile & Billing', icon: UserCircle2 },
      { href: '/dashboard/wallet', label: 'Wallet & Billing', icon: Wallet },
      { href: '/dashboard/settings', label: 'Settings & Team', icon: Settings },
    ],
  },
];

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, activeOrganization, initialized, loading, fetchMe, logout } = useAuthStore();

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [confirmLogout, setConfirmLogout] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [workspaceMenuOpen, setWorkspaceMenuOpen] = useState(false);

  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({
    'admin-ops': true,
    'admin-finance': true,
    'admin-system': false,
    'seller-shipping': true,
    'seller-account': true,
  });

  // Load persisted sidebar dropdown preferences
  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const saved = window.localStorage.getItem('sx_sidebar_groups');
      if (saved) {
        setOpenGroups((prev) => ({ ...prev, ...(JSON.parse(saved) as Record<string, boolean>) }));
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const accountType = resolveClientAccountType(user);
  const staff = isStaffAccount(user);
  const typeMeta = ACCOUNT_TYPE_META[accountType];

  const navGroups = useMemo(() => {
    const allowedAdminGroups = staff
      ? ADMIN_GROUPS.map((group) => ({
          ...group,
          items: group.items.filter(
            (item) => !item.permission || userHasAdminPermission(user, item.permission),
          ),
        })).filter((group) => group.items.length > 0)
      : [];

    if (accountType === 'employee') {
      const employeeAccountGroup: NavGroup = {
        id: 'employee-account',
        title: 'My Account',
        accent: 'slate',
        items: [{ href: '/dashboard/profile', label: 'My Profile & Billing', icon: UserCircle2 }],
      };
      return [...allowedAdminGroups, employeeAccountGroup];
    }

    return [...allowedAdminGroups, ...SELLER_GROUPS];
  }, [accountType, staff, user]);

  const allNav = useMemo(() => navGroups.flatMap((g) => g.items), [navGroups]);

  const isActive = (href: string) => {
    if (href === '/dashboard') return pathname === '/dashboard';
    if (href === '/dashboard/admin') return pathname === '/dashboard/admin';
    return pathname.startsWith(href);
  };

  // Always auto-expand whichever group holds the active route
  useEffect(() => {
    const matchedGroup = navGroups.find((g) => g.items.some((item) => isActive(item.href)));
    if (matchedGroup) {
      setOpenGroups((prev) => (prev[matchedGroup.id] ? prev : { ...prev, [matchedGroup.id]: true }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname, accountType]);

  const toggleGroup = (groupId: string) => {
    setOpenGroups((prev) => {
      const next = { ...prev, [groupId]: !prev[groupId] };
      if (typeof window !== 'undefined') {
        try {
          window.localStorage.setItem('sx_sidebar_groups', JSON.stringify(next));
        } catch {
          // ignore
        }
      }
      return next;
    });
  };

  useEffect(() => {
    if (!initialized) {
      fetchMe();
    }
  }, [initialized, fetchMe]);

  useEffect(() => {
    if (initialized && !user) {
      router.replace('/login');
    }
  }, [initialized, user, router]);

  if (!initialized || loading || !user || !activeOrganization) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-[#f5f9ff]">
        <BrandLogo variant="light" layout="mark" height={48} className="animate-pulse" />
        <p className="text-sm font-medium text-brand-700">Loading Speed Express workspace…</p>
      </div>
    );
  }

  const handleLogout = async () => {
    setLoggingOut(true);
    await logout();
    window.location.assign('/login');
  };

  const initials = (user.name || 'SE')
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');

  const homeHref = getDefaultHomeRoute(user);
  const requiredAdminPerm = pathname.startsWith('/dashboard/admin')
    ? getRequiredPermissionForPath(pathname)
    : null;
  const routeDenied = Boolean(
    requiredAdminPerm && !userHasAdminPermission(user, requiredAdminPerm),
  );

  return (
    <div className="min-h-screen bg-[#f5f9ff]">
      {/* Mobile Backdrop */}
      {drawerOpen && (
        <div
          className="fixed inset-0 z-40 bg-brand-950/60 backdrop-blur-xs transition-opacity lg:hidden"
          onClick={() => setDrawerOpen(false)}
        />
      )}

      {/* Polished Deep-Navy Sidebar */}
      <aside
        className={cn(
          'no-print fixed inset-y-0 left-0 z-50 flex w-[268px] flex-col border-r border-white/[0.06] bg-gradient-to-b from-[#071631] via-[#07152e] to-[#050f22] text-white shadow-2xl transition-transform duration-200 ease-out lg:translate-x-0',
          drawerOpen ? 'translate-x-0' : '-translate-x-full',
        )}
      >
        {/* Pinned Brand Header */}
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-white/[0.08] px-4">
          <Link href={homeHref} className="flex items-center">
            <BrandLogo variant="dark" layout="horizontal" height={30} />
          </Link>
          <button
            type="button"
            onClick={() => setDrawerOpen(false)}
            aria-label="Close sidebar"
            className="rounded-lg p-1.5 text-brand-200 transition hover:bg-white/10 hover:text-white lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Interactive Workspace Switcher Dropdown */}
        <div className="relative shrink-0 px-3 pt-3">
          <button
            type="button"
            aria-expanded={workspaceMenuOpen}
            onClick={() => setWorkspaceMenuOpen((v) => !v)}
            className={cn(
              'w-full rounded-xl border px-3 py-2.5 text-left transition-all duration-150',
              workspaceMenuOpen
                ? 'border-cyanbrand-400/40 bg-white/[0.09] shadow-lg'
                : 'border-white/[0.09] bg-white/[0.04] hover:border-white/20 hover:bg-white/[0.07]',
            )}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-cyanbrand-400">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                  {typeMeta.sidebarTitle}
                </p>
                <p className="mt-0.5 truncate text-[13px] font-bold text-white">
                  {activeOrganization.name}
                </p>
              </div>
              <ChevronDown
                className={cn(
                  'h-4 w-4 shrink-0 text-brand-200 transition-transform duration-200',
                  workspaceMenuOpen && 'rotate-180 text-cyanbrand-400',
                )}
              />
            </div>
            <div className="mt-1.5 flex items-center justify-between text-[11px] text-brand-200/90">
              <span>{formatStatusLabel(activeOrganization.role)}</span>
              <span className="rounded-md bg-brand-600/50 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-brand-100">
                {activeOrganization.plan}
              </span>
            </div>
          </button>

          {/* Dropdown Menu */}
          <div className="accordion-panel" data-open={workspaceMenuOpen}>
            <div className="accordion-inner">
              <div className="mt-1.5 space-y-0.5 rounded-xl border border-white/10 bg-[#0c2146] p-1.5 text-xs shadow-xl">
                <Link
                  href="/dashboard/profile"
                  onClick={() => {
                    setWorkspaceMenuOpen(false);
                    setDrawerOpen(false);
                  }}
                  className="flex items-center justify-between rounded-lg px-2.5 py-2 font-medium text-brand-100 transition hover:bg-white/10 hover:text-white"
                >
                  <span className="flex items-center gap-2">
                    <UserCircle2 className="h-3.5 w-3.5 text-cyanbrand-400" /> My Profile &amp; Billing
                  </span>
                </Link>
                <Link
                  href="/dashboard/settings"
                  onClick={() => {
                    setWorkspaceMenuOpen(false);
                    setDrawerOpen(false);
                  }}
                  className="flex items-center justify-between rounded-lg px-2.5 py-2 font-medium text-brand-100 transition hover:bg-white/10 hover:text-white"
                >
                  <span className="flex items-center gap-2">
                    <Settings className="h-3.5 w-3.5 text-cyanbrand-400" /> Workspace Settings
                  </span>
                </Link>
                <Link
                  href="/dashboard/wallet"
                  onClick={() => {
                    setWorkspaceMenuOpen(false);
                    setDrawerOpen(false);
                  }}
                  className="flex items-center justify-between rounded-lg px-2.5 py-2 font-medium text-brand-100 transition hover:bg-white/10 hover:text-white"
                >
                  <span className="flex items-center gap-2">
                    <Wallet className="h-3.5 w-3.5 text-cyanbrand-400" /> Balance
                  </span>
                  <span className="font-bold text-white">
                    {formatCurrency(activeOrganization.walletBalance)}
                  </span>
                </Link>
                <Link
                  href="/track"
                  className="flex items-center justify-between rounded-lg px-2.5 py-2 font-medium text-cyanbrand-400 transition hover:bg-white/10"
                >
                  <span className="flex items-center gap-2">
                    <Search className="h-3.5 w-3.5" /> Public Tracking Page
                  </span>
                  <ExternalLink className="h-3 w-3 opacity-70" />
                </Link>
              </div>
            </div>
          </div>
        </div>

        {/* Scrollable Dropdown Navigation Area with Soft Edge Fades */}
        <div className="relative mt-2 flex min-h-0 flex-1 flex-col">
          <div
            aria-hidden
            className="pointer-events-none absolute inset-x-0 top-0 z-10 h-3 bg-gradient-to-b from-[#07152e] to-transparent"
          />

          <nav
            aria-label="Sidebar Navigation"
            className="sidebar-scroll flex-1 space-y-2 overflow-y-auto px-3 py-3"
          >
            {navGroups.map((group) => {
              const isOpen = Boolean(openGroups[group.id]);
              const hasActiveChild = group.items.some((item) => isActive(item.href));

              return (
                <div key={group.id} className="select-none">
                  {/* Collapsible Group Header */}
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => toggleGroup(group.id)}
                    className={cn(
                      'group flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left transition-colors',
                      hasActiveChild && !isOpen
                        ? 'bg-brand-600/20 text-white'
                        : 'hover:bg-white/[0.05]',
                    )}
                  >
                    <span
                      className={cn(
                        'flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.14em]',
                        group.accent === 'cyan' ? 'text-cyanbrand-400/90' : 'text-brand-300/80',
                      )}
                    >
                      <span>{group.title}</span>
                      <span className="rounded-full bg-white/[0.08] px-1.5 py-[1px] text-[9px] font-bold text-brand-200">
                        {group.items.length}
                      </span>
                    </span>
                    <ChevronDown
                      className={cn(
                        'h-3.5 w-3.5 text-brand-300/70 transition-transform duration-200 group-hover:text-white',
                        isOpen && 'rotate-180 text-cyanbrand-400',
                      )}
                    />
                  </button>

                  {/* Smooth Accordion Dropdown Items */}
                  <div className="accordion-panel" data-open={isOpen}>
                    <div className="accordion-inner">
                      <div className="ml-2.5 mt-1 space-y-0.5 border-l border-white/[0.08] pl-2.5 pb-1">
                        {group.items.map((item) => {
                          const Icon = item.icon;
                          const active = isActive(item.href);
                          return (
                            <Link
                              key={item.href}
                              href={item.href}
                              onClick={() => setDrawerOpen(false)}
                              className={cn(
                                'group relative flex items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] font-medium transition-all duration-150',
                                active
                                  ? 'bg-gradient-to-r from-brand-600 to-brand-500 text-white shadow-glow'
                                  : 'text-brand-100/80 hover:translate-x-0.5 hover:bg-white/[0.07] hover:text-white',
                              )}
                            >
                              {active && (
                                <span
                                  aria-hidden
                                  className="absolute -left-[11px] top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-full bg-cyanbrand-400"
                                />
                              )}
                              <Icon
                                className={cn(
                                  'h-[16px] w-[16px] shrink-0 transition-colors',
                                  active
                                    ? 'text-white'
                                    : 'text-brand-300/80 group-hover:text-cyanbrand-400',
                                )}
                              />
                              <span className="truncate">{item.label}</span>
                            </Link>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </nav>

          <div
            aria-hidden
            className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-4 bg-gradient-to-t from-[#050f22] to-transparent"
          />
        </div>

        {/* Pinned User Footer */}
        <div className="shrink-0 border-t border-white/[0.08] bg-[#050e1f]/90 p-3">
          <div className="flex items-center justify-between gap-2 rounded-xl border border-white/[0.07] bg-white/[0.04] px-2.5 py-2">
            <Link
              href="/dashboard/profile"
              onClick={() => setDrawerOpen(false)}
              className="flex min-w-0 flex-1 items-center gap-2.5 rounded-lg p-0.5 transition hover:bg-white/[0.06]"
            >
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-brand-500 to-cyanbrand-500 text-xs font-extrabold text-white shadow-sm">
                {initials}
              </div>
              <div className="min-w-0">
                <p className="truncate text-xs font-bold text-white">{user.name}</p>
                <p className="truncate text-[10px] text-brand-300">{user.email}</p>
              </div>
            </Link>
            <button
              type="button"
              onClick={() => setConfirmLogout(true)}
              title="Sign out"
              aria-label="Sign out"
              className="rounded-lg p-1.5 text-brand-200 transition hover:bg-rose-500/20 hover:text-rose-300"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex min-h-screen flex-col lg:pl-[268px]">
        <header className="no-print sticky top-0 z-30 flex h-16 items-center justify-between border-b border-brand-100 bg-white/90 px-4 backdrop-blur-md sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="rounded-xl p-2 text-brand-900 hover:bg-brand-50 lg:hidden"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="lg:hidden">
              <BrandLogo variant="light" layout="mark" height={28} />
            </div>
            <h1 className="hidden text-base font-bold text-brand-950 sm:block">
              {allNav.find((n) => isActive(n.href))?.label || 'Speed Express'}
            </h1>
          </div>

          <div className="flex items-center gap-2 sm:gap-2.5">
            <Link
              href="/dashboard/wallet"
              className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-xl border border-brand-200 bg-brand-50 px-3 text-xs font-bold text-brand-900 transition hover:bg-brand-100 sm:text-sm"
              title="Open Wallet & Billing"
            >
              <Wallet className="h-4 w-4 shrink-0 text-brand-600" />
              <span>{formatCurrency(activeOrganization.walletBalance)}</span>
            </Link>
            <Link
              href="/dashboard/rates"
              className={cn(
                'inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-xl border px-3 text-xs font-bold transition',
                pathname.startsWith('/dashboard/rates')
                  ? 'border-brand-600 bg-brand-600 text-white shadow-sm'
                  : 'border-brand-200 bg-white text-brand-800 hover:border-brand-300 hover:bg-brand-50',
              )}
              title="Open Shipping Rate Calculator"
            >
              <Calculator className="h-4 w-4 shrink-0" />
              <span className="hidden sm:inline">Rate Calculator</span>
              <span className="sm:hidden">Rates</span>
            </Link>
            <Link
              href="/dashboard/orders"
              className="btn-primary hidden h-9 whitespace-nowrap py-0 text-xs md:inline-flex"
            >
              + Create Order
            </Link>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6 lg:p-8">
          {routeDenied ? (
            <div className="mx-auto max-w-lg rounded-2xl border border-rose-200 bg-white p-8 text-center shadow-card">
              <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
                <ShieldAlert className="h-6 w-6" />
              </div>
              <h2 className="text-lg font-extrabold text-brand-950">Access Restricted</h2>
              <p className="mt-2 text-sm text-slate-600">
                Your <strong>{typeMeta.label}</strong> account does not have permission to open this
                page. Contact a Super Admin if you need access.
              </p>
              <Link href={homeHref} className="btn-primary mt-5 inline-flex">
                Go to Allowed Workspace
              </Link>
            </div>
          ) : (
            children
          )}
        </main>
      </div>

      <ConfirmDialog
        open={confirmLogout}
        title="Sign out of Speed Express?"
        description="Your current session will be revoked on the server. You can sign back in anytime."
        confirmLabel="Sign Out"
        variant="warning"
        loading={loggingOut}
        onConfirm={handleLogout}
        onClose={() => setConfirmLogout(false)}
      />
    </div>
  );
}
