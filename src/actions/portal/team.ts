'use server';

import { revalidatePath } from 'next/cache';
import { getSession, type SessionInfo } from '@/lib/auth';
import { createAdminClient } from '@/lib/supabase/admin';
import { checked, optionalStr, str } from '@/lib/portal/form';
import type { ActionState } from '@/lib/types';
import { isDivision, type Division } from '@/lib/portal/division-shared';

const SCHOOL_ROLES = ['school_admin', 'registrar', 'accountant', 'teacher', 'librarian', 'parent', 'student'] as const;
const ALL_TEAM_ROLES = ['super_admin', ...SCHOOL_ROLES] as const;
const STAFF_ROLES = ['school_admin', 'registrar', 'accountant', 'teacher', 'librarian'] as const;

function isStaffRole(role: string | null | undefined): boolean {
  return Boolean(role && (STAFF_ROLES as readonly string[]).includes(role));
}
function actorDivision(session: SessionInfo): Division {
  return isDivision(session.profile.division) ? session.profile.division : 'all';
}
/** Whole-school roles and family accounts always apply across sections. */
function divisionForRole(role: string, raw: string): Division {
  if (role === 'super_admin' || role === 'parent' || role === 'student') return 'all';
  return isDivision(raw) ? raw : 'all';
}

async function requireTeamManager(): Promise<{ session: SessionInfo; error: null } | { session: null; error: string }> {
  const session = await getSession();
  if (!session) return { session: null, error: 'You must be signed in.' };
  if (!['super_admin', 'school_admin'].includes(session.profile.role)) {
    return { session: null, error: 'Only school administrators can manage portal accounts.' };
  }
  return { session, error: null };
}

function allowedRoles(actorRole: string): readonly string[] {
  return actorRole === 'super_admin' ? ALL_TEAM_ROLES : SCHOOL_ROLES;
}

export async function createPortalUserAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const { session, error } = await requireTeamManager();
  if (error || !session) return { ok: false, message: error ?? 'Not allowed.' };

  const email = str(fd, 'email').toLowerCase();
  const full_name = str(fd, 'full_name');
  const password = str(fd, 'password');
  const role = str(fd, 'role');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: false, message: 'Enter a valid email address.' };
  if (password.length < 8) return { ok: false, message: 'Temporary password must be at least 8 characters.' };
  if (!allowedRoles(session.profile.role).includes(role)) return { ok: false, message: 'Select a role you are allowed to assign.' };

  const actorDiv = actorDivision(session);
  let division = divisionForRole(role, str(fd, 'division'));
  // A section-scoped school administrator can only create staff for their own section.
  if (actorDiv !== 'all' && isStaffRole(role)) division = actorDiv;

  const admin = createAdminClient();
  const { data: created, error: createError } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name },
  });
  if (createError || !created.user) {
    const message = /already/i.test(createError?.message ?? '') ? 'An account already exists with that email address.' : createError?.message || 'Could not create the account.';
    return { ok: false, message };
  }

  const { error: profileError } = await admin.from('profiles').upsert({
    id: created.user.id,
    email,
    full_name: full_name || null,
    role,
    division,
    phone: optionalStr(fd, 'phone'),
    title: optionalStr(fd, 'title'),
    active: true,
  });
  if (profileError) {
    console.error('createPortalUserAction profile upsert failed:', profileError.message);
    return { ok: false, message: 'Account created, but the portal profile could not be saved. Delete the account and try again.' };
  }

  revalidatePath('/portal/team');
  return { ok: true, message: `${email} created as ${role.replace(/_/g, ' ')}. Share the temporary password securely.` };
}

export async function updatePortalUserAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const { session, error } = await requireTeamManager();
  if (error || !session) return { ok: false, message: error ?? 'Not allowed.' };
  const id = str(fd, 'id');
  if (!id) return { ok: false, message: 'Missing account.' };

  const admin = createAdminClient();
  const { data: target } = await admin.from('profiles').select('*').eq('id', id).maybeSingle();
  if (!target) return { ok: false, message: 'Account not found.' };
  if (!ALL_TEAM_ROLES.includes(target.role)) {
    return { ok: false, message: 'Website CMS accounts are managed under Website CMS → Users & roles.' };
  }
  if (session.profile.role !== 'super_admin' && target.role === 'super_admin') {
    return { ok: false, message: 'Only a Super Administrator can edit a Super Administrator account.' };
  }

  const actorDiv = actorDivision(session);
  if (actorDiv !== 'all' && isStaffRole(target.role) && target.division !== actorDiv) {
    return { ok: false, message: 'You can only manage staff accounts assigned to your school section.' };
  }

  const isSelf = id === session.user.id;
  let role = str(fd, 'role') || target.role;
  let active = checked(fd, 'active');
  if (isSelf) {
    role = target.role;
    active = Boolean(target.active);
  }
  if (!allowedRoles(session.profile.role).includes(role)) {
    return { ok: false, message: 'You cannot assign that role.' };
  }
  if (id !== session.user.id && role === 'super_admin' && session.profile.role !== 'super_admin') {
    return { ok: false, message: 'Only a Super Administrator can assign the Super Administrator role.' };
  }

  let division = isSelf ? (isDivision(target.division) ? target.division : 'all') : divisionForRole(role, str(fd, 'division'));
  if (!isSelf && actorDiv !== 'all' && isStaffRole(role)) division = actorDiv;

  const { error: dbError } = await admin
    .from('profiles')
    .update({
      full_name: str(fd, 'full_name') || null,
      phone: optionalStr(fd, 'phone'),
      title: optionalStr(fd, 'title'),
      role,
      division,
      active,
    })
    .eq('id', id);
  if (dbError) return { ok: false, message: 'Could not update the portal account.' };

  try {
    const { error: authError } = await admin.auth.admin.updateUserById(id, {
      ban_duration: active ? 'none' : '876000h',
      user_metadata: { full_name: str(fd, 'full_name') || null },
    });
    if (authError) console.error('updatePortalUserAction auth sync failed:', authError.message);
  } catch (authError) {
    console.error('updatePortalUserAction auth sync threw:', authError);
  }

  revalidatePath('/portal/team');
  return { ok: true, message: `${target.email ?? 'Account'} updated.` };
}

export async function deletePortalUserAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const { session, error } = await requireTeamManager();
  if (error || !session) return { ok: false, message: error ?? 'Not allowed.' };
  const id = str(fd, 'id');
  if (!id) return { ok: false, message: 'Missing account.' };
  if (id === session.user.id) return { ok: false, message: 'You cannot delete your own account.' };

  const admin = createAdminClient();
  const { data: target } = await admin.from('profiles').select('id, email, role, division').eq('id', id).maybeSingle();
  if (!target) return { ok: false, message: 'Account not found.' };
  if (actorDivision(session) !== 'all' && isStaffRole(target.role) && target.division !== actorDivision(session)) {
    return { ok: false, message: 'You can only delete staff accounts assigned to your school section.' };
  }
  if (!ALL_TEAM_ROLES.includes(target.role)) {
    return { ok: false, message: 'Website CMS accounts are managed under Website CMS → Users & roles.' };
  }
  if (session.profile.role !== 'super_admin' && target.role === 'super_admin') {
    return { ok: false, message: 'Only a Super Administrator can delete a Super Administrator account.' };
  }

  const { error: dbError } = await admin.auth.admin.deleteUser(id);
  if (dbError) return { ok: false, message: dbError.message || 'Could not delete the account.' };
  revalidatePath('/portal/team');
  return { ok: true, message: `${target.email ?? 'Account'} deleted.` };
}
