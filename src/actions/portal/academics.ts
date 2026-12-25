'use server';

import { revalidatePath } from 'next/cache';
import { requirePortalManageAction } from '@/lib/portal/auth';
import { getPortalClient } from '@/lib/portal/scoped-client';
import { checked, int, optionalStr, str } from '@/lib/portal/form';
import type { ActionState } from '@/lib/types';

const TERMS = ['First Term', 'Second Term', 'Third Term'];

function cleanError(error: { code?: string; message?: string } | null, fallback: string) {
  if (!error) return fallback;
  if (error.code === '23505' || /duplicate/i.test(error.message ?? '')) return 'An item with that name already exists.';
  console.error(fallback, error.message);
  return fallback;
}

export async function savePortalSettingsAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const { error } = await requirePortalManageAction('academics');
  if (error) return { ok: false, message: error };

  const current_session = str(fd, 'current_session');
  const current_term = str(fd, 'current_term');
  const result_gate_percent = int(fd, 'result_gate_percent', 0);
  if (!/^\d{4}\s*\/\s*\d{4}$/.test(current_session)) {
    return { ok: false, message: 'Enter the academic session in the format 2026/2027.' };
  }
  if (!TERMS.includes(current_term)) return { ok: false, message: 'Select a valid term.' };
  if (result_gate_percent < 0 || result_gate_percent > 100) {
    return { ok: false, message: 'Result fee gate must be between 0 and 100.' };
  }

  const supabase = await getPortalClient();
  const { error: dbError } = await supabase.from('portal_settings').upsert({
    id: 1,
    current_session: current_session.replace(/\s+/g, ''),
    current_term,
    result_gate_percent,
    updated_at: new Date().toISOString(),
  });
  if (dbError) return { ok: false, message: cleanError(dbError, 'Could not save academic settings.') };

  revalidatePath('/portal/academics');
  revalidatePath('/portal/results');
  revalidatePath('/portal/fees');
  return { ok: true, message: 'Academic settings saved.' };
}

export async function createClassAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const { error } = await requirePortalManageAction('academics');
  if (error) return { ok: false, message: error };
  const name = str(fd, 'name');
  if (name.length < 1 || name.length > 80) return { ok: false, message: 'Enter a class name (up to 80 characters).' };

  const supabase = await getPortalClient();
  const { error: dbError } = await supabase.from('classes').insert({
    name,
    sort_order: int(fd, 'sort_order', 0),
    active: checked(fd, 'active'),
  });
  if (dbError) return { ok: false, message: cleanError(dbError, 'Could not add the class.') };
  revalidatePath('/portal/academics');
  return { ok: true, message: `Class "${name}" added.` };
}

export async function updateClassAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const { error } = await requirePortalManageAction('academics');
  if (error) return { ok: false, message: error };
  const id = str(fd, 'id');
  const name = str(fd, 'name');
  if (!id || name.length < 1 || name.length > 80) return { ok: false, message: 'Enter a valid class name.' };

  const supabase = await getPortalClient();
  const { error: dbError } = await supabase
    .from('classes')
    .update({ name, sort_order: int(fd, 'sort_order', 0), active: checked(fd, 'active') })
    .eq('id', id);
  if (dbError) return { ok: false, message: cleanError(dbError, 'Could not update the class.') };
  revalidatePath('/portal/academics');
  return { ok: true, message: 'Class updated.' };
}

export async function deleteClassAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const { error } = await requirePortalManageAction('academics');
  if (error) return { ok: false, message: error };
  const id = str(fd, 'id');
  if (!id) return { ok: false, message: 'Missing class.' };
  const supabase = await getPortalClient();
  const { error: dbError } = await supabase.from('classes').delete().eq('id', id);
  if (dbError) return { ok: false, message: cleanError(dbError, 'Could not delete the class.') };
  revalidatePath('/portal/academics');
  return { ok: true, message: 'Class deleted. Existing student records keep their class label.' };
}

export async function createSubjectAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const { error } = await requirePortalManageAction('academics');
  if (error) return { ok: false, message: error };
  const name = str(fd, 'name');
  if (name.length < 1 || name.length > 80) return { ok: false, message: 'Enter a subject name (up to 80 characters).' };

  const supabase = await getPortalClient();
  const { error: dbError } = await supabase.from('subjects').insert({
    name,
    code: optionalStr(fd, 'code'),
    sort_order: int(fd, 'sort_order', 0),
    active: checked(fd, 'active'),
  });
  if (dbError) return { ok: false, message: cleanError(dbError, 'Could not add the subject.') };
  revalidatePath('/portal/academics');
  return { ok: true, message: `Subject "${name}" added.` };
}

export async function updateSubjectAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const { error } = await requirePortalManageAction('academics');
  if (error) return { ok: false, message: error };
  const id = str(fd, 'id');
  const name = str(fd, 'name');
  if (!id || name.length < 1 || name.length > 80) return { ok: false, message: 'Enter a valid subject name.' };

  const supabase = await getPortalClient();
  const { error: dbError } = await supabase
    .from('subjects')
    .update({
      name,
      code: optionalStr(fd, 'code'),
      sort_order: int(fd, 'sort_order', 0),
      active: checked(fd, 'active'),
    })
    .eq('id', id);
  if (dbError) return { ok: false, message: cleanError(dbError, 'Could not update the subject.') };
  revalidatePath('/portal/academics');
  return { ok: true, message: 'Subject updated.' };
}

export async function deleteSubjectAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const { error } = await requirePortalManageAction('academics');
  if (error) return { ok: false, message: error };
  const id = str(fd, 'id');
  if (!id) return { ok: false, message: 'Missing subject.' };
  const supabase = await getPortalClient();
  const { error: dbError } = await supabase.from('subjects').delete().eq('id', id);
  if (dbError) return { ok: false, message: cleanError(dbError, 'Could not delete the subject.') };
  revalidatePath('/portal/academics');
  return { ok: true, message: 'Subject deleted.' };
}
