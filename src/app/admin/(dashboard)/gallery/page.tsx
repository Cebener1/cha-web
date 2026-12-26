import { Image as ImageIcon, Images, Plus } from 'lucide-react';
import { AdminPageHeader, Field } from '@/components/admin/AdminPageHeader';
import { ActionForm } from '@/components/admin/ActionForm';
import { ImageUpload } from '@/components/admin/ImageUpload';
import { requireStaff } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import { getGalleryCategories, getGalleryImages } from '@/lib/content';
import {
  deleteCategoryAction,
  deleteGalleryImageAction,
  saveCategoryAction,
  saveGalleryImageAction,
} from '@/actions/gallery';
import type { GalleryCategory, GalleryImage } from '@/lib/types';

export const dynamic = 'force-dynamic';

function ImageFields({
  image,
  categories,
}: {
  image?: GalleryImage;
  categories: GalleryCategory[];
}) {
  const key = image?.id ?? 'new';
  return (
    <div className="grid gap-4 md:grid-cols-2">
      {image ? <input type="hidden" name="id" value={image.id} /> : null}
      <div className="md:col-span-2">
        <ImageUpload
          name="image_url"
          label="Image *"
          defaultValue={image?.image_url}
          previewClassName="h-52 w-full rounded-xl object-cover"
          helpText="Upload an official school photograph (JPG, PNG, WebP or GIF up to 8 MB). Illustrative SVG placeholders are flagged below."
        />
      </div>
      <Field label="Title" htmlFor={`title-${key}`}>
        <input inputMode="text" id={`title-${key}`} name="title" defaultValue={image?.title ?? ''} className="admin-input" />
      </Field>
      <Field label="Category" htmlFor={`cat-${key}`}>
        <select id={`cat-${key}`} name="category_id" defaultValue={image?.category_id ?? ''} className="admin-input">
          <option value="">Uncategorised</option>
          {categories.map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Caption" htmlFor={`caption-${key}`} className="md:col-span-2">
        <textarea id={`caption-${key}`} name="caption" rows={2} defaultValue={image?.caption ?? ''} className="admin-input" />
      </Field>
      <Field label="Alt Text (for accessibility & SEO)" htmlFor={`alt-${key}`} className="md:col-span-2">
        <input
          inputMode="text"
          id={`alt-${key}`}
          name="alt_text"
          defaultValue={image?.alt_text ?? ''}
          className="admin-input"
          placeholder="Describe what is shown in the photo"
        />
      </Field>
      <Field label="Sort Order" htmlFor={`sort-${key}`}>
        <input inputMode="numeric" id={`sort-${key}`} name="sort_order" type="number" defaultValue={image?.sort_order ?? 0} className="admin-input max-w-[140px]" />
      </Field>
      <div className="flex flex-col justify-end gap-2 pb-1">
        <label className="inline-flex cursor-pointer items-center gap-2.5 text-sm font-semibold text-slate-700">
          <input
            type="checkbox"
            name="published"
            value="1"
            defaultChecked={image?.published ?? true}
            className="h-4 w-4 rounded border-slate-300 accent-brand-blue"
          />
          Published on website
        </label>
        <label className="inline-flex cursor-pointer items-center gap-2.5 text-sm font-semibold text-slate-700">
          <input
            type="checkbox"
            name="is_placeholder"
            value="1"
            defaultChecked={image?.is_placeholder ?? false}
            className="h-4 w-4 rounded border-slate-300 accent-brand-orange"
          />
          This is an illustrative placeholder (not an actual school photo)
        </label>
      </div>
    </div>
  );
}

export default async function AdminGalleryPage() {
  await requireStaff();
  const supabase = await createClient();
  const [categories, images] = await Promise.all([
    getGalleryCategories(supabase),
    getGalleryImages(supabase),
  ]);
  const categoryName = new Map(categories.map((c) => [c.id, c.name]));
  const placeholders = images.filter((image) => image.is_placeholder).length;

  return (
    <div>
      <AdminPageHeader
        title="Gallery"
        description="Manage gallery photographs and categories. Replace the illustrative placeholders with genuine school photographs — and untick “placeholder” on each image once replaced."
      />

      {placeholders > 0 ? (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-brand-gold/50 bg-brand-goldSoft/70 px-5 py-4 text-sm text-brand-ink">
          <p>
            <strong>{placeholders}</strong> illustrative placeholder{placeholders === 1 ? '' : 's'} still in the gallery.
            These are clearly labelled on the public site until replaced.
          </p>
        </div>
      ) : null}

      <div className="mb-8 grid gap-5 lg:grid-cols-[1.15fr_0.85fr]">
        <details className="admin-card !p-0" open={images.length === 0}>
          <summary className="flex cursor-pointer list-none items-center gap-2 px-5 py-4 font-heading text-base font-bold text-slate-900">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-blue text-white">
              <Plus className="h-4 w-4" />
            </span>
            Add a gallery image
          </summary>
          <div className="border-t border-slate-100 p-5">
            <ActionForm action={saveGalleryImageAction} submitLabel="Add Image" resetOnSuccess>
              <ImageFields categories={categories} />
            </ActionForm>
          </div>
        </details>

        <details className="admin-card !p-0">
          <summary className="flex cursor-pointer list-none items-center gap-2 px-5 py-4 font-heading text-base font-bold text-slate-900">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-gold text-brand-blueDark">
              <Plus className="h-4 w-4" />
            </span>
            Gallery categories
          </summary>
          <div className="space-y-4 border-t border-slate-100 p-5">
            {categories.length === 0 ? (
              <p className="text-sm text-slate-500">No categories yet. Add categories such as Campus, Students, Events and Sports.</p>
            ) : (
              <div className="space-y-3">
                {categories.map((category) => (
                  <div key={category.id} className="rounded-xl border border-slate-200 p-3">
                    <ActionForm action={saveCategoryAction} submitLabel="Save" compact>
                      <input type="hidden" name="id" value={category.id} />
                      <div className="grid gap-2 sm:grid-cols-[1fr_auto]">
                        <input inputMode="text" name="name" defaultValue={category.name} aria-label="Category name" className="admin-input" />
                        <input
                          inputMode="numeric"
                          name="sort_order"
                          type="number"
                          defaultValue={category.sort_order}
                          aria-label="Category sort order"
                          className="admin-input w-24"
                        />
                      </div>
                      <input type="hidden" name="slug" value={category.slug} />
                    </ActionForm>
                    <div className="mt-2">
                      <ActionForm
                        action={deleteCategoryAction}
                        submitLabel="Delete category"
                        compact
                        confirmText={`Delete the category “${category.name}”? Images in it will become uncategorised.`}
                        submitClassName="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-red-600 transition hover:bg-red-50"
                      >
                        <input type="hidden" name="id" value={category.id} />
                      </ActionForm>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="rounded-xl border border-brand-line bg-brand-blueSoft/50 p-4">
              <p className="mb-2 text-xs font-bold uppercase tracking-wide text-brand-blue">Add a category</p>
              <ActionForm action={saveCategoryAction} submitLabel="Add Category" resetOnSuccess>
                <div className="grid gap-2 sm:grid-cols-2">
                  <input inputMode="text" name="name" required placeholder="Category name (e.g. Sports)" aria-label="New category name" className="admin-input" />
                  <input inputMode="numeric" name="sort_order" type="number" defaultValue={0} aria-label="New category sort order" className="admin-input" />
                </div>
              </ActionForm>
            </div>
          </div>
        </details>
      </div>

      <h2 className="mb-3 font-heading text-lg font-bold text-slate-900">
        Gallery images <span className="text-sm font-normal text-slate-500">({images.length})</span>
      </h2>

      <div className="space-y-4">
        {images.length === 0 ? (
          <div className="admin-card text-center">
            <Images className="mx-auto h-10 w-10 text-slate-300" />
            <p className="mt-3 text-sm text-slate-500">No gallery images yet. Add your first image above.</p>
          </div>
        ) : (
          images.map((image) => (
            <details key={image.id} className="admin-card !p-0">
              <summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-3 px-5 py-4">
                <div className="flex min-w-0 items-center gap-3">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={image.image_url}
                    alt={image.alt_text || image.title || 'Gallery image'}
                    className="h-14 w-20 shrink-0 rounded-lg bg-slate-100 object-cover"
                  />
                  <div className="min-w-0">
                    <p className="truncate font-heading text-sm font-bold text-slate-900">
                      {image.title || 'Untitled image'}
                    </p>
                    <p className="mt-0.5 truncate text-xs text-slate-500">
                      {image.category_id ? categoryName.get(image.category_id) || 'Uncategorised' : 'Uncategorised'} • Sort{' '}
                      {image.sort_order}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {image.is_placeholder ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-brand-goldSoft px-2.5 py-1 text-[11px] font-bold text-brand-blue">
                      <ImageIcon className="h-3 w-3" /> Placeholder
                    </span>
                  ) : null}
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-semibold ${
                      image.published ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    {image.published ? 'Published' : 'Hidden'}
                  </span>
                </div>
              </summary>
              <div className="border-t border-slate-100 p-5">
                <ActionForm action={saveGalleryImageAction} submitLabel="Save Image">
                  <ImageFields image={image} categories={categories} />
                </ActionForm>
                <div className="mt-4 border-t border-slate-100 pt-4">
                  <ActionForm
                    action={deleteGalleryImageAction}
                    submitLabel="Delete Image"
                    confirmText={`Delete “${image.title || 'this image'}”? This cannot be undone.`}
                    submitClassName="inline-flex items-center gap-2 rounded-xl border border-red-200 bg-white px-3.5 py-2 text-xs font-semibold text-red-600 transition hover:bg-red-50"
                  >
                    <input type="hidden" name="id" value={image.id} />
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
