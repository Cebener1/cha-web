import { Plus, UserRound } from 'lucide-react';
import { AdminPageHeader, Field } from '@/components/admin/AdminPageHeader';
import { ActionForm } from '@/components/admin/ActionForm';
import { ImageUpload } from '@/components/admin/ImageUpload';
import { requireStaff } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import { getLeadership } from '@/lib/content';
import { deleteLeadershipAction, saveLeadershipAction } from '@/actions/people';
import type { LeadershipProfile } from '@/lib/types';

export const dynamic = 'force-dynamic';

function LeadershipFields({ person }: { person?: LeadershipProfile }) {
  const key = person?.id ?? 'new';
  return (
    <div className="grid gap-4 md:grid-cols-2">
      {person ? <input type="hidden" name="id" value={person.id} /> : null}
      <Field label="Full Name *" htmlFor={`name-${key}`}>
        <input inputMode="text" id={`name-${key}`} name="name" required defaultValue={person?.name ?? ''} className="admin-input" />
      </Field>
      <Field label="Role / Title" htmlFor={`role-${key}`} hint="Only add confirmed roles and names.">
        <input inputMode="text" id={`role-${key}`} name="role_title" defaultValue={person?.role_title ?? ''} className="admin-input" />
      </Field>
      <Field label="Short Biography" htmlFor={`bio-${key}`} className="md:col-span-2">
        <textarea id={`bio-${key}`} name="bio" rows={4} defaultValue={person?.bio ?? ''} className="admin-input" />
      </Field>
      <div className="md:col-span-2">
        <ImageUpload
          name="photo_url"
          label="Photograph"
          defaultValue={person?.photo_url}
          previewClassName="h-32 w-32 rounded-full object-cover"
        />
      </div>
      <Field label="Sort Order" htmlFor={`sort-${key}`}>
        <input inputMode="numeric" id={`sort-${key}`} name="sort_order" type="number" defaultValue={person?.sort_order ?? 0} className="admin-input max-w-[140px]" />
      </Field>
      <div className="flex items-end pb-1">
        <label className="inline-flex cursor-pointer items-center gap-2.5 text-sm font-semibold text-slate-700">
          <input
            type="checkbox"
            name="published"
            value="1"
            defaultChecked={person?.published ?? true}
            className="h-4 w-4 rounded border-slate-300 accent-brand-blue"
          />
          Published on website
        </label>
      </div>
    </div>
  );
}

export default async function AdminLeadershipPage() {
  await requireStaff();
  const supabase = await createClient();
  const people = await getLeadership(supabase);

  return (
    <div>
      <AdminPageHeader
        title="Leadership & Management"
        description="Add confirmed leadership profiles shown on the About page. Do not publish unverified names, titles or biographies."
      />

      <details className="admin-card mb-6 !p-0" open={people.length === 0}>
        <summary className="flex cursor-pointer list-none items-center gap-2 px-5 py-4 font-heading text-base font-bold text-slate-900">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-blue text-white">
            <Plus className="h-4 w-4" />
          </span>
          Add a leadership profile
        </summary>
        <div className="border-t border-slate-100 p-5">
          <ActionForm action={saveLeadershipAction} submitLabel="Add Profile" resetOnSuccess>
            <LeadershipFields />
          </ActionForm>
        </div>
      </details>

      <div className="space-y-4">
        {people.length === 0 ? (
          <div className="admin-card text-center">
            <UserRound className="mx-auto h-10 w-10 text-slate-300" />
            <p className="mt-3 text-sm text-slate-500">No leadership profiles yet. The About page shows a friendly note until profiles are added.</p>
          </div>
        ) : (
          people.map((person) => (
            <details key={person.id} className="admin-card !p-0">
              <summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-3 px-5 py-4">
                <div>
                  <p className="font-heading text-base font-bold text-slate-900">{person.name}</p>
                  <p className="mt-0.5 text-xs text-slate-500">{person.role_title || 'No role title'}</p>
                </div>
                <span
                  className={`rounded-full px-3 py-1 text-xs font-semibold ${
                    person.published ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  {person.published ? 'Published' : 'Hidden'}
                </span>
              </summary>
              <div className="border-t border-slate-100 p-5">
                <ActionForm action={saveLeadershipAction} submitLabel="Save Profile">
                  <LeadershipFields person={person} />
                </ActionForm>
                <div className="mt-4 border-t border-slate-100 pt-4">
                  <ActionForm
                    action={deleteLeadershipAction}
                    submitLabel="Delete Profile"
                    confirmText={`Delete the profile for ${person.name}?`}
                    submitClassName="inline-flex items-center gap-2 rounded-xl border border-red-200 bg-white px-3.5 py-2 text-xs font-semibold text-red-600 transition hover:bg-red-50"
                  >
                    <input type="hidden" name="id" value={person.id} />
                  </ActionForm>
                </div>
              </div>
            </details>
          ))
        )}
      </div>
    </div>
  );
}
