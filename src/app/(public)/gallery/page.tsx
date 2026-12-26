import type { Metadata } from 'next';
import { Info } from 'lucide-react';
import { PageHero } from '@/components/public/PageHero';
import { GalleryGrid } from '@/components/public/GalleryGrid';
import { getBlockMap, getGalleryCategories, getGalleryImages } from '@/lib/content';

export const metadata: Metadata = {
  title: 'Gallery',
  description:
    'Browse the Creative Hands Academy photo gallery — campus, students, classrooms, activities and events.',
};

export default async function GalleryPage() {
  const [blocks, categories, images] = await Promise.all([
    getBlockMap('gallery'),
    getGalleryCategories(),
    getGalleryImages(),
  ]);
  const intro = blocks.intro;
  const published = images.filter((img) => img.published);
  const hasPlaceholders = published.some((img) => img.is_placeholder);

  return (
    <>
      <PageHero eyebrow="Gallery" title={intro?.title || 'Gallery'} subtitle={intro?.subtitle || 'Moments from Creative Hands Academy'} />

      <section className="section">
        <div className="container-x">
          {intro?.body ? (
            <p className="mx-auto mb-8 max-w-3xl text-center text-[15px] leading-8 text-brand-muted">{intro.body}</p>
          ) : null}
          {hasPlaceholders ? (
            <div className="mx-auto mb-8 flex max-w-2xl items-start gap-3 rounded-2xl border border-brand-gold/50 bg-brand-goldSoft px-5 py-4 shadow-soft text-sm leading-7 text-brand-ink">
              <Info className="mt-0.5 h-5 w-5 shrink-0 text-brand-blue" />
              <p>
                Some images are clearly labelled <strong>illustrative placeholders</strong>. They are not actual school
                photographs and will be replaced by the school with genuine photos.
              </p>
            </div>
          ) : null}
          <GalleryGrid images={published} categories={categories} />
        </div>
      </section>
    </>
  );
}
