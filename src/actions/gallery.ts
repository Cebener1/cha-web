'use server';

import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import { requireStaffAction } from '@/lib/auth';
import type { ActionState } from '@/lib/types';
import { slugify } from '@/lib/utils';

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

export async function saveCategoryAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { error } = await requireStaffAction();
  if (error) return { ok: false, message: error };

  const id = str(formData, 'id');
  const name = str(formData, 'name');
  if (name.length < 2) return { ok: false, message: 'Category name is required.' };
  const slug = slugify(str(formData, 'slug') || name);
  if (!slug) return { ok: false, message: 'Enter a valid category name.' };

  const payload = { name, slug, sort_order: num(formData, 'sort_order') };
  const supabase = await createClient();
  const query = id
    ? supabase.from('gallery_categories').update(payload).eq('id', id)
    : supabase.from('gallery_categories').insert(payload);
  const { error: dbError } = await query;
  if (dbError) {
    console.error('saveCategoryAction failed:', dbError.message);
    return {
      ok: false,
      message: dbError.code === '23505' ? 'A category with that slug already exists.' : 'Could not save the category.',
    };
  }

  revalidatePath('/admin/gallery');
  revalidatePath('/', 'layout');
  return { ok: true, message: id ? 'Category updated.' : 'Category added.' };
}

export async function deleteCategoryAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { error } = await requireStaffAction();
  if (error) return { ok: false, message: error };
  const id = str(formData, 'id');
  if (!id) return { ok: false, message: 'Missing category.' };

  const supabase = await createClient();
  const { error: dbError } = await supabase.from('gallery_categories').delete().eq('id', id);
  if (dbError) return { ok: false, message: 'Could not delete the category.' };

  revalidatePath('/admin/gallery');
  revalidatePath('/', 'layout');
  return { ok: true, message: 'Category deleted. Its images are now uncategorised.' };
}

export async function saveGalleryImageAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { error } = await requireStaffAction();
  if (error) return { ok: false, message: error };

  const id = str(formData, 'id');
  const imageUrl = str(formData, 'image_url');
  if (!imageUrl) return { ok: false, message: 'Please upload an image or paste an image URL.' };

  const title = nullable(formData, 'title');
  const payload = {
    title,
    caption: nullable(formData, 'caption'),
    image_url: imageUrl,
    alt_text: nullable(formData, 'alt_text') || title,
    category_id: nullable(formData, 'category_id'),
    is_placeholder: isChecked(formData, 'is_placeholder'),
    published: isChecked(formData, 'published'),
    sort_order: num(formData, 'sort_order'),
  };

  const supabase = await createClient();
  const query = id
    ? supabase.from('gallery_images').update(payload).eq('id', id)
    : supabase.from('gallery_images').insert(payload);
  const { error: dbError } = await query;
  if (dbError) {
    console.error('saveGalleryImageAction failed:', dbError.message);
    return { ok: false, message: 'Could not save the image. Please try again.' };
  }

  revalidatePath('/admin/gallery');
  revalidatePath('/', 'layout');
  return { ok: true, message: id ? 'Gallery image updated.' : 'Gallery image added.' };
}

export async function deleteGalleryImageAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { error } = await requireStaffAction();
  if (error) return { ok: false, message: error };
  const id = str(formData, 'id');
  if (!id) return { ok: false, message: 'Missing image.' };

  const supabase = await createClient();
  const { error: dbError } = await supabase.from('gallery_images').delete().eq('id', id);
  if (dbError) return { ok: false, message: 'Could not delete the image.' };

  revalidatePath('/admin/gallery');
  revalidatePath('/', 'layout');
  return { ok: true, message: 'Gallery image deleted.' };
}
