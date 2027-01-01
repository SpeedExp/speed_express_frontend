'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { toast } from 'sonner';
import { ArrowRight, Eye, EyeOff, Lock, Mail, ShieldCheck, Smartphone } from 'lucide-react';
import { BrandLogo } from '@/components/BrandLogo';
import { GoogleSignInButton } from '@/components/GoogleSignInButton';
import { FieldError, RequiredMark } from '@/components/FieldError';
import { api } from '@/lib/api';
import {
  hasErrors,
  inputErrorClass,
  isValidEmail,
  isValidPhone,
  type FieldErrors,
} from '@/lib/validation';
import { getDefaultHomeRoute } from '@/lib/permissions';
import { useAuthStore, type ActiveOrg, type AuthUser, type MembershipItem } from '@/store/authStore';

const IS_DEV = process.env.NEXT_PUBLIC_APP_ENV === 'development';

export default function LoginPage() {
  const setSession = useAuthStore((s) => s.setSession);

  const [mode, setMode] = useState<'password' | 'otp'>('password');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);

  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [devOtpHint, setDevOtpHint] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState<FieldErrors<'email' | 'password' | 'phone' | 'otp'>>({});

  const clearError = (field: 'email' | 'password' | 'phone' | 'otp') => {
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: undefined }));
  };

  const handlePasswordLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: typeof errors = {};
    if (!email.trim()) nextErrors.email = 'Work email is required';
    else if (!isValidEmail(email)) nextErrors.email = 'Enter a valid email address';
    if (!password) nextErrors.password = 'Password is required';

    setErrors(nextErrors);
    if (hasErrors(nextErrors)) return;

    setSubmitting(true);
    try {
      const res = await api.post<{
        user: AuthUser;
        activeOrganization: ActiveOrg;
        memberships: MembershipItem[];
        sessionToken?: string;
      }>('/auth/login', { email: email.trim(), password });
      setSession(res.data);
      toast.success(`Welcome back, ${res.data.user.name}!`);
      window.location.assign(getDefaultHomeRoute(res.data.user));
      return;
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Login failed');
      setSubmitting(false);
    }
  };

  const handleSendOtp = async () => {
    if (!phone.trim()) {
      setErrors((prev) => ({ ...prev, phone: 'Mobile number is required' }));
      return;
    }
    if (!isValidPhone(phone)) {
      setErrors((prev) => ({ ...prev, phone: 'Enter a valid 10-digit Indian mobile number' }));
      return;
    }
    clearError('phone');
    setSubmitting(true);
    try {
      const res = await api.post<{ message: string; devOtp?: string }>('/auth/send-otp', {
        contact: phone.trim(),
        channel: 'sms',
        purpose: 'login',
      });
      setOtpSent(true);
      if (res.data.devOtp) setDevOtpHint(res.data.devOtp);
      toast.success(res.data.message);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not send OTP');
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: typeof errors = {};
    if (!phone.trim()) nextErrors.phone = 'Mobile number is required';
    else if (!isValidPhone(phone)) nextErrors.phone = 'Enter a valid 10-digit Indian mobile number';
    if (!otp.trim()) nextErrors.otp = 'Enter the 6-digit OTP';
    else if (!/^\d{6}$/.test(otp)) nextErrors.otp = 'OTP must be exactly 6 digits';

    setErrors(nextErrors);
    if (hasErrors(nextErrors)) return;

    setSubmitting(true);
    try {
      const res = await api.post<{
        user: AuthUser;
        activeOrganization: ActiveOrg;
        memberships: MembershipItem[];
        sessionToken?: string;
      }>('/auth/verify-otp', {
        contact: phone.trim(),
        channel: 'sms',
        purpose: 'login',
        otp,
      });
      setSession(res.data);
      toast.success(`Welcome back, ${res.data.user.name}!`);
      window.location.assign(getDefaultHomeRoute(res.data.user));
      return;
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Invalid OTP');
      setSubmitting(false);
    }
  };

  const quickFill = (demoEmail: string, demoPassword: string) => {
    setMode('password');
    setEmail(demoEmail);
    setPassword(demoPassword);
    setErrors({});
  };

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      {/* Left Brand Panel */}
      <div className="hidden flex-col justify-between bg-gradient-to-br from-brand-950 via-brand-900 to-brand-700 p-12 text-white lg:flex">
        <Link href="/">
          <BrandLogo variant="dark" layout="horizontal" height={36} />
        </Link>

        <div className="max-w-md">
          <div className="mb-8 flex justify-start">
            <BrandLogo variant="dark" layout="stacked" height={170} />
          </div>
          <h1 className="text-3xl font-extrabold leading-tight">
            One control tower for every parcel, courier, and rupee.
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-brand-100/90">
            Protected by opaque database-backed sessions, Argon2id password hashing, HMAC-verified
            OTPs, and strict multi-tenant workspace isolation.
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs text-brand-200">
          <ShieldCheck className="h-4 w-4 text-cyanbrand-400" />
          Enterprise Security • speedxpress.in
        </div>
      </div>

      {/* Right Auth Form */}
      <div className="flex flex-col justify-center bg-[#f7faff] px-4 py-10 sm:px-8">
        <div className="mx-auto w-full max-w-md">
          <div className="mb-8 flex justify-center lg:hidden">
            <Link href="/">
              <BrandLogo variant="light" layout="horizontal" height={36} />
            </Link>
          </div>

          <div className="surface-card p-6 sm:p-8">
            <h2 className="text-2xl font-extrabold text-brand-950">Sign in to Speed Express</h2>
            <p className="mt-1 text-sm text-slate-500">
              Access your seller workspace or platform admin panel.
            </p>

            <div className="mt-6">
              <GoogleSignInButton mode="signin" />
              <div className="my-4 flex items-center gap-3">
                <div className="h-px flex-1 bg-slate-200" />
                <span className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                  or continue with
                </span>
                <div className="h-px flex-1 bg-slate-200" />
              </div>
            </div>

            {/* Tabs */}
            <div className="grid grid-cols-2 rounded-xl bg-brand-50 p-1">
              <button
                type="button"
                onClick={() => {
                  setMode('password');
                  setErrors({});
                }}
                className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition ${
                  mode === 'password'
                    ? 'bg-white text-brand-900 shadow-sm'
                    : 'text-slate-500 hover:text-brand-700'
                }`}
              >
                <Mail className="h-3.5 w-3.5" /> Email &amp; Password
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('otp');
                  setErrors({});
                }}
                className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition ${
                  mode === 'otp'
                    ? 'bg-white text-brand-900 shadow-sm'
                    : 'text-slate-500 hover:text-brand-700'
                }`}
              >
                <Smartphone className="h-3.5 w-3.5" /> Mobile OTP
              </button>
            </div>

            {mode === 'password' ? (
              <form noValidate onSubmit={handlePasswordLogin} className="mt-6 space-y-4">
                <div>
                  <label htmlFor="login-email" className="label-text">
                    Work Email <RequiredMark />
                  </label>
                  <div className="relative">
                    <Mail className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                    <input
                      id="login-email"
                      type="email"
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        clearError('email');
                      }}
                      placeholder="you@company.in"
                      className={`input-field pl-10 ${inputErrorClass(errors.email)}`}
                    />
                  </div>
                  <FieldError message={errors.email} />
                </div>
                <div>
                  <div className="mb-1.5 flex items-center justify-between">
                    <label
                      htmlFor="login-password"
                      className="text-xs font-semibold uppercase tracking-wide text-slate-600"
                    >
                      Password <RequiredMark />
                    </label>
                    <Link
                      href="/forgot-password"
                      className="text-xs font-semibold text-brand-600 hover:text-brand-800"
                    >
                      Forgot?
                    </Link>
                  </div>
                  <div className="relative">
                    <Lock className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                    <input
                      id="login-password"
                      type={showPwd ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        clearError('password');
                      }}
                      placeholder="••••••••"
                      className={`input-field pl-10 pr-10 ${inputErrorClass(errors.password)}`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPwd((v) => !v)}
                      aria-label={showPwd ? 'Hide password' : 'Show password'}
                      className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600"
                    >
                      {showPwd ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                  <FieldError message={errors.password} />
                </div>
                <button type="submit" disabled={submitting} className="btn-primary w-full py-3">
                  {submitting ? 'Signing in…' : 'Sign In'}
                  <ArrowRight className="h-4 w-4" />
                </button>
              </form>
            ) : (
              <form noValidate onSubmit={handleVerifyOtp} className="mt-6 space-y-4">
                <div>
                  <label htmlFor="login-phone" className="label-text">
                    Mobile Number <RequiredMark />
                  </label>
                  <div className="flex gap-2">
                    <input
                      id="login-phone"
                      type="tel"
                      value={phone}
                      onChange={(e) => {
                        setPhone(e.target.value);
                        clearError('phone');
                      }}
                      placeholder="9876543210"
                      className={`input-field ${inputErrorClass(errors.phone)}`}
                    />
                    <button
                      type="button"
                      onClick={handleSendOtp}
                      disabled={submitting}
                      className="btn-secondary shrink-0 px-4 text-xs"
                    >
                      {otpSent ? 'Resend' : 'Send OTP'}
                    </button>
                  </div>
                  <FieldError message={errors.phone} />
                </div>

                {devOtpHint && (
                  <div className="rounded-xl border border-brand-200 bg-brand-50 px-3 py-2 text-xs text-brand-800">
                    Dev Mode OTP: <span className="font-mono font-bold">{devOtpHint}</span>
                  </div>
                )}

                <div>
                  <label htmlFor="login-otp" className="label-text">
                    6-Digit OTP <RequiredMark />
                  </label>
                  <input
                    id="login-otp"
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    value={otp}
                    onChange={(e) => {
                      setOtp(e.target.value.replace(/\D/g, ''));
                      clearError('otp');
                    }}
                    placeholder="••••••"
                    className={`input-field text-center font-mono text-lg tracking-[0.4em] ${inputErrorClass(errors.otp)}`}
                  />
                  <FieldError message={errors.otp} />
                </div>
                <button type="submit" disabled={submitting} className="btn-primary w-full py-3">
                  {submitting ? 'Verifying…' : 'Verify & Sign In'}
                </button>
              </form>
            )}

            <p className="mt-6 text-center text-sm text-slate-600">
              New to Speed Express?{' '}
              <Link href="/register" className="font-bold text-brand-600 hover:text-brand-800">
                Create a free workspace
              </Link>
            </p>
          </div>

          {IS_DEV && (
            <div className="mt-4 rounded-2xl border border-brand-200/80 bg-white p-3.5 text-xs shadow-sm">
              <p className="mb-2 font-bold uppercase tracking-wider text-brand-700">
                Dev Quick Fill
              </p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => quickFill('seller@speedxpress.in', 'SpeedSeller@2026')}
                  className="rounded-xl border border-brand-200 bg-brand-50 px-3 py-2 text-left transition hover:bg-brand-100"
                >
                  <p className="font-bold text-brand-950">Seller Account</p>
                  <p className="truncate font-mono text-[10px] text-slate-600">
                    seller@speedxpress.in
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => quickFill('admin@speedxpress.in', 'SpeedAdmin@2026')}
                  className="rounded-xl border border-brand-200 bg-brand-950 px-3 py-2 text-left text-white transition hover:bg-brand-900"
                >
                  <p className="font-bold text-cyanbrand-400">Super Admin</p>
                  <p className="truncate font-mono text-[10px] text-brand-200">
                    admin@speedxpress.in
                  </p>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
