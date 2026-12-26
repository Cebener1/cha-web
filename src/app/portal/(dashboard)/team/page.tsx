import Link from 'next/link';
import { ChevronDown, ShieldCheck, Trash2, UserPlus, Users } from 'lucide-react';
import { PortalPageHeader, Panel, Field, Badge, Notice, StatCard, Collapsible, LinkTile } from '@/components/portal/ui';
import { ActionForm } from '@/components/admin/ActionForm';
import { requirePortal } from '@/lib/portal/auth';
import { getPortalClient } from '@/lib/portal/scoped-client';
import { formatDate } from '@/lib/utils';
import { cn } from '@/lib/utils';
import { createPortalUserAction, deletePortalUserAction, updatePortalUserAction } from '@/actions/portal/team';
import type { PortalProfile } from '@/lib/portal/types';
import { DIVISIONS, DIVISION_LABELS, isDivision, type Division } from '@/lib/portal/division-shared';

export const dynamic = 'force-dynamic';
const deleteButton = 'inline-flex items-center gap-2 rounded-xl border border-red-200 bg-white px-3.5 py-2 text-xs font-semibold text-red-600 transition hover:bg-red-50';

const SCHOOL_ROLES = ['school_admin', 'registrar', 'accountant', 'teacher', 'librarian', 'parent', 'student'] as const;
const ALL_ROLES = ['super_admin', ...SCHOOL_ROLES] as const;
const STAFF_ROLES = ['super_admin', 'school_admin', 'registrar', 'accountant', 'teacher', 'librarian'];
const ROLE_LABELS: Record<string, string> = {
  super_admin: 'Super Administrator',
  school_admin: 'School Administrator',
  registrar: 'Registrar',
  accountant: 'Accountant',
  teacher: 'Teacher',
  librarian: 'Librarian',
  parent: 'Parent / Guardian',
  student: 'Student',
};
const ROLE_HINTS: Record<string, string> = {
  super_admin: 'Full portal access, website CMS, team management and payment settings.',
  school_admin: 'Runs the school portal: staff, students, academics, announcements and records. Cannot change payment keys.',
  registrar: 'Admissions, student records, announcements, results overview and messages.',
  accountant: 'Fees, fee categories, payments and fee analytics.',
  teacher: 'Learning materials, assignments, quizzes, CBT, results, attendance, timetable, achievements and character.',
  librarian: 'Library catalogue and loans, reading club and announcements.',
  parent: 'Sees linked children’s fees, results, attendance, timetable, learning and achievements.',
  student: 'Sees their own timetable, learning, assessments, reading, achievements and study coach.',
};

function isStaffRole(role: string | null | undefined) {
  return Boolean(role && ['school_admin', 'registrar', 'accountant', 'teacher', 'librarian'].includes(role));
}

function DivisionField({
  id,
  value,
  options,
  disabled = false,
}: {
  id: string;
  value: Division;
  options: readonly Division[];
  disabled?: boolean;
}) {
  return (
    <Field label="School section" htmlFor={id} hint="Staff see only their assigned section. Whole School staff can switch sections in the portal menu.">
      <select id={id} name="division" defaultValue={value} disabled={disabled} className="admin-input disabled:bg-slate-100 disabled:text-slate-500">
        {options.map((division) => (
          <option key={division} value={division}>{DIVISION_LABELS[division]}</option>
        ))}
      </select>
    </Field>
  );
}

function RoleHint({ role }: { role: string }) {
  return <p className="mt-1 text-[11px] leading-5 text-slate-500">{ROLE_HINTS[role] ?? ''}</p>;
}

