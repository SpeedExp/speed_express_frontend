'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { ArrowRight, Building2, CheckCircle2, Lock, Mail, Phone, User } from 'lucide-react';
import { BrandLogo } from '@/components/BrandLogo';
import { GoogleSignInButton } from '@/components/GoogleSignInButton';
import { api } from '@/lib/api';
import { useAuthStore, type ActiveOrg, type AuthUser, type MembershipItem } from '@/store/authStore';

export default function RegisterPage() {
  const router = useRouter();
  const setSession = useAuthStore((s) => s.setSession);

  const [form, setForm] = useState({
    name: '',
    organizationName: '',
    email: '',
    phone: '',
    password: '',
  });
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await api.post<{
        user: AuthUser;
        activeOrganization: ActiveOrg;
        memberships: MembershipItem[];
        sessionToken?: string;
      }>('/auth/register', form);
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

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="label-text">Full Name</label>
                <div className="relative">
                  <User className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                  <input
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="Arjun Mehta"
                    className="input-field pl-10"
                  />
                </div>
              </div>

              <div>
                <label className="label-text">Business / Organization Name</label>
                <div className="relative">
                  <Building2 className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                  <input
                    required
                    value={form.organizationName}
                    onChange={(e) => setForm({ ...form, organizationName: e.target.value })}
                    placeholder="UrbanThread Retail Pvt Ltd"
                    className="input-field pl-10"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="label-text">Work Email</label>
                  <div className="relative">
                    <Mail className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                    <input
                      type="email"
                      required
                      value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                      placeholder="you@brand.in"
                      className="input-field pl-10"
                    />
                  </div>
                </div>
                <div>
                  <label className="label-text">Mobile Number</label>
                  <div className="relative">
                    <Phone className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                    <input
                      type="tel"
                      required
                      value={form.phone}
                      onChange={(e) => setForm({ ...form, phone: e.target.value })}
                      placeholder="9876543210"
                      className="input-field pl-10"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="label-text">Password</label>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                    placeholder="Min 8 chars, 1 uppercase & 1 number"
                    className="input-field pl-10"
                  />
                </div>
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
