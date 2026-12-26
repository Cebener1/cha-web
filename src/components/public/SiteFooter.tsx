import Link from 'next/link';
import { Facebook, Instagram, MapPin, Phone, Mail, Youtube, Twitter, MessageCircle, LockKeyhole, LogIn } from 'lucide-react';
import type { SiteSettings } from '@/lib/types';
import { telHref, whatsappHref } from '@/lib/utils';

const QUICK_LINKS = [
  { href: '/admissions#enquiry', label: 'Apply for Admission' },
  { href: '/portal/login', label: 'School Portal' },
  { href: '/news', label: 'News & Events' },
  { href: '/contact', label: 'Contact Us' },
];

const QUICK_ACCESS = [
  { href: '/about', label: 'About Us' },
  { href: '/academics', label: 'Academics' },
  { href: '/boarding', label: 'Boarding Facilities' },
  { href: '/gallery', label: 'Gallery' },
];

export function SiteFooter({ settings }: { settings: SiteSettings }) {
  const wa = whatsappHref(settings.whatsapp);
  const year = new Date().getFullYear();
  const socials = [
    { href: settings.facebook_url, label: 'Facebook', Icon: Facebook },
    { href: settings.instagram_url, label: 'Instagram', Icon: Instagram },
    { href: settings.twitter_url, label: 'X (Twitter)', Icon: Twitter },
    { href: settings.youtube_url, label: 'YouTube', Icon: Youtube },
  ].filter((s) => Boolean(s.href));

  return (
    <footer className="relative overflow-hidden bg-brand-blueDark text-blue-100">
      <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-brand-gold/10 blur-3xl drift-soft" />
      <div className="pointer-events-none absolute -bottom-24 -left-24 h-72 w-72 rounded-full bg-brand-orange/10 blur-3xl drift-soft [animation-delay:-7s]" />
      <div className="container-x relative py-14 sm:py-16">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-[1.3fr_0.85fr_0.85fr_1.2fr]">
          <div>
            <div className="flex items-center gap-3">
              {settings.logo_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={settings.logo_url} alt={`${settings.school_name} logo`} className="h-16 w-auto shrink-0 object-contain drop-shadow-[0_10px_24px_rgba(0,0,0,0.45)] transition-transform duration-500 hover:-rotate-2 hover:scale-105" />
              ) : (
                <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-gold to-brand-orange font-heading text-base font-extrabold text-brand-blueDark shadow-gold transition-transform duration-500 hover:-rotate-3 hover:scale-105">
                  CHA
                </span>
              )}
              <div>
                <p className="font-heading text-lg font-bold text-white">{settings.school_name}</p>
                <p className="text-xs uppercase tracking-[0.18em] text-brand-gold">Oye-Ekiti, Ekiti State</p>
              </div>
            </div>
            <p className="mt-5 max-w-md text-sm leading-7 text-blue-100/85">
              {settings.tagline ||
                'A caring learning community committed to an innovative, encouraging and character-based learning environment.'}
            </p>
            {socials.length > 0 ? (
              <div className="mt-5 flex flex-wrap items-center gap-3">
                {socials.map(({ href, label, Icon }) => (
                  <a
                    key={label}
                    href={href as string}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={label}
                    className="flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-white/5 text-white transition-all duration-300 hover:-translate-y-1 hover:rotate-6 hover:scale-110 hover:border-brand-gold hover:bg-brand-gold hover:text-brand-blueDark hover:shadow-gold"
                  >
                    <Icon className="h-4 w-4" />
                  </a>
                ))}
              </div>
            ) : null}
          </div>

          <div>
            <h3 className="font-heading text-sm font-bold uppercase tracking-[0.18em] text-brand-gold">Quick Links</h3>
            <ul className="mt-5 grid gap-2.5 text-sm">
              {QUICK_LINKS.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="group inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3.5 py-2 text-blue-50/90 transition-all duration-300 hover:-translate-y-0.5 hover:border-brand-gold/60 hover:bg-brand-gold/15 hover:text-brand-gold hover:shadow-[0_10px_24px_-14px_rgba(245,180,0,0.65)]"
                  >
                    <span className="h-1.5 w-1.5 rounded-full bg-brand-gold transition-transform duration-300 group-hover:scale-150" aria-hidden="true" />
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="font-heading text-sm font-bold uppercase tracking-[0.18em] text-brand-gold">Quick Access</h3>
            <ul className="mt-5 grid gap-2.5 text-sm">
              {QUICK_ACCESS.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="group inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3.5 py-2 text-blue-50/90 transition-all duration-300 hover:-translate-y-0.5 hover:border-brand-gold/60 hover:bg-brand-gold/15 hover:text-brand-gold hover:shadow-[0_10px_24px_-14px_rgba(245,180,0,0.65)]"
                  >
                    <span className="h-1.5 w-1.5 rounded-full bg-brand-gold transition-transform duration-300 group-hover:scale-150" aria-hidden="true" />
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="font-heading text-sm font-bold uppercase tracking-[0.18em] text-brand-gold">Get in Touch</h3>
            <ul className="mt-5 space-y-4 text-sm">
              {settings.address ? (
                <li className="flex gap-3">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-brand-gold" />
                  <span className="leading-6 text-blue-100/85">{settings.address}</span>
                </li>
              ) : null}
              {settings.phone_primary ? (
                <li className="flex gap-3">
                  <Phone className="mt-0.5 h-4 w-4 shrink-0 text-brand-gold" />
                  <span className="flex flex-col gap-0.5">
                    <a href={telHref(settings.phone_primary)} className="inline-block w-fit text-blue-100/90 transition-all duration-300 hover:translate-x-1 hover:text-brand-gold">
                      {settings.phone_primary}
                    </a>
                    {settings.phone_secondary ? (
                      <a href={telHref(settings.phone_secondary)} className="inline-block w-fit text-blue-100/90 transition-all duration-300 hover:translate-x-1 hover:text-brand-gold">
                        {settings.phone_secondary}
                      </a>
                    ) : null}
                  </span>
                </li>
              ) : null}
              {settings.email ? (
                <li className="flex gap-3">
                  <Mail className="mt-0.5 h-4 w-4 shrink-0 text-brand-gold" />
                  <a href={`mailto:${settings.email}`} className="text-blue-100/90 hover:text-brand-gold">
                    {settings.email}
                  </a>
                </li>
              ) : null}
              {wa ? (
                <li>
                  <a
                    href={wa}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-full bg-emerald-500 px-4 py-2 text-xs font-semibold text-white shadow-[0_10px_24px_-14px_rgba(16,185,129,0.9)] transition-all duration-300 hover:-translate-y-0.5 hover:bg-emerald-400 hover:shadow-[0_14px_28px_-12px_rgba(16,185,129,0.9)]"
                  >
                    <MessageCircle className="h-4 w-4" /> Chat on WhatsApp
                  </a>
                </li>
              ) : null}
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-3 border-t border-white/10 pt-6 text-xs text-blue-100/65 sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {year} {settings.school_name}. All rights reserved.
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <span>{settings.footer_text}</span>
            <Link href="/portal/login" className="inline-flex items-center gap-1.5 rounded-full border border-brand-gold/50 bg-brand-gold/10 px-3 py-1.5 font-semibold text-brand-gold transition-all duration-300 hover:-translate-y-0.5 hover:bg-brand-gold hover:text-brand-blueDark">
              <LogIn className="h-3.5 w-3.5" /> Portal
            </Link>
            <Link href="/admin/login" className="inline-flex items-center gap-1.5 rounded-full border border-white/15 px-3 py-1.5 transition hover:border-brand-gold hover:text-brand-gold">
              <LockKeyhole className="h-3.5 w-3.5" /> Admin
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
