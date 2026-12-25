'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { createAdminClient } from '@/lib/supabase/admin';
import { requireSuperAdminAction } from '@/lib/auth';
import { roleSchema } from '@/lib/validation';
import type { ActionState } from '@/lib/types';

function str(fd: FormData, key: string) {
  return String(fd.get(key) ?? '').trim();
}

export async function createUserAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { error } = await requireSuperAdminAction();
  if (error) return { ok: false, message: error };

  const schema = z.object({
    email: z.string().trim().email('Enter a valid email address.'),
    full_name: z.string().trim().max(160).optional(),
    password: z.string().min(8, 'Password must be at least 8 characters.'),
    role: roleSchema,
  });
  const parsed = schema.safeParse({
    email: str(formData, 'email'),
    full_name: str(formData, 'full_name'),
    password: str(formData, 'password'),
    role: str(formData, 'role'),
  });
  if (!parsed.success) {
    return { ok: false, message: parsed.error.issues[0]?.message || 'Please check the new user details.' };
  }

  const admin = createAdminClient();
  const { data: created, error: createError } = await admin.auth.admin.createUser({
    email: parsed.data.email,
    password: parsed.data.password,
    email_confirm: true,
    user_metadata: { full_name: parsed.data.full_name ?? '' },
  });
  if (createError || !created.user) {
    return { ok: false, message: createError?.message || 'Could not create the user.' };
  }

  const { error: profileError } = await admin.from('profiles').upsert({
    id: created.user.id,
    email: parsed.data.email,
    full_name: parsed.data.full_name || null,
    role: parsed.data.role,
  });
  if (profileError) {
    console.error('createUserAction profile upsert failed:', profileError.message);
    return { ok: false, message: 'User created, but the role could not be saved. Update the role below.' };
  }

  revalidatePath('/admin/users');
  return { ok: true, message: `User ${parsed.data.email} created.` };
}

export async function updateUserAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { session, error } = await requireSuperAdminAction();
  if (error || !session) return { ok: false, message: error || 'Only a Super Administrator can manage users.' };

  const id = str(formData, 'id');
  const roleParsed = roleSchema.safeParse(str(formData, 'role'));
  if (!id || !roleParsed.success) return { ok: false, message: 'Invalid user details.' };
  if (id === session.user.id && roleParsed.data !== 'super_admin') {
    return { ok: false, message: 'You cannot remove your own Super Administrator role.' };
  }

  const admin = createAdminClient();
  const { error: dbError } = await admin
    .from('profiles')
    .update({ full_name: str(formData, 'full_name') || null, role: roleParsed.data })
    .eq('id', id);
  if (dbError) return { ok: false, message: 'Could not update the user.' };

  revalidatePath('/admin/users');
  return { ok: true, message: 'User updated.' };
}

export async function deleteUserAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { session, error } = await requireSuperAdminAction();
  if (error || !session) return { ok: false, message: error || 'Only a Super Administrator can manage users.' };
  const id = str(formData, 'id');
  if (!id) return { ok: false, message: 'Missing user.' };
  if (id === session.user.id) return { ok: false, message: 'You cannot delete your own account.' };

  const admin = createAdminClient();
  const { error: dbError } = await admin.auth.admin.deleteUser(id);
  if (dbError) return { ok: false, message: dbError.message || 'Could not delete the user.' };

  revalidatePath('/admin/users');
  return { ok: true, message: 'User deleted.' };
}
