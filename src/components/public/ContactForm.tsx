'use client';

import { useState, type FormEvent } from 'react';
import { CheckCircle2, Loader2, Send } from 'lucide-react';

export function ContactForm() {
  const [state, setState] = useState<'idle' | 'submitting' | 'success' | 'error'>('idle');
  const [error, setError] = useState('');
  const [name, setName] = useState('');
  const [formKey, setFormKey] = useState(0);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);
    const payload = {
      name: String(formData.get('name') ?? ''),
      email: String(formData.get('email') ?? ''),
      phone: String(formData.get('phone') ?? ''),
      subject: String(formData.get('subject') ?? ''),
      message: String(formData.get('message') ?? ''),
      website: String(formData.get('website') ?? ''),
    };
    if (!payload.name.trim() || !payload.email.trim() || !payload.message.trim()) {
      setError('Please complete the required fields.');
      setState('error');
      return;
    }
    setState('submitting');
    setError('');
    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = (await response.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (!response.ok || !data.ok) {
        setError(data.error || 'We could not send your message. Please try again or call the school.');
        setState('error');
        return;
      }
      setName(payload.name.trim().split(/\s+/)[0] ?? '');
      setState('success');
      setFormKey((k) => k + 1);
    } catch {
      setError('Network error. Please check your connection and try again.');
      setState('error');
    }
  }

  if (state === 'success') {
    return (
      <div className="card border-emerald-200 bg-emerald-50/60 text-center" role="status">
        <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600" />
        <h3 className="mt-4 text-2xl font-bold">Message sent{name ? `, ${name}` : ''}!</h3>
        <p className="mx-auto mt-2 max-w-md text-sm leading-7 text-brand-muted">
          Thank you for contacting Creative Hands Academy. Our team will get back to you as soon as possible.
        </p>
        <button type="button" onClick={() => setState('idle')} className="btn-outline btn-sm mt-6">
          Send another message
        </button>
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
          <h3 className="text-xl font-bold">Send us a message</h3>
          <p className="text-xs text-brand-muted">We usually respond as soon as we can.</p>
        </div>
      </div>

      {state === 'error' && error ? (
        <p className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700" role="alert">
          {error}
        </p>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="c_name" className="field-label">Your Name *</label>
          <input inputMode="text" id="c_name" name="name" type="text" required autoComplete="name" className="input" placeholder="Full name" />
        </div>
        <div>
          <label htmlFor="c_email" className="field-label">Email Address *</label>
          <input inputMode="email" id="c_email" name="email" type="email" required autoComplete="email" className="input" placeholder="you@example.com" />
        </div>
        <div>
          <label htmlFor="c_phone" className="field-label">Phone Number</label>
          <input inputMode="tel" id="c_phone" name="phone" type="tel" autoComplete="tel" className="input" placeholder="Optional" />
        </div>
        <div>
          <label htmlFor="c_subject" className="field-label">Subject</label>
          <input inputMode="text" id="c_subject" name="subject" type="text" className="input" placeholder="e.g. Admissions, Boarding" />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="c_message" className="field-label">Message *</label>
          <textarea id="c_message" name="message" required className="textarea" placeholder="How can we help?" />
        </div>
      </div>

      <div className="hidden" aria-hidden="true">
        <label htmlFor="c_website">Website</label>
        <input inputMode="text" id="c_website" name="website" type="text" tabIndex={-1} autoComplete="off" />
      </div>

      <button type="submit" disabled={state === 'submitting'} className="btn-primary w-full sm:w-auto">
        {state === 'submitting' ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" /> Sending message…
          </>
        ) : (
          <>
            Send Message <Send className="arrow-slide h-4 w-4" />
          </>
        )}
      </button>
      <p className="text-xs leading-6 text-brand-muted">
        Your message is stored securely and only visible to authorised school administrators.
      </p>
    </form>
  );
}
