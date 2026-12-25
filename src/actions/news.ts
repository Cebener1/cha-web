'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { requireStaffAction } from '@/lib/auth';
import { newsSchema } from '@/lib/validation';
import { slugify } from '@/lib/utils';
import type { ActionState } from '@/lib/types';

function str(fd: FormData, key: string) {
  return String(fd.get(key) ?? '').trim();
}
function nullable(fd: FormData, key: string) {
  const value = str(fd, key);
  return value ? value : null;
}

export async function saveNewsAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { session, error } = await requireStaffAction();
  if (error || !session) return { ok: false, message: error || 'You must be signed in.' };

  const id = str(formData, 'id');
  const title = str(formData, 'title');
  const body = str(formData, 'body');
  const slugInput = str(formData, 'slug') || slugify(title);
  const slug = slugify(slugInput);

  const parsed = newsSchema.safeParse({
    slug,
    title,
    excerpt: str(formData, 'excerpt'),
    body,
    category: str(formData, 'category'),
    status: str(formData, 'status') || 'draft',
  });
  if (!parsed.success) {
    return { ok: false, message: parsed.error.issues[0]?.message || 'Please check the article fields.' };
  }
  if (parsed.data.status === 'published' && !parsed.data.body) {
    return { ok: false, message: 'Add the article content before publishing.' };
  }

  const rawPublishedAt = str(formData, 'published_at');
  let publishedAt: string | null = null;
  if (rawPublishedAt) {
    const d = new Date(rawPublishedAt);
    if (Number.isNaN(d.getTime())) return { ok: false, message: 'Invalid publication date.' };
    publishedAt = d.toISOString();
  }
  if (parsed.data.status === 'scheduled' && !publishedAt) {
    return { ok: false, message: 'Choose a publication date and time for a scheduled article.' };
  }
  if (parsed.data.status === 'published' && !publishedAt) {
    publishedAt = new Date().toISOString();
  }

  const payload = {
    slug: parsed.data.slug,
    title: parsed.data.title,
    excerpt: parsed.data.excerpt || null,
    body: parsed.data.body || null,
    category: parsed.data.category || null,
    status: parsed.data.status,
    published_at: publishedAt,
    featured_image_url: nullable(formData, 'featured_image_url'),
    seo_title: nullable(formData, 'seo_title'),
    seo_description: nullable(formData, 'seo_description'),
  };

  const supabase = await createClient();
  let savedId = id;
  if (id) {
    const { error: dbError } = await supabase.from('news_posts').update(payload).eq('id', id);
    if (dbError) {
      console.error('saveNewsAction update failed:', dbError.message);
      return {
        ok: false,
        message: dbError.code === '23505' ? 'Another article already uses that slug.' : 'Could not save the article.',
      };
    }
  } else {
    const { data, error: dbError } = await supabase
      .from('news_posts')
      .insert({ ...payload, created_by: session.user.id })
      .select('id')
      .single();
    if (dbError || !data) {
      console.error('saveNewsAction insert failed:', dbError?.message);
      return {
        ok: false,
        message: dbError?.code === '23505' ? 'Another article already uses that slug.' : 'Could not save the article.',
      };
    }
    savedId = data.id;
  }

  revalidatePath('/admin/news');
  revalidatePath(`/admin/news/${savedId}`);
  revalidatePath('/', 'layout');
  const savedLabel =
    parsed.data.status === 'published' ? 'Article published.' : parsed.data.status === 'scheduled' ? 'Article scheduled.' : 'Draft saved.';
  if (!id) {
    redirect(`/admin/news/${savedId}?saved=1`);
  }
  return { ok: true, message: savedLabel };
}

export async function deleteNewsAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { error } = await requireStaffAction();
  if (error) return { ok: false, message: error };
  const id = str(formData, 'id');
  if (!id) return { ok: false, message: 'Missing article.' };

  const supabase = await createClient();
  const { error: dbError } = await supabase.from('news_posts').delete().eq('id', id);
  if (dbError) return { ok: false, message: 'Could not delete the article.' };

  revalidatePath('/admin/news');
  revalidatePath('/', 'layout');
  return { ok: true, message: 'Article deleted.' };
}