function PersonCard({
  person,
  selfId,
  assignable,
  divisionOptions,
  actorDiv,
}: {
  person: PortalProfile;
  selfId: string;
  assignable: readonly string[];
  divisionOptions: readonly Division[];
  actorDiv: Division;
}) {
  const isSelf = person.id === selfId;
  const initial = (person.full_name || person.email || 'U').slice(0, 1).toUpperCase();
  return (
    <article className="group rounded-xl sm:rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm transition-all duration-300 hover:border-brand-blue/30 hover:shadow-soft sm:p-3">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          {person.avatar_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={person.avatar_url} alt="" className="h-10 w-10 shrink-0 rounded-xl object-cover ring-2 ring-slate-100" />
          ) : (
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-brand-blue to-brand-blueMid font-heading text-sm font-bold text-white">
              {initial}
            </span>
          )}
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <h3 className="truncate font-heading text-sm font-bold text-slate-900">{person.full_name || person.email || 'Portal user'}</h3>
              {isSelf ? <Badge tone="blue">You</Badge> : null}
              <Badge tone={person.active === false ? 'red' : 'green'}>{person.active === false ? 'Suspended' : 'Active'}</Badge>
              <Badge tone="slate">{ROLE_LABELS[person.role] ?? person.role}</Badge>
              {isStaffRole(person.role) ? (
                <Badge tone={person.division === 'all' ? 'blue' : 'purple'}>
                  {DIVISION_LABELS[isDivision(person.division) ? person.division : 'all']}
                </Badge>
              ) : null}
            </div>
            <p className="mt-0.5 truncate text-xs text-slate-500">{person.email}</p>
            <p className="mt-0.5 text-[11px] text-slate-400">{person.phone ? `${person.phone} · ` : ''}Added {formatDate(person.created_at)}</p>
          </div>
        </div>
      </div>

      <details className="group/edit mt-3 border-t border-slate-100 pt-2.5">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-2 text-xs font-semibold text-brand-blue [&::-webkit-details-marker]:hidden">
          <span>Edit account, role or access</span>
          <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-brand-blueSoft text-brand-blue transition group-open/edit:rotate-180">
            <ChevronDown className="h-3.5 w-3.5" />
          </span>
        </summary>
        <div className="mt-3 rounded-xl bg-slate-50/70 p-3.5">
          <ActionForm action={updatePortalUserAction} submitLabel="Save account" compact>
            <input type="hidden" name="id" value={person.id} />
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <Field label="Full name" htmlFor={`team-name-${person.id}`}>
                <input inputMode="text" id={`team-name-${person.id}`} name="full_name" defaultValue={person.full_name ?? ''} className="admin-input" />
              </Field>
              <Field label="Phone" htmlFor={`team-phone-${person.id}`}>
                <input inputMode="tel" id={`team-phone-${person.id}`} name="phone" type="tel" defaultValue={person.phone ?? ''} className="admin-input" />
              </Field>
              <Field label="Title" htmlFor={`team-title-${person.id}`}>
                <input inputMode="text" id={`team-title-${person.id}`} name="title" defaultValue={person.title ?? ''} className="admin-input" />
              </Field>
              <Field label="Role" htmlFor={`team-role-${person.id}`}>
                <select id={`team-role-${person.id}`} name="role" defaultValue={person.role} disabled={isSelf} className="admin-input disabled:bg-slate-100 disabled:text-slate-500">
                  {assignable.map((role) => <option key={role} value={role}>{ROLE_LABELS[role]}</option>)}
                </select>
                {isSelf ? <input type="hidden" name="role" value={person.role} /> : null}
              </Field>
              <DivisionField
                id={`team-division-${person.id}`}
                value={isDivision(person.division) ? person.division : 'all'}
                options={isStaffRole(person.role) ? divisionOptions : ['all']}
                disabled={isSelf || !isStaffRole(person.role) || actorDiv !== 'all'}
              />
              {isSelf || actorDiv !== 'all' || !isStaffRole(person.role) ? (
                <input type="hidden" name="division" value={isDivision(person.division) ? person.division : 'all'} />
              ) : null}
            </div>
            <label className="mt-3 flex items-center gap-2 text-xs font-medium text-slate-700">
              <input type="checkbox" name="active" defaultChecked={person.active !== false} disabled={isSelf} className="h-4 w-4 accent-brand-blue" /> Account active (can sign in)
            </label>
            {isSelf ? <input type="hidden" name="active" value={person.active === false ? '' : 'on'} /> : null}
          </ActionForm>
          {isSelf ? (
            <p className="mt-1.5 text-xs text-slate-500">You cannot change your own role or suspend your own account.</p>
          ) : (
            <div className="mt-3 border-t border-slate-200/70 pt-3">
              <ActionForm action={deletePortalUserAction} submitLabel="Delete account" compact confirmText={`Delete the portal account for ${person.email ?? 'this user'}? Their student/guardian links and sign-in access will be removed.`} submitClassName={deleteButton}>
                <input type="hidden" name="id" value={person.id} />
                <Trash2 className="h-3.5 w-3.5" />
              </ActionForm>
            </div>
          )}
        </div>
      </details>
    </article>
  );
}

