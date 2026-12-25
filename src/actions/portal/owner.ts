'use server';

import { revalidatePath } from 'next/cache';
import { requirePortalSuperAdminAction } from '@/lib/portal/auth';
import { createAdminClient } from '@/lib/supabase/admin';
import { checked, optionalStr, str } from '@/lib/portal/form';
import { OWNER_FEATURES, PLATFORM_PLANS, PLATFORM_SUBSCRIPTIONS, slugifySchoolId } from '@/lib/portal/platform';
import type { ActionState } from '@/lib/types';

type Admin = ReturnType<typeof createAdminClient>;

function isoDateOrNull(value: string | null) {
  if (!value) return null;
  return /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : null;
}

function validEmail(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

async function audit(admin: Admin, actor: string, actorEmail: string, action: string, scope: string, tone: 'emerald' | 'red' | 'sky' | 'amber') {
  const { error } = await admin.from('platform_audit').insert({ actor, actor_email: actorEmail, action, scope, tone });
  if (error) console.error('platform audit insert failed:', error.message);
}

function dbMessage(error: { code?: string; message?: string } | null, fallback: string) {
  if (!error) return fallback;
  if (error.code === '23505') return 'That reference or school id is already in use.';
  console.error(fallback, error.message);
  return fallback;
}

// ---------------------------------------------------------------------------
// Schools & subscriptions
// ---------------------------------------------------------------------------
export async function savePlatformSchoolAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const { session, error } = await requirePortalSuperAdminAction();
  if (error || !session) return { ok: false, message: error ?? 'Only a Super Administrator can manage platform schools.' };

  const id = optionalStr(fd, 'id');
  const name = str(fd, 'name');
  const short_name = str(fd, 'short_name');
  const plan = str(fd, 'plan');
  const subscription = str(fd, 'subscription');
  const paystack_mode = str(fd, 'paystack_mode') || 'test';
  const admin_email = optionalStr(fd, 'admin_email')?.toLowerCase() ?? '';
  const monthlyRaw = Number(str(fd, 'monthly_fee') || '0');
  const monthly_fee = Math.trunc(monthlyRaw);

  if (name.length < 2 || name.length > 120) return { ok: false, message: 'Enter the school name (2–120 characters).' };
  if (short_name.length < 1 || short_name.length > 20) return { ok: false, message: 'Enter a short name or acronym (up to 20 characters).' };
  if (!PLATFORM_PLANS.includes(plan as (typeof PLATFORM_PLANS)[number])) return { ok: false, message: 'Select a valid plan.' };
  if (!PLATFORM_SUBSCRIPTIONS.includes(subscription as (typeof PLATFORM_SUBSCRIPTIONS)[number])) return { ok: false, message: 'Select a valid subscription status.' };
  if (!['test', 'live'].includes(paystack_mode)) return { ok: false, message: 'Select a valid Paystack mode.' };
  if (admin_email && !validEmail(admin_email)) return { ok: false, message: 'Enter a valid administrator email address.' };
  if (!Number.isFinite(monthlyRaw) || monthly_fee < 0 || monthly_fee > 100_000_000) return { ok: false, message: 'Enter a valid monthly fee in Naira (0 or more).' };

  const payload = {
    name,
    short_name,
    division: optionalStr(fd, 'division') || 'all',
    admin_name: optionalStr(fd, 'admin_name'),
    admin_email,
    phone: optionalStr(fd, 'phone'),
    address: optionalStr(fd, 'address'),
    plan,
    subscription,
    monthly_fee,
    paystack_mode,
    next_renewal: isoDateOrNull(optionalStr(fd, 'next_renewal')),
    active: checked(fd, 'active'),
    maintenance: checked(fd, 'maintenance'),
  };

  const admin = createAdminClient();
  const actor = session.profile.full_name || session.profile.email || 'Super Administrator';
  const actorEmail = session.profile.email ?? '';

  if (id) {
    const { data: existing } = await admin.from('platform_schools').select('id, name').eq('id', id).maybeSingle();
    if (!existing) return { ok: false, message: 'School tenant not found.' };
    const { error: dbError } = await admin.from('platform_schools').update(payload).eq('id', id);
    if (dbError) return { ok: false, message: dbMessage(dbError, 'Could not update the school tenant.') };
    await audit(admin, actor, actorEmail, `Updated tenant ${name} (${plan}, ${subscription})`, id, 'sky');
  } else {
    const base = slugifySchoolId(short_name || name) || 'school';
    const candidate = `${base}-${Math.random().toString(36).slice(2, 6)}`;
    const { error: dbError } = await admin.from('platform_schools').insert({ ...payload, id: candidate });
    if (dbError) return { ok: false, message: dbMessage(dbError, 'Could not add the school tenant.') };
    await audit(admin, actor, actorEmail, `Added tenant ${name} (${plan}, ${subscription})`, candidate, 'emerald');
  }

  revalidatePath('/portal/owner');
  return { ok: true, message: id ? 'School tenant updated.' : `${name} added as a school tenant.` };
}

