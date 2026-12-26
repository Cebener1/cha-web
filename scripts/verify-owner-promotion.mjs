// Verifies the Software Owner console, promotion engine and enhanced LMS/profile
// pages against a running app. Requires the seeded demo accounts in the
// git-ignored DEMO_ACCOUNTS.txt and .env.local; the Super Administrator login is
// read from ADMIN_CREDENTIALS.txt (or ADMIN_EMAIL / ADMIN_PASSWORD) with the
// shared demo password as fallback. Read-only for demo records: creates
// temporary students, promotes only those, and removes them in finally.

import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { createClient } from '@supabase/supabase-js';
import { createServerClient } from '@supabase/ssr';

function loadEnvLocal() {
  const file = resolve(process.cwd(), '.env.local');
  if (!existsSync(file)) return;
  for (const line of readFileSync(file, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Za-z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && process.env[m[1]] === undefined) process.env[m[1]] = m[2].replace(/^['"]|['"]$/g, '');
  }
}
loadEnvLocal();

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const BASE = (process.argv[2] ?? 'http://localhost:3000').replace(/\/$/, '');

function resolveDemoPassword() {
  if (process.env.CHA_DEMO_PASSWORD) return process.env.CHA_DEMO_PASSWORD;
  const creds = resolve(process.cwd(), 'DEMO_ACCOUNTS.txt');
  if (existsSync(creds)) {
    const m = readFileSync(creds, 'utf8').match(/^Shared password for every demo account:\s*(.+)$/m);
    if (m && m[1].trim()) return m[1].trim();
  }
  return null;
}
const PASSWORD = resolveDemoPassword();
function resolveAdminPassword(email) {
  if (process.env.ADMIN_EMAIL?.trim().toLowerCase() === email.toLowerCase() && process.env.ADMIN_PASSWORD) {
    return process.env.ADMIN_PASSWORD;
  }
  const creds = resolve(process.cwd(), 'ADMIN_CREDENTIALS.txt');
  if (!existsSync(creds)) return null;
  const text = readFileSync(creds, 'utf8');
  const adminEmail = text.match(/^Email:\s*(.+)$/m)?.[1]?.trim();
  const adminPassword = text.match(/^Password:\s*(.+)$/m)?.[1]?.trim();
  return adminEmail?.toLowerCase() === email.toLowerCase() && adminPassword ? adminPassword : null;
}
function passwordFor(email) {
  if (email.toLowerCase() === 'superadmin@cha.com.ng') {
    const adminPassword = resolveAdminPassword(email);
    if (adminPassword) return adminPassword;
  }
  return PASSWORD;
}
if (!url || !anonKey || !serviceKey) {
  console.error('Missing Supabase env vars.');
  process.exit(1);
}
if (!PASSWORD) {
  console.error('Demo password not found. Set CHA_DEMO_PASSWORD or keep DEMO_ACCOUNTS.txt from scripts/seed-demo.mjs.');
  process.exit(1);
}

const admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
let failures = 0;
function check(name, condition, detail = '') {
  const ok = Boolean(condition);
  if (!ok) failures += 1;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? `  (${detail})` : ''}`);
}

async function cookieFor(email) {
  const jar = new Map();
  const supabase = createServerClient(url, anonKey, {
    cookies: {
      getAll: () => Array.from(jar.entries()).map(([name, value]) => ({ name, value })),
      setAll: (cookies) => {
        for (const { name, value } of cookies) jar.set(name, value);
      },
    },
  });
  const { error } = await supabase.auth.signInWithPassword({ email, password: passwordFor(email) });
  if (error) throw new Error(`sign-in ${email}: ${error.message}`);
  return Array.from(jar.entries())
    .map(([name, value]) => `${name}=${value}`)
    .join('; ');
}

async function page(path, cookie) {
  const res = await fetch(`${BASE}${path}`, {
    headers: cookie ? { cookie } : {},
    redirect: 'manual',
    signal: AbortSignal.timeout(60000),
  });
  return { status: res.status, text: await res.text(), location: res.headers.get('location') || '' };
}

async function userClient(email) {
  const supabase = createClient(url, anonKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const { error } = await supabase.auth.signInWithPassword({ email, password: passwordFor(email) });
  if (error) throw new Error(`sign-in ${email}: ${error.message}`);
  return supabase;
}

const tag = Math.random().toString(36).slice(2, 7).toUpperCase();
const targetSession = `2099/${2100 + Math.floor(Math.random() * 800)}`;
const ids = [];

try {
  const superCookie = await cookieFor('superadmin@cha.com.ng');
  const su = await userClient('superadmin@cha.com.ng');
  const school = await userClient('admin@cha.com.ng');
  const primaryAdmin = await userClient('primary.admin@cha.com.ng');
  const highAdmin = await userClient('high.admin@cha.com.ng');
  const primaryTeacher = await userClient('primary.teacher@cha.com.ng');

  // ---- Software Owner console ----
  const ownerPage = await page('/portal/owner', superCookie);
  check('Super admin opens Owner console', ownerPage.status === 200 && ownerPage.text.includes('Software Owner console'), `status ${ownerPage.status}`);
  check('Owner console shows tenant and tabs', ownerPage.text.includes('Creative Hands Academy') && ownerPage.text.includes('Feature overrides') && ownerPage.text.includes('Invoices'));
  check('Owner console tables available (no migration notice)', !ownerPage.text.includes('owner console tables are not available yet'));
  const ownerFeatures = await page('/portal/owner?tab=features', superCookie);
  check('Owner feature overrides tab loads', ownerFeatures.status === 200 && ownerFeatures.text.includes('feature access') && ownerFeatures.text.includes('Save feature access'), `status ${ownerFeatures.status}`);
  const ownerBilling = await page('/portal/owner?tab=billing', superCookie);
  check('Owner invoices tab loads', ownerBilling.status === 200 && ownerBilling.text.includes('Record a subscription invoice'), `status ${ownerBilling.status}`);
  const ownerSettings = await page('/portal/owner?tab=settings', superCookie);
  check('Owner support settings tab loads', ownerSettings.status === 200 && ownerSettings.text.includes('Platform support settings'), `status ${ownerSettings.status}`);
  const ownerAudit = await page('/portal/owner?tab=audit', superCookie);
  check('Owner audit log tab loads', ownerAudit.status === 200 && ownerAudit.text.includes('Owner audit log'), `status ${ownerAudit.status}`);

  const adminOwnerPage = await page('/portal/owner', await cookieFor('admin@cha.com.ng'));
  check('School admin is denied Owner console page', adminOwnerPage.status !== 200 || !adminOwnerPage.text.includes('Software Owner console'), `status ${adminOwnerPage.status} -> ${adminOwnerPage.location}`);

  const suSchools = await su.from('platform_schools').select('id, name');
  check('Super admin RLS can read platform_schools', !suSchools.error && (suSchools.data || []).length >= 1, `rows ${(suSchools.data || []).length}`);
  const saSchools = await school.from('platform_schools').select('id');
  check('School admin RLS cannot list platform_schools', !saSchools.error && (saSchools.data || []).length === 0, `rows ${(saSchools.data || []).length} err ${saSchools.error?.message || 'none'}`);
  const saInsert = await school.from('platform_schools').insert({ id: `x-${tag}`, name: 'X', short_name: 'X' });
  check('School admin RLS cannot insert platform_schools', Boolean(saInsert.error));
  const anon = createClient(url, anonKey, { auth: { persistSession: false } });
  const anonSchools = await anon.from('platform_schools').select('id');
  check('Anonymous cannot read platform_schools', Boolean(anonSchools.error) || (anonSchools.data || []).length === 0);
  const saAudit = await school.from('platform_audit').insert({ action: 'unexpected', scope: 'x', tone: 'red' });
  check('School admin RLS cannot write platform_audit', Boolean(saAudit.error));
  const saFeatures = await school.from('platform_school_features').insert({ school_id: 'creative-hands-academy', feature: 'x', enabled: false });
  check('School admin RLS cannot write platform_school_features', Boolean(saFeatures.error));

  // ---- Profile, LMS and compact students UI ----
  const profilePage = await page('/portal/profile', superCookie);
  check('Profile page shows avatar uploader', profilePage.status === 200 && profilePage.text.includes('Profile photo'), `status ${profilePage.status}`);
  const lmsStaff = await page('/portal/lms', superCookie);
  check('LMS staff page shows add form, upload and filters', lmsStaff.status === 200 && lmsStaff.text.includes('Add learning material') && lmsStaff.text.includes('Upload resource file') && lmsStaff.text.includes('Search materials'), `status ${lmsStaff.status}`);
  const lmsParent = await page('/portal/lms', await cookieFor('parent@cha.com.ng'));
  check('LMS parent page scoped and read-only', lmsParent.status === 200 && lmsParent.text.includes('Showing materials for:') && !lmsParent.text.includes('Add learning material'), `status ${lmsParent.status}`);
  const lmsSearch = await page('/portal/lms?type=note&q=zzzznotfound', superCookie);
  check('LMS search/type filter renders empty state', lmsSearch.status === 200 && lmsSearch.text.includes('Show all materials'), `status ${lmsSearch.status}`);
  const studentsPage = await page('/portal/students', superCookie);
  check('Students page includes promotion panel', studentsPage.status === 200 && studentsPage.text.includes('Promote students to the next class') && studentsPage.text.includes('Promote selected students'), `status ${studentsPage.status}`);

  // ---- Promotion engine (temporary students only) ----
  const rows = [
    { admission_no: `PC-PR-${tag}-P4`, first_name: 'Promo', surname: `P4${tag}`, class_name: 'Primary 4', division: 'nursery_primary', status: 'active' },
    { admission_no: `PC-PR-${tag}-P6`, first_name: 'Promo', surname: `P6${tag}`, class_name: 'Primary 6', division: 'nursery_primary', status: 'active' },
    { admission_no: `PC-PR-${tag}-N2`, first_name: 'Promo', surname: `N2${tag}`, class_name: 'Nursery 2', division: 'nursery_primary', status: 'active' },
    { admission_no: `PC-PR-${tag}-SS3`, first_name: 'Promo', surname: `SS3${tag}`, class_name: 'SS 3', division: 'high_school', status: 'active' },
    { admission_no: `PC-PR-${tag}-J1`, first_name: 'Promo', surname: `J1${tag}`, class_name: 'JSS 1', division: 'high_school', status: 'active' },
  ];
  const { data: inserted, error: insertError } = await admin
    .from('students')
    .insert(rows)
    .select('id, admission_no, class_name, division, status');
  if (insertError) throw new Error(`insert temp students: ${insertError.message}`);
  const byKey = Object.fromEntries(inserted.map((r) => [r.admission_no.split('-').pop(), r]));
  ids.push(...inserted.map((r) => r.id));

  const r1 = await primaryAdmin.rpc('promote_students', {
    p_student_ids: [byKey.P4.id, byKey.P6.id, byKey.N2.id],
    p_target_session: targetSession,
  });
  check('Primary admin promotes Nursery 2, Primary 4 and Primary 6', !r1.error && r1.data?.ok === true && r1.data.updated.length === 3, r1.error?.message || `updated ${r1.data?.updated?.length}`);
  if (r1.error) throw new Error(`promotion setup failed: ${r1.error.message}`);
  const { data: after1 } = await admin
    .from('students')
    .select('id, admission_no, class_name, division, status, promotion_history, last_promoted_session, last_promotion_at')
    .in('id', [byKey.P4.id, byKey.P6.id, byKey.N2.id]);
  const map1 = Object.fromEntries(after1.map((r) => [r.id, r]));
  check('Primary 4 promoted to Primary 5 with history', map1[byKey.P4.id].class_name === 'Primary 5' && map1[byKey.P4.id].division === 'nursery_primary' && map1[byKey.P4.id].promotion_history.length === 1);
  check('Nursery 2 promoted to Primary 1', map1[byKey.N2.id].class_name === 'Primary 1' && map1[byKey.N2.id].division === 'nursery_primary');
  check('Primary 6 promoted to JSS 1 and moves to High School', map1[byKey.P6.id].class_name === 'JSS 1' && map1[byKey.P6.id].division === 'high_school' && map1[byKey.P6.id].promotion_history[0].toDivision === 'high_school');
  check('Promotion history records session, outcome and actor', map1[byKey.P4.id].promotion_history[0].session === targetSession && map1[byKey.P4.id].promotion_history[0].outcome === 'Promoted' && Boolean(map1[byKey.P4.id].promotion_history[0].byEmail) && map1[byKey.P4.id].last_promoted_session === targetSession);

  const r2 = await primaryAdmin.rpc('promote_students', { p_student_ids: [byKey.P4.id], p_target_session: targetSession });
  check('Same pupil cannot be promoted twice for the same session', !r2.error && r2.data?.updated?.length === 0 && r2.data?.skipped?.length === 1 && /already/i.test(r2.data.skipped[0].reason || ''), JSON.stringify(r2.data?.skipped || r2.error?.message));

  const r3 = await primaryAdmin.rpc('promote_students', { p_student_ids: [byKey.SS3.id], p_target_session: targetSession });
  check('Section-scoped admin cannot promote another section', Boolean(r3.error) && /not allowed/i.test(r3.error.message), r3.error?.message || 'no error');

  const r4 = await primaryTeacher.rpc('promote_students', { p_student_ids: [byKey.N2.id], p_target_session: targetSession });
  check('Teacher role cannot promote students', Boolean(r4.error) && /not allowed/i.test(r4.error.message), r4.error?.message || 'no error');

  const r5 = await highAdmin.rpc('promote_students', { p_student_ids: [byKey.SS3.id, byKey.J1.id], p_target_session: targetSession });
  check('High admin promotes JSS 1 and graduates SS 3', !r5.error && r5.data?.ok === true && r5.data.updated.length === 2, r5.error?.message || `updated ${r5.data?.updated?.length}`);
  if (r5.error) throw new Error(`high admin promotion failed: ${r5.error.message}`);
  const { data: after2 } = await admin
    .from('students')
    .select('id, class_name, division, status, graduated_at, promotion_history, last_promoted_session')
    .in('id', [byKey.SS3.id, byKey.J1.id]);
  const map2 = Object.fromEntries(after2.map((r) => [r.id, r]));
  check('JSS 1 promoted to JSS 2 in High School', map2[byKey.J1.id].class_name === 'JSS 2' && map2[byKey.J1.id].division === 'high_school' && map2[byKey.J1.id].status === 'active');
  check('SS 3 marked Graduated with date and keeps class for records', map2[byKey.SS3.id].class_name === 'SS 3' && map2[byKey.SS3.id].status === 'graduated' && Boolean(map2[byKey.SS3.id].graduated_at) && map2[byKey.SS3.id].promotion_history[0].outcome === 'Graduated');

  const r6 = await su.rpc('promote_students', { p_student_ids: [byKey.P4.id], p_target_session: '2098/2099' });
  check('Super admin can promote across sections', !r6.error && r6.data?.ok === true && r6.data.updated.length === 1 && r6.data.updated[0].toClass === 'Primary 6', r6.error?.message || JSON.stringify(r6.data?.updated?.[0]));

  const afterPage = await page(`/portal/students?q=${encodeURIComponent(`P6${tag}`)}`, superCookie);
  check('Students page shows latest promotion entry', afterPage.status === 200 && afterPage.text.includes('Promoted Primary 6') && afterPage.text.includes('JSS 1'), `status ${afterPage.status}`);
} catch (e) {
  failures += 1;
  console.log(`FAIL  unexpected error: ${e?.message || e}`);
} finally {
  if (ids.length) await admin.from('students').delete().in('id', ids);
}

console.log(failures === 0 ? '\nAll owner console / promotion checks passed.' : `\n${failures} check(s) failed.`);
process.exit(failures === 0 ? 0 : 1);