const GROUPS = [
  { key: 'staff', label: 'Staff accounts', description: 'School administrators, registrars, accountants, teachers and librarians.', roles: STAFF_ROLES },
  { key: 'parents', label: 'Parent accounts', description: 'Parents and guardians linked to students from the Students page.', roles: ['parent'] },
  { key: 'students', label: 'Student accounts', description: 'Student logins linked to a student record from the Students page.', roles: ['student'] },
] as const;

export default async function TeamPage({ searchParams }: { searchParams: Promise<{ created?: string; group?: string }> }) {
  const session = await requirePortal('team');
  const params = await searchParams;
  const actorIsSuper = session.profile.role === 'super_admin';
  const actorDiv: Division = isDivision(session.profile.division) ? session.profile.division : 'all';
  const divisionOptions: readonly Division[] = actorDiv === 'all' ? DIVISIONS : [actorDiv];
  const assignable = (actorIsSuper ? ALL_ROLES : SCHOOL_ROLES) as readonly string[];
  const supabase = await getPortalClient();
  const { data } = await supabase
    .from('profiles')
    .select('*')
    .in('role', [...assignable])
    .order('role', { ascending: true })
    .order('full_name', { ascending: true });
  const profiles = ((data ?? []) as PortalProfile[]).sort((a, b) => {
    if (a.role === 'super_admin' && b.role !== 'super_admin') return -1;
    if (b.role === 'super_admin' && a.role !== 'super_admin') return 1;
    return (a.full_name || a.email || '').localeCompare(b.full_name || b.email || '');
  });
  const grouped = GROUPS.map((group) => ({
    ...group,
    people: profiles.filter((p) => (group.roles as readonly string[]).includes(p.role)),
  }));
  const activeGroup = params.group && GROUPS.some((g) => g.key === params.group) ? params.group : '';

  return (
    <div>
      <PortalPageHeader
        title="Team & accounts"
        description={actorIsSuper ? 'Create and manage every school portal account. Website CMS accounts are managed separately under Website CMS → Users & roles.' : 'Create and manage school portal accounts for staff, parents and students. Only a Super Administrator can manage Super Administrator accounts.'}
      />

      {params.created ? <div className="mb-5"><Notice tone="green">Account created. Share the temporary password securely and ask the user to change it from My profile.</Notice></div> : null}

      <div className="mb-5 grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-4">
        <StatCard label="Staff accounts" value={grouped[0].people.length} hint="Admin, registrar, accountant, teachers, librarian" icon={<ShieldCheck className="h-4 w-4" />} />
        <StatCard label="Parent accounts" value={grouped[1].people.length} hint="Link to students from the Students page" tone="gold" icon={<Users className="h-4 w-4" />} />
        <StatCard label="Student accounts" value={grouped[2].people.length} hint="Link via the student record" tone="green" icon={<Users className="h-4 w-4" />} />
      </div>

      <div className="mb-5">
        <Notice tone="blue">Accounts are created with a temporary password you choose and are active immediately. Use the Active switch on each account to suspend sign-in without deleting the person’s records.</Notice>
      </div>

      <details className="group/new mb-6 rounded-xl sm:rounded-2xl border border-slate-200 bg-white shadow-sm">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3.5 sm:px-5 [&::-webkit-details-marker]:hidden">
          <span className="flex items-center gap-2.5 font-heading text-sm font-bold text-slate-900">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-brand-blue text-white"><UserPlus className="h-4 w-4" /></span>
            Create a portal account
            {params.created ? <Badge tone="green">New account added</Badge> : null}
          </span>
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-slate-100 text-slate-500 transition group-open/new:rotate-180 group-open/new:bg-brand-blueSoft group-open/new:text-brand-blue"><ChevronDown className="h-4 w-4" /></span>
        </summary>
        <div className="border-t border-slate-100 p-3 sm:p-5">
          <ActionForm action={createPortalUserAction} submitLabel="Create account" resetOnSuccess>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              <Field label="Email address *" htmlFor="team-email">
                <input inputMode="email" id="team-email" name="email" type="email" required className="admin-input" placeholder="name@example.com" />
              </Field>
              <Field label="Full name" htmlFor="team-name">
                <input inputMode="text" id="team-name" name="full_name" maxLength={160} className="admin-input" placeholder="e.g. Ada Obi" />
              </Field>
              <Field label="Role *" htmlFor="team-role">
                <select id="team-role" name="role" required defaultValue="teacher" className="admin-input">
                  {assignable.map((role) => <option key={role} value={role}>{ROLE_LABELS[role]}</option>)}
                </select>
              </Field>
              <DivisionField id="team-division" value={actorDiv === 'all' ? 'all' : actorDiv} options={divisionOptions} />
              <Field label="Phone number" htmlFor="team-phone">
                <input inputMode="tel" id="team-phone" name="phone" type="tel" maxLength={40} className="admin-input" />
              </Field>
              <Field label="Title" htmlFor="team-title">
                <input inputMode="text" id="team-title" name="title" maxLength={80} className="admin-input" placeholder="e.g. Mr, Mrs, Miss" />
              </Field>
              <Field label="Temporary password *" htmlFor="team-password" hint="At least 8 characters. Share it securely.">
                <input inputMode="text" id="team-password" name="password" type="text" required minLength={8} className="admin-input font-mono" placeholder="Minimum 8 characters" />
              </Field>
            </div>
            <details className="mt-4 rounded-xl bg-slate-50 p-3 sm:p-4">
              <summary className="cursor-pointer text-xs font-semibold text-slate-700">What can each role do?</summary>
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                {assignable.map((role) => (
                  <div key={role} className="text-xs">
                    <span className="font-semibold text-slate-800">{ROLE_LABELS[role]}</span>
                    <RoleHint role={role} />
                  </div>
                ))}
              </div>
            </details>
          </ActionForm>
        </div>
      </details>

      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-heading text-lg font-bold text-slate-900">Portal accounts <span className="text-sm font-normal text-slate-500">({profiles.length})</span></h2>
        <div className="flex flex-wrap gap-2">
          <Link href="/portal/team" className={cn('rounded-full px-3 py-1.5 text-[11px] font-semibold transition', !activeGroup ? 'bg-brand-blue text-white' : 'border border-slate-200 bg-white text-slate-600 hover:border-brand-blue hover:text-brand-blue')}>All ({profiles.length})</Link>
          {grouped.map((group) => (
            <Link key={group.key} href={`/portal/team?group=${group.key}`} className={cn('rounded-full px-3 py-1.5 text-[11px] font-semibold transition', activeGroup === group.key ? 'bg-brand-blue text-white' : 'border border-slate-200 bg-white text-slate-600 hover:border-brand-blue hover:text-brand-blue')}>
              {group.label} ({group.people.length})
            </Link>
          ))}
        </div>
      </div>

      <div className="space-y-4">
        {grouped
          .filter((group) => !activeGroup || group.key === activeGroup)
          .map((group) => (
            <Collapsible
              key={group.key}
              title={group.label}
              description={group.description}
              count={group.people.length}
              defaultOpen={activeGroup ? true : group.key === 'staff'}
            >
              {group.people.length === 0 ? (
                <p className="rounded-xl border border-dashed border-slate-200 px-4 py-6 text-center text-xs text-slate-500">
                  No {group.key === 'staff' ? 'staff' : group.key} accounts yet. Use “Create a portal account” above to add one.
                </p>
              ) : (
                <div className="grid gap-3 xl:grid-cols-2">
                  {group.people.map((person) => (
                    <PersonCard
                      key={person.id}
                      person={person}
                      selfId={session.user.id}
                      assignable={assignable}
                      divisionOptions={divisionOptions}
                      actorDiv={actorDiv}
                    />
                  ))}
                </div>
              )}
            </Collapsible>
          ))}
      </div>

      {actorIsSuper ? (
        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          <LinkTile href="/admin/users" label="Website CMS accounts" hint="Create website-only editors and administrators" icon={<ShieldCheck className="h-4 w-4" />} />
          <LinkTile href="/portal/students" label="Link student & parent accounts" hint="Connect accounts to student records" tone="gold" icon={<Users className="h-4 w-4" />} />
        </div>
      ) : null}
    </div>
  );
}
