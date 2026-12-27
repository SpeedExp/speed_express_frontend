'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  AlertTriangle,
  Calculator,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Settings,
  ShieldAlert,
  Truck,
  Wallet,
  X,
  Search,
} from 'lucide-react';
import { BrandLogo } from '@/components/BrandLogo';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { useAuthStore } from '@/store/authStore';
import { cn, formatCurrency, formatStatusLabel } from '@/lib/utils';

const NAV_ITEMS = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/dashboard/orders', label: 'Orders', icon: Package },
  { href: '/dashboard/shipments', label: 'Shipments', icon: Truck },
  { href: '/dashboard/rates', label: 'Rate Calculator', icon: Calculator },
  { href: '/dashboard/ndr', label: 'NDR & Returns', icon: AlertTriangle },
  { href: '/dashboard/wallet', label: 'Wallet & Billing', icon: Wallet },
  { href: '/dashboard/settings', label: 'Settings & Team', icon: Settings },
];

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, activeOrganization, initialized, loading, fetchMe, logout } = useAuthStore();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [confirmLogout, setConfirmLogout] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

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
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#f5f9ff] gap-4">
        <BrandLogo variant="light" layout="mark" height={48} className="animate-pulse" />
        <p className="text-sm font-medium text-brand-700">Loading Speed Express workspace…</p>
      </div>
    );
  }

  const navLinks = user.isSuperAdmin
    ? [...NAV_ITEMS, { href: '/dashboard/admin', label: 'Super Admin', icon: ShieldAlert }]
    : NAV_ITEMS;

  const isActive = (href: string) =>
    href === '/dashboard' ? pathname === '/dashboard' : pathname.startsWith(href);

  const handleLogout = async () => {
    setLoggingOut(true);
    await logout();
    window.location.assign('/login');
  };

  return (
    <div className="min-h-screen bg-[#f5f9ff]">
      {/* Mobile Overlay */}
      {drawerOpen && (
        <div
          className="fixed inset-0 z-40 bg-brand-950/50 backdrop-blur-xs lg:hidden"
          onClick={() => setDrawerOpen(false)}
        />
      )}

      {/* Sidebar (Deep Navy + Crisp Blue/White Active Pill) */}
      <aside
        className={cn(
          'no-print fixed inset-y-0 left-0 z-50 flex w-64 flex-col bg-brand-950 text-white transition-transform duration-200 lg:translate-x-0',
          drawerOpen ? 'translate-x-0' : '-translate-x-full',
        )}
      >
        <div className="flex h-16 items-center justify-between border-b border-white/10 px-5">
          <Link href="/dashboard">
            <BrandLogo variant="dark" layout="horizontal" height={30} />
          </Link>
          <button
            type="button"
            onClick={() => setDrawerOpen(false)}
            className="rounded-lg p-1.5 text-brand-200 hover:bg-white/10 lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Active Org Badge */}
        <div className="mx-3 mt-4 rounded-xl border border-white/10 bg-white/5 p-3">
          <p className="text-[10px] font-semibold uppercase tracking-widest text-cyanbrand-400">
            Workspace
          </p>
          <p className="mt-0.5 truncate text-sm font-bold text-white">{activeOrganization.name}</p>
          <div className="mt-1.5 flex items-center justify-between text-[11px] text-brand-200">
            <span>{formatStatusLabel(activeOrganization.role)}</span>
            <span className="rounded bg-brand-600/50 px-1.5 py-0.5 uppercase">
              {activeOrganization.plan}
            </span>
          </div>
        </div>

        <nav className="mt-5 flex-1 space-y-1 overflow-y-auto px-3">
          {navLinks.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setDrawerOpen(false)}
                className={cn(
                  'flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all',
                  active
                    ? 'bg-gradient-to-r from-brand-600 to-brand-500 text-white shadow-glow'
                    : 'text-brand-100/80 hover:bg-white/10 hover:text-white',
                )}
              >
                <Icon className="h-4.5 w-4.5 h-[18px] w-[18px] shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-white/10 p-3">
          <Link
            href="/track"
            className="mb-2 flex items-center gap-2.5 rounded-xl bg-white/5 px-3.5 py-2 text-xs font-medium text-cyanbrand-400 transition hover:bg-white/10"
          >
            <Search className="h-4 w-4" /> Public Tracking Portal
          </Link>
          <div className="flex items-center justify-between rounded-xl px-2 py-2">
            <div className="min-w-0">
              <p className="truncate text-xs font-bold text-white">{user.name}</p>
              <p className="truncate text-[11px] text-brand-300">{user.email}</p>
            </div>
            <button
              type="button"
              onClick={() => setConfirmLogout(true)}
              title="Sign out"
              className="rounded-lg p-2 text-brand-200 transition hover:bg-white/10 hover:text-rose-300"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex min-h-screen flex-col lg:pl-64">
        {/* Topbar */}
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
              {navLinks.find((n) => isActive(n.href))?.label || 'Speed Express'}
            </h1>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3">
            <Link
              href="/dashboard/wallet"
              className="inline-flex items-center gap-1.5 rounded-xl border border-brand-200 bg-brand-50 px-3 py-1.5 text-xs font-bold text-brand-900 transition hover:bg-brand-100 sm:text-sm"
            >
              <Wallet className="h-4 w-4 text-brand-600" />
              <span>{formatCurrency(activeOrganization.walletBalance)}</span>
            </Link>
            <Link href="/dashboard/orders" className="btn-primary hidden py-2 text-xs sm:inline-flex">
              + Create Order
            </Link>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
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
