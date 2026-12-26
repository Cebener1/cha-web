import { NextResponse } from 'next/server';
import type { SupabaseClient } from '@supabase/supabase-js';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { canManage } from '@/lib/portal/access';
import { getDivisionContext } from '@/lib/portal/division';
import { getPortalSettings } from '@/lib/portal/data';
import { summariseStudentFees } from '@/lib/portal/fees';
import { paystackInitialize, resolvePaymentConfig } from '@/lib/portal/payments';
import { getSiteUrl } from '@/lib/utils';
import type { FeeCategory, Payment, PortalStudent } from '@/lib/portal/types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Origin Paystack should send the payer back to.
 *
 * The canonical `NEXT_PUBLIC_SITE_URL` (cha.com.ng) is used for SEO/metadata,
 * but Paystack's callback must return to the host the payment was started on
 * (for example the live `cha-web-iota.vercel.app` alias while custom-domain
 * DNS is still pending). Only known app hosts are trusted.
 */
function resolveCallbackOrigin(request: Request): string {
  const configured = new URL(getSiteUrl());
  const requestUrl = new URL(request.url);
  const forwardedProto = (request.headers.get('x-forwarded-proto') ?? '').split(',')[0]?.trim().toLowerCase();
  const forwardedHost = (request.headers.get('x-forwarded-host') ?? '').split(',')[0]?.trim().toLowerCase();
  const hostHeader = (request.headers.get('host') ?? '').split(',')[0]?.trim().toLowerCase();
  const host = forwardedHost || hostHeader || requestUrl.host;
  const proto =
    forwardedProto === 'http' || forwardedProto === 'https' ? forwardedProto : requestUrl.protocol.replace(':', '');
  try {
    const candidate = new URL(`${proto}://${host}`);
    const hostname = candidate.hostname.toLowerCase();
    const siteHost = configured.hostname.toLowerCase();
    const trusted =
      hostname === siteHost ||
      hostname === `www.${siteHost}` ||
      hostname === 'cha-web-iota.vercel.app' ||
      hostname.endsWith('-boapetglobal-9012.vercel.app') ||
      hostname === 'localhost' ||
      hostname === '127.0.0.1';
    if (trusted) {
      const local = hostname === 'localhost' || hostname === '127.0.0.1';
      return `${local ? proto : 'https'}://${candidate.host}`;
    }
  } catch {
    // Malformed host header: fall through to the configured site URL.
  }
  return configured.origin;
}

/**
 * Receipt email for a staff-initiated payment: prefer a linked parent/guardian
 * account, then the guardian email stored on the student record.
 */
async function resolveStudentReceiptEmail(supabase: SupabaseClient, student: PortalStudent): Promise<string | null> {
  const { data: links } = await supabase
    .from('student_guardians')
    .select('profile_id')
    .eq('student_id', student.id)
    .limit(6);
  const ids = ((links ?? []) as { profile_id?: string | null }[])
    .map((row) => String(row.profile_id ?? '').trim())
    .filter(Boolean);

  if (ids.length) {
    const { data: guardians } = await supabase.from('profiles').select('email, role').in('id', ids);
    const valid = ((guardians ?? []) as { email?: string | null; role?: string | null }[])
      .map((row) => ({ email: String(row.email ?? '').trim(), role: row.role ?? '' }))
      .filter((row) => EMAIL_PATTERN.test(row.email));
    const parent = valid.find((row) => row.role === 'parent');
    if (parent) return parent.email;
    if (valid[0]) return valid[0].email;
  }

  const onRecord = String(student.guardian_email ?? '').trim();
  return EMAIL_PATTERN.test(onRecord) ? onRecord : null;
}

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ message: 'Please sign in to continue.' }, { status: 401 });
  const { data: profile } = await supabase
    .from('profiles')
    .select('role, email, full_name, division')
    .eq('id', user.id)
    .maybeSingle();
  const role = profile?.role as string | undefined;
  const familyPayer = role === 'parent' || role === 'student';
  // Super admins, school admins and accountants (role managers of fees) may
  // start a Paystack payment on behalf of an owing student from Student balances.
  const staffPayer = canManage(role, 'fees');
  if (!profile || (!familyPayer && !staffPayer)) {
    return NextResponse.json({ message: 'Only parents, students and the accounts team can pay fees online.' }, { status: 403 });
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

  // RLS ensures the student is linked to this parent/student account; staff
  // with fees access can read students, so enforce the active school section.
  const { data: studentData } = await supabase.from('students').select('*').eq('id', studentId).maybeSingle();
  const student = studentData as PortalStudent | null;
  if (!student) return NextResponse.json({ message: 'Student record not found or not linked to your account.' }, { status: 404 });

  if (staffPayer) {
    const ctx = await getDivisionContext(profile as { role?: string | null; division?: string | null });
    if (ctx.active !== 'all' && student.division !== ctx.active) {
      return NextResponse.json(
        { message: 'This student is not in the school section you are currently viewing. Switch section and try again.' },
        { status: 403 },
      );
    }
  }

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

  let email = '';
  if (staffPayer) {
    const receiptEmail = await resolveStudentReceiptEmail(supabase, student);
    email = (receiptEmail || profile.email || user.email || '').trim();
    if (!email) {
      return NextResponse.json(
        { message: 'No email address is available for the payment receipt. Add a guardian email to the student record and try again.' },
        { status: 400 },
      );
    }
  } else {
    email = (profile.email || user.email || '').trim();
    if (!email) return NextResponse.json({ message: 'Your account has no email address for payment receipts.' }, { status: 400 });
  }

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
      recorded_by: staffPayer ? user.id : null,
      notes: staffPayer
        ? 'Online payment initiated by school staff via Paystack.'
        : 'Online payment initiated via Paystack.',
    })
    .select('*')
    .single();
  if (insertError || !payment) {
    console.error('paystack initialize: could not create pending payment', insertError?.message);
    return NextResponse.json({ message: 'Could not start the payment. Please try again.' }, { status: 500 });
  }

  const callbackUrl = `${resolveCallbackOrigin(request)}/portal/payment/callback?reference=${encodeURIComponent(reference)}`;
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
