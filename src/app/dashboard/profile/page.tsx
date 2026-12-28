'use client';

import React, { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  Building2,
  CheckCircle2,
  KeyRound,
  Laptop,
  LogOut,
  Save,
  ShieldCheck,
  Trash2,
  User,
} from 'lucide-react';
import { api } from '@/lib/api';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { FieldError, RequiredMark } from '@/components/FieldError';
import {
  hasErrors,
  inputErrorClass,
  isValidEmail,
  isValidPhone,
  isValidPincode,
  validateStrongPassword,
  type FieldErrors,
} from '@/lib/validation';
import { formatDateTime, formatStatusLabel } from '@/lib/utils';
import { useAuthStore, type ActiveOrg, type AuthUser, type MembershipItem } from '@/store/authStore';

const GSTIN_RE = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;
const PAN_RE = /^[A-Z]{5}[0-9]{4}[A-Z]$/;

interface OrgDetails {
  _id: string;
  name: string;
  slug: string;
  plan: string;
  status: string;
  gstin?: string;
  pan?: string;
  website?: string;
  supportEmail?: string;
  supportPhone?: string;
  billing?: {
    legalName?: string;
    addressLine1?: string;
    city?: string;
    state?: string;
    pincode?: string;
    email?: string;
    phone?: string;
  };
  settings?: {
    autoSelectCheapest?: boolean;
    codEnabled?: boolean;
    notificationsEnabled?: boolean;
  };
}

interface ActiveSession {
  id: string;
  ipAddress: string;
  userAgent: string;
  lastSeenAt: string;
  createdAt: string;
  expiresAt: string;
  isCurrent: boolean;
}

