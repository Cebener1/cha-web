'use server';

import { revalidatePath } from 'next/cache';
import { requirePortalFeatureAction, requirePortalManageAction, requirePortalSuperAdminAction } from '@/lib/portal/auth';
import { isFamilyRole } from '@/lib/portal/access';
import { createAdminClient } from '@/lib/supabase/admin';
import { getPortalClient } from '@/lib/portal/scoped-client';
import { feeCategoryAppliesToStudent } from '@/lib/portal/fees';
import { num, optionalStr, str } from '@/lib/portal/form';
import type { ActionState } from '@/lib/types';
import type { FeeCategory, Payment, PortalStudent } from '@/lib/portal/types';

const FEE_TYPES = ['tuition', 'exam', 'library', 'activity', 'boarding', 'other'];
const METHODS = ['bank_transfer', 'cash', 'pos'];
const FAMILY_METHODS = ['bank_transfer', 'pos'];
const MAX_PAYMENT_AMOUNT = 10_000_000;

function revalidateFees() {
  revalidatePath('/portal/fees');
  revalidatePath('/portal/fee-analytics');
  revalidatePath('/portal');
}

function submissionReference(method: string) {
  const prefix = method === 'bank_transfer' ? 'BT' : 'POS';
  const stamp = Date.now().toString(36).toUpperCase();
  const suffix = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `CHA-${prefix}-${stamp}-${suffix}`;
}

/** Parses an optional YYYY-MM-DD payment date without ever throwing. */
function parsePaymentDate(raw: string | null): { iso: string } | { error: string } | null {
  if (!raw) return null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(raw)) return { error: 'Enter a valid payment date.' };
  const parsed = new Date(`${raw}T12:00:00+01:00`);
  if (Number.isNaN(parsed.getTime())) return { error: 'Enter a valid payment date.' };
  return { iso: parsed.toISOString() };
}

function friendly(error: { code?: string; message?: string } | null, fallback: string) {
  if (!error) return fallback;
  console.error(fallback, error.message);
  return fallback;
}

function categoryPayload(fd: FormData) {
  return {
    name: str(fd, 'name'),
    category_type: str(fd, 'category_type') || 'other',
    class_name: optionalStr(fd, 'class_name'),
    amount: num(fd, 'amount', -1),
    is_active: fd.get('is_active') === 'on',
    description: optionalStr(fd, 'description'),
    result_gate_percent: Math.trunc(num(fd, 'result_gate_percent', 0)),
  };
}

function validateCategory(payload: ReturnType<typeof categoryPayload>): string | null {
  if (payload.name.length < 2 || payload.name.length > 120) return 'Enter a fee name (2–120 characters).';
  if (!FEE_TYPES.includes(payload.category_type)) return 'Select a fee type.';
  if (!Number.isFinite(payload.amount) || payload.amount < 0) return 'Enter a valid fee amount (0 or more).';
  if (payload.result_gate_percent < 0 || payload.result_gate_percent > 100) return 'Result gate must be between 0 and 100.';
  return null;
}

export async function createFeeCategoryAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const { error } = await requirePortalManageAction('fee-categories');
  if (error) return { ok: false, message: error };
  const payload = categoryPayload(fd);
  const invalid = validateCategory(payload);
  if (invalid) return { ok: false, message: invalid };
  const supabase = await getPortalClient();
  const { error: dbError } = await supabase.from('fee_categories').insert(payload);
  if (dbError) return { ok: false, message: friendly(dbError, 'Could not add the fee category.') };
  revalidatePath('/portal/fee-categories');
  revalidatePath('/portal/fees');
  return { ok: true, message: `Fee "${payload.name}" added.` };
}

