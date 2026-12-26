import { BadgeCheck, GraduationCap, KeyRound, ShieldCheck, UserRound } from 'lucide-react';
import { PortalPageHeader, Panel, Field, Badge } from '@/components/portal/ui';
import { ActionForm } from '@/components/admin/ActionForm';
import { PasswordForm } from '@/components/portal/PasswordForm';
import { AvatarUpload } from '@/components/portal/AvatarUpload';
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
  const displayName = profile.full_name || profile.email || 'Portal user';

  let linked: PortalStudent[] = [];
  if (isFamilyRole(role)) {
    const supabase = await getPortalClient();
    const { data } = await supabase.from('students').select('*').order('first_name', { ascending: true });
    linked = (data ?? []) as PortalStudent[];
  }

  return (
    <div>
      <PortalPageHeader title="My profile" description="Upload a profile photo, keep your contact details up to date and change your password." />

      <div className="grid gap-5 lg:grid-cols-[1.25fr_0.75fr]">
        <div className="space-y-5">
          <Panel title="Profile details" description="Your name appears to staff and on portal records you create." icon={<UserRound className="h-4 w-4" />}>
            <ActionForm action={updateOwnProfileAction} submitLabel="Save profile">
              <AvatarUpload name="avatar_file" currentUrl={profile.avatar_url} displayName={displayName} />
              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <Field label="Full name *" htmlFor="full_name">
                  <input inputMode="text" id="full_name" name="full_name" defaultValue={profile.full_name ?? ''} required minLength={2} maxLength={160} className="admin-input" />
                </Field>
                <Field label="Title / role label" htmlFor="title" hint="Optional, e.g. Mrs, Mr, Dr.">
                  <input inputMode="text" id="title" name="title" defaultValue={profile.title ?? ''} maxLength={80} className="admin-input" />
                </Field>
                <Field label="Email address" htmlFor="email" hint="Contact the school office to change your sign-in email.">
                  <input inputMode="text" id="email" value={profile.email ?? ''} disabled className="admin-input bg-slate-50 text-slate-500" />
                </Field>
                <Field label="Phone number" htmlFor="phone">
                  <input inputMode="tel" id="phone" name="phone" type="tel" defaultValue={profile.phone ?? ''} maxLength={40} className="admin-input" placeholder="e.g. 0803 000 0000" />
                </Field>
                <Field label="Photo link (optional)" htmlFor="avatar_url" className="sm:col-span-2" hint="Leave blank and save to remove your photo. A link must start with https://, http:// or /.">
                  <input inputMode="text" id="avatar_url" name="avatar_url" defaultValue={profile.avatar_url ?? ''} className="admin-input" placeholder="https://..." />
                </Field>
              </div>
            </ActionForm>
          </Panel>

          <Panel
            title="Change password"
            description="Use at least 8 characters. You will stay signed in on this device."
            collapsible
            defaultOpen={false}
            icon={<KeyRound className="h-4 w-4" />}
          >
            <PasswordForm />
          </Panel>

          <Panel title="Portal security" collapsible defaultOpen={false} icon={<ShieldCheck className="h-4 w-4" />}>
            <ul className="space-y-3 text-xs leading-6 text-slate-600">
              <li className="flex gap-2"><ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-brand-blue" /> Access to portal pages and records is checked on the server and in the database for every role.</li>
              <li className="flex gap-2"><UserRound className="mt-0.5 h-4 w-4 shrink-0 text-brand-blue" /> Never share your password. Use the Team &amp; accounts page to create or disable accounts for others.</li>
              <li className="flex gap-2"><BadgeCheck className="mt-0.5 h-4 w-4 shrink-0 text-brand-blue" /> Role changes and account removal are handled by school administrators.</li>
            </ul>
          </Panel>
        </div>

        <div className="space-y-5">
          <section className="relative overflow-hidden rounded-xl sm:rounded-2xl bg-gradient-to-br from-brand-blueDark via-brand-blue to-brand-blueMid p-3 sm:p-5 text-white shadow-card">
            <div className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full bg-brand-gold/25 blur-2xl" />
            <div className="relative flex items-center gap-4">
              {profile.avatar_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={profile.avatar_url} alt={displayName} className="h-16 w-16 shrink-0 rounded-xl sm:rounded-2xl object-cover ring-2 ring-brand-gold/80" />
              ) : (
                <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl sm:rounded-2xl bg-gradient-to-br from-brand-gold to-brand-orange font-heading text-2xl font-extrabold text-brand-blueDark">
                  {displayName.slice(0, 1).toUpperCase()}
                </span>
              )}
              <div className="min-w-0">
                <p className="truncate font-heading text-lg font-bold">{displayName}</p>
                <p className="truncate text-xs text-blue-100">{profile.email}</p>
                <span className="mt-2 inline-flex rounded-full bg-white/15 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-brand-gold">
                  {PORTAL_ROLE_LABELS[role] ?? role}
                </span>
              </div>
            </div>
            <dl className="relative mt-5 grid grid-cols-2 gap-3 text-xs">
              <div className="rounded-xl bg-white/10 px-3.5 py-2.5">
                <dt className="text-[10px] font-bold uppercase tracking-wide text-blue-200">Role</dt>
                <dd className="mt-0.5 font-semibold text-white">{PORTAL_ROLE_LABELS[role] ?? role}</dd>
              </div>
              <div className="rounded-xl bg-white/10 px-3.5 py-2.5">
                <dt className="text-[10px] font-bold uppercase tracking-wide text-blue-200">Account status</dt>
                <dd className="mt-0.5 font-semibold text-white">{profile.active === false ? 'Inactive' : 'Active'}</dd>
              </div>
            </dl>
          </section>

          {isFamilyRole(role) ? (
            <Panel title="Linked students" description="Only students linked to your account." collapsible defaultOpen>
              {linked.length === 0 ? (
                <p className="text-sm text-slate-500">No students are linked to your account yet. Please contact the school office.</p>
              ) : (
                <ul className="space-y-2.5">
                  {linked.map((student) => (
                    <li key={student.id} className="flex items-center gap-3 rounded-xl border border-slate-200 p-3 transition hover:border-brand-blue/30 hover:bg-brand-blueSoft/30">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-goldSoft text-brand-blue"><GraduationCap className="h-4 w-4" /></span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-slate-800">{fullName(student)}</p>
                        <p className="truncate text-xs text-slate-500">{student.class_name} | {student.admission_no}</p>
                      </div>
                      <Badge tone="green" >Active</Badge>
                    </li>
                  ))}
                </ul>
              )}
            </Panel>
          ) : null}

          <div className="rounded-xl sm:rounded-2xl border border-slate-200 bg-white p-3 sm:p-4 text-xs leading-6 text-slate-500 shadow-sm">
            <KeyRound className="mb-1 h-4 w-4 text-brand-gold" />
            If you have forgotten your password, ask a school administrator to help you regain access.
          </div>
        </div>
      </div>
    </div>
  );
}
