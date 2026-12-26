import type { Metadata } from 'next';
import Link from 'next/link';
import {
  ArrowRight,
  CheckCircle2,
  Eye,
  HeartHandshake,
  Image as ImageIcon,
  Quote,
  Sparkles,
  Target,
  Users,
} from 'lucide-react';
import { PageHero, CtaBanner } from '@/components/public/PageHero';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { Reveal } from '@/components/ui/Reveal';
import { TextBody } from '@/components/public/TextBody';
import { getBlockMap, getLeadership, getSettings } from '@/lib/content';
import { initials } from '@/lib/utils';
import { CHA_IMAGES } from '@/lib/images';

export const metadata: Metadata = {
  title: 'About Us',
  description:
    'Learn about Creative Hands Academy in Oye-Ekiti, Ekiti State — our mission, vision, core values, educational philosophy and leadership.',
};

export default async function AboutPage() {
  const [settings, blocks, leadership] = await Promise.all([getSettings(), getBlockMap('about'), getLeadership()]);
  const intro = blocks.intro;
  const story = blocks.story;
  const mission = blocks.mission;
  const vision = blocks.vision;
  const values = blocks.values;
  const philosophy = blocks.philosophy;
  const leadershipBlock = blocks.leadership;

  return (
    <>
      <PageHero
        title={intro?.title || 'About Creative Hands Academy'}
        subtitle={intro?.subtitle || 'A caring learning community in Oye-Ekiti, Ekiti State'}
      />

      {/* Intro */}
      <section className="section">
        <div className="container-x grid items-center gap-12 lg:grid-cols-2">
          <Reveal className="relative">
            <div className="img-zoom rounded-[2.2rem] border border-brand-blue/15 bg-brand-blueSoft p-2 shadow-card">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={intro?.image_url || CHA_IMAGES.about}
                alt="Creative Hands Academy community illustration"
                className="aspect-[4/3] w-full rounded-[1.7rem] object-cover"
              />
            </div>
            {!intro?.image_url ? (
              <span className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-brand-goldSoft px-3 py-1 text-[11px] font-semibold text-brand-blue ring-1 ring-inset ring-brand-gold/50">
              <ImageIcon className="h-3.5 w-3.5" /> Temporary illustrative image — official school photograph pending
              </span>
            ) : null}
          </Reveal>
          <Reveal delay={0.1}>
            <span className="eyebrow mb-4">Who We Are</span>
            <h2 className="text-3xl font-bold leading-tight sm:text-4xl">A community built around care and learning</h2>
            <TextBody text={intro?.body} className="mt-5 space-y-4 text-[15px] leading-8 text-brand-muted" />
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="/admissions" className="btn-primary">
                Admissions <ArrowRight className="h-4 w-4" />
              </Link>
              <Link href="/contact" className="btn-outline">
                Contact Us
              </Link>
            </div>
          </Reveal>
        </div>
      </section>

      {/* Story + Mission/Vision */}
      <section className="section bg-brand-blueSoft/60">
        <div className="container-x">
          <div className="grid gap-8 lg:grid-cols-[1.05fr_0.95fr]">
            <Reveal>
              <div className="card group h-full">
                <span className="eyebrow mb-4">Our Story</span>
                <h2 className="text-2xl font-bold sm:text-3xl">{story?.title || 'Our story'}</h2>
                <TextBody text={story?.body} className="mt-4 space-y-4 text-[15px] leading-8 text-brand-muted" />
                <div className="mt-6 rounded-2xl bg-brand-blueSoft/80 p-5 ring-1 ring-inset ring-brand-blue/10">
                  <Quote className="h-6 w-6 text-brand-gold" />
                  <p className="mt-2 text-sm font-medium leading-7 text-brand-ink">
                    {settings.address}
                  </p>
                </div>
              </div>
            </Reveal>
            <div className="grid gap-6">
              <Reveal delay={0.06}>
                <div className="card group border-transparent bg-gradient-to-br from-brand-blue to-brand-blueMid text-white">
                  <span className="tile-hover flex h-12 w-12 items-center justify-center rounded-2xl bg-white/15 text-brand-gold">
                    <Target className="h-5 w-5" />
                  </span>
                  <h2 className="mt-4 text-2xl font-bold text-white">{mission?.title || 'Our mission'}</h2>
                  <p className="mt-3 text-sm leading-8 text-blue-100/90">{mission?.body}</p>
                </div>
              </Reveal>
              <Reveal delay={0.12}>
                <div className="card group">
                  <span className="tile-hover flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-goldSoft text-brand-blue ring-1 ring-inset ring-brand-gold/45">
                    <Eye className="h-5 w-5" />
                  </span>
                  <h2 className="mt-4 text-2xl font-bold">{vision?.title || 'Our vision'}</h2>
                  <p className="mt-3 text-sm leading-8 text-brand-muted">{vision?.body}</p>
                </div>
              </Reveal>
            </div>
          </div>
        </div>
      </section>

      {/* Values */}
      <section className="section">
        <div className="container-x">
          <SectionHeading
            eyebrow="Core Values"
            title={values?.title || 'Our core values'}
            subtitle={values?.subtitle || 'The values that shape our community'}
          />
          {values?.items?.length ? (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {values.items.map((item, idx) => {
                const icons = [HeartHandshake, Sparkles, CheckCircle2, Users];
                const Icon = icons[idx % icons.length];
                return (
                  <Reveal key={item.title || idx} delay={idx * 0.07}>
                    <div className="site-card group h-full p-6">
                      <span className="tile-hover flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-goldSoft text-brand-blue ring-1 ring-inset ring-brand-gold/45">
                        <Icon className="h-5 w-5" />
                      </span>
                      <h3 className="mt-4 text-lg font-bold">{item.title}</h3>
                      <p className="mt-2 text-sm leading-7 text-brand-muted">{item.text}</p>
                    </div>
                  </Reveal>
                );
              })}
            </div>
          ) : null}
        </div>
      </section>

      {/* Philosophy */}
      <section className="section bg-brand-blueSoft/60">
        <div className="container-x">
          <div className="site-card mx-auto max-w-4xl p-8 text-center sm:p-12">
            <span className="eyebrow mb-4">Educational Philosophy</span>
            <h2 className="text-3xl font-bold">{philosophy?.title || 'Educational philosophy'}</h2>
            {philosophy?.subtitle ? <p className="mt-2 font-heading text-lg font-semibold text-brand-blue">{philosophy.subtitle}</p> : null}
            <p className="mx-auto mt-4 max-w-2xl text-[15px] leading-8 text-brand-muted">{philosophy?.body}</p>
          </div>
        </div>
      </section>

      {/* Leadership */}
      <section className="section">
        <div className="container-x">
          <SectionHeading
            eyebrow="Leadership & Management"
            title={leadershipBlock?.title || 'Leadership & management'}
            subtitle={leadershipBlock?.subtitle || 'The people guiding our school'}
          />
          {leadership.length > 0 ? (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {leadership.map((person, idx) => (
                <Reveal key={person.id} delay={idx * 0.06}>
                  <article className="card group h-full text-center">
                    {person.photo_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={person.photo_url}
                        alt={person.name}
                        loading="lazy"
                        className="mx-auto h-28 w-28 rounded-full border-4 border-brand-goldSoft object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    ) : (
                      <span className="mx-auto flex h-28 w-28 items-center justify-center rounded-full bg-brand-blueSoft font-heading text-2xl font-extrabold text-brand-blue ring-2 ring-inset ring-brand-blue/15 transition-transform duration-500 group-hover:scale-105">
                        {initials(person.name)}
                      </span>
                    )}
                    <h3 className="mt-4 text-lg font-bold">{person.name}</h3>
                    {person.role_title ? <p className="mt-1 text-sm font-semibold text-brand-blue">{person.role_title}</p> : null}
                    {person.bio ? <p className="mt-3 text-sm leading-7 text-brand-muted">{person.bio}</p> : null}
                  </article>
                </Reveal>
              ))}
            </div>
          ) : (
            <div className="mx-auto max-w-xl rounded-3xl border border-dashed border-brand-blue/25 bg-brand-blueSoft/40 p-8 text-center">
              <Users className="mx-auto h-9 w-9 text-brand-blue/70" />
              <h3 className="mt-3 text-xl font-bold">Leadership profiles coming soon</h3>
              <p className="mt-2 text-sm leading-7 text-brand-muted">
                {leadershipBlock?.body || 'Leadership profiles will be published here by the school.'}
              </p>
            </div>
          )}
        </div>
      </section>

      <CtaBanner />
    </>
  );
}
