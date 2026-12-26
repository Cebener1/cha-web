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
        message={`We have already confirmed your payment of ${formatNaira(payment.amount)}. Reference: ${payment.reference}.`}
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
          message={`Your payment was successful, but we could not update the record yet. Please refresh this page or contact the school office with reference ${payment.reference}.`}
        />
      );
    }

    return (
      <Outcome
        tone="success"
        title="Payment successful"
        message={`Thank you, ${session.profile.full_name || 'friend'}. Your payment of ${formatNaira(payment.amount)} has been confirmed. Reference: ${payment.reference}.`}
      />
    );
  } catch (error) {
    console.error('payment callback verification threw', error instanceof Error ? error.message : String(error));
    return (
      <Outcome
        tone="pending"
        title="We could not verify the payment right now"
        message={`Please do not pay again yet. Refresh this page in a moment or contact the school office with reference ${payment.reference}.`}
      />
    );
  }
}

function Outcome({ tone, title, message }: { tone: 'success' | 'error' | 'pending'; title: string; message: string }) {
  const styles = {
    success: 'border-emerald-200 bg-emerald-50 text-emerald-800',
    error: 'border-red-200 bg-red-50 text-red-700',
    pending: 'border-amber-200 bg-amber-50 text-amber-800',
  }[tone];
  const Icon = tone === 'success' ? CheckCircle2 : tone === 'error' ? CircleX : Clock;
  return (
    <div className="mx-auto max-w-2xl">
      <div className={`rounded-3xl border p-8 text-center ${styles}`}>
        <Icon className="mx-auto h-12 w-12" />
        <h1 className="mt-4 font-heading text-2xl font-bold">{title}</h1>
        <p className="mx-auto mt-2 max-w-lg text-sm leading-7">{message}</p>
        <Link
          href="/portal/fees"
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-brand-blue px-5 py-3 text-sm font-semibold text-white transition hover:bg-brand-blueDark"
        >
          <ArrowLeft className="h-4 w-4" /> Back to fees & payments
        </Link>
      </div>
    </div>
  );
}
