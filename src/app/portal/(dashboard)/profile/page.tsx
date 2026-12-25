import { BadgeCheck, GraduationCap, KeyRound, ShieldCheck, UserRound } from 'lucide-react';
import { PortalPageHeader, Panel, Field, Badge } from '@/components/portal/ui';
import { ActionForm } from '@/components/admin/ActionForm';
import { PasswordForm } from '@/components/portal/PasswordForm';
import { requirePortal } from '@/lib/portal/auth';
import { PORTAL_ROLE_LABELS, isFamilyRole, type PortalRole } from '@/lib/portal/access';
import { updateOwnProfileAction } from '@/actions/portal/profile';
import { getPortalClient } from '@/lib/portal/scoped-client';
import { fullName } from '@/lib/portal/utils';
import type { PortalStudent } from '@/lib/portal/types';

export const dynamic = 'force-dynamic';

export default async function ProfilePage() {
  const session = await requirePortal();
  const profile = session.profile;
  const role = profile.role as PortalRole;

  let linked: PortalStudent[] = [];
  if (isFamilyRole(role)) {
    const supabase = await getPortalClient();
    const { data } = await supabase.from('students').select('*').order('first_name', { ascending: true });
    linked = (data ?? []) as PortalStudent[];
  }

  return (
    <div>
      <PortalPageHeader title="My profile" description="Keep your contact details up to date and change your password." />

      <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
        <div className="space-y-6">
          <Panel title="Profile details" description="Your name is shown to staff and on portal records you create.">
            <ActionForm action={updateOwnProfileAction} submitLabel="Save profile">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Full name *" htmlFor="full_name">
                  <input id="full_name" name="full_name" defaultValue={profile.full_name ?? ''} required minLength={2} maxLength={160} className="admin-input" />
                </Field>
                <Field label="Title / role label" htmlFor="title" hint="Optional, e.g. Mrs, Mr, Dr.">
                  <input id="title" name="title" defaultValue={profile.title ?? ''} maxLength={80} className="admin-input" />
                </Field>
                <Field label="Email address" htmlFor="email" hint="Contact the school office to change your sign-in email.">
                  <input id="email" value={profile.email ?? ''} disabled className="admin-input bg-slate-50 text-slate-500" />
                </Field>
                <Field label="Phone number" htmlFor="phone">
                  <input id="phone" name="phone" type="tel" defaultValue={profile.phone ?? ''} maxLength={40} className="admin-input" placeholder="e.g. 0803 000 0000" />
                </Field>
                <Field label="Photo link" htmlFor="avatar_url" className="sm:col-span-2" hint="Optional. Paste a link to a photo starting with https://.">
                  <input id="avatar_url" name="avatar_url" defaultValue={profile.avatar_url ?? ''} className="admin-input" placeholder="https://…" />
                </Field>
              </div>
            </ActionForm>
          </Panel>

          <Panel title="Change password" description="Use at least 8 characters. You will stay signed in on this device.">
            <PasswordForm />
          </Panel>
        </div>

        <div className="space-y-6">
          <Panel title="Account summary">
            <div className="flex items-center gap-3">
              <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-blueSoft font-heading text-lg font-bold text-brand-blue">
                {(profile.full_name || profile.email || 'U').slice(0, 1).toUpperCase()}
              </span>
              <div className="min-w-0">
                <p className="truncate font-heading text-base font-bold text-slate-900">{profile.full_name || 'Portal user'}</p>
                <p className="truncate text-xs text-slate-500">{profile.email}</p>
              </div>
            </div>
            <dl className="mt-5 space-y-3 text-sm">
              <div className="flex items-center justify-between gap-2">
                <dt className="text-slate-500">Role</dt>
                <dd><Badge tone="blue">{PORTAL_ROLE_LABELS[role]}</Badge></dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-slate-500">Account status</dt>
                <dd><Badge tone={profile.active === false ? 'red' : 'green'}>{profile.active === false ? 'Inactive' : 'Active'}</Badge></dd>
              </div>
            </dl>
          </Panel>

          {isFamilyRole(role) ? (
            <Panel title="Linked students">
              {linked.length === 0 ? (
                <p className="text-sm text-slate-500">No students are linked to your account yet. Please contact the school office.</p>
              ) : (
                <ul className="space-y-3">
                  {linked.map((student) => (
                    <li key={student.id} className="flex items-center gap-3 rounded-xl border border-slate-200 p-3">
                      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-goldSoft text-brand-blue"><GraduationCap className="h-4 w-4" /></span>
                      <div>
                        <p className="text-sm font-semibold text-slate-800">{fullName(student)}</p>
                        <p className="text-xs text-slate-500">{student.class_name} · {student.admission_no}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </Panel>
          ) : (
            <Panel title="Portal security">
              <ul className="space-y-3 text-xs leading-6 text-slate-600">
                <li className="flex gap-2"><ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-brand-blue" /> Access to portal pages and records is checked on the server and in the database for every role.</li>
                <li className="flex gap-2"><UserRound className="mt-0.5 h-4 w-4 shrink-0 text-brand-blue" /> Never share your password. Use the Team & accounts page to create or disable accounts for others.</li>
                <li className="flex gap-2"><BadgeCheck className="mt-0.5 h-4 w-4 shrink-0 text-brand-blue" /> Role changes and account removal are handled by school administrators.</li>
              </ul>
            </Panel>
          )}

          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 text-xs leading-6 text-slate-500">
            <KeyRound className="mb-1 h-4 w-4 text-slate-400" />
            If you have forgotten your password, ask a school administrator to help you regain access.
          </div>
        </div>
      </div>
    </div>
  );
}
