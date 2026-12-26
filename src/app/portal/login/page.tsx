import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ArrowLeft, CheckCircle2, LayoutGrid } from 'lucide-react';
import { LoginForm } from '@/components/admin/LoginForm';
import { ThemeToggle } from '@/components/theme/ThemeToggle';
import { getSession } from '@/lib/auth';
import { isPortalRole } from '@/lib/portal/access';
import { getSettings } from '@/lib/content';
import { CHA_IMAGES } from '@/lib/images';

export const metadata: Metadata = {
  title: 'School Portal Login',
  robots: { index: false, follow: false },
};

export const dynamic = 'force-dynamic';

export default async function PortalLoginPage() {
  const session = await getSession();
  if (session) redirect(isPortalRole(session.profile.role) ? '/portal' : '/admin');
  const settings = await getSettings();
  const logoUrl = settings.logo_url || CHA_IMAGES.logo;

  return (
    <div className="relative grid min-h-screen lg:grid-cols-[1.05fr_0.95fr]">
      <div className="absolute right-4 top-4 z-20 sm:right-6 sm:top-6">
        <ThemeToggle />
      </div>
      <section className="relative hidden overflow-hidden bg-hero-glow p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="pointer-events-none absolute inset-0 opacity-40 [background-image:radial-gradient(rgba(255,255,255,0.16)_1px,transparent_1px)] [background-size:28px_28px]" />
        <div className="pointer-events-none absolute -right-20 top-24 h-80 w-80 rounded-full bg-brand-gold/20 blur-3xl" />
        <div className="relative">
          <Link href="/" className="inline-flex items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={logoUrl}
              alt="Creative Hands Academy logo"
              className="h-16 w-auto shrink-0 object-contain drop-shadow-[0_12px_28px_rgba(0,0,0,0.4)] transition-transform duration-500 hover:scale-105"
            />
            <span>
              <span className="block font-heading text-base font-bold text-white">Creative Hands Academy</span>
              <span className="text-xs uppercase tracking-[0.18em] text-brand-gold">Oye-Ekiti, Ekiti State</span>
            </span>
          </Link>
        </div>
        <div className="relative max-w-lg">
          <span className="eyebrow bg-white/15 text-brand-gold">School Portal</span>
          <h1 className="mt-5 text-4xl font-extrabold leading-tight text-white">
            One secure portal for learning, records and school life.
          </h1>
          <p className="mt-4 text-base leading-8 text-blue-100/90">
            Parents and students follow results, fees, attendance, timetables, assignments and school announcements.
            Teachers, administrators, accountants and librarians manage the school day from the same place.
          </p>
          <ul className="mt-8 space-y-3 text-sm text-blue-100/90">
            {[
              'Students and parents see only their own linked records',
              'Teachers manage lessons, results, attendance and assessments',
              'Registrars, accountants and school leaders each get the tools they need',
              'Every role is protected by server-side checks and database security',
            ].map((item) => (
              <li key={item} className="flex items-center gap-2.5">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-brand-gold" /> {item}
              </li>
            ))}
          </ul>
        </div>
        <p className="relative text-xs text-blue-100/60">© {new Date().getFullYear()} Creative Hands Academy.</p>
      </section>

      <section className="flex items-center justify-center bg-slate-50 px-5 py-12 sm:px-8">
        <div className="w-full max-w-md">
          <div className="mb-6 flex items-center justify-between lg:hidden">
            <Link href="/" className="flex items-center gap-2.5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={logoUrl} alt="Creative Hands Academy logo" className="h-11 w-auto shrink-0 object-contain" />
              <span className="font-heading text-sm font-bold text-brand-ink">Creative Hands Academy</span>
            </Link>
          </div>
          <div className="card p-7 sm:p-8">
            <span className="flex h-12 w-12 items-center justify-center rounded-xl sm:rounded-2xl bg-brand-blueSoft text-brand-blue">
              <LayoutGrid className="h-6 w-6" />
            </span>
            <h2 className="mt-4 text-2xl font-bold">School Portal Sign In</h2>
            <p className="mb-6 mt-1 text-sm text-brand-muted">
              Sign in with the account created for you by the school. Parents, students and staff all use this page.
            </p>
            <LoginForm mode="portal" />
          </div>
          <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2">
            <Link href="/" className="inline-flex items-center gap-2 text-sm font-semibold text-brand-blue transition hover:gap-3">
              <ArrowLeft className="h-4 w-4" /> Back to website
            </Link>
            <Link href="/admin/login" className="text-sm font-semibold text-brand-muted transition hover:text-brand-blue">
              Website CMS sign in
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
