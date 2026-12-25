'use server';

import { revalidatePath } from 'next/cache';
import { requirePortalAction } from '@/lib/portal/auth';
import { getPortalClient } from '@/lib/portal/scoped-client';
import { createAdminClient } from '@/lib/supabase/admin';
import { optionalStr, str } from '@/lib/portal/form';
import type { ActionState } from '@/lib/types';

const AVATAR_TYPES: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
};
const MAX_AVATAR_BYTES = 2 * 1024 * 1024;

export async function updateOwnProfileAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const { session, error } = await requirePortalAction();
  if (error || !session) return { ok: false, message: error ?? 'You must be signed in.' };

  const full_name = str(fd, 'full_name');
  const phone = optionalStr(fd, 'phone');
  const title = optionalStr(fd, 'title');
  let avatar_url = optionalStr(fd, 'avatar_url');
  if (full_name.length < 2 || full_name.length > 160) return { ok: false, message: 'Enter your full name (2–160 characters).' };
  if (phone && phone.length > 40) return { ok: false, message: 'Phone number is too long.' };
  if (title && title.length > 80) return { ok: false, message: 'Title is too long.' };

  // Avatar upload: validated on the server, then written with the service role
  // after the signed-in session check above. Family accounts cannot write to
  // the shared media bucket directly, so this is the only upload path for them.
  const avatarFile = fd.get('avatar_file');
  if (avatarFile instanceof File && avatarFile.size > 0) {
    const ext = AVATAR_TYPES[avatarFile.type];
    if (!ext) return { ok: false, message: 'Profile photo must be a JPG, PNG, WebP or GIF image.' };
    if (avatarFile.size > MAX_AVATAR_BYTES) return { ok: false, message: 'Profile photo is too large. Maximum size is 2 MB.' };
    const bytes = new Uint8Array(await avatarFile.arrayBuffer());
    const path = `avatars/${session.user.id}-${Date.now()}.${ext}`;
    const admin = createAdminClient();
    const { data: uploaded, error: uploadError } = await admin.storage.from('media').upload(path, bytes, {
      contentType: avatarFile.type,
      cacheControl: '31536000',
      upsert: false,
    });
    if (uploadError || !uploaded) {
      console.error('updateOwnProfileAction avatar upload failed:', uploadError?.message);
      return { ok: false, message: 'Could not upload your profile photo. Please try again.' };
    }
    avatar_url = admin.storage.from('media').getPublicUrl(uploaded.path).data.publicUrl;
  }

  if (avatar_url && !(avatar_url.startsWith('https://') || avatar_url.startsWith('http://') || avatar_url.startsWith('/'))) {
    return { ok: false, message: 'Photo link must start with https://, http:// or /.' };
  }

  const supabase = await getPortalClient();
  const { error: dbError } = await supabase
    .from('profiles')
    .update({
      full_name,
      phone,
      title,
      avatar_url: avatar_url || null,
    })
    .eq('id', session.user.id);
  if (dbError) return { ok: false, message: 'Could not update your profile. Please try again.' };

  revalidatePath('/portal/profile');
  revalidatePath('/portal');
  return { ok: true, message: 'Profile updated.' };
}