export async function updateFeeCategoryAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const { error } = await requirePortalManageAction('fee-categories');
  if (error) return { ok: false, message: error };
  const id = str(fd, 'id');
  if (!id) return { ok: false, message: 'Missing fee category.' };
  const payload = categoryPayload(fd);
  const invalid = validateCategory(payload);
  if (invalid) return { ok: false, message: invalid };
  const supabase = await getPortalClient();
  const { error: dbError } = await supabase.from('fee_categories').update(payload).eq('id', id);
  if (dbError) return { ok: false, message: friendly(dbError, 'Could not update the fee category.') };
  revalidatePath('/portal/fee-categories');
  revalidatePath('/portal/fees');
  return { ok: true, message: 'Fee category updated.' };
}

export async function deleteFeeCategoryAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const { error } = await requirePortalManageAction('fee-categories');
  if (error) return { ok: false, message: error };
  const id = str(fd, 'id');
  if (!id) return { ok: false, message: 'Missing fee category.' };
  const supabase = await getPortalClient();
  const { error: dbError } = await supabase.from('fee_categories').delete().eq('id', id);
  if (dbError) return { ok: false, message: friendly(dbError, 'Could not delete the fee category.') };
  revalidatePath('/portal/fee-categories');
  revalidatePath('/portal/fees');
  return { ok: true, message: 'Fee category deleted. Existing payments keep their amounts.' };
}

export async function recordPaymentAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const { session, error } = await requirePortalManageAction('fees');
  if (error || !session) return { ok: false, message: error ?? 'Not allowed.' };
  const student_id = str(fd, 'student_id');
  const amount = num(fd, 'amount', -1);
  const method = str(fd, 'method');
  const paid_at_raw = optionalStr(fd, 'paid_at');
  if (!student_id) return { ok: false, message: 'Select a student.' };
  if (amount <= 0) return { ok: false, message: 'Enter a payment amount greater than zero.' };
  if (!METHODS.includes(method)) return { ok: false, message: 'Select a payment method.' };

  const supabase = await getPortalClient();
  const { data: studentData } = await supabase
    .from('students')
    .select('id, class_name, division')
    .eq('id', student_id)
    .maybeSingle();
  const student = studentData as Pick<PortalStudent, 'id' | 'class_name' | 'division'> | null;
  if (!student) return { ok: false, message: 'Student record not found in the section you are viewing.' };

  const category_id = optionalStr(fd, 'category_id');
  if (category_id) {
    const { data: categoryData } = await supabase
      .from('fee_categories')
      .select('id, is_active, class_name, division')
      .eq('id', category_id)
      .maybeSingle();
    const category = categoryData as Pick<FeeCategory, 'id' | 'is_active' | 'class_name' | 'division'> | null;
    if (!category || !feeCategoryAppliesToStudent(category, student.class_name, student.division)) {
      return { ok: false, message: 'Select an active fee that applies to this student.' };
    }
  }

  const { data: settings } = await supabase.from('portal_settings').select('current_session, current_term').eq('id', 1).maybeSingle();
  const reference = optionalStr(fd, 'reference') ?? `CHA-${method.toUpperCase().slice(0, 3)}-${Date.now().toString(36).toUpperCase()}`;
  const parsedPaidAt = parsePaymentDate(paid_at_raw);
  if (parsedPaidAt && 'error' in parsedPaidAt) return { ok: false, message: parsedPaidAt.error };
  const paidAt = parsedPaidAt?.iso ?? new Date().toISOString();

  const { error: dbError } = await supabase.from('payments').insert({
    student_id,
    category_id,
    amount,
    method,
    reference,
    term: optionalStr(fd, 'term') ?? settings?.current_term ?? null,
    session: optionalStr(fd, 'session') ?? settings?.current_session ?? null,
    status: 'completed',
    paid_at: paidAt,
    recorded_by: session.user.id,
    notes: optionalStr(fd, 'notes'),
  });
  if (dbError) {
    if (dbError.code === '23505') return { ok: false, message: 'That payment reference has already been used. Use a unique reference.' };
    return { ok: false, message: friendly(dbError, 'Could not record the payment.') };
  }
  revalidateFees();
  return { ok: true, message: `Payment of ₦${amount.toLocaleString('en-NG')} recorded (ref ${reference}).` };
}

