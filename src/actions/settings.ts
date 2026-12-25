'use server';

import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import { requireManagerAction } from '@/lib/auth';
import type { ActionState } from '@/lib/types';

function str(fd: FormData, key: string) {
  return String(fd.get(key) ?? '').trim();
}
function nullable(fd: FormData, key: string) {
  const value = str(fd, key);
  return value ? value : null;
}

export async function updateSettingsAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { error } = await requireManagerAction();
  if (error) return { ok: false, message: error };

  const schoolName = str(formData, 'school_name');
  if (schoolName.length < 2) return { ok: false, message: 'School name is required.' };

  const urlFields = ['facebook_url', 'instagram_url', 'twitter_url', 'youtube_url', 'map_embed_url', 'logo_url', 'og_image_url'];
  for (const field of urlFields) {
    const value = str(formData, field);
    if (value && !/^(https?:\/\/|\/)/i.test(value)) {
      return { ok: false, message: `Please enter a valid link for ${field.replace(/_/g, ' ')} (starting with https:// or /).` };
    }
  }

  const payload = {
    school_name: schoolName,
    tagline: nullable(formData, 'tagline'),
    address: nullable(formData, 'address'),
    phone_primary: nullable(formData, 'phone_primary'),
    phone_secondary: nullable(formData, 'phone_secondary'),
    email: nullable(formData, 'email'),
    whatsapp: nullable(formData, 'whatsapp')?.replace(/[^\d]/g, '') || null,
    facebook_url: nullable(formData, 'facebook_url'),
    instagram_url: nullable(formData, 'instagram_url'),
    twitter_url: nullable(formData, 'twitter_url'),
    youtube_url: nullable(formData, 'youtube_url'),
    map_embed_url: nullable(formData, 'map_embed_url'),
    logo_url: nullable(formData, 'logo_url'),
    footer_text: nullable(formData, 'footer_text'),
    seo_title: nullable(formData, 'seo_title'),
    seo_description: nullable(formData, 'seo_description'),
    og_image_url: nullable(formData, 'og_image_url'),
  };

  const supabase = await createClient();
  const { error: dbError } = await supabase
    .from('site_settings')
    .update({ ...payload, updated_at: new Date().toISOString() })
    .eq('id', 1);

  if (dbError) {
    console.error('updateSettingsAction failed:', dbError.message);
    return { ok: false, message: 'Could not save settings. Please try again.' };
  }

  revalidatePath('/admin/settings');
  revalidatePath('/', 'layout');
  return { ok: true, message: 'Website settings saved.' };
}
