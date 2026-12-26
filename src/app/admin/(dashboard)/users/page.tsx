import { ChevronDown, Shield, ShieldAlert, Trash2, UserPlus, Users } from 'lucide-react';
import { AdminPageHeader, Field } from '@/components/admin/AdminPageHeader';
import { ActionForm } from '@/components/admin/ActionForm';
import { requireSuperAdmin } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import { createUserAction, deleteUserAction, updateUserAction } from '@/actions/users';
import { ROLE_LABELS } from '@/lib/defaults';
import { formatDate } from '@/lib/utils';
import type { Profile } from '@/lib/types';

export const dynamic = 'force-dynamic';

const ROLES = [
  {
    value: 'super_admin',
    label: 'Super Administrator',
    description: 'Full access — content, enquiries, settings, user management, the school portal and the Software Owner console.',
  },
  {
    value: 'website_admin',
    label: 'Website Administrator',
    description: 'Manages all website content, enquiries, messages and site settings. Cannot manage users.',
  },
  {
    value: 'content_editor',
    label: 'Content Editor',
    description: 'Manages website content, gallery, news, testimonials, leadership and activities. No settings, enquiries or users.',
  },
];

export default async function AdminUsersPage() {
  const session = await requireSuperAdmin();
  const supabase = await createClient();
  const { data } = await supabase
    .from('profiles')
    .select('*')
    .in('role', ['super_admin', 'website_admin', 'content_editor'])
    .order('created_at', { ascending: true });
  const profiles = (data ?? []) as Profile[];

  return (
    <div>
      <AdminPageHeader
        title="Users & Roles"
        description="Create website CMS accounts and control what each person can access. School portal accounts (teachers, registrars, parents, students, etc.) are managed in School Portal → Team & accounts."
      />

      <div className="mb-6 grid gap-3 lg:grid-cols-3">
        {ROLES.map((role) => (
          <div key={role.value} className="admin-card flex items-start gap-3 !p-4 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-soft">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-blueSoft text-brand-blue">
              {role.value === 'super_admin' ? <ShieldAlert className="h-4 w-4" /> : <Shield className="h-4 w-4" />}
            </span>
            <div className="min-w-0">
              <h2 className="font-heading text-sm font-bold text-slate-900">{role.label}</h2>
              <p className="mt-0.5 text-[11px] leading-5 text-slate-500">{role.description}</p>
            </div>
          </div>
        ))}
      </div>

      <details className="group/new admin-card mb-6 !p-0">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3.5 sm:px-5 [&::-webkit-details-marker]:hidden">
          <span className="flex items-center gap-2.5 font-heading text-sm font-bold text-slate-900 sm:text-base">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-brand-blue text-white">
              <UserPlus className="h-4 w-4" />
            </span>
            Create a new staff account
          </span>
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-slate-100 text-slate-500 transition group-open/new:rotate-180 group-open/new:bg-brand-blueSoft group-open/new:text-brand-blue">
            <ChevronDown className="h-4 w-4" />
          </span>
        </summary>
        <div className="border-t border-slate-100 p-4 sm:p-5">
          <ActionForm action={createUserAction} submitLabel="Create User" resetOnSuccess>
            <div className="grid gap-4 md:grid-cols-2">
              <Field label="Email Address *" htmlFor="new-email">
                <input inputMode="email" id="new-email" name="email" type="email" required className="admin-input" placeholder="staff@example.com" />
              </Field>
              <Field label="Full Name" htmlFor="new-name">
                <input inputMode="text" id="new-name" name="full_name" className="admin-input" placeholder="e.g. Ada Obi" />
              </Field>
              <Field label="Temporary Password *" htmlFor="new-password" hint="At least 8 characters. Share it securely; the user can change it later.">
                <input inputMode="text" id="new-password" name="password" type="text" required minLength={8} className="admin-input font-mono" placeholder="Minimum 8 characters" />
              </Field>
              <Field label="Role *" htmlFor="new-role">
                <select id="new-role" name="role" defaultValue="content_editor" className="admin-input">
                  {ROLES.map((role) => (
                    <option key={role.value} value={role.value}>
                      {role.label}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
          </ActionForm>
        </div>
      </details>

      <h2 className="mb-3 font-heading text-lg font-bold text-slate-900">
        Website CMS accounts <span className="text-sm font-normal text-slate-500">({profiles.length})</span>
      </h2>

      {profiles.length === 0 ? (
        <div className="admin-card text-center">
          <Users className="mx-auto h-10 w-10 text-slate-300" />
          <p className="mt-3 text-sm text-slate-500">No staff accounts found.</p>
        </div>
      ) : (
        <div className="grid gap-3 xl:grid-cols-2">
          {profiles.map((person) => {
            const isSelf = person.id === session.user.id;
            const initial = (person.full_name || person.email || 'S').slice(0, 1).toUpperCase();
            return (
              <article key={person.id} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition-all duration-300 hover:border-brand-blue/30 hover:shadow-soft">
                <div className="flex items-start gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-brand-blue to-brand-blueMid font-heading text-sm font-bold text-white">
                    {initial}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <h3 className="font-heading text-sm font-bold text-slate-900">{person.full_name || person.email || 'Staff member'}</h3>
                      {isSelf ? (
                        <span className="rounded-full bg-brand-blueSoft px-2 py-0.5 text-[10px] font-semibold text-brand-blue">You</span>
                      ) : null}
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                        {ROLE_LABELS[person.role] || person.role}
                      </span>
                    </div>
                    <p className="mt-0.5 truncate text-xs text-slate-500">{person.email}</p>
                    <p className="mt-0.5 text-[11px] text-slate-400">Added {formatDate(person.created_at)}</p>
                  </div>
                </div>

                <details className="group/edit mt-3 border-t border-slate-100 pt-2.5">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-2 text-xs font-semibold text-brand-blue [&::-webkit-details-marker]:hidden">
                    <span>Edit role or remove account</span>
                    <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-brand-blueSoft text-brand-blue transition group-open/edit:rotate-180">
                      <ChevronDown className="h-3.5 w-3.5" />
                    </span>
                  </summary>
                  <div className="mt-3 rounded-xl bg-slate-50/70 p-3.5">
                    <ActionForm action={updateUserAction} submitLabel="Save Changes" compact>
                      <input type="hidden" name="id" value={person.id} />
                      <div className="grid gap-3 sm:grid-cols-2">
                        <div>
                          <label htmlFor={`name-${person.id}`} className="admin-label">
                            Full name
                          </label>
                          <input inputMode="text" id={`name-${person.id}`} name="full_name" defaultValue={person.full_name ?? ''} className="admin-input" />
                        </div>
                        <div>
                          <label htmlFor={`role-${person.id}`} className="admin-label">
                            Role
                          </label>
                          <select id={`role-${person.id}`} name="role" defaultValue={person.role} disabled={isSelf} className="admin-input disabled:bg-slate-100 disabled:text-slate-500">
                            {ROLES.map((role) => (
                              <option key={role.value} value={role.value}>
                                {role.label}
                              </option>
                            ))}
                          </select>
                          {isSelf ? <input type="hidden" name="role" value={person.role} /> : null}
                        </div>
                      </div>
                    </ActionForm>
                    {isSelf ? (
                      <p className="mt-2 text-xs text-slate-500">You cannot change or remove your own Super Administrator role.</p>
                    ) : (
                      <div className="mt-3 border-t border-slate-200/70 pt-3">
                        <ActionForm
                          action={deleteUserAction}
                          submitLabel="Delete account"
                          compact
                          confirmText={`Delete the account for ${person.email ?? 'this user'}? They will lose access immediately.`}
                          submitClassName="inline-flex items-center gap-2 rounded-xl border border-red-200 bg-white px-3.5 py-2 text-xs font-semibold text-red-600 transition hover:bg-red-50"
                        >
                          <input type="hidden" name="id" value={person.id} />
                          <Trash2 className="h-3.5 w-3.5" />
                        </ActionForm>
                      </div>
                    )}
                  </div>
                </details>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
