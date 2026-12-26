import type { Metadata } from 'next';
import {
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  HelpCircle,
  MapPin,
  MessageCircle,
  Phone,
  Send,
  Sparkles,
} from 'lucide-react';
import { PageHero } from '@/components/public/PageHero';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { Reveal } from '@/components/ui/Reveal';
import { AdmissionEnquiryForm } from '@/components/public/AdmissionEnquiryForm';
import { getBlockMap, getSettings } from '@/lib/content';
import { telHref, whatsappHref } from '@/lib/utils';

export const metadata: Metadata = {
  title: 'Admissions',
  description:
    'Admissions at Creative Hands Academy, Oye-Ekiti. Make an admission enquiry, learn about the process, requirements and frequently asked questions.',
};

export default async function AdmissionsPage() {
  const [settings, blocks] = await Promise.all([getSettings(), getBlockMap('admissions')]);
  const intro = blocks.intro;
  const process = blocks.process;
  const requirements = blocks.requirements;
  const faqs = blocks.faqs;
  const contact = blocks.contact;
  const wa = whatsappHref(
    settings.whatsapp,
    "Hello Creative Hands Academy, I'd like to make an admission enquiry.",
  );

  return (
    <>
      <PageHero
        eyebrow="Admissions"
        title={intro?.title || 'Admissions'}
        subtitle={intro?.subtitle || 'A warm welcome to prospective families'}
      >
        <div className="flex flex-wrap gap-3">
          <a href="#enquiry" className="btn-gold">
            Start an Enquiry <ArrowRight className="h-4 w-4" />
          </a>
          {settings.phone_primary ? (
            <a href={telHref(settings.phone_primary)} className="btn-ghost-light">
              <Phone className="h-4 w-4" /> {settings.phone_primary}
            </a>
          ) : null}
        </div>
      </PageHero>

      {/* Enquiry form + sidebar */}
      <section id="enquiry" className="section scroll-mt-24">
        <div className="container-x grid items-start gap-10 lg:grid-cols-[1.35fr_0.65fr]">
          <Reveal>
            <AdmissionEnquiryForm whatsappNumber={settings.whatsapp} />
          </Reveal>
          <Reveal delay={0.08} className="space-y-5">
            <div className="rounded-3xl bg-gradient-to-br from-brand-blue to-brand-blueMid p-7 text-white shadow-card">
              <span className="eyebrow bg-white/15 text-brand-gold">Talk to us</span>
              <h2 className="mt-4 text-2xl font-bold text-white">We&apos;re happy to help</h2>
              <p className="mt-2 text-sm leading-7 text-blue-100/90">
                Have a question before you enquire? Reach out by phone or WhatsApp and our team will assist you.
              </p>
              <div className="mt-5 space-y-3">
                {settings.phone_primary ? (
                  <a
                    href={telHref(settings.phone_primary)}
                    className="group flex items-center gap-3 rounded-2xl bg-white/10 px-4 py-3 text-sm font-semibold transition-all duration-300 hover:translate-x-1 hover:bg-white/20"
                  >
                    <Phone className="h-4 w-4 text-brand-gold" /> {settings.phone_primary}
                  </a>
                ) : null}
                {settings.phone_secondary ? (
                  <a
                    href={telHref(settings.phone_secondary)}
                    className="group flex items-center gap-3 rounded-2xl bg-white/10 px-4 py-3 text-sm font-semibold transition-all duration-300 hover:translate-x-1 hover:bg-white/20"
                  >
                    <Phone className="h-4 w-4 text-brand-gold" /> {settings.phone_secondary}
                  </a>
                ) : null}
                {wa ? (
                  <a
                    href={wa}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group flex items-center gap-3 rounded-2xl bg-emerald-600 px-4 py-3 text-sm font-semibold text-white shadow-[0_10px_22px_-12px_rgba(5,150,105,0.9)] transition-all duration-300 hover:translate-x-1 hover:bg-emerald-500"
                  >
                    <MessageCircle className="h-4 w-4" /> WhatsApp Enquiry
                  </a>
                ) : null}
              </div>
            </div>

            <div className="card group">
              <span className="tile-hover flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-goldSoft text-brand-blue ring-1 ring-inset ring-brand-gold/45">
                <MapPin className="h-5 w-5" />
              </span>
              <h3 className="mt-4 text-lg font-bold">Visit the school</h3>
              <p className="mt-2 text-sm leading-7 text-brand-muted">{settings.address}</p>
              <a
                href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(settings.address || settings.school_name)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="group mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-blue transition-all duration-300 hover:gap-2.5"
              >
                Get directions <ArrowRight className="h-4 w-4" />
              </a>
            </div>

            {contact?.body ? (
              <div className="card group border-brand-gold/35 bg-brand-goldSoft/60">
                <Sparkles className="h-6 w-6 text-brand-orange transition-transform duration-500 group-hover:rotate-12 group-hover:scale-110" />
                <h3 className="mt-3 text-lg font-bold">{contact.title || 'Need help with your enquiry?'}</h3>
                <p className="mt-2 text-sm leading-7 text-brand-muted">{contact.body}</p>
              </div>
            ) : null}
          </Reveal>
        </div>
      </section>

      {/* Process */}
      {process?.items?.length ? (
        <section className="section bg-brand-blueSoft/60">
          <div className="container-x">
            <SectionHeading
              eyebrow="How It Works"
              title={process.title || 'Application process'}
              subtitle={process.subtitle || 'How to get started'}
            />
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {process.items.map((step, idx) => (
                <Reveal key={step.title || idx} delay={idx * 0.07}>
                  <div className="site-card group h-full p-6 pt-8">
                    <span className="pointer-events-none absolute right-5 top-3 font-heading text-5xl font-extrabold text-brand-blue/15 transition-transform duration-500 group-hover:-translate-y-1 group-hover:scale-110">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <span className="tile-hover relative flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-blue to-brand-blueMid text-white">
                      <ClipboardList className="h-5 w-5" />
                    </span>
                    <h3 className="relative mt-4 text-lg font-bold">{step.title}</h3>
                    <p className="relative mt-2 text-sm leading-7 text-brand-muted">{step.text}</p>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      {/* Requirements */}
      {requirements?.items?.length ? (
        <section className="section">
          <div className="container-x">
            <SectionHeading
              eyebrow="Requirements"
              title={requirements.title || 'Admission requirements'}
              subtitle={requirements.subtitle || 'What you will need'}
            />
            <div className="grid gap-6 md:grid-cols-2">
              {requirements.items.map((item, idx) => (
                <Reveal key={item.title || idx} delay={idx * 0.07}>
                  <div className="card group flex h-full gap-4">
                    <span className="tile-hover flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-brand-goldSoft text-brand-blue ring-1 ring-inset ring-brand-gold/45">
                      <CheckCircle2 className="h-5 w-5" />
                    </span>
                    <div>
                      <h3 className="text-lg font-bold">{item.title}</h3>
                      <p className="mt-2 text-sm leading-7 text-brand-muted">{item.text}</p>
                    </div>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      {/* FAQs */}
      {faqs?.items?.length ? (
        <section className="section bg-brand-blueSoft/60">
          <div className="container-x">
            <SectionHeading
              eyebrow="FAQs"
              title={faqs.title || 'Frequently asked questions'}
              subtitle={faqs.subtitle || 'Answers to common questions'}
            />
            <div className="mx-auto max-w-3xl space-y-3">
              {faqs.items.map((faq, idx) => (
                <Reveal key={faq.title || idx} delay={idx * 0.04}>
                  <details className="faq-item group rounded-2xl border border-brand-blue/15 bg-white px-6 py-4 shadow-soft">
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-left font-heading text-base font-semibold text-brand-ink">
                      <span className="flex items-start gap-3">
                        <HelpCircle className="mt-0.5 h-5 w-5 shrink-0 text-brand-blue" />
                        {faq.title}
                      </span>
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-blueSoft text-brand-blue ring-1 ring-inset ring-brand-blue/15 transition duration-300 group-hover:scale-110 group-open:rotate-45 group-open:bg-brand-blue group-open:text-white">
                        +
                      </span>
                    </summary>
                    <p className="mt-3 pl-8 text-sm leading-8 text-brand-muted">{faq.text}</p>
                  </details>
                </Reveal>
              ))}
            </div>
            <div className="mt-10 text-center">
              <a href="#enquiry" className="btn-primary">
                <Send className="h-4 w-4" /> Make an Enquiry
              </a>
            </div>
          </div>
        </section>
      ) : null}
    </>
  );
}
