'use client';

import React, { Suspense, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { toast } from 'sonner';
import { ArrowLeft, Lock } from 'lucide-react';
import { BrandLogo } from '@/components/BrandLogo';
import { FieldError, RequiredMark } from '@/components/FieldError';
import { api } from '@/lib/api';
import { hasErrors, inputErrorClass, validateStrongPassword, type FieldErrors } from '@/lib/validation';

function ResetPasswordForm() {
  const router = useRouter();
  const params = useSearchParams();
  const [token, setToken] = useState(params.get('token') || '');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<FieldErrors<'token' | 'password'>>({});
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: FieldErrors<'token' | 'password'> = {};
    if (!token.trim()) nextErrors.token = 'Reset token is required';
    const pwdErr = validateStrongPassword(password);
    if (pwdErr) nextErrors.password = pwdErr;
    setErrors(nextErrors);
    if (hasErrors(nextErrors)) return;

    setLoading(true);
    try {
      const res = await api.post<{ message: string }>('/auth/reset-password', {
        token: token.trim(),
        password,
      });
      toast.success(res.data.message);
      router.push('/login');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Reset failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="surface-card w-full max-w-md p-6 sm:p-8">
      <h1 className="text-2xl font-extrabold text-brand-950">Set a new password</h1>
      <p className="mt-1 text-sm text-slate-500">
        All active sessions will be revoked after your password is changed.
      </p>

      <form noValidate onSubmit={handleSubmit} className="mt-6 space-y-4">
        <div>
          <label className="label-text">
            Reset Token <RequiredMark />
          </label>
          <input
            value={token}
            onChange={(e) => {
              setToken(e.target.value);
              if (errors.token) setErrors((p) => ({ ...p, token: undefined }));
            }}
            placeholder="Paste reset token from email"
            className={`input-field font-mono text-xs ${inputErrorClass(errors.token)}`}
          />
          <FieldError message={errors.token} />
        </div>
        <div>
          <label className="label-text">
            New Password <RequiredMark />
          </label>
          <div className="relative">
            <Lock className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
            <input
              type="password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (errors.password) setErrors((p) => ({ ...p, password: undefined }));
              }}
              placeholder="Min 8 chars, 1 uppercase & 1 number"
              className={`input-field pl-10 ${inputErrorClass(errors.password)}`}
            />
          </div>
          <FieldError message={errors.password} />
        </div>
        <button type="submit" disabled={loading} className="btn-primary w-full py-3">
          {loading ? 'Updating…' : 'Update Password'}
        </button>
      </form>

      <div className="mt-6 text-center">
        <Link href="/login" className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-600 hover:text-brand-800">
          <ArrowLeft className="h-4 w-4" /> Back to Sign In
        </Link>
      </div>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#f7faff] px-4 py-10">
      <Link href="/" className="mb-8">
        <BrandLogo variant="light" height={36} />
      </Link>
      <Suspense fallback={<div className="text-sm text-slate-500">Loading…</div>}>
        <ResetPasswordForm />
      </Suspense>
    </div>
  );
}
