import type { ReactNode } from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { cn } from '@/lib/utils';

export function PageHero({
  eyebrow = 'Creative Hands Academy',
  title,
  subtitle,
  children,
  compact = false,
}: {
  eyebrow?: string;
  title: string;
  subtitle?: string | null;
  children?: ReactNode;
  compact?: boolean;
}) {
  return (
    <section className="relative overflow-hidden bg-hero-glow text-white">
      <div className="pointer-events-none absolute inset-0 opacity-40 [background-image:radial-gradient(rgba(255,255,255,0.16)_1px,transparent_1px)] [background-size:26px_26px]" />
      <div className="pointer-events-none absolute -right-24 top-10 h-72 w-72 rounded-full bg-brand-gold/20 blur-3xl drift-soft" />
      <div className="pointer-events-none absolute -left-20 bottom-0 h-64 w-64 rounded-full bg-brand-orange/20 blur-3xl drift-soft [animation-delay:-6s]" />
      <div className={cn('container-x relative', compact ? 'py-14 sm:py-16' : 'py-16 sm:py-20 lg:py-24')}>
        <span className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.2em] text-brand-gold">
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-brand-gold" /> {eyebrow}
        </span>
        <h1 className="max-w-4xl text-4xl font-extrabold leading-[1.1] text-white sm:text-5xl lg:text-6xl">
          {title}
        </h1>
        {subtitle ? <p className="mt-5 max-w-2xl text-base leading-8 text-blue-100/90 sm:text-lg">{subtitle}</p> : null}
        {children ? <div className="mt-7">{children}</div> : null}
      </div>
      <div className="relative h-8 w-full overflow-hidden sm:h-10" aria-hidden="true">
        <svg viewBox="0 0 1440 60" preserveAspectRatio="none" className="absolute inset-0 h-full w-full fill-white">
          <path d="M0,32 C240,64 480,0 720,18 C960,36 1200,60 1440,22 L1440,60 L0,60 Z" />
        </svg>
      </div>
    </section>
  );
}

export function CtaBanner({
  title = 'Ready to join the Creative Hands Academy family?',
  text = 'Begin with an admission enquiry and our team will be happy to guide you.',
}: {
  title?: string;
  text?: string;
}) {
  return (
    <section className="container-x pb-16 sm:pb-20">
      <div className="group relative overflow-hidden rounded-[2.2rem] border border-white/10 bg-hero-glow px-6 py-12 text-white shadow-card transition-all duration-500 hover:shadow-[0_36px_80px_-36px_rgba(10,30,92,0.75)] sm:px-12 sm:py-14">
        <div className="pointer-events-none absolute -right-14 -top-14 h-52 w-52 rounded-full bg-brand-gold/25 blur-2xl drift-soft" />
        <div className="pointer-events-none absolute -bottom-16 left-1/3 h-52 w-52 rounded-full bg-brand-orange/20 blur-2xl drift-soft [animation-delay:-5s]" />
        <div className="relative flex flex-col items-start justify-between gap-7 lg:flex-row lg:items-center">
          <div className="max-w-2xl">
            <span className="eyebrow bg-white/15 text-brand-gold">Admissions</span>
            <h2 className="mt-4 text-3xl font-bold leading-tight text-white sm:text-4xl">{title}</h2>
            <p className="mt-3 text-base leading-7 text-blue-100/90">{text}</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link href="/admissions#enquiry" className="btn-gold group/cta">
              Apply for Admission <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover/cta:translate-x-1" />
            </Link>
            <Link href="/contact" className="btn-ghost-light">
              Contact Us
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
