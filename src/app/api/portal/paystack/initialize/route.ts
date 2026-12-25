import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { getPortalSettings } from '@/lib/portal/data';
import { summariseStudentFees } from '@/lib/portal/fees';
import { paystackInitialize, resolvePaymentConfig } from '@/lib/portal/payments';
import { getSiteUrl } from '@/lib/utils';
import type { FeeCategory, Payment, PortalStudent } from '@/lib/portal/types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ message: 'Please sign in to continue.' }, { status: 401 });
  const { data: profile } = await supabase.from('profiles').select('role, email, full_name').eq('id', user.id).maybeSingle();
  if (!profile || !['parent', 'student'].includes(profile.role)) {
    return NextResponse.json({ message: 'Only parents and students can pay fees online.' }, { status: 403 });
  }

  let body: { student_id?: string; category_id?: string | null };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ message: 'Invalid request.' }, { status: 400 });
  }

  const studentId = String(body?.student_id ?? '').trim();
  const categoryId = body?.category_id ? String(body.category_id).trim() : null;
  if (!studentId) return NextResponse.json({ message: 'Select a student.' }, { status: 400 });

  // RLS ensures the student is linked to this parent/student account.
  const { data: studentData } = await supabase.from('students').select('*').eq('id', studentId).maybeSingle();
  const student = studentData as PortalStudent | null;
  if (!student) return NextResponse.json({ message: 'Student record not found or not linked to your account.' }, { status: 404 });

  const config = await resolvePaymentConfig();
  if (!config.enabled) {
    return NextResponse.json(
      { message: 'Online fee payment is not enabled yet. Please pay at the school office.' },
      { status: 503 },
    );
  }

  const [categoriesRes, paymentsRes, settings] = await Promise.all([
    supabase.from('fee_categories').select('*').eq('is_active', true),
    supabase.from('payments').select('*').eq('student_id', studentId).eq('status', 'completed'),
    getPortalSettings(supabase),
  ]);
  const categories = (categoriesRes.data ?? []) as FeeCategory[];
  const payments = (paymentsRes.data ?? []) as unknown as Payment[];
  const summary = summariseStudentFees(student, categories, payments);

  let amount = summary.balance;
  if (categoryId) {
    const share = summary.categories.find((item) => item.category.id === categoryId);
    if (!share) return NextResponse.json({ message: 'This fee does not apply to the selected student.' }, { status: 400 });
    amount = share.balance;
  }
  if (amount <= 0) return NextResponse.json({ message: 'There is no outstanding balance to pay.' }, { status: 400 });
  if (amount > 10_000_000) return NextResponse.json({ message: 'Amount exceeds the online payment limit. Please visit the school office.' }, { status: 400 });

  const email = (profile.email || user.email || '').trim();
  if (!email) return NextResponse.json({ message: 'Your account has no email address for payment receipts.' }, { status: 400 });

  const admin = createAdminClient();
  const reference = `CHA-PS-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
  const { data: payment, error: insertError } = await admin
    .from('payments')
    .insert({
      student_id: studentId,
      category_id: categoryId,
      amount,
      method: 'paystack',
      reference,
      term: settings.current_term,
      session: settings.current_session,
      status: 'pending',
      gateway: 'paystack',
      gateway_reference: null,
      notes: 'Online payment initiated via Paystack.',
    })
    .select('*')
    .single();
  if (insertError || !payment) {
    console.error('paystack initialize: could not create pending payment', insertError?.message);
    return NextResponse.json({ message: 'Could not start the payment. Please try again.' }, { status: 500 });
  }

  const callbackUrl = `${getSiteUrl()}/portal/payment/callback?reference=${encodeURIComponent(reference)}`;
  try {
    const init = await paystackInitialize({
      secretKey: config.secretKey,
      email,
      amountKobo: Math.round(amount * 100),
      reference,
      callbackUrl,
      metadata: {
        payment_id: payment.id,
        student_id: studentId,
        category_id: categoryId,
        school: 'Creative Hands Academy',
      },
    });
    if (!init.ok || !init.body?.data?.authorization_url) {
      await admin.from('payments').update({ status: 'failed', notes: `Paystack init failed: ${init.message ?? 'unknown error'}` }).eq('id', payment.id);
      console.error('paystack initialize failed:', init.message);
      return NextResponse.json({ message: init.message || 'Paystack could not start the transaction. Please try again.' }, { status: 502 });
    }
    return NextResponse.json({
      authorization_url: init.body.data.authorization_url,
      reference,
      access_code: init.body.data.access_code,
    });
  } catch (error) {
    console.error('paystack initialize threw:', error instanceof Error ? error.message : String(error));
    await admin.from('payments').update({ status: 'failed', notes: 'Paystack initialize request failed.' }).eq('id', payment.id);
    return NextResponse.json({ message: 'Could not reach Paystack. Check your connection and try again.' }, { status: 502 });
  }
}
