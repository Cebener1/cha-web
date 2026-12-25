// Smoke test the running website. Usage: node scripts/smoke.mjs [baseUrl]
// Default baseUrl: http://localhost:3000
// Set SMOKE_WRITE=1 to also submit and clean up test enquiries/messages (uses service role key).

import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { createClient } from '@supabase/supabase-js';

const base = process.argv[2] || 'http://localhost:3000';

function loadEnvLocal() {
  const file = resolve(process.cwd(), '.env.local');
  if (!existsSync(file)) return;
  for (const line of readFileSync(file, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Za-z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && process.env[m[1]] === undefined) process.env[m[1]] = m[2].replace(/^['"]|['"]$/g, '');
  }
}

let failures = 0;
function check(name, condition, detail = '') {
  const ok = Boolean(condition);
  if (!ok) failures += 1;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ` — ${detail}` : ''}`);
}

async function get(path) {
  const res = await fetch(`${base}${path}`, { redirect: 'manual' });
  const text = await res.text();
  return { status: res.status, text, location: res.headers.get('location') };
}

const pages = [
  ['/', ['Creative Hands Academy', 'Where Creativity Meets Excellence', 'Nursery', 'High School', 'cha-theme']],
  ['/about', ['About Creative Hands Academy', 'Leadership profiles coming soon']],
  ['/academics', ['Academics', 'Programmes coming soon']],
  ['/admissions', ['Admissions', 'Start an Enquiry']],
  ['/boarding', ['Boarding Facilities']],
  ['/student-life', ['Student Life', 'Explore our activities']],
  ['/gallery', ['Gallery', 'Campus garden walkway']],
  ['/news', ['Announcements', 'announcements coming soon']],
  ['/contact', ['Contact Us', 'Send']],
];

for (const [path, needles] of pages) {
  try {
    const res = await get(path);
    const missing = needles.filter((n) => !res.text.toLowerCase().includes(n.toLowerCase()));
    check(`GET ${path}`, res.status === 200 && missing.length === 0, `status ${res.status}${missing.length ? `, missing: ${missing.join(' | ')}` : ''}`);
  } catch (err) {
    check(`GET ${path}`, false, err.message);
  }
}

try {
  const home = await get('/');
  check('Home shows real school logo', home.text.includes('/assets/cha/logo.jpg'));
  check('Home shows school sections', home.text.includes('Nursery') && home.text.includes('High School'));
  check('Day/night theme toggle present', home.text.includes('cha-theme') && /Switch to (night|day) mode/.test(home.text));
  check('Home uses real school photos', home.text.includes('/assets/cha/hero.jpg'));
  const portalLogin = await get('/portal/login');
  check('Portal login page loads', portalLogin.status === 200 && portalLogin.text.includes('School Portal Sign In'));
  check('Portal login has theme toggle', portalLogin.text.includes('cha-theme'));
} catch (err) {
  check('Theme and section smoke checks', false, err.message);
}

try {
  const sitemap = await get('/sitemap.xml');
  check('GET /sitemap.xml', sitemap.status === 200 && sitemap.text.includes('/admissions'));
  const robots = await get('/robots.txt');
  check('GET /robots.txt', robots.status === 200 && robots.text.includes('/admin'));
  const admin = await get('/admin');
  check('GET /admin redirects to login', [307, 302, 303].includes(admin.status) && (admin.location || '').includes('/admin/login'), `status ${admin.status} → ${admin.location}`);
  const login = await get('/admin/login');
  check('GET /admin/login', login.status === 200 && login.text.includes('Admin Sign In'));
  const missing = await get('/definitely-not-a-page');
  check('GET unknown page → 404', missing.status === 404);
} catch (err) {
  check('meta routes', false, err.message);
}

try {
  const bad = await fetch(`${base}/api/enquiries`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ parent_name: 'A' }),
  });
  check('POST /api/enquiries rejects invalid payload', bad.status === 400);

  const honeypot = await fetch(`${base}/api/enquiries`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      parent_name: 'Bot Person',
      phone: '08000000000',
      student_name: 'Bot Child',
      website: 'http://spam.example',
    }),
  });
  check('POST /api/enquiries ignores honeypot', honeypot.status === 200);
} catch (err) {
  check('POST /api/enquiries validation', false, err.message);
}

if (process.env.SMOKE_WRITE === '1') {
  loadEnvLocal();
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (url && key) {
    const admin = createClient(url, key, { auth: { persistSession: false } });
    // Clean up any previous smoke rows first.
    await admin.from('admission_enquiries').delete().eq('student_name', 'Smoke Test Student');
    await admin.from('contact_messages').delete().eq('name', 'Smoke Test Sender');

    const stamp = Date.now();
    const enquiry = await fetch(`${base}/api/enquiries`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        parent_name: 'Smoke Test Parent',
        phone: '08060000000',
        email: 'smoke-test@example.com',
        student_name: 'Smoke Test Student',
        intended_class: 'Not specified',
        message: `Automated smoke test ${stamp}`,
      }),
    });
    const enquiryJson = await enquiry.json().catch(() => ({}));
    check('POST /api/enquiries stores enquiry', enquiry.status === 200 && enquiryJson.ok === true, `status ${enquiry.status}`);

    const contact = await fetch(`${base}/api/contact`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        name: 'Smoke Test Sender',
        email: 'smoke-test@example.com',
        phone: '08060000000',
        subject: 'Automated smoke test',
        message: `Automated smoke test ${stamp}`,
      }),
    });
    const contactJson = await contact.json().catch(() => ({}));
    check('POST /api/contact stores message', contact.status === 200 && contactJson.ok === true, `status ${contact.status}`);

    // Verify rows were stored (service role bypasses RLS).
    const { data: enqRows } = await admin.from('admission_enquiries').select('id').eq('student_name', 'Smoke Test Student');
    check('Enquiry row present in database', (enqRows ?? []).length === 1, `rows: ${(enqRows ?? []).length}`);
    const { data: msgRows } = await admin.from('contact_messages').select('id').eq('name', 'Smoke Test Sender');
    check('Contact message row present in database', (msgRows ?? []).length === 1, `rows: ${(msgRows ?? []).length}`);

    // Verify anon cannot read private tables (RLS).
    const anon = createClient(url, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY, { auth: { persistSession: false } });
    const { data: anonEnquiries } = await anon.from('admission_enquiries').select('id').limit(1);
    check('RLS: anonymous cannot read enquiries', (anonEnquiries ?? []).length === 0);
    const { data: anonMessages } = await anon.from('contact_messages').select('id').limit(1);
    check('RLS: anonymous cannot read contact messages', (anonMessages ?? []).length === 0);
    const { data: anonSettings } = await anon.from('site_settings').select('school_name').eq('id', 1);
    check('RLS: anonymous can read public settings', (anonSettings ?? []).length === 1);
    const { data: anonBlocks } = await anon.from('content_blocks').select('block_key').eq('page', 'home');
    check('RLS: anonymous can read published content blocks', (anonBlocks ?? []).length > 0);

    // Clean up test rows.
    await admin.from('admission_enquiries').delete().eq('student_name', 'Smoke Test Student');
    await admin.from('contact_messages').delete().eq('name', 'Smoke Test Sender');
    console.log('Cleaned up smoke-test rows.');
  } else {
    check('SMOKE_WRITE env available', false, 'missing Supabase URL or service role key');
  }
}

console.log(failures === 0 ? '\nAll smoke checks passed.' : `\n${failures} smoke check(s) failed.`);
process.exit(failures === 0 ? 0 : 1);
