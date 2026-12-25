// Verifies role-based access control + RLS end-to-end against the live Supabase project.
// Usage: node scripts/verify-roles.mjs
// Reads the Super Administrator login from ADMIN_CREDENTIALS.txt (or ADMIN_EMAIL / ADMIN_PASSWORD env vars).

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
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !anonKey || !serviceKey) {
  console.error('Missing Supabase env vars.');
  process.exit(1);
}

let failures = 0;
function check(name, condition, detail = '') {
  const ok = Boolean(condition);
  if (!ok) failures += 1;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ` — ${detail}` : ''}`);
}

const admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });

async function signIn(email, password) {
  const client = createClient(url, anonKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await client.auth.signInWithPassword({ email, password });
  if (error || !data.session) throw error ?? new Error('Sign-in failed');
  return { client, user: data.user };
}

async function ensureTempUser(email, password, role) {
  const { data: created, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name: `RLS Test ${role}` },
  });
  if (error || !created.user) throw error ?? new Error('Could not create temp user');
  const { error: profileError } = await admin
    .from('profiles')
    .upsert({ id: created.user.id, email, full_name: `RLS Test ${role}`, role }, { onConflict: 'id' });
  if (profileError) throw profileError;
  return created.user;
}

async function deleteTempUser(id) {
  if (!id) return;
  await admin.from('content_blocks').delete().eq('block_key', 'rls_test_block');
  await admin.auth.admin.deleteUser(id);
}

async function main() {
  const creds = loadAdminCredentials();

  // 1. Super admin can sign in and has the right role.
  if (creds) {
    try {
      const { client, user } = await signIn(creds.email, creds.password);
      const { data: profile } = await client.from('profiles').select('role').eq('id', user.id).maybeSingle();
      check('Super admin sign-in works', profile?.role === 'super_admin', `role: ${profile?.role}`);
      const { data: allEnquiries } = await client.from('admission_enquiries').select('id').limit(1);
      check('Super admin can read enquiries', Array.isArray(allEnquiries));
      const { data: blocks } = await client.from('content_blocks').select('id').limit(1);
      check('Super admin can read content blocks', (blocks ?? []).length === 1);
    } catch (err) {
      check('Super admin sign-in works', false, err.message);
    }
  } else {
    check('Admin credentials available', false, 'ADMIN_CREDENTIALS.txt / env not found');
  }

  const stamp = Date.now();
  let editorId = null;
  let websiteAdminId = null;
  try {
    // 2. Content editor: content yes, settings/enquiries/messages/users no.
    const editorEmail = `rls-editor-${stamp}@example.com`;
    const editorPassword = `Test-${stamp}-Aa1!`;
    const editorUser = await ensureTempUser(editorEmail, editorPassword, 'content_editor');
    editorId = editorUser.id;
    const { client: editor } = await signIn(editorEmail, editorPassword);

    const { data: editorBlocks } = await editor.from('content_blocks').select('id').limit(1);
    check('RLS: content editor can read content blocks', (editorBlocks ?? []).length > 0);

    const { data: insertedBlocks, error: insertError } = await editor
      .from('content_blocks')
      .insert({ page: 'home', block_key: 'rls_test_block', title: 'RLS test', published: false })
      .select('id');
    check('RLS: content editor can create content (staff write)', !insertError && (insertedBlocks ?? []).length === 1, insertError?.message);
    await admin.from('content_blocks').delete().eq('block_key', 'rls_test_block');

    const { data: editorEnquiries } = await editor.from('admission_enquiries').select('id').limit(1);
    check('RLS: content editor cannot read enquiries', (editorEnquiries ?? []).length === 0);

    const { data: editorMessages } = await editor.from('contact_messages').select('id').limit(1);
    check('RLS: content editor cannot read contact messages', (editorMessages ?? []).length === 0);

    const { data: editorSettings } = await editor.from('site_settings').update({ tagline: 'hacked' }).eq('id', 1).select('id');
    check('RLS: content editor cannot update site settings', (editorSettings ?? []).length === 0);

    const { data: editorProfiles } = await editor.from('profiles').select('id');
    check('RLS: content editor only sees own profile', (editorProfiles ?? []).length === 1 && editorProfiles[0].id === editorUser.id);

    const { error: storageError } = await editor.storage.from('media').upload(`rls-test/${stamp}.txt`, new Blob(['x']), {
      contentType: 'image/png',
      upsert: true,
    });
    // Fine if storage accepts it (staff can upload) — we just clean up either way below.
    if (!storageError) {
      await admin.storage.from('media').remove([`rls-test/${stamp}.txt`]);
    }
  } catch (err) {
    check('Content editor RLS checks', false, err.message);
  } finally {
    await deleteTempUser(editorId);
  }

  // 3. Website admin: settings + enquiries yes, user deletion no (enforced by app + service-role-only).
  try {
    const waEmail = `rls-webadmin-${stamp}@example.com`;
    const waPassword = `Test-${stamp}-Bb2!`;
    const waUser = await ensureTempUser(waEmail, waPassword, 'website_admin');
    websiteAdminId = waUser.id;
    const { client: wa } = await signIn(waEmail, waPassword);

    const { data: waEnquiries } = await wa.from('admission_enquiries').select('id').limit(1);
    check('RLS: website admin can read enquiries', Array.isArray(waEnquiries));

    const { data: waMessages } = await wa.from('contact_messages').select('id').limit(1);
    check('RLS: website admin can read contact messages', Array.isArray(waMessages));

    const { data: waSettings } = await wa.from('site_settings').select('tagline').eq('id', 1).maybeSingle();
    const originalTagline = waSettings?.tagline ?? null;
    const { data: updatedSettings } = await wa
      .from('site_settings')
      .update({ tagline: originalTagline })
      .eq('id', 1)
      .select('id');
    check('RLS: website admin can update site settings', (updatedSettings ?? []).length === 1);

    const { data: settingsAsAnon } = await createClient(url, anonKey, { auth: { persistSession: false } })
      .from('site_settings')
      .select('school_name')
      .eq('id', 1)
      .maybeSingle();
    check('Public settings still readable by anonymous visitors', Boolean(settingsAsAnon?.school_name));
  } catch (err) {
    check('Website admin RLS checks', false, err.message);
  } finally {
    await deleteTempUser(websiteAdminId);
  }

  console.log(failures === 0 ? '\nAll role/RLS checks passed.' : `\n${failures} role/RLS check(s) failed.`);
  process.exit(failures === 0 ? 0 : 1);
}

main().catch((err) => {
  console.error('Verification failed:', err);
  process.exit(1);
});
