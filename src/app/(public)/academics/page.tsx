import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, BookOpen, CheckCircle2, GraduationCap, Image as ImageIcon } from 'lucide-react';
import { PageHero, CtaBanner } from '@/components/public/PageHero';
import { Reveal } from '@/components/ui/Reveal';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { getBlockMap, getProgrammes } from '@/lib/content';

export const metadata: Metadata = {
  title: 'Academics',
  description:
    'Explore the academic programmes at Creative Hands Academy in Oye-Ekiti, Ekiti State — programme details, age ranges and learning objectives.',
};

export default async function AcademicsPage() {
  const [blocks, programmes] = await Promise.all([getBlockMap('academics'), getProgrammes()]);
  const intro = blocks.intro;

  return (
    <>
      <PageHero
        eyebrow="Academics"
        title={intro?.title || 'Academics'}
        subtitle={intro?.subtitle || 'Learning that inspires every child'}
      />

      <section className="section">
        <div className="container-x">
          <div className="site-card mx-auto max-w-3xl p-8 text-center sm:p-10">
            <span className="tile-hover mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-goldSoft text-brand-blue ring-1 ring-inset ring-brand-gold/45">
              <BookOpen className="h-6 w-6" />
            </span>
            <p className="mt-5 text-[15px] leading-8 text-brand-muted">{intro?.body}</p>
            {intro?.image_url ? (
              <div className="mt-6 overflow-hidden rounded-3xl">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={intro.image_url} alt="Academics at Creative Hands Academy" className="w-full object-cover" />
              </div>
            ) : null}
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Link href="/admissions#enquiry" className="btn-primary">
                Make an Admission Enquiry <ArrowRight className="h-4 w-4" />
              </Link>
              <Link href="/contact" className="btn-outline">
                Contact the School
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="section bg-brand-blueSoft/60 pt-0 sm:pt-0">
        <div className="container-x pt-16 sm:pt-20">
          <SectionHeading
            eyebrow="Programmes"
            title="Academic Programmes"
            subtitle="Programme details are published here once confirmed by the school."
          />
          {programmes.length > 0 ? (
            <div className="grid gap-7 md:grid-cols-2">
              {programmes.map((programme, idx) => (
                <Reveal key={programme.id} delay={idx * 0.07}>
                  <article className="site-card group img-zoom flex h-full flex-col overflow-hidden">
                    {programme.image_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={programme.image_url}
                        alt={programme.title}
                        loading="lazy"
                        className="h-56 w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-36 items-center justify-center bg-gradient-to-br from-brand-blue to-brand-blueMid">
                        <GraduationCap className="h-12 w-12 text-brand-gold transition-transform duration-500 group-hover:rotate-6 group-hover:scale-110" />
                      </div>
                    )}
                    <div className="flex flex-1 flex-col p-7">
                      {programme.age_range ? (
                        <span className="mb-2 inline-flex w-fit rounded-full bg-brand-goldSoft px-3 py-1 text-xs font-semibold text-brand-blue ring-1 ring-inset ring-brand-gold/50">
                          {programme.age_range}
                        </span>
                      ) : null}
                      <h3 className="text-2xl font-bold">{programme.title}</h3>
                      {programme.description ? (
                        <p className="mt-3 text-sm leading-8 text-brand-muted">{programme.description}</p>
                      ) : null}
                      {programme.objectives?.length ? (
                        <div className="mt-5">
                          <p className="text-xs font-bold uppercase tracking-[0.16em] text-brand-blue">Learning objectives</p>
                          <ul className="mt-3 space-y-2">
                            {programme.objectives.map((objective) => (
                              <li key={objective} className="flex gap-2.5 text-sm leading-6 text-brand-muted transition-transform duration-300 hover:translate-x-0.5">
                                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-brand-orange" /> {objective}
                              </li>
                            ))}
                          </ul>
                        </div>
                      ) : null}
                    </div>
                  </article>
                </Reveal>
              ))}
            </div>
          ) : (
            <Reveal>
              <div className="mx-auto max-w-xl rounded-3xl border-2 border-dashed border-brand-blue/25 bg-white p-8 text-center shadow-soft">
                <ImageIcon className="mx-auto h-9 w-9 text-brand-blue/60" />
                <h3 className="mt-3 text-xl font-bold">Programmes coming soon</h3>
                <p className="mt-2 text-sm leading-7 text-brand-muted">
                  Academic programme details will be published here once confirmed by school management. Please contact
                  the school for current information.
                </p>
                <Link href="/contact" className="btn-primary btn-sm mt-5">
                  Contact the school <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </Reveal>
          )}
        </div>
      </section>

      <div className="pt-16 sm:pt-20">
        <CtaBanner />
      </div>
    </>
  );
}
