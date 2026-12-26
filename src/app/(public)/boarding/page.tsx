import type { Metadata } from 'next';
import Link from 'next/link';
import {
  ArrowRight,
  BedDouble,
  Clock,
  HeartHandshake,
  Image as ImageIcon,
  MessageCircle,
  Phone,
  ShieldCheck,
  ShieldAlert,
  UtensilsCrossed,
} from 'lucide-react';
import { PageHero, CtaBanner } from '@/components/public/PageHero';
import { CHA_IMAGES } from '@/lib/images';
import { Reveal } from '@/components/ui/Reveal';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { getBlockMap, getSettings } from '@/lib/content';
import { telHref, whatsappHref } from '@/lib/utils';
import type { ContentBlock } from '@/lib/types';

export const metadata: Metadata = {
  title: 'Boarding Facilities',
  description:
    'Boarding facilities at Creative Hands Academy, Oye-Ekiti — accommodation, welfare, supervision, daily routines, safety and meals information, plus boarding enquiries.',
};

const ICONS: Record<string, typeof BedDouble> = {
  accommodation: BedDouble,
  welfare: HeartHandshake,
  supervision: ShieldCheck,
  daily_routines: Clock,
  safety: ShieldAlert,
  meals: UtensilsCrossed,
  enquiries: MessageCircle,
};

const ORDER = ['accommodation', 'welfare', 'supervision', 'daily_routines', 'safety', 'meals'];

export default async function BoardingPage() {
  const [settings, blocks] = await Promise.all([getSettings(), getBlockMap('boarding')]);
  const intro = blocks.intro;
  const cards = ORDER.map((key) => blocks[key]).filter(Boolean) as ContentBlock[];
  const extra = Object.values(blocks).filter(
    (block) => !['intro', 'enquiries', ...ORDER].includes(block.block_key),
  );
  const enquiries = blocks.enquiries;
  const wa = whatsappHref(
    settings.whatsapp,
    "Hello Creative Hands Academy, I'd like to enquire about boarding facilities.",
  );

  return (
    <>
      <PageHero
        eyebrow="Boarding"
        title={intro?.title || 'Boarding Facilities'}
        subtitle={intro?.subtitle || 'A supportive home away from home'}
      >
        <div className="flex flex-wrap gap-3">
          {wa ? (
            <a href={wa} target="_blank" rel="noopener noreferrer" className="btn-gold">
              <MessageCircle className="h-4 w-4" /> Boarding Enquiry
            </a>
          ) : null}
          {settings.phone_primary ? (
            <a href={telHref(settings.phone_primary)} className="btn-ghost-light">
              <Phone className="h-4 w-4" /> Call the School
            </a>
          ) : null}
        </div>
      </PageHero>

      <section className="section">
        <div className="container-x grid items-center gap-12 lg:grid-cols-2">
          <Reveal>
            <span className="eyebrow mb-4">Boarding at Creative Hands Academy</span>
            <h2 className="text-3xl font-bold leading-tight sm:text-4xl">{intro?.title || 'Boarding Facilities'}</h2>
            <p className="mt-5 text-[15px] leading-8 text-brand-muted">{intro?.body}</p>
            <ul className="mt-6 space-y-3 text-sm font-medium text-brand-ink">
              {['Warm, supportive boarding community', 'Focus on student welfare', 'Clear daily routines', 'Open communication with parents'].map(
                (item) => (
                  <li key={item} className="flex items-center gap-2.5">
                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-brand-gold text-[10px] font-bold text-brand-blueDark">
                      ✓
                    </span>
                    {item}
                  </li>
                ),
              )}
            </ul>
            <div className="mt-7 flex flex-wrap gap-3">
              {wa ? (
                <a href={wa} target="_blank" rel="noopener noreferrer" className="btn-primary">
                  WhatsApp Boarding Enquiry <ArrowRight className="h-4 w-4" />
                </a>
              ) : null}
              <Link href="/contact" className="btn-outline">
                Contact Us
              </Link>
            </div>
          </Reveal>
          <Reveal delay={0.1} className="relative">
            <div className="img-zoom rounded-[2.2rem] border border-brand-blue/15 bg-brand-blueSoft p-2 shadow-card">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={intro?.image_url || CHA_IMAGES.campusWalkway}
                alt="Creative Hands Academy campus walkway"
                loading="lazy"
                className="aspect-[4/3] w-full rounded-[1.7rem] object-cover"
              />
            </div>
            {!intro?.image_url ? (
              <span className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-brand-goldSoft px-3 py-1 text-[11px] font-semibold text-brand-blue ring-1 ring-inset ring-brand-gold/50">
                <ImageIcon className="h-3.5 w-3.5" /> Temporary illustrative image — official school photograph pending
              </span>
            ) : null}
          </Reveal>
        </div>
      </section>

      <section className="section bg-brand-blueSoft/60">
        <div className="container-x">
          <SectionHeading eyebrow="Boarding Information" title="What to know about boarding" subtitle="Details are confirmed and updated by the school." />
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[...cards, ...extra].map((block, idx) => {
              const Icon = ICONS[block.block_key] || BedDouble;
              return (
                <Reveal key={block.id} delay={idx * 0.06}>
                  <article className="card group h-full">
                    {block.image_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={block.image_url}
                        alt={block.title || 'Boarding facility'}
                        loading="lazy"
                        className="mb-5 h-44 w-full rounded-2xl object-cover transition duration-500 group-hover:scale-[1.03]"
                      />
                    ) : null}
                    <span className="tile-hover flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-goldSoft text-brand-blue ring-1 ring-inset ring-brand-gold/45">
                      <Icon className="h-5 w-5" />
                    </span>
                    <h3 className="mt-4 text-xl font-bold">{block.title}</h3>
                    {block.subtitle ? <p className="mt-1 text-sm font-semibold text-brand-blue">{block.subtitle}</p> : null}
                    <p className="mt-2 text-sm leading-7 text-brand-muted">{block.body}</p>
                  </article>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container-x">
          <Reveal>
            <div className="relative overflow-hidden rounded-[2.2rem] bg-hero-glow px-6 py-12 text-white shadow-card sm:px-12">
              <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-brand-gold/25 blur-2xl drift-soft" />
              <div className="relative flex flex-col items-start justify-between gap-6 lg:flex-row lg:items-center">
                <div className="max-w-2xl">
                  <span className="eyebrow bg-white/15 text-brand-gold">Boarding Enquiries</span>
                  <h2 className="mt-4 text-3xl font-bold text-white">{enquiries?.title || 'Boarding enquiries'}</h2>
                  <p className="mt-3 text-base leading-8 text-blue-100/90">
                    {enquiries?.body || 'For boarding enquiries, call the school or send a WhatsApp message.'}
                  </p>
                </div>
                <div className="flex flex-wrap gap-3">
                  {wa ? (
                    <a href={wa} target="_blank" rel="noopener noreferrer" className="btn-gold">
                      <MessageCircle className="h-4 w-4" /> WhatsApp Enquiry
                    </a>
                  ) : null}
                  {settings.phone_primary ? (
                    <a href={telHref(settings.phone_primary)} className="btn-ghost-light">
                      <Phone className="h-4 w-4" /> {settings.phone_primary}
                    </a>
                  ) : null}
                  <Link href="/admissions#enquiry" className="btn-ghost-light">
                    Admission Enquiry
                  </Link>
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      <div className="sm:-mt-10">
        <CtaBanner />
      </div>
    </>
  );
}
