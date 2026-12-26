import Link from 'next/link';
import { CheckCircle2, Clock, CircleX, ArrowLeft } from 'lucide-react';
import { requirePortal } from '@/lib/portal/auth';
import { createAdminClient } from '@/lib/supabase/admin';
import { getPortalClient } from '@/lib/portal/scoped-client';
import { paystackVerify, resolvePaymentConfig } from '@/lib/portal/payments';
import { formatNaira } from '@/lib/portal/utils';
import type { Payment } from '@/lib/portal/types';

export const dynamic = 'force-dynamic';

/** Paystack can append its own `reference` beside `trxref`, so a param may arrive as an array. */
function firstParam(value: string | string[] | undefined) {
  if (Array.isArray(value)) return (value[0] ?? '').trim();
  return (value ?? '').trim();
}

export default async function PaymentCallbackPage({
  searchParams,
}: {
  searchParams: Promise<{ reference?: string | string[]; trxref?: string | string[] }>;
}) {
  const session = await requirePortal('fees');
  const params = await searchParams;
  const reference = firstParam(params.reference) || firstParam(params.trxref);

  if (!reference) {
    return <Outcome tone="error" title="Missing payment reference" message="We could not find a payment reference to verify." />;
  }

  // RLS ensures a family can only read their own payments.
  const supabase = await getPortalClient();
  const { data: paymentData } = await supabase.from('payments').select('*').eq('reference', reference).maybeSingle();
  const payment = paymentData as Payment | null;
  if (!payment) {
    return <Outcome tone="error" title="Payment not found" message="This payment reference does not match a payment on your account." />;
  }

  if (payment.status === 'completed') {
    return (
      <Outcome
        tone="success"
        title="Payment confirmed"
        amount={Number(payment.amount)}
        reference={payment.reference}
        message="This payment has already been confirmed and credited to the student's fees account."
      />
    );
  }

  if (payment.status === 'failed') {
    return (
      <Outcome
        tone="error"
        title="Payment was not completed"
        message="This transaction was declined or cancelled. You can try again from the Fees & payments page. No money should leave your account for an unsuccessful transaction."
      />
    );
  }

  const config = await resolvePaymentConfig();
  if (!config.enabled) {
    return (
      <Outcome
        tone="pending"
        title="Verification unavailable"
        message="Online payment verification is temporarily unavailable. Please check your fees page later or contact the school office with your reference."
      />
    );
  }

  try {
    const verified = await paystackVerify(reference, config.secretKey);
    const data = verified.body?.data;
    const expectedKobo = Math.round(Number(payment.amount) * 100);
    const amountOk = Number(data?.amount) === expectedKobo;
    const currencyOk = !data?.currency || data.currency === 'NGN';
    const metadata = data?.metadata as Record<string, unknown> | undefined;
    const metadataOk = !metadata?.student_id || metadata.student_id === payment.student_id;

    if (!verified.ok || !amountOk || !currencyOk || !metadataOk) {
      const admin = createAdminClient();
      const reason = !verified.ok
        ? `Paystack status: ${data?.status ?? verified.message ?? 'not successful'}`
        : !amountOk
          ? 'Amount mismatch during verification'
          : !currencyOk
            ? 'Currency mismatch during verification'
            : 'Metadata mismatch during verification';
      await admin
        .from('payments')
        .update({ status: 'failed', notes: reason, gateway_reference: data?.id ? String(data.id) : payment.gateway_reference })
        .eq('id', payment.id)
        .eq('status', 'pending');
      return (
        <Outcome
          tone="error"
          title="Payment could not be verified"
          message="Paystack did not confirm a successful payment for this reference. If you were debited, please contact the school office with your payment reference and bank details."
        />
      );
    }

    const admin = createAdminClient();
    const { error: updateError } = await admin
      .from('payments')
      .update({
        status: 'completed',
        gateway_reference: data?.id ? String(data.id) : payment.gateway_reference,
        paid_at: data?.paid_at ?? new Date().toISOString(),
        notes: 'Confirmed online via Paystack.',
      })
      .eq('id', payment.id)
      .eq('status', 'pending');
    if (updateError) {
      console.error('payment callback update failed', updateError.message);
      return (
        <Outcome
          tone="pending"
          title="Confirmation is being processed"
          reference={payment.reference}
          message="Your payment was successful, but we could not update the record yet. Please refresh this page or contact the school office with your payment reference."
        />
      );
    }

    return (
      <Outcome
        tone="success"
        title="Payment successful"
        amount={Number(payment.amount)}
        reference={payment.reference}
        message={`Thank you, ${session.profile.full_name || 'friend'}. Your payment has been confirmed and credited to the student's fees account.`}
      />
    );
  } catch (error) {
    console.error('payment callback verification threw', error instanceof Error ? error.message : String(error));
    return (
      <Outcome
        tone="pending"
        title="We could not verify the payment right now"
        reference={payment.reference}
        message="Please do not pay again yet. Refresh this page in a moment or contact the school office with your payment reference."
      />
    );
  }
}

function Outcome({
  tone,
  title,
  message,
  amount,
  reference,
}: {
  tone: 'success' | 'error' | 'pending';
  title: string;
  message: string;
  amount?: number;
  reference?: string;
}) {
  const accent = {
    success: { ring: 'bg-emerald-100 text-emerald-700', pill: 'bg-emerald-50 text-emerald-700', label: 'Confirmed' },
    error: { ring: 'bg-red-100 text-red-600', pill: 'bg-red-50 text-red-700', label: 'Not completed' },
    pending: { ring: 'bg-amber-100 text-amber-700', pill: 'bg-amber-50 text-amber-800', label: 'Pending' },
  }[tone];
  const Icon = tone === 'success' ? CheckCircle2 : tone === 'error' ? CircleX : Clock;
  return (
    <div className="mx-auto w-full max-w-lg">
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-soft sm:rounded-3xl">
        <div className="flex flex-col items-center px-4 pb-5 pt-6 text-center sm:px-8 sm:pb-7 sm:pt-8">
          <span className={`flex h-14 w-14 items-center justify-center rounded-full ${accent.ring}`}>
            <Icon className="h-8 w-8" />
          </span>
          <span className={`mt-3 inline-flex items-center rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide ${accent.pill}`}>
            {accent.label}
          </span>
          <h1 className="mt-2 break-words font-heading text-xl font-extrabold text-slate-900 sm:text-2xl">{title}</h1>
          {typeof amount === 'number' && Number.isFinite(amount) ? (
            <p className="mt-2 font-heading text-3xl font-extrabold tracking-tight text-emerald-700 sm:text-4xl">{formatNaira(amount)}</p>
          ) : null}
          <p className="mx-auto mt-2 max-w-md break-words text-xs leading-5 text-slate-600 sm:text-sm sm:leading-6">{message}</p>
        </div>
        {reference ? (
          <div className="border-t border-slate-100 bg-slate-50/70 px-4 py-3 text-center sm:px-8">
            <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">Payment reference</p>
            <p className="mt-0.5 select-all break-all font-mono text-xs font-semibold text-slate-800 sm:text-sm">{reference}</p>
          </div>
        ) : null}
        <div className="border-t border-slate-100 p-3">
          <Link
            href="/portal/fees"
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand-blue px-5 py-3 text-sm font-semibold text-white transition hover:bg-brand-blueDark"
          >
            <ArrowLeft className="h-4 w-4" /> Back to fees &amp; payments
          </Link>
        </div>
      </div>
    </div>
  );
}
