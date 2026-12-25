import Link from 'next/link';
import { ArrowRight, BookOpen, GraduationCap, Sparkles } from 'lucide-react';
import { Reveal } from '@/components/ui/Reveal';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { CHA_IMAGES } from '@/lib/images';

const SECTIONS = [
  {
    id: 'nursery-primary',
    eyebrow: 'Section 1',
    title: 'Nursery & Primary',
    image: CHA_IMAGES.pupilArt1,
    alt: 'A Creative Hands Academy pupil colouring a drawing in class',
    text: 'Early years and primary education where curiosity, creativity and core skills grow together. Children learn through encouragement, structured play, reading, number work and hands-on discovery.',
    points: ['Early years and primary learning', 'Strong literacy and numeracy foundations', 'Creative arts, reading and character development'],
    icon: Sparkles,
  },
  {
    id: 'high-school',
    eyebrow: 'Section 2',
    title: 'High School',
    image: CHA_IMAGES.pupilsMural,
    alt: 'Creative Hands Academy pupils beside a carved mural on the school campus',
    text: 'Junior and senior secondary education that builds academic depth, independence and character. Students are guided by subject teachers and supported to prepare confidently for external examinations.',
    points: ['Junior and senior secondary learning', 'Subject-based teaching and assessment', 'Leadership, integrity and service'],
    icon: GraduationCap,
  },
];

/**
 * Shows the two school sections on the public website. Wording is generic and
 * does not make official claims beyond the Nursery/Primary and High School
 * separation confirmed by the school.
 */
export function SchoolSections({ className = '' }: { className?: string }) {
  return (
    <section id="school-sections" className={`section ${className}`}>
      <div className="container-x">
        <SectionHeading
          eyebrow="Our School Sections"
          title="Two sections, one school family"
          subtitle="Creative Hands Academy is organised into a Nursery & Primary section and a High School section, each with its own classes, teachers and portal view."
        />
        <div className="grid gap-7 lg:grid-cols-2">
          {SECTIONS.map((section, idx) => {
            const Icon = section.icon;
            return (
              <Reveal key={section.id} delay={idx * 0.08}>
                <article
                  id={section.id}
                  className="group card card-sheen relative flex h-full scroll-mt-28 flex-col overflow-hidden rounded-[2rem] border border-brand-line bg-white p-0 shadow-soft"
                >
                  <div className="relative overflow-hidden">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={section.image}
                      alt={section.alt}
                      loading="lazy"
                      className="h-64 w-full object-cover transition duration-700 group-hover:scale-[1.04]"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-brand-blueDark/75 via-brand-blueDark/10 to-transparent" />
                    <span className="absolute left-5 top-5 inline-flex items-center gap-1.5 rounded-full bg-white/90 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.16em] text-brand-blue backdrop-blur">
                      <BookOpen className="h-3.5 w-3.5" /> {section.eyebrow}
                    </span>
                    <div className="absolute inset-x-5 bottom-4 flex items-center gap-3 text-white">
                      <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-brand-gold text-brand-blueDark shadow-gold">
                        <Icon className="icon-pop h-5 w-5" />
                      </span>
                      <h3 className="font-heading text-2xl font-bold text-white sm:text-[1.7rem]">{section.title}</h3>
                    </div>
                  </div>
                  <div className="flex flex-1 flex-col p-7 sm:p-8">
                    <p className="text-sm leading-8 text-brand-muted sm:text-[15px]">{section.text}</p>
                    <ul className="mt-5 space-y-2.5">
                      {section.points.map((point) => (
                        <li key={point} className="flex items-start gap-2.5 text-sm font-medium text-brand-ink">
                          <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-brand-gold" />
                          {point}
                        </li>
                      ))}
                    </ul>
                    <div className="mt-7 flex flex-wrap gap-3 pt-1">
                      <Link href="/admissions#enquiry" className="btn-primary btn-sm">
                        Apply for this section <ArrowRight className="h-4 w-4" />
                      </Link>
                      <Link href="/portal/login" className="btn-outline btn-sm">
                        Open school portal
                      </Link>
                    </div>
                  </div>
                </article>
              </Reveal>
            );
          })}
        </div>
        <p className="mx-auto mt-7 max-w-2xl text-center text-xs leading-6 text-brand-muted">
          Parents and guardians: in the school portal, families see records for their own children across both sections.
          Staff accounts are assigned to the whole school or to one section.
        </p>
      </div>
    </section>
  );
}