/**
 * Student/parent submission of a bank-transfer or POS payment. The row is
 * created as `pending` with the service-role client (families have no direct
 * insert policy on payments) and does not affect balances until approved by a
 * fees manager on the Fees & payments page.
 */
export async function submitManualPaymentAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const { session, error } = await requirePortalFeatureAction('fees');
  if (error || !session) return { ok: false, message: error ?? 'Not allowed.' };
  if (!isFamilyRole(session.profile.role)) {
    return { ok: false, message: 'This form is for students and parents. Staff should use “Record a payment”.' };
  }

  const student_id = str(fd, 'student_id');
  const category_id = optionalStr(fd, 'category_id');
  const rawAmount = num(fd, 'amount', -1);
  const amount = Math.round(rawAmount * 100) / 100;
  const method = str(fd, 'method');
  const external_reference = str(fd, 'reference').toUpperCase();
  const paid_at_raw = optionalStr(fd, 'paid_at');
  const notes = optionalStr(fd, 'notes');

  if (!student_id) return { ok: false, message: 'Select a student.' };
  if (!Number.isFinite(amount) || amount <= 0) return { ok: false, message: 'Enter a payment amount greater than zero.' };
  if (amount > MAX_PAYMENT_AMOUNT) return { ok: false, message: 'Amount exceeds the ₦10,000,000 limit. Please contact the school office.' };
  if (!FAMILY_METHODS.includes(method)) return { ok: false, message: 'Select Bank transfer or POS as the payment method.' };
  if (external_reference.length < 3 || external_reference.length > 80) {
    return { ok: false, message: 'Enter the bank/POS transaction reference or teller number (3–80 characters).' };
  }
  if (notes && notes.length > 500) return { ok: false, message: 'Notes must be 500 characters or fewer.' };

  // RLS on students limits a family to their own linked children.
  const supabase = await getPortalClient();
  const { data: studentData } = await supabase.from('students').select('id, class_name, division').eq('id', student_id).maybeSingle();
  const student = studentData as Pick<PortalStudent, 'id' | 'class_name' | 'division'> | null;
  if (!student) return { ok: false, message: 'This student is not linked to your account.' };

  let categoryName: string | null = null;
  if (category_id) {
    const { data: categoryData } = await supabase
      .from('fee_categories')
      .select('id, name, is_active, class_name, division')
      .eq('id', category_id)
      .maybeSingle();
    const category = categoryData as Pick<FeeCategory, 'id' | 'name' | 'is_active' | 'class_name' | 'division'> | null;
    if (!category || !feeCategoryAppliesToStudent(category, student.class_name, student.division)) {
      return { ok: false, message: 'Select an active fee that applies to this student.' };
    }
    categoryName = category.name;
  }

  const { data: settings } = await supabase.from('portal_settings').select('current_session, current_term').eq('id', 1).maybeSingle();
  const admin = createAdminClient();
  const { data: duplicate } = await admin
    .from('payments')
    .select('id')
    .eq('student_id', student_id)
    .eq('external_reference', external_reference)
    .in('status', ['pending', 'completed'])
    .maybeSingle();
  if (duplicate) {
    return { ok: false, message: 'A payment with this transaction reference has already been submitted for this student.' };
  }

  const parsedPaidAt = parsePaymentDate(paid_at_raw);
  if (parsedPaidAt && 'error' in parsedPaidAt) return { ok: false, message: parsedPaidAt.error };
  const paidAt = parsedPaidAt?.iso ?? new Date().toISOString();
  if (new Date(paidAt).getTime() > Date.now() + 36 * 60 * 60 * 1000) {
    return { ok: false, message: 'The payment date cannot be in the future.' };
  }
  const reference = submissionReference(method);

  const { error: dbError } = await admin.from('payments').insert({
    student_id,
    category_id: category_id ?? null,
    amount,
    method,
    reference,
    external_reference,
    term: settings?.current_term ?? null,
    session: settings?.current_session ?? null,
    status: 'pending',
    gateway: null,
    gateway_reference: null,
    paid_at: paidAt,
    recorded_by: null,
    submitted_by: session.user.id,
    notes,
  });
  if (dbError) {
    if (dbError.code === '23505') {
      return { ok: false, message: 'That payment reference is already in use. Check the details and try again.' };
    }
    return { ok: false, message: friendly(dbError, 'Could not submit the payment for approval.') };
  }
  revalidateFees();
  return {
    ok: true,
    message: `Payment of ₦${amount.toLocaleString('en-NG')}${categoryName ? ` (${categoryName})` : ''} sent for approval. The accounts office will confirm it.`,
  };
}

