import Link from 'next/link';
import {
  ArrowRight,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  GraduationCap,
  HeartHandshake,
  Home as HomeIcon,
  Image as ImageIcon,
  Lightbulb,
  MapPin,
  MessageCircle,
  Newspaper,
  Phone,
  Quote,
  ShieldCheck,
  Sparkles,
  Star,
} from 'lucide-react';
import { Reveal, FadeIn } from '@/components/ui/Reveal';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { TextBody } from '@/components/public/TextBody';
import { SchoolSections } from '@/components/public/SchoolSections';
import {
  getActivities,
  getBlockMap,
  getGalleryImages,
  getNewsPosts,
  getProgrammes,
  getSettings,
  getTestimonials,
} from '@/lib/content';
import { formatDate, telHref, whatsappHref } from '@/lib/utils';
import { CHA_IMAGES } from '@/lib/images';

const HERO_PLACEHOLDER = CHA_IMAGES.hero;
const INFO_PLACEHOLDER = CHA_IMAGES.about;

function isPlaceholder(url: string | null | undefined) {
  return !url || url.includes('placeholder');
}

export default async function HomePage() {
  const [settings, blocks, programmes, testimonials, news, gallery, activities] = await Promise.all([
    getSettings(),
    getBlockMap('home'),
    getProgrammes(),
    getTestimonials(),
    getNewsPosts({ limit: 3 }),
    getGalleryImages(),
    getActivities(),
  ]);

  const hero = blocks.hero;
  const welcome = blocks.welcome;
  const philosophy = blocks.philosophy;
  const whyUs = blocks.why_us;
  const programmesBlock = blocks.programmes;
  const environment = blocks.learning_environment;
  const boarding = blocks.boarding;
  const activitiesBlock = blocks.student_life;
  const galleryBlock = blocks.gallery;
  const newsBlock = blocks.news;
  const testimonialsBlock = blocks.testimonials;
  const ctaBlock = blocks.cta;
  const contactBlock = blocks.contact;

  const heroImage = hero?.image_url || HERO_PLACEHOLDER;
  const wa = whatsappHref(settings.whatsapp);
  const featuredGallery = gallery.slice(0, 6);
  const ctaApplyHref = ctaBlock?.items?.[0]?.text || '/admissions#enquiry';
  const ctaApplyLabel = ctaBlock?.items?.[0]?.title || 'Apply for Admission';
  const ctaCallHref = ctaBlock?.items?.[1]?.text || telHref(settings.phone_primary);
  const ctaCallLabel = ctaBlock?.items?.[1]?.title || 'Call the school';

  return (
    <>
      {/* ============================= HERO ============================= */}
      <section className="relative overflow-hidden bg-hero-glow text-white">
        <div className="pointer-events-none absolute inset-0 opacity-40 [background-image:radial-gradient(rgba(255,255,255,0.16)_1px,transparent_1px)] [background-size:28px_28px]" />
        <div className="pointer-events-none absolute -left-32 top-10 h-80 w-80 rounded-full bg-brand-gold/20 blur-3xl drift-soft" />
        <div className="pointer-events-none absolute -right-24 bottom-10 h-96 w-96 rounded-full bg-brand-orange/20 blur-3xl drift-soft [animation-delay:-6s]" />

        <div className="container-x relative grid items-center gap-12 pb-24 pt-14 sm:pt-16 lg:grid-cols-[1.05fr_0.95fr] lg:pb-32 lg:pt-20">
          <div>
            <FadeIn>
              <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.2em] text-brand-gold backdrop-blur">
                <span className="h-1.5 w-1.5 rounded-full bg-brand-gold" /> Creative Hands Academy • Oye-Ekiti
              </span>
            </FadeIn>
            <FadeIn delay={0.08}>
              <h1 className="mt-5 max-w-2xl text-4xl font-extrabold leading-[1.08] text-white sm:text-5xl lg:text-[3.6rem]">
                {hero?.title || 'Where Creativity Meets Excellence in Education'}
              </h1>
            </FadeIn>
            <FadeIn delay={0.16}>
              <p className="mt-5 max-w-xl text-base leading-8 text-blue-100/90 sm:text-lg">
                {hero?.subtitle ||
                  'At Creative Hands Academy, we nurture young minds, encourage creativity and build the character and confidence children need to thrive.'}
              </p>
            </FadeIn>
            <FadeIn delay={0.24}>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link href="/about" className="btn-gold">
                  Explore Our School <ArrowRight className="h-4 w-4" />
                </Link>
                <Link href="/admissions#enquiry" className="btn-ghost-light">
                  Apply for Admission
                </Link>
              </div>
            </FadeIn>
            <FadeIn delay={0.32}>
              <div className="mt-8 flex flex-wrap gap-x-6 gap-y-2.5 text-sm text-blue-100/85">
                {['Caring learning community', 'Character-based learning', 'Boarding facilities'].map((item) => (
                  <span key={item} className="inline-flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-brand-gold" /> {item}
                  </span>
                ))}
              </div>
            </FadeIn>
          </div>

          <FadeIn delay={0.18} className="relative">
            <div className="relative mx-auto max-w-xl">
              <div className="absolute -inset-4 rounded-[2.8rem] bg-gradient-to-tr from-brand-gold/25 via-transparent to-brand-orange/25 blur-2xl" />
              <div className="relative overflow-hidden rounded-[2.2rem] border border-white/15 bg-white/10 p-2 shadow-2xl backdrop-blur transition-transform duration-500 hover:scale-[1.01]">
                <div className="img-zoom rounded-[1.7rem]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={heroImage}
                    alt="Creative Hands Academy pupils in cultural attire"
                    className="aspect-[4/3] w-full rounded-[1.7rem] object-cover"
                  />
                </div>
                {isPlaceholder(heroImage) ? (
                  <span className="absolute left-6 top-6 inline-flex items-center gap-1.5 rounded-full bg-brand-gold px-3 py-1.5 text-[11px] font-bold text-brand-blueDark shadow">
                    <ImageIcon className="h-3.5 w-3.5" /> Illustrative artwork — official school photo pending
                  </span>
                ) : null}
              </div>

              <div className="absolute -bottom-6 -left-2 hidden w-64 rounded-2xl border border-white/20 bg-white p-4 text-brand-ink shadow-card transition-transform duration-500 hover:-translate-y-1 sm:block lg:-left-10">
                <div className="flex items-center gap-3">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-brand-goldSoft text-brand-blue">
                    <HeartHandshake className="h-5 w-5" />
                  </span>
                  <div>
                    <p className="text-sm font-bold">A caring community</p>
                    <p className="text-xs leading-5 text-brand-muted">Every child known, valued and encouraged.</p>
                  </div>
                </div>
              </div>

              <div className="absolute -right-2 -top-5 hidden h-20 w-20 items-center justify-center rounded-full bg-brand-gold text-brand-blueDark shadow-gold sm:flex lg:-right-6">
                <div className="text-center">
                  <Sparkles className="mx-auto h-5 w-5" />
                  <p className="mt-0.5 text-[10px] font-bold uppercase tracking-wide">Creativity</p>
                </div>
              </div>
            </div>
          </FadeIn>
        </div>

        <div className="relative h-10 w-full overflow-hidden sm:h-14" aria-hidden="true">
          <svg viewBox="0 0 1440 70" preserveAspectRatio="none" className="absolute inset-0 h-full w-full fill-white">
            <path d="M0,40 C260,72 520,6 780,22 C1040,38 1240,68 1440,30 L1440,70 L0,70 Z" />
          </svg>
        </div>
      </section>

      {/* ========================= FEATURE STRIP ======================= */}
      <section className="relative z-10 -mt-8 sm:-mt-10">
        <div className="container-x">
          <div className="grid gap-4 rounded-3xl border border-brand-blue/15 bg-white p-4 shadow-card sm:grid-cols-2 lg:grid-cols-4">
            {[
              { icon: HeartHandshake, title: 'Caring Community', text: 'A welcoming, supportive learning family.' },
              { icon: Lightbulb, title: 'Creative Learning', text: 'Encouraging curiosity, creativity and confidence.' },
              { icon: GraduationCap, title: 'Individualised Support', text: 'Learning shaped around each child.' },
              { icon: HomeIcon, title: 'Boarding Facilities', text: 'Available for families who need them.' },
            ].map((item, idx) => (
              <Reveal key={item.title} delay={idx * 0.07} className="group flex items-start gap-3 rounded-2xl p-3 transition-all duration-300 hover:-translate-y-1 hover:bg-brand-blueSoft/70 hover:shadow-soft">
                <span className="tile-hover flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-brand-blueSoft text-brand-blue shadow-sm ring-1 ring-inset ring-brand-blue/10">
                  <item.icon className="h-5 w-5" />
                </span>
                <div>
                  <p className="text-sm font-bold text-brand-ink">{item.title}</p>
                  <p className="mt-0.5 text-xs leading-5 text-brand-muted">{item.text}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ============================ WELCOME ========================== */}
      <section className="section">
        <div className="container-x grid items-center gap-12 lg:grid-cols-2">
          <Reveal className="relative order-2 lg:order-1">
            <div className="img-zoom rounded-[2.2rem] border border-brand-blue/15 bg-brand-blueSoft p-2 shadow-card">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={welcome?.image_url || INFO_PLACEHOLDER}
                alt="Creative Hands Academy welcoming learning environment"
                loading="lazy"
                className="aspect-[4/3] w-full rounded-[1.7rem] object-cover"
              />
            </div>
            {isPlaceholder(welcome?.image_url || INFO_PLACEHOLDER) ? (
              <span className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-brand-goldSoft px-3 py-1 text-[11px] font-semibold text-brand-blue">
                <ImageIcon className="h-3.5 w-3.5" /> Temporary illustrative image — official school photograph pending
              </span>
            ) : null}
            <div className="absolute -bottom-6 right-4 hidden w-56 rounded-2xl bg-brand-blue p-4 text-white shadow-card sm:block">
              <Quote className="h-5 w-5 text-brand-gold" />
              <p className="mt-2 text-sm font-semibold leading-6">
                Nurturing young minds, encouraging creativity and building character.
              </p>
            </div>
          </Reveal>

          <Reveal delay={0.1} className="order-1 lg:order-2">
            <span className="eyebrow mb-4">Welcome</span>
            <h2 className="text-3xl font-bold leading-tight sm:text-4xl">
              {welcome?.title || 'Welcome to Creative Hands Academy'}
            </h2>
            {welcome?.subtitle ? <p className="mt-3 font-heading text-lg font-semibold text-brand-blue">{welcome.subtitle}</p> : null}
            <TextBody text={welcome?.body} className="mt-4 space-y-4 text-[15px] leading-8 text-brand-muted" />
            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              {['Innovative learning environment', 'Character-based education', 'Individualised learning', 'Supportive school community'].map((item) => (
                <span key={item} className="inline-flex items-center gap-2 text-sm font-semibold text-brand-ink">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-brand-orange" /> {item}
                </span>
              ))}
            </div>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/about" className="btn-primary">
                Discover Our Story <ArrowRight className="h-4 w-4" />
              </Link>
              <Link href="/admissions" className="btn-outline">
                Admissions
              </Link>
            </div>
          </Reveal>
        </div>
      </section>

      {/* =========================== PHILOSOPHY ======================== */}
      <section className="section relative overflow-hidden bg-brand-blueSoft/60">
        <div className="pointer-events-none absolute -right-24 top-0 h-72 w-72 rounded-full bg-brand-gold/10 blur-3xl" />
        <div className="container-x relative">
          <SectionHeading
            eyebrow="Our Educational Philosophy"
            title={philosophy?.title || 'Our educational philosophy'}
            subtitle={philosophy?.subtitle || 'Encouragement, creativity and character'}
          />
          {philosophy?.body ? (
            <p className="mx-auto -mt-4 mb-10 max-w-3xl text-center text-base leading-8 text-brand-muted">{philosophy.body}</p>
          ) : null}
          <div className="grid gap-5 md:grid-cols-3">
            {[
              {
                icon: HeartHandshake,
                title: 'Encouraging Environment',
                text: 'Children thrive when they feel safe, valued and supported in a caring community.',
              },
              {
                icon: Lightbulb,
                title: 'Creativity & Curiosity',
                text: 'We nurture imagination, discovery and a genuine love of learning.',
              },
              {
                icon: ShieldCheck,
                title: 'Strong Character',
                text: 'Respect, responsibility and confidence are woven into everyday school life.',
              },
            ].map((item, idx) => (
              <Reveal key={item.title} delay={idx * 0.08}>
                <div className="site-card group h-full p-7">
                  <span className="tile-hover flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-blue to-brand-blueMid text-white shadow-soft transition group-hover:from-brand-gold group-hover:to-brand-orange group-hover:text-brand-blueDark">
                    <item.icon className="h-6 w-6" />
                  </span>
                  <h3 className="mt-5 text-xl font-bold">{item.title}</h3>
                  <p className="mt-2 text-sm leading-7 text-brand-muted">{item.text}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ============================ WHY US =========================== */}
      <section className="section">
        <div className="container-x">
          <SectionHeading
            eyebrow="Why Creative Hands Academy"
            title={whyUs?.title || 'Why parents choose Creative Hands Academy'}
            subtitle={whyUs?.subtitle || 'A supportive place to learn and grow'}
          />
          {(whyUs?.items?.length ?? 0) > 0 ? (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {whyUs!.items.map((item, idx) => {
                const icons = [HeartHandshake, ShieldCheck, BookOpen, HomeIcon];
                const Icon = icons[idx % icons.length];
                return (
                  <Reveal key={item.title || idx} delay={idx * 0.07}>
                    <div className="site-card group h-full overflow-hidden p-6 pt-8">
                      <span className="pointer-events-none absolute right-5 top-4 font-heading text-5xl font-extrabold text-brand-blue/10 transition-transform duration-500 group-hover:-translate-y-1 group-hover:scale-110">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <span className="tile-hover relative flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-goldSoft text-brand-blue ring-1 ring-inset ring-brand-gold/40">
                        <Icon className="h-5 w-5" />
                      </span>
                      <h3 className="relative mt-5 text-lg font-bold">{item.title}</h3>
                      <p className="relative mt-2 text-sm leading-7 text-brand-muted">{item.text}</p>
                    </div>
                  </Reveal>
                );
              })}
            </div>
          ) : (
            <p className="text-center text-sm text-brand-muted">Content for this section can be added from the CMS.</p>
          )}
        </div>
      </section>

      {/* ========================== PROGRAMMES ========================= */}
      <section className="section bg-brand-blueSoft/60">
        <div className="container-x">
          <SectionHeading
            eyebrow="Academics"
            title={programmesBlock?.title || 'Academic programmes'}
            subtitle={programmesBlock?.subtitle || 'Learning pathways tailored to every child'}
          />
          {programmes.length > 0 ? (
            <>
              <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {programmes.slice(0, 6).map((programme, idx) => (
                  <Reveal key={programme.id} delay={idx * 0.06}>
                    <article className="site-card group img-zoom flex h-full flex-col overflow-hidden">
                      {programme.image_url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={programme.image_url}
                          alt={programme.title}
                          loading="lazy"
                          className="h-48 w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-32 items-center justify-center bg-gradient-to-br from-brand-blue to-brand-blueMid text-white">
                          <GraduationCap className="h-10 w-10 text-brand-gold" />
                        </div>
                      )}
                      <div className="flex flex-1 flex-col p-6">
                        {programme.age_range ? (
                          <span className="mb-2 inline-flex w-fit rounded-full bg-brand-goldSoft px-3 py-1 text-xs font-semibold text-brand-blue ring-1 ring-inset ring-brand-gold/50">
                            {programme.age_range}
                          </span>
                        ) : null}
                        <h3 className="text-xl font-bold">{programme.title}</h3>
                        {programme.description ? (
                          <p className="mt-2 text-sm leading-7 text-brand-muted">{programme.description}</p>
                        ) : null}
                        {programme.objectives?.length ? (
                          <ul className="mt-4 space-y-1.5 text-sm text-brand-muted">
                            {programme.objectives.slice(0, 3).map((obj) => (
                              <li key={obj} className="flex gap-2">
                                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-orange" /> {obj}
                              </li>
                            ))}
                          </ul>
                        ) : null}
                      </div>
                    </article>
                  </Reveal>
                ))}
              </div>
              <div className="mt-9 text-center">
                <Link href="/academics" className="btn-primary">
                  Explore Academics <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </>
          ) : (
            <Reveal>
              <div className="mx-auto max-w-2xl rounded-3xl border-2 border-dashed border-brand-blue/25 bg-white p-8 text-center shadow-soft">
                <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-goldSoft text-brand-blue ring-1 ring-inset ring-brand-gold/40">
                  <GraduationCap className="h-6 w-6" />
                </span>
                <h3 className="mt-4 text-xl font-bold">Programme information is being updated</h3>
                <p className="mt-2 text-sm leading-7 text-brand-muted">
                  Our academic programmes will be published here once confirmed by school management. Please contact the
                  school for current programme information.
                </p>
                <Link href="/contact" className="btn-primary btn-sm mt-5">
                  Contact the school <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </Reveal>
          )}
        </div>
      </section>

      {/* ========================== ENVIRONMENT ======================== */}
      <section className="section">
        <div className="container-x grid items-center gap-12 lg:grid-cols-2">
          <Reveal>
            <span className="eyebrow mb-4">Learning Environment</span>
            <h2 className="text-3xl font-bold leading-tight sm:text-4xl">
              {environment?.title || 'Our learning environment'}
            </h2>
            {environment?.subtitle ? <p className="mt-3 font-heading text-lg font-semibold text-brand-blue">{environment.subtitle}</p> : null}
            <TextBody text={environment?.body} className="mt-4 space-y-4 text-[15px] leading-8 text-brand-muted" />
            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              {[
                { icon: Sparkles, label: 'Creative, engaging learning' },
                { icon: HeartHandshake, label: 'Supportive relationships' },
                { icon: ShieldCheck, label: 'Safe, welcoming space' },
                { icon: Star, label: 'Confidence that grows' },
              ].map((item) => (
                <div key={item.label} className="group flex items-center gap-2.5 rounded-2xl bg-brand-blueSoft/70 px-4 py-3 text-sm font-semibold text-brand-ink ring-1 ring-inset ring-brand-blue/10 transition-all duration-300 hover:-translate-y-0.5 hover:bg-brand-blueSoft hover:shadow-soft">
                  <item.icon className="h-4 w-4 text-brand-orange transition-transform duration-300 group-hover:scale-125 group-hover:rotate-6" /> {item.label}
                </div>
              ))}
            </div>
          </Reveal>
          <Reveal delay={0.1} className="relative">
            <div className="img-zoom rounded-[2.2rem] border border-brand-blue/15 bg-brand-blueSoft p-2 shadow-card">
      {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={environment?.image_url || CHA_IMAGES.campusSculpture}
                alt="Creative Hands Academy campus grounds"
                loading="lazy"
                className="aspect-[4/3] w-full rounded-[1.7rem] object-cover"
              />
            </div>
            {isPlaceholder(environment?.image_url || CHA_IMAGES.campusSculpture) ? (
              <span className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-brand-goldSoft px-3 py-1 text-[11px] font-semibold text-brand-blue">
                <ImageIcon className="h-3.5 w-3.5" /> Temporary illustrative image — official school photograph pending
              </span>
            ) : null}
          </Reveal>
        </div>
      </section>

      {/* ======================== SCHOOL SECTIONS ====================== */}
      <SchoolSections className="bg-brand-blueSoft/60" />

      {/* ============================ BOARDING ========================= */}
      <section className="relative overflow-hidden bg-brand-blueDark py-16 text-white sm:py-20">
        <div className="pointer-events-none absolute -left-24 top-0 h-72 w-72 rounded-full bg-brand-gold/15 blur-3xl drift-soft" />
        <div className="pointer-events-none absolute -right-24 bottom-0 h-72 w-72 rounded-full bg-brand-orange/15 blur-3xl drift-soft [animation-delay:-5s]" />
        <div className="container-x relative grid items-center gap-12 lg:grid-cols-2">
          <Reveal>
            <span className="eyebrow bg-white/15 text-brand-gold">Boarding Facilities</span>
            <h2 className="mt-4 text-3xl font-bold leading-tight text-white sm:text-4xl">
              {boarding?.title || 'Boarding facilities'}
            </h2>
            {boarding?.subtitle ? <p className="mt-3 font-heading text-lg font-semibold text-brand-gold">{boarding.subtitle}</p> : null}
            <p className="mt-4 text-base leading-8 text-blue-100/85">
              {boarding?.body ||
                'Boarding facilities are available at Creative Hands Academy. Contact the school to discuss boarding arrangements, student welfare and daily routines.'}
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link href="/boarding" className="btn-gold">
                Explore Boarding <ArrowRight className="h-4 w-4" />
              </Link>
              {wa ? (
                <a href={wa} target="_blank" rel="noopener noreferrer" className="btn-ghost-light">
                  <MessageCircle className="h-4 w-4" /> WhatsApp Enquiry
                </a>
              ) : null}
            </div>
          </Reveal>
          <Reveal delay={0.1} className="relative">
            <div className="img-zoom rounded-[2.2rem] border border-white/15 bg-white/10 p-2 shadow-2xl backdrop-blur">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={boarding?.image_url || CHA_IMAGES.campusGarden}
                alt="Creative Hands Academy campus grounds and garden"
                loading="lazy"
                className="aspect-[4/3] w-full rounded-[1.7rem] object-cover"
              />
            </div>
            {isPlaceholder(boarding?.image_url || CHA_IMAGES.campusGarden) ? (
              <span className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-[11px] font-semibold text-blue-100">
              <ImageIcon className="h-3.5 w-3.5 text-brand-gold" /> Temporary illustrative image — official school photograph pending
              </span>
            ) : null}
          </Reveal>
        </div>
      </section>

      {/* ========================= STUDENT LIFE ======================== */}
      <section className="section">
        <div className="container-x">
          <SectionHeading
            eyebrow="Student Life"
            title={activitiesBlock?.title || 'Student activities'}
            subtitle={activitiesBlock?.subtitle || 'Beyond the classroom'}
          />
          {activitiesBlock?.body ? (
            <p className="mx-auto -mt-4 mb-10 max-w-2xl text-center text-base leading-7 text-brand-muted">{activitiesBlock.body}</p>
          ) : null}
          {activities.length > 0 ? (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {activities.slice(0, 6).map((activity, idx) => (
                <Reveal key={activity.id} delay={idx * 0.06}>
                  <article className="site-card group img-zoom h-full overflow-hidden">
                    {activity.image_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={activity.image_url} alt={activity.title} loading="lazy" className="h-48 w-full object-cover" />
                    ) : (
                      <div className="flex h-28 items-center justify-center bg-gradient-to-br from-brand-goldSoft to-brand-orangeSoft">
                        <Sparkles className="h-9 w-9 text-brand-orange transition-transform duration-500 group-hover:rotate-12 group-hover:scale-110" />
                      </div>
                    )}
                    <div className="p-6">
                      {activity.category ? (
                        <span className="mb-2 inline-flex rounded-full bg-brand-blueSoft px-3 py-1 text-xs font-semibold text-brand-blue ring-1 ring-inset ring-brand-blue/15">
                          {activity.category}
                        </span>
                      ) : null}
                      <h3 className="text-lg font-bold">{activity.title}</h3>
                      {activity.description ? <p className="mt-2 text-sm leading-7 text-brand-muted">{activity.description}</p> : null}
                    </div>
                  </article>
                </Reveal>
              ))}
            </div>
          ) : (
            <Reveal>
              <div className="mx-auto max-w-2xl rounded-3xl border border-dashed border-brand-blue/25 bg-brand-blueSoft/40 p-8 text-center">
                <Sparkles className="mx-auto h-9 w-9 text-brand-orange" />
                <h3 className="mt-3 text-xl font-bold">Activities to be announced</h3>
                <p className="mt-2 text-sm leading-7 text-brand-muted">
                  Confirmed sports, creative, cultural and club activities will appear here once published by the school.
                </p>
                <Link href="/student-life" className="btn-outline btn-sm mt-5">
                  Explore Student Life <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </Reveal>
          )}
        </div>
      </section>

      {/* ============================ GALLERY ========================== */}
      <section className="section bg-brand-blueSoft/60">
        <div className="container-x">
          <div className="mb-10 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
            <SectionHeading
              eyebrow="Gallery"
              title={galleryBlock?.title || 'School gallery'}
              subtitle={galleryBlock?.subtitle || 'A window into life at Creative Hands Academy'}
              align="left"
              className="mb-0"
            />
            <Link href="/gallery" className="btn-outline btn-sm shrink-0">
              View full gallery <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          {featuredGallery.length > 0 ? (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {featuredGallery.map((image, idx) => (
                <Reveal key={image.id} delay={idx * 0.06}>
                  <Link
                    href="/gallery"
                    className="site-card group relative block overflow-hidden"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={image.image_url}
                      alt={image.alt_text || image.title || 'Creative Hands Academy gallery'}
                      loading="lazy"
                      className="aspect-[4/3] w-full object-cover transition duration-700 group-hover:scale-110"
                    />
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-brand-blueDark/90 via-brand-blueDark/10 to-transparent opacity-80 transition-opacity duration-500 group-hover:opacity-100" />
                    <div className="absolute inset-x-0 bottom-0 translate-y-1 p-4 pt-10 text-white transition-transform duration-500 group-hover:translate-y-0">
                      <p className="text-sm font-bold">{image.title || 'School gallery'}</p>
                    </div>
                    {image.is_placeholder ? (
                      <span className="absolute left-3 top-3 rounded-full bg-brand-gold px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-brand-blueDark">
                        Illustrative placeholder
                      </span>
                    ) : null}
                  </Link>
                </Reveal>
              ))}
            </div>
          ) : (
            <p className="text-center text-sm text-brand-muted">School photographs will be added soon.</p>
          )}
        </div>
      </section>

      {/* ========================= NEWS & EVENTS ======================= */}
      <section className="section">
        <div className="container-x">
          <div className="mb-10 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
            <SectionHeading
              eyebrow="News & Events"
              title={newsBlock?.title || 'News & announcements'}
              subtitle={newsBlock?.subtitle || 'The latest from our school community'}
              align="left"
              className="mb-0"
            />
            <Link href="/news" className="btn-outline btn-sm shrink-0">
              All news <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          {news.length > 0 ? (
            <div className="grid gap-6 md:grid-cols-3">
              {news.map((post, idx) => (
                <Reveal key={post.id} delay={idx * 0.07}>
                  <article className="site-card group flex h-full flex-col overflow-hidden">
                    <Link href={`/news/${post.slug}`} className="img-zoom block">
                      {post.featured_image_url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={post.featured_image_url}
                          alt={post.title}
                          loading="lazy"
                          className="h-48 w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-48 items-center justify-center bg-gradient-to-br from-brand-blue to-brand-blueMid">
                          <Newspaper className="h-10 w-10 text-brand-gold transition-transform duration-500 group-hover:rotate-6 group-hover:scale-110" />
                        </div>
                      )}
                    </Link>
                    <div className="flex flex-1 flex-col p-6">
                      <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-brand-muted">
                        {post.category ? (
                          <span className="rounded-full bg-brand-goldSoft px-3 py-1 text-brand-blue ring-1 ring-inset ring-brand-gold/50">{post.category}</span>
                        ) : null}
                        <span className="inline-flex items-center gap-1.5">
                          <CalendarDays className="h-3.5 w-3.5" /> {formatDate(post.published_at || post.created_at)}
                        </span>
                      </div>
                      <h3 className="mt-3 text-xl font-bold leading-snug">
                        <Link href={`/news/${post.slug}`} className="transition hover:text-brand-blue">
                          {post.title}
                        </Link>
                      </h3>
                      {post.excerpt ? <p className="mt-2 line-clamp-3 text-sm leading-7 text-brand-muted">{post.excerpt}</p> : null}
                      <Link
                        href={`/news/${post.slug}`}
                        className="mt-auto inline-flex items-center gap-1.5 pt-4 text-sm font-semibold text-brand-blue transition hover:gap-2.5"
                      >
                        Read more <ArrowRight className="arrow-slide h-4 w-4" />
                      </Link>
                    </div>
                  </article>
                </Reveal>
              ))}
            </div>
          ) : (
            <Reveal>
              <div className="mx-auto max-w-xl rounded-3xl border border-dashed border-brand-blue/25 bg-brand-blueSoft/40 p-8 text-center">
                <Newspaper className="mx-auto h-9 w-9 text-brand-blue/70" />
                <h3 className="mt-3 text-xl font-bold">News & announcements coming soon</h3>
                <p className="mt-2 text-sm leading-7 text-brand-muted">
                  School news, announcements and upcoming events will be published here.
                </p>
              </div>
            </Reveal>
          )}
        </div>
      </section>

      {/* ========================== TESTIMONIALS ======================= */}
      <section className="section bg-brand-blueSoft/60">
        <div className="container-x">
          <SectionHeading
            eyebrow="Testimonials"
            title={testimonialsBlock?.title || 'Parent testimonials'}
            subtitle={testimonialsBlock?.subtitle || 'What our families say'}
          />
          {testimonials.length > 0 ? (
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {testimonials.slice(0, 6).map((testimonial, idx) => (
                <Reveal key={testimonial.id} delay={idx * 0.07}>
                  <figure className="site-card group flex h-full flex-col p-7">
                    <Quote className="h-8 w-8 text-brand-gold transition-transform duration-500 group-hover:-rotate-6 group-hover:scale-110" />
                    <blockquote className="mt-4 flex-1 text-sm leading-8 text-brand-muted">
                      “{testimonial.quote}”
                    </blockquote>
                    <figcaption className="mt-5 flex items-center gap-3 border-t border-brand-blue/10 pt-4">
                      {testimonial.photo_url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={testimonial.photo_url} alt={testimonial.name} className="h-11 w-11 rounded-full object-cover" />
                      ) : (
                        <span className="flex h-11 w-11 items-center justify-center rounded-full bg-brand-blueSoft font-heading text-sm font-bold text-brand-blue">
                          {testimonial.name.slice(0, 1).toUpperCase()}
                        </span>
                      )}
                      <div>
                        <p className="text-sm font-bold text-brand-ink">{testimonial.name}</p>
                        {testimonial.role ? <p className="text-xs text-brand-muted">{testimonial.role}</p> : null}
                      </div>
                    </figcaption>
                  </figure>
                </Reveal>
              ))}
            </div>
          ) : (
            <Reveal>
              <div className="mx-auto max-w-xl rounded-3xl border border-dashed border-brand-blue/25 bg-white p-8 text-center">
                <Quote className="mx-auto h-9 w-9 text-brand-gold" />
                <h3 className="mt-3 text-xl font-bold">Parent stories coming soon</h3>
                <p className="mt-2 text-sm leading-7 text-brand-muted">
                  Testimonials shared by parents will be published here with their permission.
                </p>
              </div>
            </Reveal>
          )}
        </div>
      </section>

      {/* ============================== CTA ============================ */}
      <section className="pt-16 sm:pt-20">
        <div className="container-x">
          <Reveal>
            <div className="relative overflow-hidden rounded-[2.2rem] bg-hero-glow px-6 py-12 text-white shadow-card sm:px-12 sm:py-14">
              <div className="pointer-events-none absolute -right-14 -top-14 h-52 w-52 rounded-full bg-brand-gold/25 blur-2xl drift-soft" />
              <div className="pointer-events-none absolute -bottom-16 left-1/3 h-52 w-52 rounded-full bg-brand-orange/20 blur-2xl drift-soft [animation-delay:-4s]" />
              <div className="relative flex flex-col items-start justify-between gap-7 lg:flex-row lg:items-center">
                <div className="max-w-2xl">
                  <span className="eyebrow bg-white/15 text-brand-gold">Admissions</span>
                  <h2 className="mt-4 text-3xl font-bold leading-tight text-white sm:text-4xl">
                    {ctaBlock?.title || 'Ready to join the Creative Hands Academy family?'}
                  </h2>
                  <p className="mt-3 text-base leading-7 text-blue-100/90">
                    {ctaBlock?.body || 'Begin with an admission enquiry and our team will guide you through the next steps.'}
                  </p>
                </div>
                <div className="flex flex-wrap gap-3">
                  <Link href={ctaApplyHref} className="btn-gold">
                    {ctaApplyLabel} <ArrowRight className="h-4 w-4" />
                  </Link>
                  <a href={ctaCallHref} className="btn-ghost-light">
                    <Phone className="h-4 w-4" /> {ctaCallLabel}
                  </a>
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* ============================ CONTACT ========================== */}
      <section className="section">
        <div className="container-x">
          <SectionHeading
            eyebrow="Contact"
            title={contactBlock?.title || 'Visit or contact us'}
            subtitle={contactBlock?.subtitle || "We're here to help"}
          />
          <div className="grid gap-5 md:grid-cols-3">
            <Reveal>
              <div className="card h-full">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-blueSoft text-brand-blue">
                  <MapPin className="h-5 w-5" />
                </span>
                <h3 className="mt-4 text-lg font-bold">Our Address</h3>
                <p className="mt-2 text-sm leading-7 text-brand-muted">
                  {contactBlock?.body || settings.address}
                </p>
                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(settings.address || settings.school_name)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-blue hover:gap-2.5"
                >
                  Get directions <ArrowRight className="h-4 w-4" />
                </a>
              </div>
            </Reveal>
            <Reveal delay={0.07}>
              <div className="card h-full">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-goldSoft text-brand-blue">
                  <Phone className="h-5 w-5" />
                </span>
                <h3 className="mt-4 text-lg font-bold">Call Us</h3>
                <div className="mt-2 space-y-1.5 text-sm font-semibold text-brand-blue">
                  {settings.phone_primary ? <a href={telHref(settings.phone_primary)} className="block hover:text-brand-blueDark">{settings.phone_primary}</a> : null}
                  {settings.phone_secondary ? <a href={telHref(settings.phone_secondary)} className="block hover:text-brand-blueDark">{settings.phone_secondary}</a> : null}
                </div>
                <p className="mt-3 text-xs leading-6 text-brand-muted">Tap a number to call the school directly.</p>
              </div>
            </Reveal>
            <Reveal delay={0.14}>
              <div className="card h-full">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-orangeSoft text-brand-orange">
                  <MessageCircle className="h-5 w-5" />
                </span>
                <h3 className="mt-4 text-lg font-bold">Chat with Us</h3>
                <p className="mt-2 text-sm leading-7 text-brand-muted">
                  Send us a quick message on WhatsApp and our team will be happy to help.
                </p>
                {wa ? (
                  <a href={wa} target="_blank" rel="noopener noreferrer" className="btn-primary btn-sm mt-4">
                    WhatsApp Enquiry
                  </a>
                ) : null}
              </div>
            </Reveal>
          </div>
        </div>
      </section>
    </>
  );
}
