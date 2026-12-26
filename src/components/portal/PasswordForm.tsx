'use client';

import { useState } from 'react';
import { KeyRound, Loader2 } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { notifyPortalFeedback } from '@/components/portal/PortalFeedback';

export function PasswordForm() {
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [ok, setOk] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setMessage('');
    if (password.length < 8) {
      const text = 'Password must be at least 8 characters.';
      setOk(false);
      setMessage(text);
      notifyPortalFeedback({ ok: false, message: text, title: 'Password not updated' });
      return;
    }
    if (password !== confirm) {
      const text = 'The two passwords do not match.';
      setOk(false);
      setMessage(text);
      notifyPortalFeedback({ ok: false, message: text, title: 'Password not updated' });
      return;
    }
    setLoading(true);
    const supabase = createClient();
    const { error } = await supabase.auth.updateUser({ password });
    setLoading(false);
    if (error) {
      const text = error.message || 'Could not update your password.';
      setOk(false);
      setMessage(text);
      notifyPortalFeedback({ ok: false, message: text, title: 'Password not updated' });
      return;
    }
    setOk(true);
    setMessage('Your password has been updated.');
    notifyPortalFeedback({ ok: true, message: 'Your password has been updated.', title: 'Password updated' });
    setPassword('');
    setConfirm('');
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div>
        <label htmlFor="new-password" className="admin-label">
          New password
        </label>
        <input
          id="new-password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="admin-input"
          autoComplete="new-password"
          minLength={8}
          required
        />
      </div>
      <div>
        <label htmlFor="confirm-password" className="admin-label">
          Confirm new password
        </label>
        <input
          id="confirm-password"
          type="password"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          className="admin-input"
          autoComplete="new-password"
          minLength={8}
          required
        />
      </div>
      {message ? (
        <p className={`rounded-xl px-3.5 py-2.5 text-xs font-medium ${ok ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'}`}>
          {message}
        </p>
      ) : null}
      <button
        type="submit"
        disabled={loading}
        className="inline-flex items-center gap-2 rounded-xl bg-brand-blue px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-blueDark disabled:opacity-60"
      >
        {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <KeyRound className="h-4 w-4" />} Update password
      </button>
    </form>
  );
}
