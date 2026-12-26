'use client';

import { useState } from 'react';
import { Loader2, Wallet } from 'lucide-react';
import { formatNaira } from '@/lib/portal/utils';
import { notifyPortalFeedback } from '@/components/portal/PortalFeedback';

export function PayNowButton({
  studentId,
  categoryId,
  amount,
  label = 'Pay with Paystack',
}: {
  studentId: string;
  categoryId?: string;
  amount: number;
  label?: string;
}) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function start() {
    setError('');
    setLoading(true);
    try {
      const response = await fetch('/api/portal/paystack/initialize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ student_id: studentId, category_id: categoryId ?? null }),
      });
      const data = (await response.json().catch(() => null)) as { authorization_url?: string; message?: string } | null;
      if (!response.ok || !data?.authorization_url) {
        const message = data?.message || 'Payments are not available right now. Please contact the school office.';
        setError(message);
        notifyPortalFeedback({ ok: false, message, title: 'Payment could not start' });
        setLoading(false);
        return;
      }
      window.location.href = data.authorization_url;
    } catch {
      const message = 'Unable to reach the payment service. Check your connection and try again.';
      setError(message);
      notifyPortalFeedback({ ok: false, message, title: 'Payment could not start' });
      setLoading(false);
    }
  }

  return (
    <div>
      <button
        type="button"
        onClick={start}
        disabled={loading || amount <= 0}
        className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand-blue px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-brand-blueDark disabled:cursor-not-allowed disabled:opacity-60"
      >
        {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Wallet className="h-4 w-4" />}
        {loading ? 'Connecting to Paystack…' : `${label} · ${formatNaira(amount)}`}
      </button>
      {error ? <p className="mt-2 max-w-md text-xs font-medium text-red-600">{error}</p> : null}
    </div>
  );
}
