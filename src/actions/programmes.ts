'use server';

import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import { requireStaffAction } from '@/lib/auth';
import type { ActionState } from '@/lib/types';

function str(fd: FormData, key: string) {
  return String(fd.get(key) ?? '').trim();
}
function nullable(fd: FormData, key: string) {
  const value = str(fd, key);
  return value ? value : null;
}
function isChecked(fd: FormData, key: string) {
  return fd.getAll(key).some((v) => v === 'on' || v === '1' || v === 'true');
}
function num(fd: FormData, key: string) {
  const n = parseInt(str(fd, key), 10);
  return Number.isFinite(n) ? n : 0;
}
function lines(raw: string) {
  return raw
    .split(/\r?\n/)
    .map((line) => line.replace(/^[-•*]\s*/, '').trim())
    .filter(Boolean);
}

export async function saveProgrammeAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { error } = await requireStaffAction();
  if (error) return { ok: false, message: error };

  const id = str(formData, 'id');
  const title = str(formData, 'title');
  if (title.length < 2) return { ok: false, message: 'Programme title is required.' };

  const payload = {
    title,
    description: nullable(formData, 'description'),
    age_range: nullable(formData, 'age_range'),
    objectives: lines(str(formData, 'objectives')),
    image_url: nullable(formData, 'image_url'),
    sort_order: num(formData, 'sort_order'),
    published: isChecked(formData, 'published'),
  };

  const supabase = await createClient();
  const query = id
    ? supabase.from('academic_programmes').update(payload).eq('id', id)
    : supabase.from('academic_programmes').insert(payload);
  const { error: dbError } = await query;
  if (dbError) {
    console.error('saveProgrammeAction failed:', dbError.message);
    return { ok: false, message: 'Could not save the programme. Please try again.' };
  }

  revalidatePath('/admin/academics');
  revalidatePath('/', 'layout');
  return { ok: true, message: id ? 'Programme updated.' : 'Programme added.' };
}

export async function deleteProgrammeAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { error } = await requireStaffAction();
  if (error) return { ok: false, message: error };
  const id = str(formData, 'id');
  if (!id) return { ok: false, message: 'Missing programme.' };

  const supabase = await createClient();
  const { error: dbError } = await supabase.from('academic_programmes').delete().eq('id', id);
  if (dbError) return { ok: false, message: 'Could not delete the programme.' };

  revalidatePath('/admin/academics');
  revalidatePath('/', 'layout');
  return { ok: true, message: 'Programme deleted.' };
}