async function loadReviewableSubmission(id: string) {
  const supabase = await getPortalClient();
  const { data } = await supabase.from('payments').select('*').eq('id', id).maybeSingle();
  const payment = data as Payment | null;
  if (!payment) return { supabase: null, payment: null, error: 'Payment submission not found.' };
  if (payment.status !== 'pending') {
    return { supabase: null, payment: null, error: 'Only pending payments can be approved or rejected.' };
  }
  if (!payment.submitted_by || !FAMILY_METHODS.includes(payment.method)) {
    return {
      supabase: null,
      payment: null,
      error: 'Only bank-transfer or POS payments submitted by a family can be reviewed here. Online Paystack payments confirm automatically and office payments are recorded as completed.',
    };
  }
  return { supabase, payment, error: null };
}

/** Fees manager approves a family-submitted bank-transfer/POS payment. */
export async function approvePaymentAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const { session, error } = await requirePortalManageAction('fees');
  if (error || !session) return { ok: false, message: error ?? 'Not allowed.' };
  const id = str(fd, 'id');
  if (!id) return { ok: false, message: 'Missing payment submission.' };

  const { supabase, payment, error: loadError } = await loadReviewableSubmission(id);
  if (loadError || !supabase || !payment) return { ok: false, message: loadError ?? 'Payment submission not found.' };

  // Respect the staff member's active school section.
  const { data: visibleStudent } = await supabase.from('students').select('id').eq('id', payment.student_id).maybeSingle();
  if (!visibleStudent) return { ok: false, message: 'This student is not in the school section you are currently viewing.' };

  const reviewNotes = optionalStr(fd, 'review_notes');
  if (reviewNotes && reviewNotes.length > 300) return { ok: false, message: 'Keep reviewer notes under 300 characters.' };

  const { data: updated, error: dbError } = await supabase
    .from('payments')
    .update({
      status: 'completed',
      recorded_by: session.user.id,
      reviewed_by: session.user.id,
      reviewed_at: new Date().toISOString(),
      review_notes: reviewNotes,
    })
    .eq('id', id)
    .eq('status', 'pending')
    .select('id');
  if (dbError) return { ok: false, message: friendly(dbError, 'Could not approve the payment.') };
  if (!updated || updated.length === 0) {
    return { ok: false, message: 'This payment was already reviewed. Refresh the page to see its current status.' };
  }
  revalidateFees();
  return {
    ok: true,
    message: `Payment of ₦${Number(payment.amount).toLocaleString('en-NG')} approved and added to confirmed payments.`,
  };
}

/** Fees manager rejects a family-submitted bank-transfer/POS payment. */
export async function rejectPaymentAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const { session, error } = await requirePortalManageAction('fees');
  if (error || !session) return { ok: false, message: error ?? 'Not allowed.' };
  const id = str(fd, 'id');
  if (!id) return { ok: false, message: 'Missing payment submission.' };

  const { supabase, payment, error: loadError } = await loadReviewableSubmission(id);
  if (loadError || !supabase || !payment) return { ok: false, message: loadError ?? 'Payment submission not found.' };

  const { data: visibleStudent } = await supabase.from('students').select('id').eq('id', payment.student_id).maybeSingle();
  if (!visibleStudent) return { ok: false, message: 'This student is not in the school section you are currently viewing.' };

  const reviewNotes = optionalStr(fd, 'review_notes');
  if (reviewNotes && reviewNotes.length > 300) return { ok: false, message: 'Keep the rejection reason under 300 characters.' };

  const { data: updated, error: dbError } = await supabase
    .from('payments')
    .update({
      status: 'rejected',
      reviewed_by: session.user.id,
      reviewed_at: new Date().toISOString(),
      review_notes: reviewNotes,
    })
    .eq('id', id)
    .eq('status', 'pending')
    .select('id');
  if (dbError) return { ok: false, message: friendly(dbError, 'Could not reject the payment submission.') };
  if (!updated || updated.length === 0) {
    return { ok: false, message: 'This payment was already reviewed. Refresh the page to see its current status.' };
  }
  revalidateFees();
  return {
    ok: true,
    message: reviewNotes
      ? `Payment submission rejected. The family will see the reason on their fees page.`
      : 'Payment submission rejected.',
  };
}

