'use server';

import { revalidatePath } from 'next/cache';
import { requirePortalAction } from '@/lib/portal/auth';
import { getPortalClient } from '@/lib/portal/scoped-client';
import { optionalStr, str } from '@/lib/portal/form';
import type { ActionState } from '@/lib/types';

export async function updateOwnProfileAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const { session, error } = await requirePortalAction();
  if (error || !session) return { ok: false, message: error ?? 'You must be signed in.' };

  const full_name = str(fd, 'full_name');
  const phone = optionalStr(fd, 'phone');
  const title = optionalStr(fd, 'title');
  const avatar_url = optionalStr(fd, 'avatar_url');
  if (full_name.length < 2 || full_name.length > 160) return { ok: false, message: 'Enter your full name (2–160 characters).' };
  if (phone && phone.length > 40) return { ok: false, message: 'Phone number is too long.' };
  if (title && title.length > 80) return { ok: false, message: 'Title is too long.' };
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
