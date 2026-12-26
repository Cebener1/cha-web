import Link from 'next/link';
import { FileText, Plus, Sparkles } from 'lucide-react';
import { AdminPageHeader, Field } from '@/components/admin/AdminPageHeader';
import { ActionForm } from '@/components/admin/ActionForm';
import { ImageUpload } from '@/components/admin/ImageUpload';
import { requireStaff } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import { getActivities } from '@/lib/content';
import { deleteActivityAction, saveActivityAction } from '@/actions/people';
import type { StudentLifeActivity } from '@/lib/types';

export const dynamic = 'force-dynamic';

function ActivityFields({ activity }: { activity?: StudentLifeActivity }) {
  const key = activity?.id ?? 'new';
  return (
    <div className="grid gap-4 md:grid-cols-2">
      {activity ? <input type="hidden" name="id" value={activity.id} /> : null}
      <Field label="Activity Title *" htmlFor={`title-${key}`}>
        <input inputMode="text" id={`title-${key}`} name="title" required defaultValue={activity?.title ?? ''} className="admin-input" />
      </Field>
      <Field label="Category" htmlFor={`cat-${key}`} hint="e.g. Sports, Creative Activities, Clubs & Societies">
        <input inputMode="text" id={`cat-${key}`} name="category" defaultValue={activity?.category ?? ''} className="admin-input" />
      </Field>
      <Field label="Description" htmlFor={`desc-${key}`} className="md:col-span-2">
        <textarea id={`desc-${key}`} name="description" rows={3} defaultValue={activity?.description ?? ''} className="admin-input" />
      </Field>
      <div className="md:col-span-2">
        <ImageUpload
          name="image_url"
          label="Photograph (optional)"
          defaultValue={activity?.image_url}
          previewClassName="h-40 w-full rounded-xl object-cover"
        />
      </div>
      <Field label="Sort Order" htmlFor={`sort-${key}`}>
        <input inputMode="numeric" id={`sort-${key}`} name="sort_order" type="number" defaultValue={activity?.sort_order ?? 0} className="admin-input max-w-[140px]" />
      </Field>
      <div className="flex items-end pb-1">
        <label className="inline-flex cursor-pointer items-center gap-2.5 text-sm font-semibold text-slate-700">
          <input
            type="checkbox"
            name="published"
            value="1"
            defaultChecked={activity?.published ?? true}
            className="h-4 w-4 rounded border-slate-300 accent-brand-blue"
          />
          Published on website
        </label>
      </div>
    </div>
  );
}

export default async function AdminStudentLifePage() {
  await requireStaff();
  const supabase = await createClient();
  const activities = await getActivities(supabase);

  return (
    <div>
      <AdminPageHeader
        title="Student Life Activities"
        description="Publish only activities confirmed by the school. Activity-area descriptions (Sports, Creative Activities, etc.) are edited in the Student Life page sections."
        actions={
          <Link href="/admin/pages/student-life" className="btn-outline btn-sm">
            <FileText className="h-4 w-4" /> Edit page sections
          </Link>
        }
      />

      <details className="admin-card mb-6 !p-0" open={activities.length === 0}>
        <summary className="flex cursor-pointer list-none items-center gap-2 px-5 py-4 font-heading text-base font-bold text-slate-900">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-blue text-white">
            <Plus className="h-4 w-4" />
          </span>
          Add a confirmed activity
        </summary>
        <div className="border-t border-slate-100 p-5">
          <ActionForm action={saveActivityAction} submitLabel="Add Activity" resetOnSuccess>
            <ActivityFields />
          </ActionForm>
        </div>
      </details>

      <div className="space-y-4">
        {activities.length === 0 ? (
          <div className="admin-card text-center">
            <Sparkles className="mx-auto h-10 w-10 text-slate-300" />
            <p className="mt-3 text-sm text-slate-500">
              No confirmed activities added yet. The homepage and Student Life page will show the area descriptions you configure.
            </p>
          </div>
        ) : (
          activities.map((activity) => (
            <details key={activity.id} className="admin-card !p-0">
              <summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-3 px-5 py-4">
                <div>
                  <p className="font-heading text-base font-bold text-slate-900">{activity.title}</p>
                  <p className="mt-0.5 text-xs text-slate-500">{activity.category || 'Uncategorised'}</p>
                </div>
                <span
                  className={`rounded-full px-3 py-1 text-xs font-semibold ${
                    activity.published ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  {activity.published ? 'Published' : 'Hidden'}
                </span>
              </summary>
              <div className="border-t border-slate-100 p-5">
                <ActionForm action={saveActivityAction} submitLabel="Save Activity">
                  <ActivityFields activity={activity} />
                </ActionForm>
                <div className="mt-4 border-t border-slate-100 pt-4">
                  <ActionForm
                    action={deleteActivityAction}
                    submitLabel="Delete Activity"
                    confirmText={`Delete “${activity.title}”?`}
                    submitClassName="inline-flex items-center gap-2 rounded-xl border border-red-200 bg-white px-3.5 py-2 text-xs font-semibold text-red-600 transition hover:bg-red-50"
                  >
                    <input type="hidden" name="id" value={activity.id} />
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
