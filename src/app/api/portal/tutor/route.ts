import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { canAccessFeature } from '@/lib/portal/access';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const GEMINI_API_KEY = (process.env.GEMINI_API_KEY ?? '').trim();
const GEMINI_MODEL = (process.env.GEMINI_MODEL ?? 'gemini-3.5-flash-lite').trim();
const DAILY_LIMIT = Math.max(1, Math.min(50, Number(process.env.TUTOR_DAILY_LIMIT ?? '12') || 12));
const MODEL_CANDIDATES = [GEMINI_MODEL, 'gemini-3.5-flash-lite', 'gemini-3.5-flash'].filter(
  (model, index, all) => Boolean(model) && all.indexOf(model) === index,
);

const SAFETY_REPLY =
  'I cannot help with that topic here. Please speak to a trusted adult, your teacher or the school counsellor. If you are worried about your safety, tell an adult you trust straight away.';
const PERSONAL_REPLY =
  'Please do not share personal contact details in the study coach. Keep your full name, phone number, address and passwords private. Ask your question without personal information.';
const SOCIAL_REPLY =
  'I cannot help with social media or private messaging. This study coach is only for school learning. Please use school-approved channels for any concerns.';
const HOMEWORK_REPLY =
  'I will not do your homework for you, because the learning happens when you try. Tell me what you have tried, and I will explain the method with a similar example, then check your answer.';
const LIMIT_REPLY = `You have reached today’s limit of ${DAILY_LIMIT} study-coach questions. Please continue revising and come back tomorrow.`;

function precheck(text: string): string | null {
  const lower = text.toLowerCase();
  if (['sex', 'nude', 'naked', 'weapon', 'gun', 'kill', 'drug', 'suicide', 'hate', 'porn'].some((word) => new RegExp(`\\b${word}\\b`).test(lower))) {
    return SAFETY_REPLY;
  }
  if (/[\w.+-]+@[\w-]+\.[\w.]+/.test(text) || /\b\d{10,}\b/.test(text)) return PERSONAL_REPLY;
  if (/\b(instagram|snapchat|whatsapp|tiktok|telegram|facebook)\b/.test(lower)) return SOCIAL_REPLY;
  if (/\b(do my homework|answer my assignment|give me the answers|write my essay|solve my exam|exam answers)\b/.test(lower)) return HOMEWORK_REPLY;
  return null;
}

function systemPrompt(className: string | null): string {
  return [
    'You are the Creative Hands Academy (CHA) Study Coach, a school learning helper in Oye-Ekiti, Ekiti State, Nigeria.',
    className ? `The learner is in ${className}. Match your explanation to that class level, and simplify further if they seem confused.` : 'Use clear English suited to the learner. If their level is unclear, explain simply with concrete examples.',
    '',
    'Rules you must always follow:',
    '- Only help with school learning: mathematics, English, science, social studies, reading comprehension, study skills and exam preparation.',
    '- Never do homework, assignments or exam questions for the learner. Explain the method, give a similar worked example, and ask what they have already tried.',
    '- If the learner asks for final answers to homework or a test, refuse kindly and offer a hint or a similar example instead.',
    '- Never ask for or repeat personal details: full name, address, phone number, email, passwords, photographs or school location.',
    '- Refuse sexual, violent, self-harm, drug, alcohol, gambling, hateful or otherwise unsafe content. Tell the learner to speak to a trusted adult.',
    '- Do not discuss social media, private messaging, dating or meeting strangers.',
    '- Do not claim to be a human or a teacher. You are a study helper.',
    '- Keep the reply under about 250 words. Use short numbered steps for methods and Nigerian everyday examples where helpful.',
    '- Write in clear English. If the learner writes in another language, reply in simple English.',
  ].join('\n');
}

