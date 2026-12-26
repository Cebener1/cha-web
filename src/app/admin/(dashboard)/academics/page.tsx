import { GraduationCap, Plus } from 'lucide-react';
import { AdminPageHeader, Field } from '@/components/admin/AdminPageHeader';
import { ActionForm } from '@/components/admin/ActionForm';
import { ImageUpload } from '@/components/admin/ImageUpload';
import { requireStaff } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import { getProgrammes } from '@/lib/content';
import { deleteProgrammeAction, saveProgrammeAction } from '@/actions/programmes';
import type { AcademicProgramme } from '@/lib/types';

export const dynamic = 'force-dynamic';

function ProgrammeFields({ programme }: { programme?: AcademicProgramme }) {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      {programme ? <input type="hidden" name="id" value={programme.id} /> : null}
      <Field label="Programme Title *" htmlFor={`title-${programme?.id ?? 'new'}`}>
        <input
          inputMode="text"
          id={`title-${programme?.id ?? 'new'}`}
          name="title"
          required
          defaultValue={programme?.title ?? ''}
          className="admin-input"
          placeholder="e.g. Nursery Education"
        />
      </Field>
      <Field label="Age or Class Range" htmlFor={`age-${programme?.id ?? 'new'}`} hint="Only add when confirmed by the school.">
        <input
          inputMode="text"
          id={`age-${programme?.id ?? 'new'}`}
          name="age_range"
          defaultValue={programme?.age_range ?? ''}
          className="admin-input"
          placeholder="e.g. Ages 3–5"
        />
      </Field>
      <Field label="Description" htmlFor={`desc-${programme?.id ?? 'new'}`} className="md:col-span-2">
        <textarea
          id={`desc-${programme?.id ?? 'new'}`}
          name="description"
          rows={3}
          defaultValue={programme?.description ?? ''}
          className="admin-input"
        />
      </Field>
      <Field
        label="Learning Objectives"
        htmlFor={`obj-${programme?.id ?? 'new'}`}
        className="md:col-span-2"
        hint="Enter one learning objective per line."
      >
        <textarea
          id={`obj-${programme?.id ?? 'new'}`}
          name="objectives"
          rows={4}
          defaultValue={(programme?.objectives ?? []).join('\n')}
          className="admin-input"
        />
      </Field>
      <div className="md:col-span-2">
        <ImageUpload
          name="image_url"
          label="Programme Photograph"
          defaultValue={programme?.image_url}
          previewClassName="h-40 w-full rounded-xl object-cover"
        />
      </div>
      <Field label="Sort Order" htmlFor={`sort-${programme?.id ?? 'new'}`}>
        <input
          inputMode="numeric"
          id={`sort-${programme?.id ?? 'new'}`}
          name="sort_order"
          type="number"
          defaultValue={programme?.sort_order ?? 0}
          className="admin-input max-w-[140px]"
        />
      </Field>
      <div className="flex items-end pb-1">
        <label className="inline-flex cursor-pointer items-center gap-2.5 text-sm font-semibold text-slate-700">
          <input
            type="checkbox"
            name="published"
            value="1"
            defaultChecked={programme?.published ?? true}
            className="h-4 w-4 rounded border-slate-300 accent-brand-blue"
          />
          Published on website
        </label>
      </div>
    </div>
  );
}

export default async function AdminAcademicsPage() {
  await requireStaff();
  const supabase = await createClient();
  const programmes = await getProgrammes(supabase);

  return (
    <div>
      <AdminPageHeader
        title="Academic Programmes"
        description="Add only programmes, class levels and objectives confirmed by school management. Published programmes appear on the homepage and Academics page."
      />

      <details className="admin-card mb-6 !p-0" open={programmes.length === 0}>
        <summary className="flex cursor-pointer list-none items-center gap-2 px-5 py-4 font-heading text-base font-bold text-slate-900">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-blue text-white">
            <Plus className="h-4 w-4" />
          </span>
          Add a new programme
        </summary>
        <div className="border-t border-slate-100 p-5">
          <ActionForm action={saveProgrammeAction} submitLabel="Add Programme" resetOnSuccess>
            <ProgrammeFields />
          </ActionForm>
        </div>
      </details>

      <div className="space-y-4">
        {programmes.length === 0 ? (
          <div className="admin-card text-center">
            <GraduationCap className="mx-auto h-10 w-10 text-slate-300" />
            <p className="mt-3 text-sm text-slate-500">
              No academic programmes yet. The public site shows a friendly “programmes coming soon” message until you add one.
            </p>
          </div>
        ) : (
          programmes.map((programme) => (
            <details key={programme.id} className="admin-card !p-0">
              <summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-3 px-5 py-4">
                <div>
                  <p className="font-heading text-base font-bold text-slate-900">{programme.title}</p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {programme.age_range || 'No age range set'} • Sort {programme.sort_order}
                  </p>
                </div>
                <span
                  className={`rounded-full px-3 py-1 text-xs font-semibold ${
                    programme.published ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  {programme.published ? 'Published' : 'Hidden'}
                </span>
              </summary>
              <div className="border-t border-slate-100 p-5">
                <ActionForm action={saveProgrammeAction} submitLabel="Save Programme">
                  <ProgrammeFields programme={programme} />
                </ActionForm>
                <div className="mt-4 border-t border-slate-100 pt-4">
                  <ActionForm
                    action={deleteProgrammeAction}
                    submitLabel="Delete Programme"
                    confirmText={`Delete “${programme.title}”? This cannot be undone.`}
                    submitClassName="inline-flex items-center gap-2 rounded-xl border border-red-200 bg-white px-3.5 py-2 text-xs font-semibold text-red-600 transition hover:bg-red-50"
                  >
                    <input type="hidden" name="id" value={programme.id} />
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
