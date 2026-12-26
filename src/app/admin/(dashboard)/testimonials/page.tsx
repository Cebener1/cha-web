import { Plus, Quote } from 'lucide-react';
import { AdminPageHeader, Field } from '@/components/admin/AdminPageHeader';
import { ActionForm } from '@/components/admin/ActionForm';
import { ImageUpload } from '@/components/admin/ImageUpload';
import { requireStaff } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import { getTestimonials } from '@/lib/content';
import { deleteTestimonialAction, saveTestimonialAction } from '@/actions/people';
import type { Testimonial } from '@/lib/types';

export const dynamic = 'force-dynamic';

function TestimonialFields({ testimonial }: { testimonial?: Testimonial }) {
  const key = testimonial?.id ?? 'new';
  return (
    <div className="grid gap-4 md:grid-cols-2">
      {testimonial ? <input type="hidden" name="id" value={testimonial.id} /> : null}
      <Field label="Parent / Guardian Name *" htmlFor={`name-${key}`}>
        <input inputMode="text" id={`name-${key}`} name="name" required defaultValue={testimonial?.name ?? ''} className="admin-input" />
      </Field>
      <Field label="Role / Relationship" htmlFor={`role-${key}`} hint="e.g. Parent">
        <input inputMode="text" id={`role-${key}`} name="role" defaultValue={testimonial?.role ?? ''} className="admin-input" />
      </Field>
      <Field label="Testimonial Quote *" htmlFor={`quote-${key}`} className="md:col-span-2" hint="Publish only with the parent's permission.">
        <textarea id={`quote-${key}`} name="quote" rows={4} required defaultValue={testimonial?.quote ?? ''} className="admin-input" />
      </Field>
      <div className="md:col-span-2">
        <ImageUpload
          name="photo_url"
          label="Photo (optional)"
          defaultValue={testimonial?.photo_url}
          previewClassName="h-28 w-28 rounded-full object-cover"
        />
      </div>
      <Field label="Sort Order" htmlFor={`sort-${key}`}>
        <input inputMode="numeric" id={`sort-${key}`} name="sort_order" type="number" defaultValue={testimonial?.sort_order ?? 0} className="admin-input max-w-[140px]" />
      </Field>
      <div className="flex items-end pb-1">
        <label className="inline-flex cursor-pointer items-center gap-2.5 text-sm font-semibold text-slate-700">
          <input
            type="checkbox"
            name="published"
            value="1"
            defaultChecked={testimonial?.published ?? true}
            className="h-4 w-4 rounded border-slate-300 accent-brand-blue"
          />
          Published on website
        </label>
      </div>
    </div>
  );
}

export default async function AdminTestimonialsPage() {
  await requireStaff();
  const supabase = await createClient();
  const testimonials = await getTestimonials(supabase);

  return (
    <div>
      <AdminPageHeader
        title="Parent Testimonials"
        description="Manage testimonials shown on the homepage. Only publish quotes shared with the school's permission."
      />

      <details className="admin-card mb-6 !p-0" open={testimonials.length === 0}>
        <summary className="flex cursor-pointer list-none items-center gap-2 px-5 py-4 font-heading text-base font-bold text-slate-900">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-blue text-white">
            <Plus className="h-4 w-4" />
          </span>
          Add a testimonial
        </summary>
        <div className="border-t border-slate-100 p-5">
          <ActionForm action={saveTestimonialAction} submitLabel="Add Testimonial" resetOnSuccess>
            <TestimonialFields />
          </ActionForm>
        </div>
      </details>

      <div className="space-y-4">
        {testimonials.length === 0 ? (
          <div className="admin-card text-center">
            <Quote className="mx-auto h-10 w-10 text-slate-300" />
            <p className="mt-3 text-sm text-slate-500">No testimonials yet. The homepage shows a friendly placeholder until one is published.</p>
          </div>
        ) : (
          testimonials.map((testimonial) => (
            <details key={testimonial.id} className="admin-card !p-0">
              <summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-3 px-5 py-4">
                <div className="min-w-0">
                  <p className="font-heading text-base font-bold text-slate-900">{testimonial.name}</p>
                  <p className="mt-0.5 line-clamp-1 text-xs text-slate-500">{testimonial.quote}</p>
                </div>
                <span
                  className={`rounded-full px-3 py-1 text-xs font-semibold ${
                    testimonial.published ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  {testimonial.published ? 'Published' : 'Hidden'}
                </span>
              </summary>
              <div className="border-t border-slate-100 p-5">
                <ActionForm action={saveTestimonialAction} submitLabel="Save Testimonial">
                  <TestimonialFields testimonial={testimonial} />
                </ActionForm>
                <div className="mt-4 border-t border-slate-100 pt-4">
                  <ActionForm
                    action={deleteTestimonialAction}
                    submitLabel="Delete Testimonial"
                    confirmText={`Delete the testimonial from ${testimonial.name}?`}
                    submitClassName="inline-flex items-center gap-2 rounded-xl border border-red-200 bg-white px-3.5 py-2 text-xs font-semibold text-red-600 transition hover:bg-red-50"
                  >
                    <input type="hidden" name="id" value={testimonial.id} />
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