function offlineReply(question: string): string {
  const lower = question.toLowerCase();
  const arithmetic = question.match(/^\s*(-?\d+(?:\.\d+)?)\s*([+\-*/x×÷])\s*(-?\d+(?:\.\d+)?)\s*=?\s*\??\s*$/);
  if (arithmetic) {
    const a = Number(arithmetic[1]);
    const b = Number(arithmetic[3]);
    const op = arithmetic[2];
    let answer: number | null = null;
    if (op === '+') answer = a + b;
    else if (op === '-') answer = a - b;
    else if (op === '*' || op === 'x' || op === '×') answer = a * b;
    else if (b !== 0) answer = a / b;
    if (answer !== null) {
      return `Offline study guidance\n\nLet us work through it step by step:\n1. Identify the operation: ${op === '+' || op === '-' ? 'addition/subtraction' : 'multiplication/division'}.\n2. Apply it to the two numbers: ${a} ${op} ${b} = ${Number.isInteger(answer) ? answer : Number(answer.toFixed(4))}.\n3. Check by reversing the operation.\n\nNow try a similar one on your own: ${a + 1} ${op} ${b}.`;
    }
  }
  if (lower.includes('photosynthesis')) {
    return 'Offline study guidance\n\nPhotosynthesis is how green plants make their own food.\n1. Leaves take in carbon dioxide from the air through tiny openings called stomata.\n2. Roots absorb water and minerals from the soil.\n3. Chlorophyll in the leaves traps sunlight energy.\n4. The plant uses sunlight, carbon dioxide and water to make glucose (food) and releases oxygen.\n\nWord equation: carbon dioxide + water → glucose + oxygen (in the presence of sunlight and chlorophyll).\n\nCheck yourself: name the gas plants take in and the gas they release.';
  }
  if (lower.includes('fraction')) {
    return 'Offline study guidance\n\nA fraction shows equal parts of a whole. The top number (numerator) tells how many parts you have; the bottom number (denominator) tells how many equal parts the whole was divided into.\n\nAdding or subtracting fractions:\n1. Make the denominators the same using the lowest common multiple.\n2. Add or subtract only the numerators.\n3. Keep the denominator the same.\n4. Simplify the answer if possible.\n\nExample: 1/2 + 1/4 = 2/4 + 1/4 = 3/4.\n\nTry: 1/3 + 1/6. What do you get?';
  }
  if (lower.includes('essay') || lower.includes('writing')) {
    return 'Offline study guidance\n\nA strong essay has a clear plan:\n1. Introduction: state your main point and briefly say what you will cover.\n2. Body paragraphs: one idea per paragraph. Start with a topic sentence, explain it, then give an example or evidence.\n3. Conclusion: restate your main point in new words and summarise your key reasons.\n\nBefore you finish, check spelling, punctuation, paragraphing and whether every paragraph answers the question. Write one paragraph at a time and read it aloud.\n\nWhat is your essay title? I can help you plan the paragraphs.';
  }
  if (lower.includes('timetable') || lower.includes('study plan')) {
    return 'Offline study guidance\n\nA good study timetable is realistic and balanced:\n1. List your subjects and how confident you feel in each.\n2. Give more time to weaker topics, but keep short daily reviews of strong ones.\n3. Study in focused blocks of 30–45 minutes with a 5–10 minute break.\n4. Include practice questions, not just reading notes.\n5. Leave time for rest, meals, family and sleep.\n6. Review what you studied the next day and at the end of the week.\n\nTry building a two-day plan first, then extend it.';
  }
  return 'Offline study guidance\n\nI cannot reach the AI service right now, but I can still help you study:\n1. Write down exactly what you understand about the topic.\n2. Write the part that confuses you as a specific question.\n3. Check your textbook or class notes for the key idea or formula.\n4. Try one worked example, then one similar question on your own.\n5. Ask your teacher to check your work.\n\nIf you are trying to solve a calculation, try the offline coach with a simple expression such as "12 × 8".';
}