export async function deletePlatformSchoolAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const { session, error } = await requirePortalSuperAdminAction();
  if (error || !session) return { ok: false, message: error ?? 'Only a Super Administrator can manage platform schools.' };
  const id = str(fd, 'id');
  if (!id) return { ok: false, message: 'Missing school tenant.' };
  if (id === 'creative-hands-academy') return { ok: false, message: 'The primary Creative Hands Academy tenant cannot be removed.' };

  const admin = createAdminClient();
  const { data: existing } = await admin.from('platform_schools').select('id, name').eq('id', id).maybeSingle();
  if (!existing) return { ok: false, message: 'School tenant not found.' };
  const { error: dbError } = await admin.from('platform_schools').delete().eq('id', id);
  if (dbError) return { ok: false, message: dbMessage(dbError, 'Could not remove the school tenant.') };
  await audit(admin, session.profile.full_name || session.profile.email || 'Super Administrator', session.profile.email ?? '', `Removed tenant ${existing.name}`, id, 'red');
  revalidatePath('/portal/owner');
  return { ok: true, message: `${existing.name} removed from the platform console. School portal records are not deleted.` };
}

// ---------------------------------------------------------------------------
// Per-school feature overrides
// ---------------------------------------------------------------------------
export async function savePlatformFeaturesAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const { session, error } = await requirePortalSuperAdminAction();
  if (error || !session) return { ok: false, message: error ?? 'Only a Super Administrator can change feature access.' };
  const school_id = str(fd, 'school_id');
  if (!school_id) return { ok: false, message: 'Missing school tenant.' };

  const admin = createAdminClient();
  const { data: school } = await admin.from('platform_schools').select('id, name').eq('id', school_id).maybeSingle();
  if (!school) return { ok: false, message: 'School tenant not found.' };

  const upserts: { school_id: string; feature: string; enabled: boolean; updated_at: string }[] = [];
  const removals: string[] = [];
  for (const feature of OWNER_FEATURES) {
    const value = str(fd, `feature__${feature.key}`);
    if (value === 'enabled') upserts.push({ school_id, feature: feature.key, enabled: true, updated_at: new Date().toISOString() });
    else if (value === 'disabled') upserts.push({ school_id, feature: feature.key, enabled: false, updated_at: new Date().toISOString() });
    else removals.push(feature.key);
  }

  if (removals.length > 0) {
    const { error: delError } = await admin.from('platform_school_features').delete().eq('school_id', school_id).in('feature', removals);
    if (delError) return { ok: false, message: dbMessage(delError, 'Could not update feature overrides.') };
  }
  if (upserts.length > 0) {
    const { error: upError } = await admin.from('platform_school_features').upsert(upserts, { onConflict: 'school_id,feature' });
    if (upError) return { ok: false, message: dbMessage(upError, 'Could not update feature overrides.') };
  }

  await audit(
    admin,
    session.profile.full_name || session.profile.email || 'Super Administrator',
    session.profile.email ?? '',
    `Updated feature overrides (${upserts.length} set, ${removals.length} follow plan)`,
    `${school.name} (${school_id})`,
    'sky',
  );
  revalidatePath('/portal/owner');
  return { ok: true, message: `Feature access saved for ${school.name}.` };
}

// ---------------------------------------------------------------------------
// Platform support settings (no secrets)
// ---------------------------------------------------------------------------
export async function savePlatformSettingsAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const { session, error } = await requirePortalSuperAdminAction();
  if (error || !session) return { ok: false, message: error ?? 'Only a Super Administrator can change platform settings.' };
  const mode = str(fd, 'mode') || 'live';
  const support_email = optionalStr(fd, 'support_email')?.toLowerCase() ?? '';
  const support_phone = optionalStr(fd, 'support_phone');
  const notice = optionalStr(fd, 'notice') ?? '';
  if (!['test', 'live'].includes(mode)) return { ok: false, message: 'Select a valid billing mode.' };
  if (support_email && !validEmail(support_email)) return { ok: false, message: 'Enter a valid support email address.' };
  if (notice.length > 500) return { ok: false, message: 'Notice must be 500 characters or fewer.' };

  const admin = createAdminClient();
  const { error: dbError } = await admin.from('platform_settings').upsert(
    { id: 'owner', mode, support_email, support_phone, notice, updated_at: new Date().toISOString() },
    { onConflict: 'id' },
  );
  if (dbError) return { ok: false, message: dbMessage(dbError, 'Could not save platform settings.') };
  await audit(admin, session.profile.full_name || session.profile.email || 'Super Administrator', session.profile.email ?? '', `Updated platform settings (${mode} mode)`, 'Platform', 'sky');
  revalidatePath('/portal/owner');
  return { ok: true, message: 'Platform settings saved.' };
}

