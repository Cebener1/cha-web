import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, Sparkles } from 'lucide-react';
import { PageHero, CtaBanner } from '@/components/public/PageHero';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { Reveal } from '@/components/ui/Reveal';
import { getActivities, getBlockMap } from '@/lib/content';

export const metadata: Metadata = {
  title: 'Student Life',
  description:
    'Student life at Creative Hands Academy — sports, creative activities, arts and crafts, cultural activities, clubs, competitions and school events confirmed by the school.',
};

export default async function StudentLifePage() {
  const [blocks, activities] = await Promise.all([getBlockMap('student-life'), getActivities()]);
  const intro = blocks.intro;
  const categoryBlocks = Object.values(blocks)
    .filter((b) => b.block_key !== 'intro')
    .sort((a, b) => a.sort_order - b.sort_order);

  return (
    <>
      <PageHero
        eyebrow="Student Life"
        title={intro?.title || 'Student Life'}
        subtitle={intro?.subtitle || 'Learning beyond the classroom'}
      />

      <section className="section">
        <div className="container-x">
          <div className="mx-auto max-w-3xl text-center">
            <p className="text-base leading-8 text-brand-muted">{intro?.body}</p>
          </div>

          {activities.length > 0 ? (
            <div className="mt-12">
              <SectionHeading eyebrow="Activities" title="Life at Creative Hands Academy" subtitle="Confirmed activities published by the school." />
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {activities.map((activity, idx) => (
                  <Reveal key={activity.id} delay={idx * 0.06}>
                    <article className="site-card group img-zoom flex h-full flex-col overflow-hidden">
                      {activity.image_url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={activity.image_url} alt={activity.title} loading="lazy" className="h-48 w-full object-cover" />
                      ) : (
                        <div className="flex h-32 items-center justify-center bg-gradient-to-br from-brand-goldSoft via-brand-orangeSoft to-brand-blueSoft">
                          <Sparkles className="h-10 w-10 text-brand-orange transition-transform duration-500 group-hover:rotate-12 group-hover:scale-110" />
                        </div>
                      )}
                      <div className="flex flex-1 flex-col p-6">
                        {activity.category ? (
                          <span className="mb-2 inline-flex w-fit rounded-full bg-brand-blueSoft px-3 py-1 text-xs font-semibold text-brand-blue ring-1 ring-inset ring-brand-blue/15">
                            {activity.category}
                          </span>
                        ) : null}
                        <h3 className="text-lg font-bold">{activity.title}</h3>
                        {activity.description ? (
                          <p className="mt-2 text-sm leading-7 text-brand-muted">{activity.description}</p>
                        ) : null}
                      </div>
                    </article>
                  </Reveal>
                ))}
              </div>
            </div>
          ) : null}
        </div>
      </section>

      <section className="section bg-brand-blueSoft/60 pt-4 sm:pt-6">
        <div className="container-x">
          <SectionHeading eyebrow="Areas of School Life" title="Explore our activities" subtitle="Confirmed details for each area are published by the school." />
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {categoryBlocks.map((block, idx) => (
              <Reveal key={block.id} delay={idx * 0.05}>
                <article className="card group h-full">
                  {block.image_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={block.image_url}
                      alt={block.title || 'Student activity'}
                      loading="lazy"
                      className="mb-4 h-36 w-full rounded-2xl object-cover transition duration-500 group-hover:scale-[1.03]"
                    />
                  ) : (
                    <span className="tile-hover mb-4 flex h-11 w-11 items-center justify-center rounded-2xl bg-brand-goldSoft text-brand-blue ring-1 ring-inset ring-brand-gold/45">
                      <Sparkles className="h-5 w-5" />
                    </span>
                  )}
                  <h3 className="text-lg font-bold">{block.title}</h3>
                  <p className="mt-2 text-sm leading-7 text-brand-muted">{block.body}</p>
                </article>
              </Reveal>
            ))}
          </div>
          <div className="mt-10 text-center">
            <Link href="/admissions#enquiry" className="btn-primary">
              Enquire About Joining <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      <div className="mt-4">
        <CtaBanner />
      </div>
    </>
  );
}