function json(body: unknown, status = 200) {
  return NextResponse.json(body, { status });
}

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return json({ message: 'Please sign in to use the study coach.' }, 401);
  const { data: profile } = await supabase.from('profiles').select('role, full_name').eq('id', user.id).maybeSingle();
  if (!profile || !canAccessFeature(profile.role, 'tutor')) {
    return json({ message: 'You do not have access to the study coach.' }, 403);
  }

  let payload: { message?: string; history?: Array<{ role?: string; content?: string }> };
  try {
    payload = (await request.json()) as typeof payload;
  } catch {
    return json({ message: 'Invalid request.' }, 400);
  }

  const message = typeof payload.message === 'string' ? payload.message.trim().slice(0, 1200) : '';
  if (message.length < 2) return json({ message: 'Please type a study question.' }, 400);

  const refusal = precheck(message);
  if (refusal) return json({ reply: refusal, blocked: true, offline: false });

  // Determine the learner's class when available (student account). Parents may have multiple children.
  let className: string | null = null;
  if (profile.role === 'student') {
    const { data: student } = await supabase.from('students').select('class_name').eq('profile_id', user.id).maybeSingle();
    className = student?.class_name ?? null;
  }

  let offline = false;
  if (!GEMINI_API_KEY) {
    return json({ reply: offlineReply(message), offline: true });
  }

  // Atomic server-side daily quota (resets at midnight UTC).
  const { data: allowed, error: limitError } = await supabase.rpc('consume_tutor_question', { p_limit: DAILY_LIMIT });
  if (limitError) {
    console.error('tutor quota rpc failed', limitError.message);
    return json({ reply: offlineReply(message), offline: true });
  }
  if (!allowed) return json({ message: LIMIT_REPLY, limit_reached: true }, 429);

  const contents: Array<{ role: 'user' | 'model'; parts: Array<{ text: string }> }> = [];
  if (Array.isArray(payload.history)) {
    for (const turn of payload.history.slice(-8)) {
      if (!turn || typeof turn.content !== 'string') continue;
      const text = turn.content.trim().slice(0, 1200);
      if (!text) continue;
      contents.push({ role: turn.role === 'assistant' ? 'model' : 'user', parts: [{ text }] });
    }
  }
  while (contents.length > 0 && contents[0].role === 'model') contents.shift();
  contents.push({ role: 'user', parts: [{ text: message }] });

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 20000);
  try {
    const requestBody = JSON.stringify({
      systemInstruction: { parts: [{ text: systemPrompt(className) }] },
      contents,
      generationConfig: { temperature: 0.6, topP: 0.9, maxOutputTokens: 700 },
    });

    for (const model of MODEL_CANDIDATES) {
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
        {
          method: 'POST',
          signal: controller.signal,
          headers: { 'Content-Type': 'application/json', 'x-goog-api-key': GEMINI_API_KEY },
          body: requestBody,
          cache: 'no-store',
        },
      );
      const data = (await response.json().catch(() => null)) as {
        candidates?: Array<{ content?: { parts?: Array<{ text?: string }> }; finishReason?: string }>;
        promptFeedback?: { blockReason?: string };
        error?: { message?: string };
      } | null;

      if (!response.ok) {
        console.error('gemini error', model, response.status, data?.error?.message ?? '');
        if (response.status === 404 || response.status === 503) continue;
        return json({ reply: offlineReply(message), offline: true });
      }

      const candidate = data?.candidates?.[0];
      const reply = (candidate?.content?.parts ?? [])
        .map((part) => part?.text ?? '')
        .join('\n')
        .trim()
        .slice(0, 4000);
      if (!reply) {
        return json({ reply: SAFETY_REPLY, blocked: true, offline: false });
      }
      return json({ reply, offline: false });
    }
    return json({ reply: offlineReply(message), offline: true });
  } catch (error) {
    console.error('tutor request failed', error instanceof Error ? error.message : String(error));
    return json({ reply: offlineReply(message), offline: true });
  } finally {
    clearTimeout(timer);
  }
}
