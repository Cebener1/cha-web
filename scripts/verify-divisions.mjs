// Verifies the two school sections (Nursery & Primary / High School) in the
// Creative Hands Academy portal against a running app.
//
// Usage: node scripts/verify-divisions.mjs [baseUrl]
// Requires seeded demo accounts (scripts/seed-demo.mjs) and .env.local.
// Read-only except for one temporary assignment row it creates and removes.

import { readFileSync, existsSync } from 'node:fs';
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
if (!url || !anonKey || !serviceKey) {
  console.error('Missing Supabase env vars.');
  process.exit(1);
}
if (!PASSWORD) {
  console.error('Demo password not found. Set CHA_DEMO_PASSWORD or keep the git-ignored DEMO_ACCOUNTS.txt from scripts/seed-demo.mjs.');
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
  const { error } = await supabase.auth.signInWithPassword({ email, password: PASSWORD });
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
  const text = await res.text();
  return { status: res.status, location: res.headers.get('location') ?? '', text };
}

async function main() {
  // 0. Public theme / sections / logo (also confirms deployed assets).
  const home = await page('/', '');
  check('Home page loads', home.status === 200, `status ${home.status}`);
  check('Home has pre-paint theme script', home.text.includes('cha-theme'));
  check('Home has a day/night toggle', /Switch to (night|day) mode/.test(home.text));
  check('Home uses the school logo asset', home.text.includes('/assets/cha/logo.jpg'));
  check('Home names both school sections', home.text.includes('Nursery') && home.text.includes('High School'));

  // 1. Section-scoped teacher (Nursery & Primary).
  const primaryCookie = await cookieFor('primary.teacher@cha.com.ng');
  const ptStudents = await page('/portal/students', primaryCookie);
  check('Primary teacher can open students page', ptStudents.status === 200, `status ${ptStudents.status}`);
  check('Primary teacher sees Primary 4 pupil', ptStudents.text.includes('>CHA/2026/001<'));
  check('Primary teacher does not see High School pupil', !ptStudents.text.includes('>CHA/2026/003<'));
  check('Primary teacher has no section switcher', !ptStudents.text.includes('aria-label="School section"'));

  const ptAnn = await page('/portal/announcements', primaryCookie);
  check('Primary teacher sees Primary announcement', ptAnn.text.includes('Primary Section Reading Challenge Begins'));
  check('Primary teacher sees whole-school announcement', ptAnn.text.includes('First Term Resumption and Orientation'));
  check('Primary teacher does not see High School announcement', !ptAnn.text.includes('JSS 3 and SS 3 Mock Examination Timetable'));

  const ptTimetable = await page('/portal/timetable', primaryCookie);
  check('Primary teacher timetable shows Primary 4', ptTimetable.text.includes('Primary 4'));
  check('Primary teacher timetable hides JSS 2', !ptTimetable.text.includes('JSS 2'));

  const ptTeam = await page('/portal/team', primaryCookie);
  check('Primary teacher cannot open team management', [307, 302, 303].includes(ptTeam.status) || ptTeam.text.includes('do not have permission'), `status ${ptTeam.status}`);

  // 2. Whole-school administrator can switch sections.
  const adminCookie = await cookieFor('admin@cha.com.ng');
  const adminAll = await page('/portal/students', adminCookie);
  check('Whole-school admin sees both sections by default', adminAll.status === 200 && adminAll.text.includes('>CHA/2026/001<') && adminAll.text.includes('>CHA/2026/003<'));
  check('Whole-school admin has section switcher', adminAll.text.includes('aria-label="School section"'));

  const adminNursery = await page('/portal/students', `${adminCookie}; cha_portal_division=nursery_primary`);
  check('Whole-school admin in Nursery & Primary sees only that section', adminNursery.status === 200 && adminNursery.text.includes('>CHA/2026/001<') && !adminNursery.text.includes('>CHA/2026/003<'));

  const adminHigh = await page('/portal/students', `${adminCookie}; cha_portal_division=high_school`);
  check('Whole-school admin in High School sees only that section', adminHigh.status === 200 && adminHigh.text.includes('>CHA/2026/003<') && !adminHigh.text.includes('>CHA/2026/001<'));

  const adminHighAnn = await page('/portal/announcements', `${adminCookie}; cha_portal_division=high_school`);
  check('High School view shows High School announcement', adminHighAnn.text.includes('JSS 3 and SS 3 Mock Examination Timetable'));
  check('High School view hides Primary-only announcement', !adminHighAnn.text.includes('Primary Section Reading Challenge Begins'));

  // 2b. Fee balances only include categories for the student's own section
  // (plus whole-school "all" categories), even when the page is viewed as a
  // whole-school administrator and the API loads every fee category.
  const aisha = await admin
    .from('students')
    .select('id, class_name, division')
    .eq('admission_no', 'CHA/2026/004')
    .maybeSingle();
  const feeCats = await admin.from('fee_categories').select('amount, is_active, class_name, division');
  const aishaPaid = aisha.data
    ? await admin.from('payments').select('amount').eq('student_id', aisha.data.id).eq('status', 'completed')
    : { data: [] };
  if (aisha.data) {
    const classApplicable = (feeCats.data ?? []).filter(
      (c) => c.is_active && (!c.class_name || c.class_name === aisha.data.class_name),
    );
    const sectionApplicable = classApplicable.filter(
      (c) => !c.division || c.division === 'all' || c.division === aisha.data.division,
    );
    const paidTotal = (aishaPaid.data ?? []).reduce((sum, p) => sum + Number(p.amount || 0), 0);
    const expected = Math.max(0, sectionApplicable.reduce((sum, c) => sum + Number(c.amount || 0), 0) - paidTotal);
    const crossSection = Math.max(0, classApplicable.reduce((sum, c) => sum + Number(c.amount || 0), 0) - paidTotal);
    const expectedText = `${expected.toLocaleString('en-NG')} owing`;
    const crossSectionText = `${crossSection.toLocaleString('en-NG')} owing`;
    for (const [label, cookie] of [
      ['Whole-school admin (All sections)', adminCookie],
      ['Whole-school admin (High School)', `${adminCookie}; cha_portal_division=high_school`],
    ]) {
      const fees = await page('/portal/fees?q=Aisha', cookie);
      check(
        `${label} fees page shows Aisha balance without other-section fees`,
        fees.status === 200 && fees.text.includes('CHA/2026/004') && fees.text.includes(expectedText),
        `status ${fees.status}, expected "${expectedText}"`,
      );
      if (crossSection > expected) {
        check(
          `${label} fees page does not add other-section fees to Aisha`,
          !fees.text.includes(crossSectionText),
          `unexpected "${crossSectionText}"`,
        );
      }
    }
  } else {
    check('Aisha (High School) demo student exists for fee-section check', false, 'CHA/2026/004 not found');
  }

  // 3. Section-scoped administrators are pinned to their own section.
  const primaryAdminCookie = await cookieFor('primary.admin@cha.com.ng');
  const paStudents = await page('/portal/students', primaryAdminCookie);
  check('Primary admin is pinned to Nursery & Primary', paStudents.status === 200 && paStudents.text.includes('>CHA/2026/001<') && !paStudents.text.includes('>CHA/2026/003<'));
  check('Primary admin has no section switcher', !paStudents.text.includes('aria-label="School section"'));
  const paTeam = await page('/portal/team', primaryAdminCookie);
  check('Primary admin sees Primary teacher in team list', paTeam.status === 200 && paTeam.text.includes('primary.teacher@cha.com.ng'));
  check('Primary admin does not see High School teacher in team list', !paTeam.text.includes('high.teacher@cha.com.ng'));

  const highAdminCookie = await cookieFor('high.admin@cha.com.ng');
  const haStudents = await page('/portal/students', highAdminCookie);
  check('High admin is pinned to High School', haStudents.status === 200 && haStudents.text.includes('>CHA/2026/003<') && !haStudents.text.includes('>CHA/2026/001<'));

  // 4. Database write guard for section-scoped staff using direct REST.
  const teacherClient = createClient(url, anonKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: signIn, error: signInError } = await teacherClient.auth.signInWithPassword({
    email: 'primary.teacher@cha.com.ng',
    password: PASSWORD,
  });
  check('Primary teacher can sign in for REST guard test', !signInError && Boolean(signIn.session), signInError?.message ?? '');

  const teacherId = signIn?.user?.id ?? null;
  const baseRow = {
    title: `Division guard test ${Date.now()}`,
    instructions: 'Temporary automated test row.',
    subject: 'Mathematics',
    class_name: 'Primary 4',
    teacher_name: 'Primary Teacher',
    due_date: new Date(Date.now() + 7 * 86400_000).toISOString(),
    points: 5,
    allow_file_upload: false,
    published: false,
    questions: [],
    created_by: teacherId,
  };

  const blocked = await teacherClient
    .from('assignments')
    .insert({ ...baseRow, title: `${baseRow.title} blocked`, division: 'high_school' })
    .select('id');
  check(
    'Section-scoped teacher cannot insert High School assignment via REST',
    Boolean(blocked.error) && /assigned school section/i.test(blocked.error.message),
    blocked.error?.message ?? 'insert unexpectedly succeeded',
  );
  if (blocked.data?.length) await admin.from('assignments').delete().in('id', blocked.data.map((r) => r.id));

  const coerced = await teacherClient
    .from('assignments')
    .insert({ ...baseRow, title: `${baseRow.title} allowed`, division: 'all' })
    .select('id, division');
  check(
    'Whole-school ("all") row written by section staff is coerced to their section',
    !coerced.error && coerced.data?.[0]?.division === 'nursery_primary',
    coerced.error?.message ?? `division=${coerced.data?.[0]?.division ?? 'none'}`,
  );
  if (coerced.data?.length) await admin.from('assignments').delete().in('id', coerced.data.map((r) => r.id));

  // 5. Demo accounts file (local only).
  const accountsFile = resolve(process.cwd(), 'DEMO_ACCOUNTS.txt');
  const fileText = existsSync(accountsFile) ? readFileSync(accountsFile, 'utf8') : '';
  check('DEMO_ACCOUNTS.txt exists with demo emails', ['superadmin@cha.com.ng', 'primary.teacher@cha.com.ng', 'high.admin@cha.com.ng'].every((e) => fileText.includes(e)));
}

main()
  .catch((err) => {
    failures += 1;
    console.error('verify-divisions failed:', err.message);
  })
  .finally(() => {
    console.log(failures === 0 ? '\nAll division checks passed.' : `\n${failures} division check(s) failed.`);
    process.exit(failures === 0 ? 0 : 1);
  });
