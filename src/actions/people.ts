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
function revalidateSite() {
  revalidatePath('/', 'layout');
}

// ---------------------------------------------------------------------------
// Testimonials
// ---------------------------------------------------------------------------
export async function saveTestimonialAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { error } = await requireStaffAction();
  if (error) return { ok: false, message: error };
  const id = str(formData, 'id');
  const name = str(formData, 'name');
  const quote = str(formData, 'quote');
  if (name.length < 2) return { ok: false, message: 'Testimonial author name is required.' };
  if (quote.length < 5) return { ok: false, message: 'Testimonial quote is required.' };

  const payload = {
    name,
    role: nullable(formData, 'role'),
    quote,
    photo_url: nullable(formData, 'photo_url'),
    sort_order: num(formData, 'sort_order'),
    published: isChecked(formData, 'published'),
  };
  const supabase = await createClient();
  const query = id
    ? supabase.from('testimonials').update(payload).eq('id', id)
    : supabase.from('testimonials').insert(payload);
  const { error: dbError } = await query;
  if (dbError) return { ok: false, message: 'Could not save the testimonial.' };

  revalidatePath('/admin/testimonials');
  revalidateSite();
  return { ok: true, message: id ? 'Testimonial updated.' : 'Testimonial added.' };
}

export async function deleteTestimonialAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { error } = await requireStaffAction();
  if (error) return { ok: false, message: error };
  const id = str(formData, 'id');
  if (!id) return { ok: false, message: 'Missing testimonial.' };
  const supabase = await createClient();
  const { error: dbError } = await supabase.from('testimonials').delete().eq('id', id);
  if (dbError) return { ok: false, message: 'Could not delete the testimonial.' };
  revalidatePath('/admin/testimonials');
  revalidateSite();
  return { ok: true, message: 'Testimonial deleted.' };
}

// ---------------------------------------------------------------------------
// Leadership
// ---------------------------------------------------------------------------
export async function saveLeadershipAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { error } = await requireStaffAction();
  if (error) return { ok: false, message: error };
  const id = str(formData, 'id');
  const name = str(formData, 'name');
  if (name.length < 2) return { ok: false, message: 'Full name is required.' };

  const payload = {
    name,
    role_title: nullable(formData, 'role_title'),
    bio: nullable(formData, 'bio'),
    photo_url: nullable(formData, 'photo_url'),
    sort_order: num(formData, 'sort_order'),
    published: isChecked(formData, 'published'),
  };
  const supabase = await createClient();
  const query = id
    ? supabase.from('leadership_profiles').update(payload).eq('id', id)
    : supabase.from('leadership_profiles').insert(payload);
  const { error: dbError } = await query;
  if (dbError) return { ok: false, message: 'Could not save the leadership profile.' };

  revalidatePath('/admin/leadership');
  revalidateSite();
  return { ok: true, message: id ? 'Leadership profile updated.' : 'Leadership profile added.' };
}

export async function deleteLeadershipAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { error } = await requireStaffAction();
  if (error) return { ok: false, message: error };
  const id = str(formData, 'id');
  if (!id) return { ok: false, message: 'Missing profile.' };
  const supabase = await createClient();
  const { error: dbError } = await supabase.from('leadership_profiles').delete().eq('id', id);
  if (dbError) return { ok: false, message: 'Could not delete the leadership profile.' };
  revalidatePath('/admin/leadership');
  revalidateSite();
  return { ok: true, message: 'Leadership profile deleted.' };
}

// ---------------------------------------------------------------------------
// Student life activities
// ---------------------------------------------------------------------------
export async function saveActivityAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { error } = await requireStaffAction();
  if (error) return { ok: false, message: error };
  const id = str(formData, 'id');
  const title = str(formData, 'title');
  if (title.length < 2) return { ok: false, message: 'Activity title is required.' };

  const payload = {
    title,
    description: nullable(formData, 'description'),
    category: nullable(formData, 'category'),
    image_url: nullable(formData, 'image_url'),
    sort_order: num(formData, 'sort_order'),
    published: isChecked(formData, 'published'),
  };
  const supabase = await createClient();
  const query = id
    ? supabase.from('student_life_activities').update(payload).eq('id', id)
    : supabase.from('student_life_activities').insert(payload);
  const { error: dbError } = await query;
  if (dbError) return { ok: false, message: 'Could not save the activity.' };

  revalidatePath('/admin/student-life');
  revalidateSite();
  return { ok: true, message: id ? 'Activity updated.' : 'Activity added.' };
}

export async function deleteActivityAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { error } = await requireStaffAction();
  if (error) return { ok: false, message: error };
  const id = str(formData, 'id');
  if (!id) return { ok: false, message: 'Missing activity.' };
  const supabase = await createClient();
  const { error: dbError } = await supabase.from('student_life_activities').delete().eq('id', id);
  if (dbError) return { ok: false, message: 'Could not delete the activity.' };
  revalidatePath('/admin/student-life');
  revalidateSite();
  return { ok: true, message: 'Activity deleted.' };
}
