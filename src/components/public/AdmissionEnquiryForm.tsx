'use client';

import { useState, type FormEvent } from 'react';
import { ArrowRight, CheckCircle2, Loader2, MessageCircle, Send } from 'lucide-react';

export function AdmissionEnquiryForm({ whatsappNumber }: { whatsappNumber?: string | null }) {
  const [state, setState] = useState<'idle' | 'submitting' | 'success' | 'error'>('idle');
  const [error, setError] = useState('');
  const [firstName, setFirstName] = useState('');
  const [formKey, setFormKey] = useState(0);

  const waDigits = (whatsappNumber ?? '').replace(/\D/g, '');

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);
    const payload = {
      parent_name: String(formData.get('parent_name') ?? ''),
      phone: String(formData.get('phone') ?? ''),
      email: String(formData.get('email') ?? ''),
      student_name: String(formData.get('student_name') ?? ''),
      intended_class: String(formData.get('intended_class') ?? ''),
      message: String(formData.get('message') ?? ''),
      website: String(formData.get('website') ?? ''),
    };

    if (!payload.parent_name.trim() || !payload.phone.trim() || !payload.student_name.trim()) {
      setError('Please complete the required fields.');
      setState('error');
      return;
    }

    setState('submitting');
    setError('');
    try {
      const response = await fetch('/api/enquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = (await response.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (!response.ok || !data.ok) {
        setError(data.error || 'We could not send your enquiry. Please try again or call the school.');
        setState('error');
        return;
      }
      setFirstName(payload.parent_name.trim().split(/\s+/)[0] ?? '');
      setState('success');
      setFormKey((k) => k + 1);
    } catch {
      setError('Network error. Please check your connection and try again.');
      setState('error');
    }
  }

  if (state === 'success') {
    const waText = encodeURIComponent(
      `Hello Creative Hands Academy, I'm ${firstName}. I just submitted an admission enquiry and would like to follow up.`,
    );
    return (
      <div className="card border-emerald-200 bg-emerald-50/60 text-center" role="status">
        <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600" />
        <h3 className="mt-4 text-2xl font-bold text-brand-ink">Thank you{firstName ? `, ${firstName}` : ''}!</h3>
        <p className="mx-auto mt-2 max-w-md text-sm leading-7 text-brand-muted">
          Your admission enquiry has been received. Our team will contact you using the details you provided.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          {waDigits ? (
            <a
              href={`https://wa.me/${waDigits}?text=${waText}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-full bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-600"
            >
              <MessageCircle className="h-4 w-4" /> Continue on WhatsApp
            </a>
          ) : null}
          <button
            type="button"
            onClick={() => setState('idle')}
            className="btn-outline btn-sm"
          >
            Send another enquiry <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <form key={formKey} onSubmit={onSubmit} className="site-card space-y-5" noValidate>
      <div className="flex items-center gap-3 border-b border-brand-blue/10 pb-4">
        <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-brand-blueSoft text-brand-blue ring-1 ring-inset ring-brand-blue/15">
          <Send className="h-5 w-5" />
        </span>
        <div>
          <h3 className="text-xl font-bold">Admission Enquiry</h3>
          <p className="text-xs text-brand-muted">Fields marked * are required.</p>
        </div>
      </div>

      {state === 'error' && error ? (
        <p className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700" role="alert">
          {error}
        </p>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="parent_name" className="field-label">Parent / Guardian Name *</label>
          <input inputMode="text" id="parent_name" name="parent_name" type="text" required autoComplete="name" className="input" placeholder="Full name" />
        </div>
        <div>
          <label htmlFor="phone" className="field-label">Phone Number *</label>
          <input inputMode="tel" id="phone" name="phone" type="tel" required autoComplete="tel" className="input" placeholder="e.g. 0806 091 5447" />
        </div>
        <div>
          <label htmlFor="email" className="field-label">Email Address</label>
          <input inputMode="email" id="email" name="email" type="email" autoComplete="email" className="input" placeholder="you@example.com" />
        </div>
        <div>
          <label htmlFor="student_name" className="field-label">Student&apos;s Name *</label>
          <input inputMode="text" id="student_name" name="student_name" type="text" required className="input" placeholder="Child's full name" />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="intended_class" className="field-label">Intended Class or Programme</label>
          <input inputMode="text" id="intended_class" name="intended_class" type="text" className="input" placeholder="Tell us the class or programme you are enquiring about" />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="message" className="field-label">Additional Message</label>
          <textarea id="message" name="message" className="textarea" placeholder="Any questions or details you would like to share" />
        </div>
      </div>

      {/* Honeypot: hidden from people, catches bots */}
      <div className="hidden" aria-hidden="true">
        <label htmlFor="website">Website</label>
        <input inputMode="text" id="website" name="website" type="text" tabIndex={-1} autoComplete="off" />
      </div>

      <button type="submit" disabled={state === 'submitting'} className="btn-primary w-full sm:w-auto">
        {state === 'submitting' ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" /> Sending enquiry…
          </>
        ) : (
          <>
            Send Admission Enquiry <ArrowRight className="h-4 w-4" />
          </>
        )}
      </button>
      <p className="text-xs leading-6 text-brand-muted">
        Your details are used only to respond to your admission enquiry. They are stored securely and are not visible to the public.
      </p>
    </form>
  );
}
