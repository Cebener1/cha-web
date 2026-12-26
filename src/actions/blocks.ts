'use server';

import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import { requireStaffAction } from '@/lib/auth';
import type { ActionState, BlockItem } from '@/lib/types';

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
function clampTiming(value: unknown, min: number, max: number): number | undefined {
  if (value === null || value === undefined || value === '') return undefined;
  const n = Number(value);
  if (!Number.isFinite(n)) return undefined;
  return Math.min(max, Math.max(min, Math.round(n)));
}
function parseItems(raw: string): BlockItem[] {
  try {
    const parsed = JSON.parse(raw || '[]');
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item) => item && typeof item === 'object')
      .map((item) => {
        const next: BlockItem = {
          title: String(item.title ?? '').trim(),
          text: String(item.text ?? '').trim(),
        };
        // Optional hero-slider fields (image per slide + typing/hold timing).
        const imageUrl = typeof item.image_url === 'string' ? item.image_url.trim() : '';
        if (imageUrl) next.image_url = imageUrl;
        const typeMs = clampTiming(item.type_ms, 10, 250);
        if (typeMs !== undefined) next.type_ms = typeMs;
        const holdMs = clampTiming(item.hold_ms, 800, 30000);
        if (holdMs !== undefined) next.hold_ms = holdMs;
        return next;
      })
      .filter((item) => item.title || item.text);
  } catch {
    return [];
  }
}
function revalidateSite() {
  revalidatePath('/', 'layout');
}

export async function updateBlockAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { session, error } = await requireStaffAction();
  if (error) return { ok: false, message: error };

  const id = str(formData, 'id');
  if (!id) return { ok: false, message: 'Missing section identifier.' };

  const title = nullable(formData, 'title');
  const subtitle = nullable(formData, 'subtitle');
  const body = nullable(formData, 'body');
  const image_url = nullable(formData, 'image_url');
  const items = parseItems(str(formData, 'items'));
  const published = isChecked(formData, 'published');
  const sortOrderRaw = parseInt(str(formData, 'sort_order'), 10);
  const sort_order = Number.isFinite(sortOrderRaw) ? sortOrderRaw : 0;
  const page = str(formData, 'page');

  if (!title && !subtitle && !body && items.length === 0 && !image_url) {
    return { ok: false, message: 'Add at least a title, text, item or image before saving.' };
  }

  const supabase = await createClient();
  const { error: dbError } = await supabase
    .from('content_blocks')
    .update({
      title,
      subtitle,
      body,
      image_url,
      items,
      published,
      sort_order,
      updated_at: new Date().toISOString(),
    })
    .eq('id', id);

  if (dbError) {
    console.error('updateBlockAction failed:', dbError.message);
    return { ok: false, message: 'Could not save this section. Please try again.' };
  }

  if (page) revalidatePath(`/admin/pages/${page}`);
  revalidateSite();
  return { ok: true, message: `${title || 'Section'} saved — the website is up to date.` };
}
