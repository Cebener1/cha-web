import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Eye, EyeOff, FileText } from 'lucide-react';
import { AdminPageHeader, Field } from '@/components/admin/AdminPageHeader';
import { ActionForm } from '@/components/admin/ActionForm';
import { ImageUpload } from '@/components/admin/ImageUpload';
import { ItemsEditor } from '@/components/admin/ItemsEditor';
import { HeroSlidesEditor } from '@/components/admin/HeroSlidesEditor';
import { requireStaff } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import { getBlocks } from '@/lib/content';
import { ADMIN_PAGES, DEFAULT_HERO_SLIDES, HERO_HOLD_MS, HERO_TYPE_MS } from '@/lib/defaults';
import { updateBlockAction } from '@/actions/blocks';
import { cn } from '@/lib/utils';

export const dynamic = 'force-dynamic';

const PAGE_NOTES: Record<string, string> = {
  home: 'Edit every section of the homepage. The Hero section uses the slide editor (picture, headline, text and typing timing per slide); sections marked “items” use the card/step list below.',
  about: 'Edit the About page: story, mission, vision, values, philosophy and section headings.',
  academics: 'Edit the Academics page introduction. Individual programmes are managed under Programmes.',
  admissions: 'Edit the admissions introduction, process steps, requirements, FAQs and contact note.',
  boarding: 'Edit the boarding introduction and each boarding information section.',
  'student-life': 'Edit the Student Life introduction and the seven activity area cards.',
  gallery: 'Edit the Gallery page heading and introduction text.',
  news: 'Edit the News page heading and introduction text.',
  contact: 'Edit the Contact page heading and introduction text.',
};

const ITEM_HINTS: Record<string, string> = {
  hero: 'Hero slides are managed with the slide editor above (picture, headline, supporting text, typing speed and hold time per slide).',
  welcome: 'No items needed for this section.',
  philosophy: 'No items needed for this section.',
  why_us: 'Items appear as “Why parents choose us” cards (title + text).',
  programmes: 'Items are not used here — programmes are managed under Programmes.',
  learning_environment: 'No items needed for this section.',
  boarding: 'No items needed for this section.',
  student_life: 'No items needed for this section.',
  gallery: 'Heading and subtitle only.',
  news: 'Heading and subtitle only.',
  testimonials: 'Heading and subtitle only.',
  cta: 'Item 1 = primary button (title = label, text = link e.g. /admissions#enquiry). Item 2 = call button (title = label, text = tel:08060915447).',
  contact: 'Body is the address shown in the contact card.',
  process: 'Items appear as numbered admission process steps (title + text).',
  requirements: 'Items appear as requirement cards (title + text).',
  faqs: 'Items appear as expandable FAQs (title = question, text = answer).',
  values: 'Items appear as core value cards (title + text).',
  leadership: 'Heading and subtitle only — profiles are managed under Leadership.',
  sports: 'Body appears as the description for this activity area.',
  creative: 'Body appears as the description for this activity area.',
  arts: 'Body appears as the description for this activity area.',
  cultural: 'Body appears as the description for this activity area.',
  clubs: 'Body appears as the description for this activity area.',
  competitions: 'Body appears as the description for this activity area.',
  events: 'Body appears as the description for this activity area.',
};

