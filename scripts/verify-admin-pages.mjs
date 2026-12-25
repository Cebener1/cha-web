// Verifies the authenticated admin area on a running deployment by injecting a Supabase session cookie.
// Usage: node scripts/verify-admin-pages.mjs [baseUrl]
// Reads the Super Administrator login from ADMIN_CREDENTIALS.txt (or ADMIN_EMAIL / ADMIN_PASSWORD env vars)
// and .env.local for Supabase keys.

import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { createClient } from '@supabase/supabase-js';

function loadEnvLocal() {
  const file = resolve(process.cwd(), '.env.local');
  if (!existsSync(file)) return;
  for (const line of readFileSync(file, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Za-z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && process.env[m[1]] === undefined) process.env[m[1]] = m[2].replace(/^['"]|['"]$/g, '');
  }
}

function loadAdminCredentials() {
  if (process.env.ADMIN_EMAIL && process.env.ADMIN_PASSWORD) {
    return { email: process.env.ADMIN_EMAIL, password: process.env.ADMIN_PASSWORD };
  }
  const file = resolve(process.cwd(), 'ADMIN_CREDENTIALS.txt');
  if (!existsSync(file)) return null;
  const text = readFileSync(file, 'utf8');
  const email = text.match(/^Email:\s*(.+)$/m)?.[1]?.trim();
  const password = text.match(/^Password:\s*(.+)$/m)?.[1]?.trim();
  return email && password ? { email, password } : null;
}

loadEnvLocal();
const base = (process.argv[2] || 'http://localhost:3000').replace(/\/$/, '');
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !anonKey || !serviceKey) {
  console.error('Missing Supabase env vars.');
  process.exit(1);
}
const projectRef = new URL(url).hostname.split('.')[0];
const cookieName = `sb-${projectRef}-auth-token`;

let failures = 0;
function check(name, condition, detail = '') {
  const ok = Boolean(condition);
  if (!ok) failures += 1;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ` — ${detail}` : ''}`);
}

async function signIn(email, password) {
  const client = createClient(url, anonKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await client.auth.signInWithPassword({ email, password });
  if (error || !data.session) throw error ?? new Error('Sign-in failed');
  const session = data.session;
  const minimal = {
    access_token: session.access_token,
    refresh_token: session.refresh_token,
    token_type: session.token_type,
    expires_in: session.expires_in,
    expires_at: session.expires_at,
  };
  const value = `base64-${Buffer.from(JSON.stringify(minimal)).toString('base64url')}`;
  return { client, user: data.user, cookie: `${cookieName}=${value}` };
}

async function get(path, cookie) {
  const res = await fetch(`${base}${path}`, {
    redirect: 'manual',
    headers: cookie ? { cookie } : {},
  });
  const text = await res.text();
  return { status: res.status, text, location: res.headers.get('location') };
}

const admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });

async function main() {
  const creds = loadAdminCredentials();
  if (!creds) {
    check('Admin credentials available', false, 'ADMIN_CREDENTIALS.txt / env not found');
    process.exit(1);
  }

  // ---------- Super Administrator ----------
  const superSession = await signIn(creds.email, creds.password);
  const adminPages = [
    ['/admin', ['Welcome,', 'Content checklist']],
    ['/admin/pages/home', ['Edit Homepage', 'hero']],
    ['/admin/pages/about', ['Edit About Us', 'mission']],
    ['/admin/academics', ['Academic Programmes', 'Add a new programme']],
    ['/admin/student-life', ['Student Life Activities']],
    ['/admin/gallery', ['Gallery', 'Add a gallery image']],
    ['/admin/news', ['New Article', 'Draft']],
    ['/admin/news/new', ['New Article', 'Publishing']],
    ['/admin/testimonials', ['Parent Testimonials']],
    ['/admin/leadership', ['Leadership', 'Add a leadership profile']],
    ['/admin/enquiries', ['Admission Enquiries']],
    ['/admin/messages', ['Contact Messages']],
    ['/admin/settings', ['Website Settings', 'School Information']],
    ['/admin/users', ['Create a new staff account', 'Website CMS accounts']],
  ];
  for (const [path, needles] of adminPages) {
    const res = await get(path, superSession.cookie);
    const missing = needles.filter((n) => !res.text.toLowerCase().includes(n.toLowerCase()));
    check(`SUPER ADMIN GET ${path}`, res.status === 200 && missing.length === 0, `status ${res.status}${missing.length ? `, missing: ${missing.join(' | ')}` : ''}`);
  }

  // ---------- Content Editor (temporary account) ----------
  const stamp = Date.now();
  const editorEmail = `e2e-editor-${stamp}@example.com`;
  const editorPassword = `E2e-${stamp}-Aa1!`;
  let editorId = null;
  try {
    const { data: created, error } = await admin.auth.admin.createUser({
      email: editorEmail,
      password: editorPassword,
      email_confirm: true,
      user_metadata: { full_name: 'E2E Editor' },
    });
    if (error || !created.user) throw error ?? new Error('Could not create temp editor');
    editorId = created.user.id;
    await admin.from('profiles').upsert({ id: editorId, email: editorEmail, full_name: 'E2E Editor', role: 'content_editor' }, { onConflict: 'id' });

    const editorSession = await signIn(editorEmail, editorPassword);

    const allowed = [
      ['/admin', ['Content checklist']],
      ['/admin/pages/home', ['Edit Homepage']],
      ['/admin/gallery', ['Gallery']],
      ['/admin/news', ['New Article']],
    ];
    for (const [path, needles] of allowed) {
      const res = await get(path, editorSession.cookie);
      const missing = needles.filter((n) => !res.text.toLowerCase().includes(n.toLowerCase()));
      check(`EDITOR GET ${path} (allowed)`, res.status === 200 && missing.length === 0, `status ${res.status}`);
    }
    const restricted = [
      ['/admin/settings', 'manager'],
      ['/admin/enquiries', 'manager'],
      ['/admin/messages', 'manager'],
      ['/admin/users', 'super_admin'],
    ];
    for (const [path, expected] of restricted) {
      const res = await get(path, editorSession.cookie);
      check(`EDITOR GET ${path} (blocked)`, [307, 302, 303].includes(res.status) && (res.location || '').includes(`denied=${expected}`), `status ${res.status} → ${res.location}`);
    }
  } catch (err) {
    check('Editor E2E checks', false, err.message);
  } finally {
    if (editorId) await admin.auth.admin.deleteUser(editorId);
  }

  console.log(failures === 0 ? '\nAll admin page checks passed.' : `\n${failures} admin page check(s) failed.`);
  process.exit(failures === 0 ? 0 : 1);
}

main().catch((err) => {
  console.error('Verification failed:', err);
  process.exit(1);
});
