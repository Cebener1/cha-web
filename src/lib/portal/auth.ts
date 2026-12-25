import { redirect } from 'next/navigation';
import { getSession, type SessionInfo } from '@/lib/auth';
import { canAccessFeature, canManage, isPortalRole, type PortalFeature, type PortalRole } from '@/lib/portal/access';

/** Server component guard for the school portal. */
export async function requirePortal(feature?: PortalFeature): Promise<SessionInfo & { profile: SessionInfo['profile'] & { role: PortalRole } }> {
  const session = await getSession();
  if (!session) redirect('/portal/login');
  if (!isPortalRole(session.profile.role)) {
    redirect('/admin');
  }
  if (feature && !canAccessFeature(session.profile.role, feature)) {
    redirect(`/portal?denied=${feature}`);
  }
  return session as SessionInfo & { profile: SessionInfo['profile'] & { role: PortalRole } };
}

export async function requirePortalSuperAdmin(): Promise<SessionInfo> {
  const session = await requirePortal();
  if (session.profile.role !== 'super_admin') redirect('/portal?denied=super_admin');
  return session;
}

/** Server action guard: signed-in member of the portal. */
export async function requirePortalAction(): Promise<{ session: SessionInfo; error: null } | { session: null; error: string }> {
  const session = await getSession();
  if (!session) return { session: null, error: 'You must be signed in.' };
  if (!isPortalRole(session.profile.role)) return { session: null, error: 'You do not have permission to perform this action.' };
  return { session, error: null };
}

/** Server action guard: role must be able to manage the given feature. */
export async function requirePortalManageAction(
  feature: PortalFeature,
): Promise<{ session: SessionInfo; error: null } | { session: null; error: string }> {
  const result = await requirePortalAction();
  if (result.error || !result.session) return result;
  if (!canManage(result.session.profile.role, feature)) {
    return { session: null, error: 'You do not have permission to perform this action.' };
  }
  return result;
}

/** Server action guard: only a Super Administrator. */
export async function requirePortalSuperAdminAction(): Promise<
  { session: SessionInfo; error: null } | { session: null; error: string }
> {
  const result = await requirePortalAction();
  if (result.error || !result.session) return result;
  if (result.session.profile.role !== 'super_admin') {
    return { session: null, error: 'Only a Super Administrator can perform this action.' };
  }
  return result;
}

/** Server action guard: any portal user with the feature (family write actions). */
export async function requirePortalFeatureAction(
  feature: PortalFeature,
): Promise<{ session: SessionInfo; error: null } | { session: null; error: string }> {
  const result = await requirePortalAction();
  if (result.error || !result.session) return result;
  if (!canAccessFeature(result.session.profile.role, feature)) {
    return { session: null, error: 'You do not have permission to perform this action.' };
  }
  return result;
}
