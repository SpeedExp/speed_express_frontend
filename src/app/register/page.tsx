'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { toast } from 'sonner';
import { ArrowRight, Building2, CheckCircle2, Lock, Mail, Phone, User } from 'lucide-react';
import { BrandLogo } from '@/components/BrandLogo';
import { GoogleSignInButton } from '@/components/GoogleSignInButton';
import { FieldError, RequiredMark } from '@/components/FieldError';
import { api } from '@/lib/api';
import {
  hasErrors,
  inputErrorClass,
  isValidEmail,
  isValidPhone,
  validateStrongPassword,
  type FieldErrors,
} from '@/lib/validation';
import { useAuthStore, type ActiveOrg, type AuthUser, type MembershipItem } from '@/store/authStore';

export default function RegisterPage() {
  const setSession = useAuthStore((s) => s.setSession);

  const [form, setForm] = useState({
    name: '',
    organizationName: '',
    email: '',
    phone: '',
    password: '',
  });
  const [errors, setErrors] = useState<FieldErrors<keyof typeof form>>({});
  const [submitting, setSubmitting] = useState(false);

  const updateField = (field: keyof typeof form, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: undefined }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: FieldErrors<keyof typeof form> = {};

    if (!form.name.trim()) nextErrors.name = 'Full name is required';
    else if (form.name.trim().length < 2) nextErrors.name = 'Enter at least 2 characters';

    if (!form.organizationName.trim()) nextErrors.organizationName = 'Business name is required';
    else if (form.organizationName.trim().length < 2) nextErrors.organizationName = 'Enter at least 2 characters';

    if (!form.email.trim()) nextErrors.email = 'Work email is required';
    else if (!isValidEmail(form.email)) nextErrors.email = 'Enter a valid email address';

    if (!form.phone.trim()) nextErrors.phone = 'Mobile number is required';
    else if (!isValidPhone(form.phone)) nextErrors.phone = 'Enter a valid 10-digit mobile number';

    const pwdErr = validateStrongPassword(form.password);
    if (pwdErr) nextErrors.password = pwdErr;

    setErrors(nextErrors);
    if (hasErrors(nextErrors)) {
      toast.error('Please fix the highlighted fields');
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.post<{
        user: AuthUser;
        activeOrganization: ActiveOrg;
        memberships: MembershipItem[];
        sessionToken?: string;
      }>('/auth/register', {
        ...form,
        name: form.name.trim(),
        organizationName: form.organizationName.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
      });
      setSession(res.data);
      toast.success('Workspace created! Welcome to Speed Express.');
      window.location.assign('/dashboard');
      return;
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Registration failed');
      setSubmitting(false);
    }
  };

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="hidden flex-col justify-between bg-gradient-to-br from-brand-950 via-brand-900 to-brand-700 p-12 text-white lg:flex">
        <Link href="/">
          <BrandLogo variant="dark" layout="horizontal" height={36} />
        </Link>

        <div className="max-w-md space-y-6">
          <h1 className="text-3xl font-extrabold leading-tight">
            Launch your shipping workspace in 60 seconds.
          </h1>
          <ul className="space-y-3 text-sm text-brand-100">
            {[
              'Dedicated multi-tenant organization workspace',
              'Atomic MongoDB transaction setup for owner & RBAC',
              'Compare 5+ courier services with cached rate quotes',
              'Immutable wallet ledger with COD reconciliation',
            ].map((point) => (
              <li key={point} className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-cyanbrand-400" />
                <span>{point}</span>
              </li>
            ))}
          </ul>
        </div>

        <p className="text-xs text-brand-200">© {new Date().getFullYear()} Speed Express</p>
      </div>

      <div className="flex flex-col justify-center bg-[#f7faff] px-4 py-10 sm:px-8">
        <div className="mx-auto w-full max-w-md">
          <div className="mb-8 flex justify-center lg:hidden">
            <Link href="/">
              <BrandLogo variant="light" layout="horizontal" height={36} />
            </Link>
          </div>

          <div className="surface-card p-6 sm:p-8">
            <h2 className="text-2xl font-extrabold text-brand-950">Create your account</h2>
            <p className="mt-1 text-sm text-slate-500">
              Start managing orders, AWBs, and tracking with Speed Express.
            </p>

            <div className="mt-6">
              <GoogleSignInButton mode="signup" />
              <div className="my-4 flex items-center gap-3">
                <div className="h-px flex-1 bg-slate-200" />
                <span className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                  or register with email
                </span>
                <div className="h-px flex-1 bg-slate-200" />
              </div>
            </div>

            <form noValidate onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="label-text">
                  Full Name <RequiredMark />
                </label>
                <div className="relative">
                  <User className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                  <input
                    value={form.name}
                    onChange={(e) => updateField('name', e.target.value)}
                    placeholder="Arjun Mehta"
                    className={`input-field pl-10 ${inputErrorClass(errors.name)}`}
                  />
                </div>
                <FieldError message={errors.name} />
              </div>

              <div>
                <label className="label-text">
                  Business / Organization Name <RequiredMark />
                </label>
                <div className="relative">
                  <Building2 className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                  <input
                    value={form.organizationName}
                    onChange={(e) => updateField('organizationName', e.target.value)}
                    placeholder="UrbanThread Retail Pvt Ltd"
                    className={`input-field pl-10 ${inputErrorClass(errors.organizationName)}`}
                  />
                </div>
                <FieldError message={errors.organizationName} />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="label-text">
                    Work Email <RequiredMark />
                  </label>
                  <div className="relative">
                    <Mail className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                    <input
                      type="email"
                      value={form.email}
                      onChange={(e) => updateField('email', e.target.value)}
                      placeholder="you@brand.in"
                      className={`input-field pl-10 ${inputErrorClass(errors.email)}`}
                    />
                  </div>
                  <FieldError message={errors.email} />
                </div>
                <div>
                  <label className="label-text">
                    Mobile Number <RequiredMark />
                  </label>
                  <div className="relative">
                    <Phone className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                    <input
                      type="tel"
                      value={form.phone}
                      onChange={(e) => updateField('phone', e.target.value)}
                      placeholder="9876543210"
                      className={`input-field pl-10 ${inputErrorClass(errors.phone)}`}
                    />
                  </div>
                  <FieldError message={errors.phone} />
                </div>
              </div>

              <div>
                <label className="label-text">
                  Password <RequiredMark />
                </label>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                  <input
                    type="password"
                    value={form.password}
                    onChange={(e) => updateField('password', e.target.value)}
                    placeholder="Min 8 chars, 1 uppercase & 1 number"
                    className={`input-field pl-10 ${inputErrorClass(errors.password)}`}
                  />
                </div>
                <FieldError message={errors.password} />
              </div>

              <button type="submit" disabled={submitting} className="btn-primary w-full py-3">
                {submitting ? 'Creating Workspace…' : 'Create Business Workspace'}
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>

            <p className="mt-6 text-center text-sm text-slate-600">
              Already have an account?{' '}
              <Link href="/login" className="font-bold text-brand-600 hover:text-brand-800">
                Sign in
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
