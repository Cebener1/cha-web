'use server';

import { revalidatePath } from 'next/cache';
import { requirePortalManageAction, requirePortalSuperAdminAction } from '@/lib/portal/auth';
import { createAdminClient } from '@/lib/supabase/admin';
import { getPortalClient } from '@/lib/portal/scoped-client';
import { num, optionalStr, str } from '@/lib/portal/form';
import type { ActionState } from '@/lib/types';

const FEE_TYPES = ['tuition', 'exam', 'library', 'activity', 'boarding', 'other'];
const METHODS = ['bank_transfer', 'cash', 'pos'];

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
  const { data: settings } = await supabase.from('portal_settings').select('current_session, current_term').eq('id', 1).maybeSingle();
  const reference = optionalStr(fd, 'reference') ?? `CHA-${method.toUpperCase().slice(0, 3)}-${Date.now().toString(36).toUpperCase()}`;
  const paidAt = paid_at_raw && /^\d{4}-\d{2}-\d{2}$/.test(paid_at_raw) ? new Date(`${paid_at_raw}T12:00:00`).toISOString() : new Date().toISOString();

  const { error: dbError } = await supabase.from('payments').insert({
    student_id,
    category_id: optionalStr(fd, 'category_id'),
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
  revalidatePath('/portal/fees');
  revalidatePath('/portal/fee-analytics');
  return { ok: true, message: `Payment of ₦${amount.toLocaleString('en-NG')} recorded (ref ${reference}).` };
}

export async function deletePaymentAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const { error } = await requirePortalManageAction('fees');
  if (error) return { ok: false, message: error };
  const id = str(fd, 'id');
  if (!id) return { ok: false, message: 'Missing payment.' };
  const supabase = await getPortalClient();
  const { error: dbError } = await supabase.from('payments').delete().eq('id', id);
  if (dbError) return { ok: false, message: friendly(dbError, 'Could not delete the payment.') };
  revalidatePath('/portal/fees');
  revalidatePath('/portal/fee-analytics');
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
