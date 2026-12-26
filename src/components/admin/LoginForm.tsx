'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { AlertCircle, Eye, EyeOff, Loader2, LockKeyhole, LogIn } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { isCmsRole, isPortalRole } from '@/lib/portal/access';

export function LoginForm({ mode = 'admin' }: { mode?: 'admin' | 'portal' }) {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError('');
    if (!email.trim() || !password) {
      setError('Please enter your email and password.');
      return;
    }
    setLoading(true);
    try {
      const supabase = createClient();
      const { data, error: authError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (authError || !data.user) {
        setError('Incorrect email or password. Please try again.');
        setLoading(false);
        return;
      }
      const { data: profile } = await supabase.from('profiles').select('role').eq('id', data.user.id).maybeSingle();
      const role = profile?.role as string | undefined;
      if (mode === 'admin') {
        if (!isCmsRole(role)) {
          await supabase.auth.signOut();
          setError('This account uses the School Portal. Please sign in at /portal/login.');
          setLoading(false);
          return;
        }
        router.push('/admin');
      } else {
        if (isPortalRole(role)) {
          router.push('/portal');
        } else if (isCmsRole(role)) {
          router.push('/admin');
        } else {
          await supabase.auth.signOut();
          setError('This account does not have portal access. Contact the school administrator.');
          setLoading(false);
          return;
        }
      }
      router.refresh();
    } catch {
      setError('Unable to sign in right now. Please check your connection and try again.');
      setLoading(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5" noValidate>
      {error ? (
        <p className="flex items-start gap-2 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700" role="alert">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" /> {error}
        </p>
      ) : null}

      <div>
        <label htmlFor="admin-email" className="field-label">Email Address</label>
        <input
          inputMode="email"
          id="admin-email"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="input"
          placeholder="you@example.com"
        />
      </div>

      <div>
        <label htmlFor="admin-password" className="field-label">Password</label>
        <div className="relative">
          <input
            inputMode="text"
            id="admin-password"
            type={showPassword ? 'text' : 'password'}
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="input pr-12"
            placeholder="Enter your password"
          />
          <button
            type="button"
            onClick={() => setShowPassword((v) => !v)}
            className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-2 text-slate-500 transition hover:text-brand-blue"
            aria-label={showPassword ? 'Hide password' : 'Show password'}
          >
            {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>
      </div>

      <button type="submit" disabled={loading} className="btn-primary w-full">
        {loading ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" /> Signing in…
          </>
        ) : (
          <>
            {mode === 'portal' ? (
            <>
              <LogIn className="h-4 w-4" /> Sign In to School Portal
            </>
          ) : (
            <>
              <LogIn className="h-4 w-4" /> Sign In to Admin
            </>
          )}
          </>
        )}
      </button>

      <p className="flex items-start gap-2 text-xs leading-6 text-brand-muted">
        <LockKeyhole className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-blue" />
        {mode === 'portal'
          ? 'This area is for Creative Hands Academy staff, students and parents with portal accounts. Contact the school office if you need access.'
          : 'This area is for authorised Creative Hands Academy staff. Admin accounts are created by a Super Administrator.'}
      </p>
    </form>
  );
}
