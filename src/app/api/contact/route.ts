import { NextResponse } from 'next/server';
import { createPublicClient } from '@/lib/supabase/public';
import { contactSchema } from '@/lib/validation';
import { clientKey, rateLimit } from '@/lib/rate-limit';

export const runtime = 'nodejs';

export async function POST(request: Request) {
  const limit = rateLimit(clientKey(request, 'contact'), 6, 10 * 60 * 1000);
  if (!limit.ok) {
    return NextResponse.json(
      { ok: false, error: 'Too many messages sent. Please wait a few minutes or call the school directly.' },
      { status: 429 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid request.' }, { status: 400 });
  }

  const parsed = contactSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: parsed.error.issues[0]?.message || 'Please check the form and try again.' },
      { status: 400 },
    );
  }

  const data = parsed.data;
  if (data.website) {
    return NextResponse.json({ ok: true });
  }

  try {
    const supabase = createPublicClient();
    const { error } = await supabase.from('contact_messages').insert({
      name: data.name,
      email: data.email,
      phone: data.phone || null,
      subject: data.subject || null,
      message: data.message,
    });
    if (error) {
      console.error('Contact message insert failed:', error.message);
      return NextResponse.json(
        { ok: false, error: 'We could not save your message right now. Please try again or call the school.' },
        { status: 500 },
      );
    }
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('Contact message request failed:', error);
    return NextResponse.json(
      { ok: false, error: 'We could not send your message right now. Please try again or call the school.' },
      { status: 500 },
    );
  }
}
