'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { toast } from 'sonner';
import { ArrowLeft, Mail } from 'lucide-react';
import { BrandLogo } from '@/components/BrandLogo';
import { FieldError, RequiredMark } from '@/components/FieldError';
import { api } from '@/lib/api';
import { inputErrorClass, isValidEmail } from '@/lib/validation';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [emailError, setEmailError] = useState('');
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) {
      setEmailError('Work email is required');
      return;
    }
    if (!isValidEmail(email)) {
      setEmailError('Enter a valid email address');
      return;
    }
    setEmailError('');
    setLoading(true);
    try {
      const res = await api.post<{ message: string }>('/auth/forgot-password', {
        email: email.trim(),
      });
      toast.success(res.data.message);
      setSent(true);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Request failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#f7faff] px-4 py-10">
      <Link href="/" className="mb-8">
        <BrandLogo variant="light" height={36} />
      </Link>
      <div className="surface-card w-full max-w-md p-6 sm:p-8">
        <h1 className="text-2xl font-extrabold text-brand-950">Reset your password</h1>
        <p className="mt-1 text-sm text-slate-500">
          Enter your work email and we&apos;ll send a secure single-use reset link.
        </p>

        {sent ? (
          <div className="mt-6 rounded-xl border border-brand-200 bg-brand-50 p-4 text-sm text-brand-900">
            If an account exists for <strong>{email}</strong>, a password reset link has been queued.
          </div>
        ) : (
          <form noValidate onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label className="label-text">
                Work Email <RequiredMark />
              </label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (emailError) setEmailError('');
                  }}
                  placeholder="you@company.in"
                  className={`input-field pl-10 ${inputErrorClass(emailError)}`}
                />
              </div>
              <FieldError message={emailError} />
            </div>
            <button type="submit" disabled={loading} className="btn-primary w-full py-3">
              {loading ? 'Sending…' : 'Send Reset Link'}
            </button>
          </form>
        )}

        <div className="mt-6 text-center">
          <Link href="/login" className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-600 hover:text-brand-800">
            <ArrowLeft className="h-4 w-4" /> Back to Sign In
          </Link>
        </div>
      </div>
    </div>
  );
}
