import { cache } from 'react';
import type { SupabaseClient } from '@supabase/supabase-js';
import { createPublicClient } from '@/lib/supabase/public';
import { DEFAULT_SETTINGS } from '@/lib/defaults';
import type {
  AcademicProgramme,
  BlockItem,
  ContentBlock,
  GalleryCategory,
  GalleryImage,
  LeadershipProfile,
  NewsPost,
  SiteSettings,
  StudentLifeActivity,
  Testimonial,
} from '@/lib/types';

function db(client?: SupabaseClient) {
  return client ?? createPublicClient();
}

function parseTiming(value: unknown): number | undefined {
  if (value === null || value === undefined || value === '') return undefined;
  const n = Number(value);
  return Number.isFinite(n) ? n : undefined;
}

function normalizeItems(value: unknown): BlockItem[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((item): item is Record<string, unknown> => !!item && typeof item === 'object')
    .map((item) => {
      const normalized: BlockItem = {
        title: typeof item.title === 'string' ? item.title : '',
        text: typeof item.text === 'string' ? item.text : '',
      };
      if (typeof item.image_url === 'string' && item.image_url.trim()) normalized.image_url = item.image_url.trim();
      const typeMs = parseTiming(item.type_ms);
      if (typeMs !== undefined) normalized.type_ms = typeMs;
      const holdMs = parseTiming(item.hold_ms);
      if (holdMs !== undefined) normalized.hold_ms = holdMs;
      return normalized;
    })
    .filter((item) => item.title || item.text);
}

function normalizeBlock(row: Record<string, unknown>): ContentBlock {
  return {
    id: String(row.id),
    page: String(row.page),
    block_key: String(row.block_key),
    title: (row.title as string | null) ?? null,
    subtitle: (row.subtitle as string | null) ?? null,
    body: (row.body as string | null) ?? null,
    image_url: (row.image_url as string | null) ?? null,
    items: normalizeItems(row.items),
    sort_order: Number(row.sort_order ?? 0),
    published: Boolean(row.published),
    updated_at: (row.updated_at as string | undefined) ?? undefined,
  };
}

/** Cached per request so layouts and pages share one settings lookup. */
export const getSettings = cache(async (client?: SupabaseClient): Promise<SiteSettings> => {
  try {
    const { data } = await db(client).from('site_settings').select('*').eq('id', 1).maybeSingle();
    if (!data) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...(data as Partial<SiteSettings>) };
  } catch {
    return DEFAULT_SETTINGS;
  }
});

export async function getBlocks(page: string, client?: SupabaseClient): Promise<ContentBlock[]> {
  try {
    const { data, error } = await db(client)
      .from('content_blocks')
      .select('*')
      .eq('page', page)
      .order('sort_order', { ascending: true });
    if (error || !data) return [];
    return data.map((row) => normalizeBlock(row as Record<string, unknown>));
  } catch {
    return [];
  }
}

export async function getBlock(page: string, blockKey: string, client?: SupabaseClient): Promise<ContentBlock | null> {
  try {
    const { data } = await db(client)
      .from('content_blocks')
      .select('*')
      .eq('page', page)
      .eq('block_key', blockKey)
      .maybeSingle();
    return data ? normalizeBlock(data as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

export async function getBlockMap(page: string, client?: SupabaseClient): Promise<Record<string, ContentBlock>> {
  const blocks = await getBlocks(page, client);
  return Object.fromEntries(blocks.map((block) => [block.block_key, block]));
}

export async function getProgrammes(client?: SupabaseClient): Promise<AcademicProgramme[]> {
  try {
    const { data, error } = await db(client)
      .from('academic_programmes')
      .select('*')
      .order('sort_order', { ascending: true });
    if (error || !data) return [];
    return data as AcademicProgramme[];
  } catch {
    return [];
  }
}

export async function getLeadership(client?: SupabaseClient): Promise<LeadershipProfile[]> {
  try {
    const { data, error } = await db(client)
      .from('leadership_profiles')
      .select('*')
      .order('sort_order', { ascending: true });
    if (error || !data) return [];
    return data as LeadershipProfile[];
  } catch {
    return [];
  }
}

export async function getActivities(client?: SupabaseClient): Promise<StudentLifeActivity[]> {
  try {
    const { data, error } = await db(client)
      .from('student_life_activities')
      .select('*')
      .order('sort_order', { ascending: true });
    if (error || !data) return [];
    return data as StudentLifeActivity[];
  } catch {
    return [];
  }
}

export async function getGalleryCategories(client?: SupabaseClient): Promise<GalleryCategory[]> {
  try {
    const { data, error } = await db(client)
      .from('gallery_categories')
      .select('*')
      .order('sort_order', { ascending: true });
    if (error || !data) return [];
    return data as GalleryCategory[];
  } catch {
    return [];
  }
}

export async function getGalleryImages(client?: SupabaseClient): Promise<GalleryImage[]> {
  try {
    const { data, error } = await db(client)
      .from('gallery_images')
      .select('*')
      .order('sort_order', { ascending: true });
    if (error || !data) return [];
    return data as GalleryImage[];
  } catch {
    return [];
  }
}

export async function getTestimonials(client?: SupabaseClient): Promise<Testimonial[]> {
  try {
    const { data, error } = await db(client)
      .from('testimonials')
      .select('*')
      .order('sort_order', { ascending: true });
    if (error || !data) return [];
    return data as Testimonial[];
  } catch {
    return [];
  }
}

function sanitizeSearch(value: string) {
  return value.replace(/[,()%*\\]/g, ' ').trim().slice(0, 100);
}

export interface NewsQuery {
  search?: string;
  category?: string;
  limit?: number;
  client?: SupabaseClient;
}

export async function getNewsPosts({ search, category, limit, client }: NewsQuery = {}): Promise<NewsPost[]> {
  try {
    let query = db(client)
      .from('news_posts')
      .select('*')
      .order('published_at', { ascending: false, nullsFirst: false })
      .order('created_at', { ascending: false });
    const term = search ? sanitizeSearch(search) : '';
    if (term) {
      query = query.or(`title.ilike.%${term}%,excerpt.ilike.%${term}%,body.ilike.%${term}%,category.ilike.%${term}%`);
    }
    if (category) query = query.eq('category', category);
    if (limit) query = query.limit(limit);
    const { data, error } = await query;
    if (error || !data) return [];
    return data as NewsPost[];
  } catch {
    return [];
  }
}

export async function getNewsPost(slug: string, client?: SupabaseClient): Promise<NewsPost | null> {
  try {
    const { data } = await db(client).from('news_posts').select('*').eq('slug', slug).maybeSingle();
    return (data as NewsPost | null) ?? null;
  } catch {
    return null;
  }
}
