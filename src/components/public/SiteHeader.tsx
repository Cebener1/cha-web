'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUpRight, LogIn, Menu, Phone, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { ThemeToggle } from '@/components/theme/ThemeToggle';
import type { SiteSettings } from '@/lib/types';

const NAV = [
  { href: '/', label: 'Home' },
  { href: '/about', label: 'About' },
  { href: '/academics', label: 'Academics' },
  { href: '/admissions', label: 'Admissions' },
  { href: '/boarding', label: 'Boarding' },
  { href: '/student-life', label: 'Student Life' },
  { href: '/gallery', label: 'Gallery' },
  { href: '/news', label: 'News' },
  { href: '/contact', label: 'Contact' },
];

export function SiteHeader({ settings }: { settings: SiteSettings }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [open]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const isActive = (href: string) =>
    href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(`${href}/`);

  return (
    <header className="sticky top-0 z-50 border-b border-brand-line/70 bg-white/95 backdrop-blur-xl">
      <div className="hidden bg-brand-blueDark text-white lg:block">
        <div className="container-x flex h-9 items-center justify-between text-xs">
          <p className="flex items-center gap-2 text-blue-100">
            <span className="inline-block h-1.5 w-1.5 rounded-full bg-brand-gold" />
            {settings.address}
          </p>
          <div className="flex items-center gap-5">
            {settings.phone_primary ? (
              <a href={`tel:${settings.phone_primary.replace(/[^\d+]/g, '')}`} className="flex items-center gap-1.5 hover:text-brand-gold">
                <Phone className="h-3.5 w-3.5" /> {settings.phone_primary}
              </a>
            ) : null}
            {settings.phone_secondary ? <span className="text-blue-100">{settings.phone_secondary}</span> : null}
            <Link href="/portal/login" className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-1 font-semibold text-white transition hover:border-brand-gold hover:bg-brand-gold hover:text-brand-blueDark">
              <LogIn className="h-3.5 w-3.5" /> Portal login
            </Link>
          </div>
        </div>
      </div>

      <div className="container-x flex h-[74px] items-center justify-between gap-4">
        <Link href="/" className="flex items-center gap-3" aria-label={`${settings.school_name} home`}>
          {settings.logo_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={settings.logo_url} alt={`${settings.school_name} logo`} className="h-12 w-auto max-w-[150px] object-contain" />
          ) : (
            <>
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-blue to-brand-blueMid font-heading text-sm font-extrabold tracking-tight text-white shadow-soft">
                CHA
              </span>
              <span className="leading-tight">
                <span className="block font-heading text-[15px] font-bold text-brand-ink sm:text-base">
                  {settings.school_name}
                </span>
                <span className="hidden text-[11px] font-medium uppercase tracking-[0.16em] text-brand-muted sm:block">
                  Oye-Ekiti, Ekiti State
                </span>
              </span>
            </>
          )}
        </Link>

        <nav className="hidden items-center gap-0.5 xl:flex" aria-label="Main navigation">
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                'relative rounded-full px-3 py-2 text-[13px] font-semibold transition-colors',
                isActive(item.href)
                  ? 'bg-brand-blueSoft text-brand-blue'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-brand-blue',
              )}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <ThemeToggle />
          <Link href="/portal/login" className="btn-outline btn-sm hidden md:inline-flex">
            <LogIn className="h-3.5 w-3.5" /> Portal
          </Link>
          <Link href="/admissions#enquiry" className="btn-gold btn-sm hidden sm:inline-flex">
            Enquire <ArrowUpRight className="h-4 w-4" />
          </Link>
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            className="inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-brand-line text-brand-blue xl:hidden"
            aria-label={open ? 'Close menu' : 'Open menu'}
            aria-expanded={open}
            aria-controls="mobile-menu"
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {open ? (
          <motion.div
            id="mobile-menu"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.25 }}
            className="overflow-hidden border-t border-brand-line bg-white xl:hidden"
          >
            <div className="container-x max-h-[calc(100vh-74px)] overflow-y-auto py-4">
              <nav className="grid gap-1" aria-label="Mobile navigation">
                {NAV.map((item, idx) => (
                  <motion.div
                    key={item.href}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: idx * 0.025 }}
                  >
                    <Link
                      href={item.href}
                      onClick={() => setOpen(false)}
                      className={cn(
                        'flex items-center justify-between rounded-2xl px-4 py-3.5 text-base font-semibold transition-colors',
                        isActive(item.href)
                          ? 'bg-brand-blueSoft text-brand-blue'
                          : 'text-slate-700 hover:bg-slate-50',
                      )}
                    >
                      {item.label}
                      <ArrowUpRight className="h-4 w-4 opacity-50" />
                    </Link>
                  </motion.div>
                ))}
              </nav>
              <div className="mt-4 grid gap-2 rounded-3xl bg-brand-blueSoft p-4 text-sm">
                <p className="font-semibold text-brand-ink">{settings.address}</p>
                <div className="flex flex-wrap gap-3">
                  {settings.phone_primary ? (
                    <a href={`tel:${settings.phone_primary.replace(/[^\d+]/g, '')}`} className="font-semibold text-brand-blue">
                      {settings.phone_primary}
                    </a>
                  ) : null}
                  {settings.phone_secondary ? (
                    <a href={`tel:${settings.phone_secondary.replace(/[^\d+]/g, '')}`} className="font-semibold text-brand-blue">
                      {settings.phone_secondary}
                    </a>
                  ) : null}
                </div>
                <Link href="/portal/login" onClick={() => setOpen(false)} className="btn-primary w-full">
                  <LogIn className="h-4 w-4" /> School Portal login
                </Link>
                <Link href="/admissions#enquiry" onClick={() => setOpen(false)} className="btn-gold w-full">
                  Apply for Admission
                </Link>
              </div>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </header>
  );
}