export default function ProfilePage() {
  const qc = useQueryClient();
  const { user, activeOrganization, setSession, clearSession } = useAuthStore();

  const canEditBilling = Boolean(
    user?.isSuperAdmin || activeOrganization?.permissions?.includes('org:update'),
  );

  // Personal Profile State
  const [profile, setProfile] = useState({ name: '', phone: '' });
  const [profileErrors, setProfileErrors] = useState<FieldErrors<'name' | 'phone'>>({});

  // Billing & Business Details State
  const [billing, setBilling] = useState({
    name: '',
    legalName: '',
    gstin: '',
    pan: '',
    addressLine1: '',
    city: '',
    state: '',
    pincode: '',
    billingEmail: '',
    billingPhone: '',
    supportEmail: '',
    supportPhone: '',
    website: '',
    autoSelectCheapest: true,
    codEnabled: true,
  });
  const [billingErrors, setBillingErrors] = useState<FieldErrors<keyof typeof billing>>({});

  // Password Change State
  const [pwd, setPwd] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [pwdErrors, setPwdErrors] = useState<FieldErrors<keyof typeof pwd>>({});

  const [revokeTarget, setRevokeTarget] = useState<ActiveSession | null>(null);
  const [confirmLogoutAll, setConfirmLogoutAll] = useState(false);

  useEffect(() => {
    if (user) {
      setProfile({ name: user.name || '', phone: user.phone || '' });
    }
  }, [user]);

  const { data: org } = useQuery({
    queryKey: ['current-org-profile'],
    queryFn: async () => (await api.get<OrgDetails>('/organizations/current')).data,
  });

  useEffect(() => {
    if (!org) return;
    setBilling({
      name: org.name || '',
      legalName: org.billing?.legalName || org.name || '',
      gstin: org.gstin || '',
      pan: org.pan || '',
      addressLine1: org.billing?.addressLine1 || '',
      city: org.billing?.city || '',
      state: org.billing?.state || '',
      pincode: org.billing?.pincode || '',
      billingEmail: org.billing?.email || org.supportEmail || '',
      billingPhone: org.billing?.phone || org.supportPhone || '',
      supportEmail: org.supportEmail || '',
      supportPhone: org.supportPhone || '',
      website: org.website || '',
      autoSelectCheapest: org.settings?.autoSelectCheapest ?? true,
      codEnabled: org.settings?.codEnabled ?? true,
    });
  }, [org]);

  const { data: sessions } = useQuery({
    queryKey: ['active-sessions'],
    queryFn: async () => (await api.get<{ items: ActiveSession[] }>('/auth/sessions')).data.items,
  });

  const saveProfileMutation = useMutation({
    mutationFn: async () =>
      api.patch<{
        user: AuthUser;
        activeOrganization: ActiveOrg;
        memberships: MembershipItem[];
      }>('/auth/profile', {
        name: profile.name.trim(),
        phone: profile.phone.trim(),
      }),
    onSuccess: (res) => {
      setSession(res.data);
      toast.success('Profile updated successfully!');
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : 'Profile update failed'),
  });

  const saveBillingMutation = useMutation({
    mutationFn: async () =>
      api.patch<OrgDetails>('/organizations/current', {
        name: billing.name.trim(),
        gstin: billing.gstin.trim().toUpperCase(),
        pan: billing.pan.trim().toUpperCase(),
        website: billing.website.trim(),
        supportEmail: billing.supportEmail.trim(),
        supportPhone: billing.supportPhone.trim(),
        billing: {
          legalName: billing.legalName.trim(),
          addressLine1: billing.addressLine1.trim(),
          city: billing.city.trim(),
          state: billing.state.trim(),
          pincode: billing.pincode.trim(),
          email: billing.billingEmail.trim(),
          phone: billing.billingPhone.trim(),
        },
        settings: {
          autoSelectCheapest: billing.autoSelectCheapest,
          codEnabled: billing.codEnabled,
        },
      }),
    onSuccess: () => {
      toast.success('Business & billing details saved!');
      qc.invalidateQueries({ queryKey: ['current-org-profile'] });
      qc.invalidateQueries({ queryKey: ['dashboard'] });
      useAuthStore.getState().fetchMe();
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : 'Could not save billing details'),
  });

  const changePwdMutation = useMutation({
    mutationFn: async () =>
      api.post('/auth/change-password', {
        currentPassword: pwd.currentPassword,
        newPassword: pwd.newPassword,
      }),
    onSuccess: () => {
      toast.success('Password updated! Other devices have been signed out.');
      setPwd({ currentPassword: '', newPassword: '', confirmPassword: '' });
      setPwdErrors({});
      qc.invalidateQueries({ queryKey: ['active-sessions'] });
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : 'Password change failed'),
  });

  const revokeSessionMutation = useMutation({
    mutationFn: async (sessionId: string) => api.del(`/auth/sessions/${sessionId}`),
    onSuccess: () => {
      toast.success('Device session revoked');
      setRevokeTarget(null);
      qc.invalidateQueries({ queryKey: ['active-sessions'] });
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : 'Failed to revoke session'),
  });

  const submitProfile = (e: React.FormEvent) => {
    e.preventDefault();
    const errs: FieldErrors<'name' | 'phone'> = {};
    if (!profile.name.trim() || profile.name.trim().length < 2) errs.name = 'Enter your full name (min 2 chars)';
    if (profile.phone.trim() && !isValidPhone(profile.phone)) errs.phone = 'Enter a valid 10-digit mobile number';
    setProfileErrors(errs);
    if (hasErrors(errs)) return;
    saveProfileMutation.mutate();
  };

  const submitBilling = (e: React.FormEvent) => {
    e.preventDefault();
    const errs: FieldErrors<keyof typeof billing> = {};
    if (!billing.name.trim() || billing.name.trim().length < 2) errs.name = 'Display business name is required';
    if (billing.gstin.trim() && !GSTIN_RE.test(billing.gstin.trim().toUpperCase())) {
      errs.gstin = 'Enter a valid 15-character GSTIN (e.g. 27AADCU9603R1ZM)';
    }
    if (billing.pan.trim() && !PAN_RE.test(billing.pan.trim().toUpperCase())) {
      errs.pan = 'Enter a valid 10-character PAN (e.g. ABCDE1234F)';
    }
    if (billing.pincode.trim() && !isValidPincode(billing.pincode)) {
      errs.pincode = 'Enter a valid 6-digit pincode';
    }
    if (billing.billingEmail.trim() && !isValidEmail(billing.billingEmail)) {
      errs.billingEmail = 'Enter a valid billing email';
    }
    if (billing.supportEmail.trim() && !isValidEmail(billing.supportEmail)) {
      errs.supportEmail = 'Enter a valid support email';
    }
    if (billing.website.trim() && !/^https?:\/\//i.test(billing.website.trim())) {
      errs.website = 'Include https:// or http://';
    }
    setBillingErrors(errs);
    if (hasErrors(errs)) {
      toast.error('Please fix the highlighted billing fields');
      return;
    }
    saveBillingMutation.mutate();
  };

  const needsCurrentPassword = user?.hasPassword !== false;

  const submitPassword = (e: React.FormEvent) => {
    e.preventDefault();
    const errs: FieldErrors<keyof typeof pwd> = {};
    if (needsCurrentPassword && !pwd.currentPassword) errs.currentPassword = 'Enter your current password';
    const strongErr = validateStrongPassword(pwd.newPassword);
    if (strongErr) errs.newPassword = strongErr;
    if (pwd.confirmPassword !== pwd.newPassword) errs.confirmPassword = 'Passwords do not match';
    setPwdErrors(errs);
    if (hasErrors(errs)) return;
    changePwdMutation.mutate();
  };

  const handleLogoutAll = async () => {
    try {
      await api.post('/auth/logout-all');
      clearSession();
      window.location.assign('/login');
    } catch {
      toast.error('Failed to logout all devices');
    }
  };

  const initials = (user?.name || 'SE')
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');

  return (
    <div className="space-y-6">
      {/* Header Identity Card */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl bg-gradient-to-r from-brand-950 via-brand-900 to-brand-700 p-6 text-white shadow-card sm:flex-row sm:items-center">
        <div className="flex items-center gap-4">
          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-500 to-cyanbrand-500 text-2xl font-black text-white shadow-lg">
            {initials}
          </div>
          <div>
            <h2 className="text-xl font-extrabold sm:text-2xl">{user?.name}</h2>
            <p className="text-sm text-brand-100">{user?.email}</p>
            <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px]">
              <span className="rounded-full bg-white/15 px-2.5 py-0.5 font-bold uppercase text-cyanbrand-400">
                {formatStatusLabel(activeOrganization?.role || 'member')}
              </span>
              {user?.emailVerified && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2.5 py-0.5 font-semibold text-emerald-300">
                  <CheckCircle2 className="h-3 w-3" /> Email Verified
                </span>
              )}
              <span className="rounded-full bg-white/10 px-2.5 py-0.5 font-semibold uppercase text-brand-100">
                Plan: {activeOrganization?.plan}
              </span>
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setConfirmLogoutAll(true)}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/25 bg-white/10 px-4 py-2 text-xs font-semibold text-white transition hover:bg-rose-500/30"
        >
          <LogOut className="h-4 w-4" /> Logout All Devices
        </button>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Personal Profile */}
        <form noValidate onSubmit={submitProfile} className="surface-card p-6">
          <div className="mb-5 flex items-center gap-2">
            <User className="h-5 w-5 text-brand-600" />
            <div>
              <h3 className="text-base font-bold text-brand-950">Personal Details</h3>
              <p className="text-xs text-slate-500">Synced directly with your user account in MongoDB.</p>
            </div>
          </div>
          <div className="space-y-4">
            <div>
              <label className="label-text">
                Full Name <RequiredMark />
              </label>
              <input
                className={`input-field ${inputErrorClass(profileErrors.name)}`}
                value={profile.name}
                onChange={(e) => {
                  setProfile({ ...profile, name: e.target.value });
                  setProfileErrors((p) => ({ ...p, name: undefined }));
                }}
              />
              <FieldError message={profileErrors.name} />
            </div>
            <div>
              <label className="label-text">Work Email (Read-only)</label>
              <input disabled className="input-field" value={user?.email || ''} />
            </div>
            <div>
              <label className="label-text">Mobile Number</label>
              <input
                className={`input-field ${inputErrorClass(profileErrors.phone)}`}
                value={profile.phone}
                onChange={(e) => {
                  setProfile({ ...profile, phone: e.target.value });
                  setProfileErrors((p) => ({ ...p, phone: undefined }));
                }}
                placeholder="+919876543210"
              />
              <FieldError message={profileErrors.phone} />
            </div>
            <button type="submit" disabled={saveProfileMutation.isPending} className="btn-primary">
              <Save className="h-4 w-4" />
              {saveProfileMutation.isPending ? 'Saving…' : 'Save Profile'}
            </button>
          </div>
        </form>

        {/* Change Password */}
        <form noValidate onSubmit={submitPassword} className="surface-card p-6">
          <div className="mb-5 flex items-center gap-2">
            <KeyRound className="h-5 w-5 text-brand-600" />
            <div>
              <h3 className="text-base font-bold text-brand-950">Change Password</h3>
              <p className="text-xs text-slate-500">Signs out all other devices automatically for security.</p>
            </div>
          </div>
          <div className="space-y-4">
            {needsCurrentPassword && (
              <div>
                <label className="label-text">
                  Current Password <RequiredMark />
                </label>
                <input
                  type="password"
                  className={`input-field ${inputErrorClass(pwdErrors.currentPassword)}`}
                  value={pwd.currentPassword}
                  onChange={(e) => {
                    setPwd({ ...pwd, currentPassword: e.target.value });
                    setPwdErrors((p) => ({ ...p, currentPassword: undefined }));
                  }}
                />
                <FieldError message={pwdErrors.currentPassword} />
              </div>
            )}
            <div>
              <label className="label-text">
                New Password <RequiredMark />
              </label>
              <input
                type="password"
                className={`input-field ${inputErrorClass(pwdErrors.newPassword)}`}
                value={pwd.newPassword}
                onChange={(e) => {
                  setPwd({ ...pwd, newPassword: e.target.value });
                  setPwdErrors((p) => ({ ...p, newPassword: undefined }));
                }}
                placeholder="Min 8 chars, 1 uppercase & 1 number"
              />
              <FieldError message={pwdErrors.newPassword} />
            </div>
            <div>
              <label className="label-text">
                Confirm New Password <RequiredMark />
              </label>
              <input
                type="password"
                className={`input-field ${inputErrorClass(pwdErrors.confirmPassword)}`}
                value={pwd.confirmPassword}
                onChange={(e) => {
                  setPwd({ ...pwd, confirmPassword: e.target.value });
                  setPwdErrors((p) => ({ ...p, confirmPassword: undefined }));
                }}
              />
              <FieldError message={pwdErrors.confirmPassword} />
            </div>
            <button type="submit" disabled={changePwdMutation.isPending} className="btn-primary">
              <ShieldCheck className="h-4 w-4" />
              {changePwdMutation.isPending ? 'Updating…' : 'Update Password'}
            </button>
          </div>
        </form>
      </div>

      {/* Business & GST Billing Details */}
      <form noValidate onSubmit={submitBilling} className="surface-card p-6">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Building2 className="h-5 w-5 text-brand-600" />
            <div>
              <h3 className="text-base font-bold text-brand-950">Business &amp; GST Billing Details</h3>
              <p className="text-xs text-slate-500">
                Used on monthly GST invoices, shipping labels, and COD settlement statements.
              </p>
            </div>
          </div>
          {!canEditBilling && (
            <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-700">
              View only — Owner required to edit
            </span>
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label className="label-text">
              Workspace Name <RequiredMark />
            </label>
            <input
              disabled={!canEditBilling}
              className={`input-field ${inputErrorClass(billingErrors.name)}`}
              value={billing.name}
              onChange={(e) => {
                setBilling({ ...billing, name: e.target.value });
                setBillingErrors((p) => ({ ...p, name: undefined }));
              }}
            />
            <FieldError message={billingErrors.name} />
          </div>
          <div>
            <label className="label-text">Legal Billing Entity Name</label>
            <input
              disabled={!canEditBilling}
              className="input-field"
              value={billing.legalName}
              onChange={(e) => setBilling({ ...billing, legalName: e.target.value })}
              placeholder="As on GST certificate"
            />
          </div>
          <div>
            <label className="label-text">Website</label>
            <input
              disabled={!canEditBilling}
              className={`input-field ${inputErrorClass(billingErrors.website)}`}
              value={billing.website}
              onChange={(e) => {
                setBilling({ ...billing, website: e.target.value });
                setBillingErrors((p) => ({ ...p, website: undefined }));
              }}
              placeholder="https://yourstore.in"
            />
            <FieldError message={billingErrors.website} />
          </div>

          <div>
            <label className="label-text">GSTIN</label>
            <input
              disabled={!canEditBilling}
              maxLength={15}
              className={`input-field font-mono uppercase ${inputErrorClass(billingErrors.gstin)}`}
              value={billing.gstin}
              onChange={(e) => {
                setBilling({ ...billing, gstin: e.target.value.toUpperCase() });
                setBillingErrors((p) => ({ ...p, gstin: undefined }));
              }}
              placeholder="27AADCU9603R1ZM"
            />
            <FieldError message={billingErrors.gstin} />
          </div>
          <div>
            <label className="label-text">PAN Number</label>
            <input
              disabled={!canEditBilling}
              maxLength={10}
              className={`input-field font-mono uppercase ${inputErrorClass(billingErrors.pan)}`}
              value={billing.pan}
              onChange={(e) => {
                setBilling({ ...billing, pan: e.target.value.toUpperCase() });
                setBillingErrors((p) => ({ ...p, pan: undefined }));
              }}
              placeholder="AADCU9603R"
            />
            <FieldError message={billingErrors.pan} />
          </div>
          <div>
            <label className="label-text">Billing Email</label>
            <input
              disabled={!canEditBilling}
              type="email"
              className={`input-field ${inputErrorClass(billingErrors.billingEmail)}`}
              value={billing.billingEmail}
              onChange={(e) => {
                setBilling({ ...billing, billingEmail: e.target.value });
                setBillingErrors((p) => ({ ...p, billingEmail: undefined }));
              }}
              placeholder="accounts@company.in"
            />
            <FieldError message={billingErrors.billingEmail} />
          </div>

          <div className="sm:col-span-2">
            <label className="label-text">Registered Billing Address</label>
            <input
              disabled={!canEditBilling}
              className="input-field"
              value={billing.addressLine1}
              onChange={(e) => setBilling({ ...billing, addressLine1: e.target.value })}
              placeholder="Office / Unit number, Street, Area"
            />
          </div>
          <div>
            <label className="label-text">Billing Pincode</label>
            <input
              disabled={!canEditBilling}
              maxLength={6}
              className={`input-field font-mono ${inputErrorClass(billingErrors.pincode)}`}
              value={billing.pincode}
              onChange={(e) => {
                setBilling({ ...billing, pincode: e.target.value.replace(/\D/g, '') });
                setBillingErrors((p) => ({ ...p, pincode: undefined }));
              }}
              placeholder="400072"
            />
            <FieldError message={billingErrors.pincode} />
          </div>

          <div>
            <label className="label-text">City</label>
            <input
              disabled={!canEditBilling}
              className="input-field"
              value={billing.city}
              onChange={(e) => setBilling({ ...billing, city: e.target.value })}
            />
          </div>
          <div>
            <label className="label-text">State</label>
            <input
              disabled={!canEditBilling}
              className="input-field"
              value={billing.state}
              onChange={(e) => setBilling({ ...billing, state: e.target.value })}
            />
          </div>
          <div>
            <label className="label-text">Billing / Support Phone</label>
            <input
              disabled={!canEditBilling}
              className="input-field"
              value={billing.billingPhone}
              onChange={(e) => setBilling({ ...billing, billingPhone: e.target.value, supportPhone: e.target.value })}
              placeholder="+919876543210"
            />
          </div>
        </div>

        <div className="mt-5 flex flex-wrap gap-6 border-t border-slate-100 pt-5 text-sm">
          <label className="inline-flex cursor-pointer items-center gap-2 font-medium text-slate-700">
            <input
              type="checkbox"
              disabled={!canEditBilling}
              checked={billing.autoSelectCheapest}
              onChange={(e) => setBilling({ ...billing, autoSelectCheapest: e.target.checked })}
              className="h-4 w-4 rounded border-slate-300 text-brand-600"
            />
            Auto-highlight cheapest courier on booking
          </label>
          <label className="inline-flex cursor-pointer items-center gap-2 font-medium text-slate-700">
            <input
              type="checkbox"
              disabled={!canEditBilling}
              checked={billing.codEnabled}
              onChange={(e) => setBilling({ ...billing, codEnabled: e.target.checked })}
              className="h-4 w-4 rounded border-slate-300 text-brand-600"
            />
            Enable Cash on Delivery (COD) orders
          </label>
        </div>

        {canEditBilling && (
          <div className="mt-6 flex justify-end">
            <button type="submit" disabled={saveBillingMutation.isPending} className="btn-primary px-6">
              <Save className="h-4 w-4" />
              {saveBillingMutation.isPending ? 'Saving…' : 'Save Business & Billing Details'}
            </button>
          </div>
        )}
      </form>

      {/* Active Device Sessions */}
      <div className="surface-card p-6">
        <div className="mb-4 flex items-center gap-2">
          <Laptop className="h-5 w-5 text-brand-600" />
          <div>
            <h3 className="text-base font-bold text-brand-950">Active Login Sessions</h3>
            <p className="text-xs text-slate-500">Review devices currently signed into your account.</p>
          </div>
        </div>
        <div className="space-y-2.5">
          {sessions?.map((s) => (
            <div
              key={s.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 px-4 py-3 text-xs"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-mono font-bold text-brand-900">{s.ipAddress}</span>
                  {s.isCurrent && (
                    <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                      Current Device
                    </span>
                  )}
                </div>
                <p className="mt-0.5 max-w-lg truncate text-slate-500">{s.userAgent}</p>
                <p className="text-[11px] text-slate-400">
                  Last active {formatDateTime(s.lastSeenAt)} • Signed in {formatDateTime(s.createdAt)}
                </p>
              </div>
              {!s.isCurrent && (
                <button
                  type="button"
                  onClick={() => setRevokeTarget(s)}
                  className="btn-secondary border-rose-200 px-3 py-1.5 text-xs text-rose-600 hover:bg-rose-50"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Revoke
                </button>
              )}
            </div>
          ))}
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(revokeTarget)}
        title="Revoke this device session?"
        description="That browser or phone will be signed out immediately and will need to log in again."
        confirmLabel="Revoke Session"
        variant="danger"
        loading={revokeSessionMutation.isPending}
        onConfirm={() => {
          if (revokeTarget) revokeSessionMutation.mutate(revokeTarget.id);
        }}
        onClose={() => setRevokeTarget(null)}
      />

      <ConfirmDialog
        open={confirmLogoutAll}
        title="Logout from all devices?"
        description="Every active session across all browsers and phones will be revoked immediately."
        confirmLabel="Logout All Devices"
        variant="danger"
        onConfirm={handleLogoutAll}
        onClose={() => setConfirmLogoutAll(false)}
      />
    </div>
  );
}