export default async function AdminPageEditor({ params }: { params: Promise<{ page: string }> }) {
  const { page } = await params;
  const pageDef = ADMIN_PAGES.find((p) => p.slug === page);
  if (!pageDef) notFound();

  await requireStaff();
  const supabase = await createClient();
  const blocks = await getBlocks(page, supabase);

  return (
    <div>
      <AdminPageHeader
        title={`Edit ${pageDef.label}`}
        description={PAGE_NOTES[page] || 'Edit the content sections shown on the public website.'}
        actions={
          <Link href={`/${page === 'home' ? '' : page}`} target="_blank" className="btn-outline btn-sm">
            <Eye className="h-4 w-4" /> Preview page
          </Link>
        }
      />

      <div className="mb-6 flex flex-wrap gap-2">
        {ADMIN_PAGES.map((item) => (
          <Link
            key={item.slug}
            href={`/admin/pages/${item.slug}`}
            className={cn(
              'rounded-full px-3.5 py-1.5 text-xs font-semibold transition',
              item.slug === page
                ? 'bg-brand-blue text-white shadow-sm'
                : 'border border-slate-200 bg-white text-slate-600 hover:border-brand-blue hover:text-brand-blue',
            )}
          >
            {item.label}
          </Link>
        ))}
      </div>

      {blocks.length === 0 ? (
        <div className="admin-card text-center">
          <FileText className="mx-auto h-9 w-9 text-slate-300" />
          <p className="mt-3 text-sm text-slate-500">No content sections found for this page.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {blocks.map((block, index) => {
            const isHero = page === 'home' && block.block_key === 'hero';
            const heroInitialItems = block.items.length
              ? block.items
              : block.title || block.subtitle || block.image_url
                ? [
                    {
                      title: block.title ?? '',
                      text: block.subtitle ?? '',
                      image_url: block.image_url ?? '',
                      type_ms: HERO_TYPE_MS,
                      hold_ms: HERO_HOLD_MS,
                    },
                  ]
                : DEFAULT_HERO_SLIDES;
            return (
            <details key={block.id} className="admin-card !p-0" open={index === 0}>
              <summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-3 px-5 py-4">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[11px] text-slate-500">
                      {block.block_key}
                    </span>
                    {block.published ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                        <Eye className="h-3 w-3" /> Published
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-500">
                        <EyeOff className="h-3 w-3" /> Hidden
                      </span>
                    )}
                  </div>
                  <p className="mt-1.5 truncate font-heading text-base font-bold text-slate-900">
                    {block.title || block.block_key.replace(/_/g, ' ')}
                  </p>
                </div>
                <span className="text-xs font-semibold text-brand-blue">Edit section</span>
              </summary>

              <div className="border-t border-slate-100 p-5">
                <ActionForm action={updateBlockAction} submitLabel="Save Section">
                  <input type="hidden" name="id" value={block.id} />
                  <input type="hidden" name="page" value={block.page} />
                  <div className="grid gap-4 md:grid-cols-2">
                    {isHero ? (
                      <div className="md:col-span-2">
                        <HeroSlidesEditor defaultItems={heroInitialItems} />
                      </div>
                    ) : (
                      <>
                        <Field label="Title" htmlFor={`title-${block.id}`}>
                          <input inputMode="text" id={`title-${block.id}`} name="title" defaultValue={block.title ?? ''} className="admin-input" />
                        </Field>
                        <Field label="Subtitle" htmlFor={`subtitle-${block.id}`}>
                          <input inputMode="text" id={`subtitle-${block.id}`} name="subtitle" defaultValue={block.subtitle ?? ''} className="admin-input" />
                        </Field>
                        <Field label="Body Text" htmlFor={`body-${block.id}`} className="md:col-span-2" hint="Separate paragraphs with a blank line.">
                          <textarea id={`body-${block.id}`} name="body" rows={4} defaultValue={block.body ?? ''} className="admin-input" />
                        </Field>
                        <div className="md:col-span-2">
                          <ImageUpload
                            name="image_url"
                            label="Section Image (optional)"
                            defaultValue={block.image_url}
                            previewClassName="h-40 w-full rounded-xl object-cover"
                            helpText="Leave empty to use the default illustrative placeholder (clearly labelled on the public site)."
                          />
                        </div>
                        <div className="md:col-span-2">
                          <ItemsEditor defaultItems={block.items} />
                          <p className="mt-1 text-xs text-slate-500">{ITEM_HINTS[block.block_key] || ''}</p>
                        </div>
                      </>
                    )}
                    <Field label="Sort Order" htmlFor={`sort-${block.id}`} hint="Lower numbers appear first.">
                      <input
                        inputMode="numeric"
                        id={`sort-${block.id}`}
                        name="sort_order"
                        type="number"
                        defaultValue={block.sort_order}
                        className="admin-input max-w-[140px]"
                      />
                    </Field>
                    <div className="flex items-end pb-1">
                      <label className="inline-flex cursor-pointer items-center gap-2.5 text-sm font-semibold text-slate-700">
                        <input
                          type="checkbox"
                          name="published"
                          value="1"
                          defaultChecked={block.published}
                          className="h-4 w-4 rounded border-slate-300 accent-brand-blue"
                        />
                        Show this section on the public website
                      </label>
                    </div>
                  </div>
                </ActionForm>
              </div>
            </details>
            );
          })}
        </div>
      )}
    </div>
  );
}
