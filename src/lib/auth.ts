import { cache } from 'react';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import type { AppRole, Profile } from '@/lib/types';

export const CMS_ROLES: AppRole[] = ['super_admin', 'website_admin', 'content_editor'];

export interface SessionInfo {
  user: { id: string; email?: string | null };
  profile: Profile;
}

/**
 * Returns the signed-in user and profile, or null.
 * Cached per server request so layouts and pages share one auth/profile lookup.
 */
export const getSession = cache(async (): Promise<SessionInfo | null> => {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;
  const { data: profile } = await supabase.from('profiles').select('*').eq('id', user.id).maybeSingle();
  if (!profile) return null;
  return { user: { id: user.id, email: user.email }, profile: profile as Profile };
});

/** Server component guard for the admin area. */
export async function requireStaff() {
  const session = await getSession();
  if (!session) redirect('/admin/login');
  if (!CMS_ROLES.includes(session.profile.role)) redirect('/portal');
  return session;
}

export async function requireManager() {
  const session = await requireStaff();
  if (session.profile.role !== 'super_admin' && session.profile.role !== 'website_admin') {
    redirect('/admin?denied=manager');
  }
  return session;
}

export async function requireSuperAdmin() {
  const session = await requireStaff();
  if (session.profile.role !== 'super_admin') redirect('/admin?denied=super_admin');
  return session;
}

/** Server action guard: returns session or an error string. */
export async function requireStaffAction(): Promise<{ session: SessionInfo; error: null } | { session: null; error: string }> {
  const session = await getSession();
  if (!session) return { session: null, error: 'You must be signed in.' };
  if (!CMS_ROLES.includes(session.profile.role)) {
    return { session: null, error: 'You do not have permission to perform this action.' };
  }
  return { session, error: null };
}

export async function requireManagerAction(): Promise<{ session: SessionInfo; error: null } | { session: null; error: string }> {
  const session = await getSession();
  if (!session) return { session: null, error: 'You must be signed in.' };
  if (session.profile.role !== 'super_admin' && session.profile.role !== 'website_admin') {
    return { session: null, error: 'You do not have permission to perform this action.' };
  }
  return { session, error: null };
}

export async function requireSuperAdminAction(): Promise<{ session: SessionInfo; error: null } | { session: null; error: string }> {
  const session = await getSession();
  if (!session) return { session: null, error: 'You must be signed in.' };
  if (session.profile.role !== 'super_admin') {
    return { session: null, error: 'Only a Super Administrator can perform this action.' };
  }
  return { session, error: null };
}

export function isRoleAtLeast(role: AppRole, min: AppRole) {
  const order: Record<AppRole, number> = {
    student: 0,
    parent: 0,
    teacher: 0,
    librarian: 0,
    accountant: 0,
    registrar: 0,
    school_admin: 0,
    content_editor: 1,
    website_admin: 2,
    super_admin: 3,
  };
  return order[role] >= order[min];
}