export async function deletePaymentAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const { error } = await requirePortalManageAction('fees');
  if (error) return { ok: false, message: error };
  const id = str(fd, 'id');
  if (!id) return { ok: false, message: 'Missing payment.' };
  const supabase = await getPortalClient();
  const { error: dbError } = await supabase.from('payments').delete().eq('id', id);
  if (dbError) return { ok: false, message: friendly(dbError, 'Could not delete the payment.') };
  revalidateFees();
  return { ok: true, message: 'Payment record deleted.' };
}

export async function savePaymentSettingsAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const { session, error } = await requirePortalSuperAdminAction();
  if (error || !session) return { ok: false, message: error ?? 'Only a Super Administrator can change payment settings.' };

  const mode = str(fd, 'mode');
  if (!['test', 'live'].includes(mode)) return { ok: false, message: 'Select test or live mode.' };
  const enabled = fd.get('enabled') === 'on';

  const admin = createAdminClient();
  const { data: existing } = await admin.from('payment_settings').select('*').eq('id', 1).maybeSingle();

  const test_public_key = optionalStr(fd, 'test_public_key');
  const live_public_key = optionalStr(fd, 'live_public_key');
  const test_secret_input = optionalStr(fd, 'test_secret_key');
  const live_secret_input = optionalStr(fd, 'live_secret_key');
  const clearTest = fd.get('clear_test_secret') === 'on';
  const clearLive = fd.get('clear_live_secret') === 'on';
  const test_secret_key = clearTest ? null : test_secret_input ?? existing?.test_secret_key ?? null;
  const live_secret_key = clearLive ? null : live_secret_input ?? existing?.live_secret_key ?? null;

  if (test_public_key && !test_public_key.startsWith('pk_test_')) return { ok: false, message: 'Test public key should start with pk_test_.' };
  if (live_public_key && !live_public_key.startsWith('pk_live_')) return { ok: false, message: 'Live public key should start with pk_live_.' };
  if (test_secret_key && !test_secret_key.startsWith('sk_test_')) return { ok: false, message: 'Test secret key should start with sk_test_.' };
  if (live_secret_key && !live_secret_key.startsWith('sk_live_')) return { ok: false, message: 'Live secret key should start with sk_live_.' };
  if (enabled) {
    const complete = mode === 'live' ? Boolean(live_public_key && live_secret_key) : Boolean(test_public_key && test_secret_key);
    if (!complete) {
      return { ok: false, message: `Enter both the ${mode} public key and secret key before enabling Paystack.` };
    }
  }

  const { error: dbError } = await admin.from('payment_settings').upsert({
    id: 1,
    provider: 'paystack',
    mode,
    enabled,
    test_public_key,
    test_secret_key,
    live_public_key,
    live_secret_key,
    updated_by: session.user.id,
    updated_at: new Date().toISOString(),
  });
  if (dbError) return { ok: false, message: friendly(dbError, 'Could not save payment settings.') };

  revalidatePath('/portal/payment-settings');
  revalidatePath('/portal/fees');
  return { ok: true, message: enabled ? `Paystack enabled in ${mode} mode.` : 'Payment settings saved. Paystack payments are currently disabled.' };
}
