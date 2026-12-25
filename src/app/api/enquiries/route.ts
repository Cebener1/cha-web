import { NextResponse } from 'next/server';
import { createPublicClient } from '@/lib/supabase/public';
import { enquirySchema } from '@/lib/validation';
import { clientKey, rateLimit } from '@/lib/rate-limit';

export const runtime = 'nodejs';

export async function POST(request: Request) {
  const limit = rateLimit(clientKey(request, 'enquiry'), 6, 10 * 60 * 1000);
  if (!limit.ok) {
    return NextResponse.json(
      { ok: false, error: 'Too many enquiries sent. Please wait a few minutes or call the school directly.' },
      { status: 429 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid request.' }, { status: 400 });
  }

  const parsed = enquirySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: parsed.error.issues[0]?.message || 'Please check the form and try again.' },
      { status: 400 },
    );
  }

  const data = parsed.data;
  // Honeypot field filled -> silently accept without storing.
  if (data.website) {
    return NextResponse.json({ ok: true });
  }

  try {
    const supabase = createPublicClient();
    const { error } = await supabase.from('admission_enquiries').insert({
      parent_name: data.parent_name,
      phone: data.phone,
      email: data.email || null,
      student_name: data.student_name,
      intended_class: data.intended_class || null,
      message: data.message || null,
    });
    if (error) {
      console.error('Admission enquiry insert failed:', error.message);
      return NextResponse.json(
        { ok: false, error: 'We could not save your enquiry right now. Please try again or call the school.' },
        { status: 500 },
      );
    }
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('Admission enquiry request failed:', error);
    return NextResponse.json(
      { ok: false, error: 'We could not send your enquiry right now. Please try again or call the school.' },
      { status: 500 },
    );
  }
}