// ---------------------------------------------------------------------------
// Subscription invoices
// ---------------------------------------------------------------------------
export async function createPlatformInvoiceAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const { session, error } = await requirePortalSuperAdminAction();
  if (error || !session) return { ok: false, message: error ?? 'Only a Super Administrator can record invoices.' };
  const school_id = str(fd, 'school_id');
  const amountRaw = Number(str(fd, 'amount') || '0');
  const amount = Math.trunc(amountRaw);
  const period = str(fd, 'period');
  const reference = str(fd, 'reference');
  const status = str(fd, 'status') || 'Pending';
  if (!school_id) return { ok: false, message: 'Select the school for this invoice.' };
  if (!Number.isFinite(amountRaw) || amount <= 0 || amount > 100_000_000) return { ok: false, message: 'Enter a valid invoice amount (greater than 0).' };
  if (period.length < 2 || period.length > 60) return { ok: false, message: 'Enter the billing period, e.g. 2027/2028 Term 1.' };
  if (reference.length < 4 || reference.length > 80) return { ok: false, message: 'Enter a payment reference (4–80 characters).' };
  if (!['Paid', 'Pending', 'Failed'].includes(status)) return { ok: false, message: 'Select a valid invoice status.' };

  const admin = createAdminClient();
  const { data: school } = await admin.from('platform_schools').select('id, name').eq('id', school_id).maybeSingle();
  if (!school) return { ok: false, message: 'School tenant not found.' };
  const today = new Date().toISOString().slice(0, 10);
  const { error: dbError } = await admin.from('platform_invoices').insert({
    school_id,
    school_name: school.name,
    amount,
    period,
    reference,
    status,
    paid_at: status === 'Paid' ? today : null,
  });
  if (dbError) return { ok: false, message: dbMessage(dbError, 'Could not record the invoice.') };
  if (status === 'Paid') {
    await admin.from('platform_schools').update({ last_payment_at: today }).eq('id', school_id);
  }
  await audit(admin, session.profile.full_name || session.profile.email || 'Super Administrator', session.profile.email ?? '', `Recorded invoice ${reference} (${status})`, `${school.name} (${school_id})`, status === 'Paid' ? 'emerald' : 'amber');
  revalidatePath('/portal/owner');
  return { ok: true, message: `Invoice ${reference} recorded for ${school.name}.` };
}

export async function updatePlatformInvoiceStatusAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const { session, error } = await requirePortalSuperAdminAction();
  if (error || !session) return { ok: false, message: error ?? 'Only a Super Administrator can update invoices.' };
  const id = str(fd, 'id');
  const status = str(fd, 'status');
  if (!id) return { ok: false, message: 'Missing invoice.' };
  if (!['Paid', 'Pending', 'Failed'].includes(status)) return { ok: false, message: 'Select a valid invoice status.' };

  const admin = createAdminClient();
  const { data: invoice } = await admin.from('platform_invoices').select('id, reference, school_id').eq('id', id).maybeSingle();
  if (!invoice) return { ok: false, message: 'Invoice not found.' };
  const today = new Date().toISOString().slice(0, 10);
  const { error: dbError } = await admin
    .from('platform_invoices')
    .update({ status, paid_at: status === 'Paid' ? today : null })
    .eq('id', id);
  if (dbError) return { ok: false, message: dbMessage(dbError, 'Could not update the invoice.') };
  if (status === 'Paid') await admin.from('platform_schools').update({ last_payment_at: today }).eq('id', invoice.school_id);
  await audit(admin, session.profile.full_name || session.profile.email || 'Super Administrator', session.profile.email ?? '', `Invoice ${invoice.reference} marked ${status}`, invoice.school_id, status === 'Paid' ? 'emerald' : 'amber');
  revalidatePath('/portal/owner');
  return { ok: true, message: `Invoice marked ${status}.` };
}

export async function deletePlatformInvoiceAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const { session, error } = await requirePortalSuperAdminAction();
  if (error || !session) return { ok: false, message: error ?? 'Only a Super Administrator can delete invoices.' };
  const id = str(fd, 'id');
  if (!id) return { ok: false, message: 'Missing invoice.' };
  const admin = createAdminClient();
  const { data: invoice } = await admin.from('platform_invoices').select('id, reference, school_id').eq('id', id).maybeSingle();
  if (!invoice) return { ok: false, message: 'Invoice not found.' };
  const { error: dbError } = await admin.from('platform_invoices').delete().eq('id', id);
  if (dbError) return { ok: false, message: dbMessage(dbError, 'Could not delete the invoice.') };
  await audit(admin, session.profile.full_name || session.profile.email || 'Super Administrator', session.profile.email ?? '', `Deleted invoice ${invoice.reference}`, invoice.school_id, 'red');
  revalidatePath('/portal/owner');
  return { ok: true, message: 'Invoice deleted.' };
}
