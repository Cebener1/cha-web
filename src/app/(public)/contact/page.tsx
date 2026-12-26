import type { Metadata } from 'next';
import {
  Clock,
  Facebook,
  Instagram,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Twitter,
  Youtube,
} from 'lucide-react';
import { PageHero } from '@/components/public/PageHero';
import { ContactForm } from '@/components/public/ContactForm';
import { Reveal } from '@/components/ui/Reveal';
import { getBlockMap, getSettings } from '@/lib/content';
import { telHref, whatsappHref } from '@/lib/utils';

export const metadata: Metadata = {
  title: 'Contact Us',
  description:
    'Contact Creative Hands Academy, Oye-Ekiti — address, telephone numbers, WhatsApp, contact form, Google Maps directions and social media links.',
};

export default async function ContactPage() {
  const [settings, blocks] = await Promise.all([getSettings(), getBlockMap('contact')]);
  const intro = blocks.intro;
  const wa = whatsappHref(settings.whatsapp, "Hello Creative Hands Academy, I'd like to make an enquiry.");
  const directionsHref = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    settings.address || settings.school_name,
  )}`;
  const socials = [
    { href: settings.facebook_url, label: 'Facebook', Icon: Facebook },
    { href: settings.instagram_url, label: 'Instagram', Icon: Instagram },
    { href: settings.twitter_url, label: 'X (Twitter)', Icon: Twitter },
    { href: settings.youtube_url, label: 'YouTube', Icon: Youtube },
  ].filter((s) => Boolean(s.href));

  return (
    <>
      <PageHero
        eyebrow="Contact"
        title={intro?.title || 'Contact Us'}
        subtitle={intro?.subtitle || "We're here to help"}
      >
        <div className="flex flex-wrap gap-3">
          {wa ? (
            <a href={wa} target="_blank" rel="noopener noreferrer" className="btn-gold">
              <MessageCircle className="h-4 w-4" /> WhatsApp Us
            </a>
          ) : null}
          {settings.phone_primary ? (
            <a href={telHref(settings.phone_primary)} className="btn-ghost-light">
              <Phone className="h-4 w-4" /> {settings.phone_primary}
            </a>
          ) : null}
        </div>
      </PageHero>

      <section className="section">
        <div className="container-x">
          {intro?.body ? <p className="mx-auto mb-10 max-w-2xl text-center text-[15px] leading-8 text-brand-muted">{intro.body}</p> : null}
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            <Reveal>
              <div className="card group h-full">
                <span className="tile-hover flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-blueSoft text-brand-blue ring-1 ring-inset ring-brand-blue/15">
                  <MapPin className="h-5 w-5" />
                </span>
                <h2 className="mt-4 text-lg font-bold">Address</h2>
                <p className="mt-2 text-sm leading-7 text-brand-muted">{settings.address}</p>
                <a
                  href={directionsHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-3 inline-block text-sm font-semibold text-brand-blue underline decoration-brand-gold decoration-2 underline-offset-4 transition-transform duration-300 hover:translate-x-1"
                >
                  Get directions
                </a>
              </div>
            </Reveal>
            <Reveal delay={0.06}>
              <div className="card group h-full">
                <span className="tile-hover flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-goldSoft text-brand-blue ring-1 ring-inset ring-brand-gold/45">
                  <Phone className="h-5 w-5" />
                </span>
                <h2 className="mt-4 text-lg font-bold">Click to Call</h2>
                <div className="mt-2 space-y-1.5 text-sm font-semibold text-brand-blue">
                  {settings.phone_primary ? (
                    <a href={telHref(settings.phone_primary)} className="block hover:text-brand-blueDark">
                      {settings.phone_primary}
                    </a>
                  ) : null}
                  {settings.phone_secondary ? (
                    <a href={telHref(settings.phone_secondary)} className="block hover:text-brand-blueDark">
                      {settings.phone_secondary}
                    </a>
                  ) : null}
                </div>
                {settings.email ? (
                  <a href={`mailto:${settings.email}`} className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-blue">
                    <Mail className="h-4 w-4" /> {settings.email}
                  </a>
                ) : null}
              </div>
            </Reveal>
            <Reveal delay={0.12}>
              <div className="card group h-full">
                <span className="tile-hover flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 ring-1 ring-inset ring-emerald-500/25">
                  <MessageCircle className="h-5 w-5" />
                </span>
                <h2 className="mt-4 text-lg font-bold">WhatsApp</h2>
                <p className="mt-2 text-sm leading-7 text-brand-muted">
                  Chat with the school on WhatsApp for quick enquiries about admissions, boarding and school life.
                </p>
                {wa ? (
                  <a
                    href={wa}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-4 inline-flex items-center gap-2 rounded-full bg-emerald-600 px-4 py-2 text-xs font-semibold text-white shadow-[0_10px_22px_-12px_rgba(5,150,105,0.9)] transition-all duration-300 hover:-translate-y-0.5 hover:bg-emerald-500"
                  >
                    <MessageCircle className="h-4 w-4" /> Start WhatsApp Chat
                  </a>
                ) : null}
              </div>
            </Reveal>
            <Reveal delay={0.18}>
              <div className="card group h-full">
                <span className="tile-hover flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-orangeSoft text-brand-orange ring-1 ring-inset ring-brand-orange/30">
                  <Clock className="h-5 w-5" />
                </span>
                <h2 className="mt-4 text-lg font-bold">Follow Us</h2>
                {socials.length > 0 ? (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {socials.map(({ href, label, Icon }) => (
                      <a
                        key={label}
                        href={href as string}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={label}
                        className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-blueSoft text-brand-blue ring-1 ring-inset ring-brand-blue/10 transition-all duration-300 hover:-translate-y-1 hover:rotate-6 hover:scale-110 hover:bg-brand-blue hover:text-white hover:shadow-soft"
                      >
                        <Icon className="h-4 w-4" />
                      </a>
                    ))}
                  </div>
                ) : (
                  <p className="mt-2 text-sm leading-7 text-brand-muted">Social media links will be published here.</p>
                )}
                <p className="mt-3 text-xs leading-6 text-brand-muted">
                  Reach out through any of our channels — we&apos;ll be glad to hear from you.
                </p>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      <section className="section bg-brand-blueSoft/60 pt-0 sm:pt-0">
        <div className="container-x pt-16 sm:pt-20">
          <div className="grid items-start gap-8 lg:grid-cols-[1.2fr_0.8fr]">
            <Reveal>
              <ContactForm />
            </Reveal>
            <Reveal delay={0.08} className="space-y-5">
              <div className="overflow-hidden rounded-3xl border border-brand-blue/15 bg-white shadow-card">
                {settings.map_embed_url ? (
                  <iframe
                    src={settings.map_embed_url}
                    title={`Map showing the location of ${settings.school_name}`}
                    loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                    className="h-[320px] w-full border-0"
                    allowFullScreen
                  />
                ) : (
                  <div className="flex h-[320px] items-center justify-center bg-brand-blueSoft p-6 text-center text-sm text-brand-muted">
                    Map integration can be configured in the CMS.
                  </div>
                )}
                <div className="flex flex-wrap items-center justify-between gap-3 p-5">
                  <p className="text-sm font-semibold text-brand-ink">{settings.address}</p>
                  <a
                    href={directionsHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-primary btn-sm shrink-0"
                  >
                    Directions
                  </a>
                </div>
              </div>

              <div className="group relative overflow-hidden rounded-3xl bg-gradient-to-br from-brand-blue to-brand-blueMid p-7 text-white shadow-card">
                <div className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full bg-brand-gold/20 blur-2xl drift-soft" /><span className="eyebrow relative bg-white/15 text-brand-gold">Admissions</span>
                <h3 className="relative mt-4 text-xl font-bold text-white">Interested in joining the school?</h3>
                <p className="relative mt-2 text-sm leading-7 text-blue-100/90">
                  Complete a short admission enquiry and our team will guide you through the next steps.
                </p>
                <a href="/admissions#enquiry" className="btn-gold btn-sm relative mt-5">
                  Admission Enquiry
                </a>
              </div>
            </Reveal>
          </div>
        </div>
      </section>
    </>
  );
}
