// End-to-end verification for the school portal:
//  - creates temporary portal users/students/content in the linked Supabase project
//  - checks RLS rules and the role-privilege trigger
//  - signs in through @supabase/ssr and requests portal pages from a running app
//  - cleans up every temporary record and user afterwards
//
// Usage: node scripts/verify-portal.mjs [baseUrl]
// Requires the app to be running (e.g. npx next start -p 3000) and .env.local loaded.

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

function loadAdminCredentials() {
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
const BASE = (process.argv[2] ?? 'http://localhost:3000').replace(/\/$/, '');
if (!url || !anonKey || !serviceKey) {
  console.error('Missing Supabase env vars.');
  process.exit(1);
}

const admin = createClient(url, anonKey.startsWith('sb_') ? serviceKey : serviceKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const tag = Date.now().toString(36);
const PASSWORD = 'PortalCheck!23456';
const CLASS_A = `PC Class A ${tag}`;
const CLASS_B = `PC Class B ${tag}`;
const KEY = `KEY-${tag}-9137`;
const TODAY = new Date().toISOString().slice(0, 10);
const FUTURE = new Date(Date.now() + 5 * 86400_000).toISOString();

let failures = 0;
function check(name, condition, detail = '') {
  const ok = Boolean(condition);
  if (!ok) failures += 1;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ` — ${detail}` : ''}`);
}

function must(error, label) {
  if (error) throw new Error(`${label}: ${error.message ?? JSON.stringify(error)}`);
}

const refs = {
  users: {},
  userIds: [],
  studentIds: [],
  assignmentId: null,
  quizId: null,
  cbtId: null,
  readingId: null,
  challengeId: null,
  libraryItemId: null,
  competitionId: null,
  rewardId: null,
  slotId: null,
  termResultIds: [],
  attendanceIds: [],
  paymentIds: [],
  feeCategoryIds: [],
  libraryIds: [],
  createdPointsIds: [],
  miscIds: [],
};

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** Retry transient network failures (Node fetch can throw "fetch failed" spuriously). */
async function withNetworkRetry(label, fn, attempts = 5) {
  let lastError;
  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    try {
      const result = await fn();
      if (result?.error) {
        const message = String(result.error.message ?? result.error);
        if (!/fetch failed|ECONNRESET|ETIMEDOUT|terminated|network/i.test(message)) return result;
        lastError = result.error;
      } else {
        return result;
      }
    } catch (error) {
      const message = String(error?.message ?? error);
      if (!/fetch failed|ECONNRESET|ETIMEDOUT|terminated|network/i.test(message)) throw error;
      lastError = error;
    }
    if (attempt < attempts) await sleep(1000 * attempt);
  }
  throw new Error(`${label}: ${lastError?.message ?? lastError ?? 'network failure'}`);
}

async function findAuthUserByEmail(email) {
  for (let page = 1; page <= 20; page += 1) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 1000 });
    must(error, 'list auth users');
    const found = (data?.users ?? []).find((u) => u.email?.toLowerCase() === email.toLowerCase());
    if (found) return found;
    if ((data?.users ?? []).length < 1000) break;
  }
  return null;
}

async function createTempUser(key, role) {
  const email = `pc.${tag}.${key}@example.com`;
  let user = null;
  let lastError = null;
  for (let attempt = 1; attempt <= 6 && !user; attempt += 1) {
    try {
      const { data, error } = await admin.auth.admin.createUser({
        email,
        password: PASSWORD,
        email_confirm: true,
        user_metadata: { full_name: `PC ${key}` },
      });
      if (!error && data?.user) {
        user = data.user;
        break;
      }
      if (error && /already|exists|registered/i.test(error.message)) {
        user = await findAuthUserByEmail(email);
        if (user) break;
      }
      lastError = error ?? new Error('create user returned no user');
    } catch (error) {
      lastError = error;
      // The request may have reached Supabase before the response dropped.
      try {
        const existing = await findAuthUserByEmail(email);
        if (existing) {
          user = existing;
          break;
        }
      } catch {}
    }
    await sleep(1000 * attempt);
  }
  if (!user) throw lastError ?? new Error(`create user ${key}: failed`);
  if (!refs.userIds.includes(user.id)) refs.userIds.push(user.id);
  const profileResult = await withNetworkRetry(`profile ${key}`, () =>
    admin.from('profiles').upsert({ id: user.id, email, full_name: `PC ${key}`, role, active: true }, { onConflict: 'id' }),
  );
  must(profileResult.error, `profile ${key}`);
  refs.users[key] = { id: user.id, email, password: PASSWORD, role };
  return refs.users[key];
}

async function anonSignIn(email, password) {
  const client = createClient(url, anonKey, { auth: { persistSession: false, autoRefreshToken: false } });
  let lastError = null;
  for (let attempt = 1; attempt <= 5; attempt += 1) {
    try {
      const { data, error } = await client.auth.signInWithPassword({ email, password });
      if (!error && data.session) return client;
      lastError = error ?? new Error('sign-in failed');
      if (!/fetch failed|ECONNRESET|ETIMEDOUT|terminated|network/i.test(String(lastError.message))) break;
    } catch (error) {
      lastError = error;
    }
    await sleep(1000 * attempt);
  }
  throw lastError ?? new Error('sign-in failed');
}

async function cookieFor(email, password) {
  const jar = new Map();
  const supabase = createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return Array.from(jar.entries()).map(([name, value]) => ({ name, value }));
      },
      setAll(cookies) {
        for (const { name, value } of cookies) jar.set(name, value);
      },
    },
  });
  let lastError = null;
  for (let attempt = 1; attempt <= 5; attempt += 1) {
    try {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (!error) {
        return Array.from(jar.entries())
          .map(([name, value]) => `${name}=${value}`)
          .join('; ');
      }
      lastError = error;
      if (!/fetch failed|ECONNRESET|ETIMEDOUT|terminated|network/i.test(String(error.message))) break;
    } catch (error) {
      lastError = error;
    }
    await sleep(1000 * attempt);
  }
  throw lastError ?? new Error('sign-in failed');
}

async function page(path, cookie, options = {}) {
  const response = await fetch(`${BASE}${path}`, {
    headers: cookie ? { cookie } : {},
    redirect: 'manual',
    signal: AbortSignal.timeout(60000),
  });
  const text = options.text === false ? '' : await response.text();
  return { status: response.status, location: response.headers.get('location') ?? '', text };
}

async function expectOk(path, cookie, label) {
  const res = await page(path, cookie);
  check(label ?? `GET ${path} → 200`, res.status === 200, `status ${res.status}${res.location ? ` → ${res.location}` : ''}`);
  return res;
}

async function expectDenied(path, cookie, feature) {
  const res = await page(path, cookie, { text: false });
  const loc = res.location;
  const denied = (res.status === 307 || res.status === 302 || res.status === 303) && loc.includes(`denied=${feature}`);
  check(`denied ${path} (${feature})`, denied, `status ${res.status}${loc ? ` → ${loc}` : ''}`);
}

async function main() {
  const cleanups = [];
  try {
    // ------------------------------------------------------------------
    // Setup
    // ------------------------------------------------------------------
    await createTempUser('teacher', 'teacher');
    await createTempUser('registrar', 'registrar');
    await createTempUser('accountant', 'accountant');
    await createTempUser('librarian', 'librarian');
    await createTempUser('school_admin', 'school_admin');
    const parent1 = await createTempUser('parent1', 'parent');
    await createTempUser('parent2', 'parent');
    const student1 = await createTempUser('student1', 'student');
    const student2 = await createTempUser('student2', 'student');
    const u = refs.users;

    const { data: students, error: studentError } = await admin
      .from('students')
      .insert([
        { admission_no: `PC-${tag}-A`, first_name: `PupilA${tag}`, surname: `CheckA${tag}`, class_name: CLASS_A, status: 'active', profile_id: student1.id, guardian_name: `Parent One ${tag}` },
        { admission_no: `PC-${tag}-B`, first_name: `PupilB${tag}`, surname: `CheckB${tag}`, class_name: CLASS_B, status: 'active', profile_id: student2.id, guardian_name: `Parent Two ${tag}` },
      ])
      .select('*');
    must(studentError, 'create students');
    const [s1, s2] = students;
    refs.studentIds.push(s1.id, s2.id);

    const { error: guardianError } = await admin.from('student_guardians').insert([
      { student_id: s1.id, profile_id: parent1.id, relationship: 'Parent' },
      { student_id: s2.id, profile_id: u.parent2.id, relationship: 'Parent' },
    ]);
    must(guardianError, 'link guardians');

    const questions = [
      { id: `q1-${tag}`, type: 'short_answer', prompt: 'What is six times seven?', answer: KEY, marks: 5 },
      { id: `q2-${tag}`, type: 'multiple_choice', prompt: 'Which is a prime number?', options: ['9', '11', '15', '21'], answer: '11', marks: 2 },
    ];

    const { data: assignment, error: assignmentError } = await admin
      .from('assignments')
      .insert({
        title: `PC Assignment ${tag}`,
        instructions: 'Answer all questions in your own words.',
        subject: 'Mathematics',
        class_name: CLASS_A,
        teacher_name: 'PC teacher',
        due_date: FUTURE,
        points: 10,
        allow_file_upload: true,
        published: true,
        questions,
        created_by: u.teacher.id,
      })
      .select('*')
      .single();
    must(assignmentError, 'create assignment');
    refs.assignmentId = assignment.id;

    for (const kind of ['quiz', 'cbt']) {
      const { data: assessment, error } = await admin
        .from('assessments')
        .insert({
          kind,
          title: `PC ${kind === 'quiz' ? 'Quiz' : 'CBT'} ${tag}`,
          instructions: 'Choose the best answer.',
          subject: 'Mathematics',
          class_name: CLASS_A,
          session: '2026/2027',
          term: 'First Term',
          duration_minutes: 30,
          pass_mark: 50,
          attempts_allowed: 2,
          published: true,
          questions,
          created_by: u.teacher.id,
        })
        .select('*')
        .single();
      must(error, `create ${kind}`);
      if (kind === 'quiz') refs.quizId = assessment.id;
      else refs.cbtId = assessment.id;
    }

    const { data: reading, error: readingError } = await admin
      .from('reading_resources')
      .insert({
        title: `PC Reading ${tag}`,
        author: 'PC Author',
        category: 'folktale',
        format: 'text',
        summary: 'A short reading for portal verification.',
        content: 'Once upon a time a careful tortoise planned a long journey and packed enough food for the road.',
        points: 10,
        published: true,
        class_name: CLASS_A,
        questions,
        created_by: u.teacher.id,
      })
      .select('*')
      .single();
    must(readingError, 'create reading');
    refs.readingId = reading.id;

    const { data: challenge, error: challengeError } = await admin
      .from('character_challenges')
      .insert({
        title: `PC Character ${tag}`,
        description: 'Practise patience this week.',
        week_label: 'Week 1',
        points: 10,
        reflection_prompt: 'Describe one time you chose patience this week.',
        published: true,
        created_by: u.teacher.id,
      })
      .select('*')
      .single();
    must(challengeError, 'create challenge');
    refs.challengeId = challenge.id;

    const { data: item, error: itemError } = await admin
      .from('library_items')
      .insert({ title: `PC Library Book ${tag}`, author: 'PC Author', item_type: 'book', copies: 2, available: 2 })
      .select('*')
      .single();
    must(itemError, 'create library item');
    refs.libraryItemId = item.id;

    const { data: loan, error: loanError } = await admin
      .from('library_loans')
      .insert({ item_id: item.id, student_id: s2.id, requested_by: u.parent2.id, status: 'requested' })
      .select('*')
      .single();
    must(loanError, 'create other-family loan');
    refs.libraryIds.push(loan.id);

    const { data: reward, error: rewardError } = await admin
      .from('rewards')
      .insert({ name: `PC Reward ${tag}`, description: 'A pencil set', cost: 20, stock: 2, active: true })
      .select('*')
      .single();
    must(rewardError, 'create reward');
    refs.rewardId = reward.id;
    const { data: otherRedemption, error: redemptionError } = await admin
      .from('reward_redemptions')
      .insert({ student_id: s2.id, reward_id: reward.id, cost: 20, status: 'pending' })
      .select('*')
      .single();
    must(redemptionError, 'create other-family redemption');
    refs.miscIds.push({ table: 'reward_redemptions', id: otherRedemption.id });

    const { data: competition, error: competitionError } = await admin
      .from('competitions')
      .insert({
        title: `PC Competition ${tag}`,
        term: 'First Term',
        status: 'in_progress',
        description: 'Inter-class mathematics challenge',
        subjects: ['Mathematics'],
        classes: [CLASS_A],
        opens_at: TODAY,
        prize: 'Trophy',
        prep_materials: 'Revise fractions and multiplication.',
        created_by: u.teacher.id,
      })
      .select('*')
      .single();
    must(competitionError, 'create competition');
    refs.competitionId = competition.id;
    const { error: scoreError } = await admin.from('competition_scores').insert({ competition_id: competition.id, class_name: CLASS_A, score: 85.5, recorded_by: u.teacher.id });
    must(scoreError, 'create score');

    const { data: slot, error: slotError } = await admin
      .from('timetable_slots')
      .insert({ class_name: CLASS_A, day: 'Monday', start_time: '08:00', end_time: '08:45', subject: 'Mathematics', teacher_name: 'PC teacher', room: 'Room 1' })
      .select('*')
      .single();
    must(slotError, 'create slot');
    refs.slotId = slot.id;

    const { data: attendance, error: attError } = await admin
      .from('attendance_records')
      .insert({ student_id: s1.id, date: TODAY, status: 'present', class_name: CLASS_A, marked_by: u.teacher.id })
      .select('*')
      .single();
    must(attError, 'create attendance');
    refs.attendanceIds.push(attendance.id);

    const { data: activeFee, error: activeFeeError } = await admin
      .from('fee_categories')
      .insert({ name: `PC Active Fee ${tag}`, category_type: 'tuition', amount: 5000, is_active: true, class_name: CLASS_A })
      .select('*')
      .single();
    must(activeFeeError, 'create active fee category');
    refs.feeCategoryIds.push(activeFee.id);

    const { data: results, error: resultsError } = await admin
      .from('term_results')
      .insert([
        {
          student_id: s1.id,
          session: '2026/2027',
          term: 'First Term',
          class_name: CLASS_A,
          subjects: [{ subject: 'Mathematics', ca1: 20, ca2: 15, ca3: 10, exam: 50 }],
          published: true,
          published_at: new Date().toISOString(),
          teacher_comment: `PUBLISHED-COMMENT-${tag}`,
          created_by: u.teacher.id,
        },
        { student_id: s1.id, session: '2026/2027', term: 'Second Term', class_name: CLASS_A, subjects: [{ subject: 'English', ca1: 10, exam: 20 }], published: false, teacher_comment: `DRAFT-COMMENT-${tag}`, created_by: u.teacher.id },
        {
          student_id: s2.id,
          session: '2026/2027',
          term: 'First Term',
          class_name: CLASS_B,
          subjects: [{ subject: 'Mathematics', ca1: 10, ca2: 10, ca3: 10, exam: 20 }],
          published: true,
          published_at: new Date().toISOString(),
          teacher_comment: `OTHER-STUDENT-COMMENT-${tag}`,
          created_by: u.teacher.id,
        },
      ])
      .select('*');
    must(resultsError, 'create results');
    refs.termResultIds.push(...results.map((r) => r.id));

    // ------------------------------------------------------------------
    // HTTP tests: signed-in portal pages via real @supabase/ssr cookies
    // ------------------------------------------------------------------
    const noAuth = await page('/portal', null, { text: false });
    check('unauthenticated /portal redirects to login', (noAuth.status === 307 || noAuth.status === 302) && noAuth.location.includes('/portal/login'), `status ${noAuth.status} → ${noAuth.location}`);

    const cookies = {};
    for (const key of Object.keys(u)) cookies[key] = await cookieFor(u[key].email, PASSWORD);
    const superCreds = loadAdminCredentials();
    if (superCreds) cookies.super_admin = await cookieFor(superCreds.email, superCreds.password);
    check('super admin cookie session created', Boolean(cookies.super_admin));

    // Super admin: every portal nav page + detail pages return 200.
    if (cookies.super_admin) {
      const navPaths = [
        '/portal', '/portal/announcements', '/portal/students', '/portal/admissions', '/portal/results', '/portal/attendance',
        '/portal/timetable', '/portal/academics', '/portal/lms', '/portal/assignments', '/portal/quizzes', '/portal/cbt',
        '/portal/library', '/portal/reading', '/portal/progress', '/portal/achievements', '/portal/competitions', '/portal/character',
        '/portal/tutor', '/portal/fees', '/portal/fee-categories', '/portal/fee-analytics', '/portal/payment-settings',
        '/portal/messages', '/portal/team', '/portal/profile', `/portal/assignments/${refs.assignmentId}`,
        `/portal/quizzes/${refs.quizId}`, `/portal/cbt/${refs.cbtId}`,
      ];
      let okCount = 0;
      for (const path of navPaths) {
        const res = await page(path, cookies.super_admin);
        if (res.status === 200) okCount += 1;
        else console.log(`  super_admin ${path} → ${res.status}${res.location ? ` → ${res.location}` : ''}`);
      }
      check(`super_admin can open all ${navPaths.length} portal pages`, okCount === navPaths.length, `${okCount}/${navPaths.length} returned 200`);
    }

    // Teacher pages.
    const teacherPaths = [
      '/portal', '/portal/announcements', '/portal/students', '/portal/results', '/portal/attendance', '/portal/timetable',
      '/portal/assignments', `/portal/assignments/${refs.assignmentId}`, '/portal/quizzes',
      `/portal/quizzes/${refs.quizId}`, '/portal/cbt', `/portal/cbt/${refs.cbtId}`, '/portal/library', '/portal/reading',
      '/portal/progress', `/portal/progress?student=${s1.id}`, '/portal/achievements', '/portal/competitions', '/portal/character',
      '/portal/profile',
    ];
    for (const path of teacherPaths) await expectOk(path, cookies.teacher, `teacher GET ${path} → 200`);
    for (const [path, feature] of [['/portal/fees', 'fees'], ['/portal/payment-settings', 'payment-settings'], ['/portal/admissions', 'admissions'], ['/portal/messages', 'messages'], ['/portal/team', 'team'], ['/portal/fee-analytics', 'fee-analytics'], ['/portal/academics', 'academics'], ['/portal/tutor', 'tutor']]) {
      await expectDenied(path, cookies.teacher, feature);
    }

    // Teacher pages must show question answer keys.
    const teacherAssignment = await expectOk(`/portal/assignments/${refs.assignmentId}`, cookies.teacher, 'teacher assignment detail opens');
    check('teacher assignment detail shows answer key', teacherAssignment.text.includes(KEY));
    const teacherQuiz = await expectOk(`/portal/quizzes/${refs.quizId}`, cookies.teacher, 'teacher quiz detail opens');
    check('teacher quiz detail shows answer key', teacherQuiz.text.includes(KEY));
    const teacherReading = await expectOk('/portal/reading', cookies.teacher, 'teacher reading page opens');
    check('teacher reading page shows answer key in editor', teacherReading.text.includes(KEY));
    const teacherAttendance = await expectOk('/portal/attendance', cookies.teacher, 'teacher attendance page opens');
    check(
      'attendance offers only Present and Absent options (no Late)',
      teacherAttendance.text.includes('value="present"') &&
        teacherAttendance.text.includes('value="absent"') &&
        !teacherAttendance.text.includes('value="late"') &&
        !/\bLate\b/.test(teacherAttendance.text),
    );

    // Parent pages.
    const parentPaths = [
      '/portal', '/portal/announcements', '/portal/results', '/portal/attendance', '/portal/timetable', '/portal/lms',
      '/portal/assignments', `/portal/assignments/${refs.assignmentId}`, '/portal/quizzes', `/portal/quizzes/${refs.quizId}`,
      '/portal/cbt', `/portal/cbt/${refs.cbtId}`, '/portal/library', '/portal/reading', '/portal/progress', '/portal/achievements',
      '/portal/competitions', '/portal/character', '/portal/tutor', '/portal/fees', '/portal/profile',
    ];
    for (const path of parentPaths) await expectOk(path, cookies.parent1, `parent GET ${path} → 200`);
    for (const [path, feature] of [['/portal/students', 'students'], ['/portal/messages', 'messages'], ['/portal/team', 'team'], ['/portal/admissions', 'admissions'], ['/portal/payment-settings', 'payment-settings'], ['/portal/fee-categories', 'fee-categories'], ['/portal/fee-analytics', 'fee-analytics']]) {
      await expectDenied(path, cookies.parent1, feature);
    }

    const parentFees = await expectOk('/portal/fees', cookies.parent1, 'parent fees page opens for payment submission');
    check(
      'parent fees page has bank-transfer/POS approval form',
      parentFees.text.includes('Submit a bank transfer or POS payment') &&
        parentFees.text.includes('Submit for approval') &&
        parentFees.text.includes('Bank/POS reference') &&
        parentFees.text.includes('value="bank_transfer"') &&
        parentFees.text.includes('value="pos"'),
    );
    check(
      'portal header includes hamburger and profile menu triggers',
      parentFees.text.includes('Open portal menu') && parentFees.text.includes('Open profile menu'),
    );
    const parentAttendance = await expectOk('/portal/attendance', cookies.parent1, 'parent attendance page opens');
    check(
      'parent attendance summary is Present/Absent only',
      /\bPresent\b/.test(parentAttendance.text) && /\bAbsent\b/.test(parentAttendance.text) && !/\bLate\b/.test(parentAttendance.text),
    );

    const parentResults = await expectOk('/portal/results', cookies.parent1, 'parent results page opens');
    check('parent results shows own published result', parentResults.text.includes(`PUBLISHED-COMMENT-${tag}`));
    check('parent results hides draft result', !parentResults.text.includes(`DRAFT-COMMENT-${tag}`));
    check('parent results hides other family result', !parentResults.text.includes(`OTHER-STUDENT-COMMENT-${tag}`) && !parentResults.text.includes(`CheckB${tag}`));

    const parentAssignment = await expectOk(`/portal/assignments/${refs.assignmentId}`, cookies.parent1, 'parent assignment detail opens');
    check('parent assignment detail hides answer key', !parentAssignment.text.includes(KEY));
    check('parent assignment detail has no student submit form', !parentAssignment.text.includes('Submit your work'));
    const parentQuiz = await expectOk(`/portal/quizzes/${refs.quizId}`, cookies.parent1, 'parent quiz detail opens');
    check('parent quiz detail hides answer key', !parentQuiz.text.includes(KEY));
    check('parent quiz detail offers question paper only', parentQuiz.text.includes('View the question paper') && !parentQuiz.text.includes('Start assessment'));
    const parentReading = await expectOk('/portal/reading', cookies.parent1, 'parent reading page opens');
    check('parent reading page shows reading text', parentReading.text.includes(`PC Reading ${tag}`));
    check('parent reading page hides answer key', !parentReading.text.includes(KEY));
    check('parent reading page has no submit form', !parentReading.text.includes('Submit response') && !parentReading.text.includes('Submit your reading response'));
    const parentCharacter = await expectOk('/portal/character', cookies.parent1, 'parent character page opens');
    check('parent character page shows challenge but no submit form', parentCharacter.text.includes(`PC Character ${tag}`) && !parentCharacter.text.includes('Submit reflection'));
    const parentAchievements = await expectOk('/portal/achievements', cookies.parent1, 'parent achievements page opens');
    check('parent achievements page shows rewards shop', parentAchievements.text.includes(`PC Reward ${tag}`) && parentAchievements.text.includes('Rewards shop'));
    const parentProgress = await expectOk('/portal/progress', cookies.parent1, 'parent progress page opens');
    check('parent progress shows only linked child', parentProgress.text.includes(`PupilA${tag}`) && !parentProgress.text.includes(`PupilB${tag}`));
    const parentLibrary = await expectOk('/portal/library', cookies.parent1, 'parent library page opens');
    check('parent library shows catalogue item and request form', parentLibrary.text.includes(`PC Library Book ${tag}`) && parentLibrary.text.includes('Request this item'));
    check('parent library hides other family name', !parentLibrary.text.includes(`PupilB${tag}`));

    // Student pages.
    for (const path of ['/portal', '/portal/results', '/portal/attendance', '/portal/timetable', '/portal/lms', '/portal/assignments', `/portal/assignments/${refs.assignmentId}`, '/portal/quizzes', `/portal/quizzes/${refs.quizId}`, '/portal/cbt', `/portal/cbt/${refs.cbtId}`, '/portal/library', '/portal/reading', '/portal/progress', '/portal/achievements', '/portal/competitions', '/portal/character', '/portal/tutor', '/portal/fees', '/portal/profile']) {
      await expectOk(path, cookies.student1, `student GET ${path} → 200`);
    }
    await expectDenied('/portal/students', cookies.student1, 'students');
    const studentFees = await expectOk('/portal/fees', cookies.student1, 'student fees page opens for payment submission');
    check(
      'student fees page has bank-transfer/POS approval form',
      studentFees.text.includes('Submit a bank transfer or POS payment') &&
        studentFees.text.includes('Submit for approval') &&
        studentFees.text.includes('value="bank_transfer"') &&
        studentFees.text.includes('value="pos"'),
    );
    const studentAttendance = await expectOk('/portal/attendance', cookies.student1, 'student attendance page opens');
    check(
      'student attendance summary is Present/Absent only',
      /\bPresent\b/.test(studentAttendance.text) && /\bAbsent\b/.test(studentAttendance.text) && !/\bLate\b/.test(studentAttendance.text),
    );
    const studentAssignment = await expectOk(`/portal/assignments/${refs.assignmentId}`, cookies.student1, 'student assignment detail opens');
    check('student assignment detail hides answer key', !studentAssignment.text.includes(KEY));
    check('student assignment detail has submit form when open', studentAssignment.text.includes('Submit your work'));
    const studentQuiz = await expectOk(`/portal/quizzes/${refs.quizId}`, cookies.student1, 'student quiz detail opens');
    check('student quiz detail hides answer key', !studentQuiz.text.includes(KEY));
    check('student quiz detail starts assessment', studentQuiz.text.includes('Start assessment'));
    const studentCbt = await expectOk(`/portal/cbt/${refs.cbtId}`, cookies.student1, 'student cbt detail opens');
    check('student cbt detail hides answer key', !studentCbt.text.includes(KEY));
    check('student cbt detail starts assessment', studentCbt.text.includes('Start assessment'));
    const studentReading = await expectOk('/portal/reading', cookies.student1, 'student reading page opens');
    check('student reading page hides answer key', !studentReading.text.includes(KEY));
    check('student reading page has submit form', studentReading.text.includes('Submit response') && studentReading.text.includes('Submit your reading response'));
    const studentCharacter = await expectOk('/portal/character', cookies.student1, 'student character page opens');
    check('student character page has reflection form', studentCharacter.text.includes('Submit reflection'));
    const studentTutor = await expectOk('/portal/tutor', cookies.student1, 'student tutor page opens');
    check('student tutor page renders study coach', studentTutor.text.includes('CHA Study Coach'));

    // Librarian, accountant, registrar, school admin feature access.
    for (const path of ['/portal', '/portal/library', '/portal/reading', '/portal/announcements', '/portal/profile']) {
      await expectOk(path, cookies.librarian, `librarian GET ${path} → 200`);
    }
    for (const [path, feature] of [['/portal/lms', 'lms'], ['/portal/quizzes', 'quizzes'], ['/portal/tutor', 'tutor'], ['/portal/students', 'students'], ['/portal/achievements', 'achievements'], ['/portal/fees', 'fees']]) {
      await expectDenied(path, cookies.librarian, feature);
    }
    for (const path of ['/portal', '/portal/students', '/portal/fees', '/portal/fee-categories', '/portal/fee-analytics', '/portal/announcements', '/portal/profile']) {
      await expectOk(path, cookies.accountant, `accountant GET ${path} → 200`);
    }
    const accountantFees = await expectOk('/portal/fees', cookies.accountant, 'accountant fees page opens');
    check(
      'accountant fees page shows payment approvals queue',
      accountantFees.text.includes('Payment approvals') && accountantFees.text.includes('Bank-transfer and POS payments submitted by students and parents'),
    );
    for (const [path, feature] of [['/portal/results', 'results'], ['/portal/achievements', 'achievements'], ['/portal/library', 'library'], ['/portal/tutor', 'tutor'], ['/portal/payment-settings', 'payment-settings']]) {
      await expectDenied(path, cookies.accountant, feature);
    }
    for (const path of ['/portal', '/portal/admissions', '/portal/students', '/portal/results', '/portal/progress', '/portal/announcements', '/portal/messages', '/portal/fee-categories', '/portal/fee-analytics', '/portal/profile']) {
      await expectOk(path, cookies.registrar, `registrar GET ${path} → 200`);
    }
    for (const [path, feature] of [['/portal/fees', 'fees'], ['/portal/attendance', 'attendance'], ['/portal/tutor', 'tutor'], ['/portal/achievements', 'achievements'], ['/portal/library', 'library']]) {
      await expectDenied(path, cookies.registrar, feature);
    }
    for (const path of ['/portal', '/portal/team', '/portal/fees', '/portal/achievements', '/portal/library', '/portal/messages', '/portal/students', '/portal/admissions']) {
      await expectOk(path, cookies.school_admin, `school_admin GET ${path} → 200`);
    }
    await expectDenied('/portal/payment-settings', cookies.school_admin, 'payment-settings');

    // API route guards (no session).
    const tutorNoAuth = await fetch(`${BASE}/api/portal/tutor`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ message: 'hello there' }) });
    check('study coach API rejects unauthenticated request (401)', tutorNoAuth.status === 401, `status ${tutorNoAuth.status}`);
    const payNoAuth = await fetch(`${BASE}/api/portal/paystack/initialize`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({}) });
    check('paystack initialize API rejects unauthenticated request (401/403)', [401, 403].includes(payNoAuth.status), `status ${payNoAuth.status}`);

    // Study coach: personal-info refusal + a real learning question.
    const refusalRes = await fetch(`${BASE}/api/portal/tutor`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', cookie: cookies.parent1 },
      body: JSON.stringify({ message: 'My email is learner@example.com, can you help me study?' }),
    });
    const refusalBody = await refusalRes.json().catch(() => ({}));
    check('study coach refuses personal contact details', refusalRes.status === 200 && refusalBody.blocked === true && typeof refusalBody.reply === 'string' && refusalBody.reply.includes('personal contact details'));
    const tutorRes = await fetch(`${BASE}/api/portal/tutor`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', cookie: cookies.student1 },
      body: JSON.stringify({ message: 'Please explain fractions in simple terms for my class.' }),
    });
    const tutorBody = await tutorRes.json().catch(() => ({}));
    check('study coach answers a student learning question', tutorRes.status === 200 && typeof tutorBody.reply === 'string' && tutorBody.reply.length > 20, `status ${tutorRes.status}, offline=${Boolean(tutorBody.offline)}`);

    // ------------------------------------------------------------------
    // RLS & privilege tests via signed-in anon clients
    // ------------------------------------------------------------------
    const clients = {};
    for (const key of ['teacher', 'registrar', 'accountant', 'librarian', 'school_admin', 'parent1', 'parent2', 'student1', 'student2']) {
      clients[key] = await anonSignIn(u[key].email, PASSWORD);
    }
    const t = clients.teacher;
    const p1 = clients.parent1;
    const st1 = clients.student1;
    const lib = clients.librarian;
    const acc = clients.accountant;
    const reg = clients.registrar;
    const sa = clients.school_admin;

    // Privilege escalation trigger.
    const esc = await t.from('profiles').update({ role: 'super_admin' }).eq('id', u.teacher.id).select('id, role');
    const { data: roleAfter } = await admin.from('profiles').select('role').eq('id', u.teacher.id).maybeSingle();
    check('non-super-admin cannot promote self to super_admin', Boolean(esc.error) || (esc.data ?? []).length === 0);
    check('teacher role remains unchanged', roleAfter?.role === 'teacher', `role=${roleAfter?.role}`);
    const selfDeactivate = await t.from('profiles').update({ active: false }).eq('id', u.teacher.id).select('id, active');
    const { data: activeAfter } = await admin.from('profiles').select('active').eq('id', u.teacher.id).maybeSingle();
    check('non-super-admin cannot deactivate own profile', Boolean(selfDeactivate.error) || (selfDeactivate.data ?? []).length === 0 || activeAfter?.active !== false);

    // Parent/student scoping.
    const p1Students = await p1.from('students').select('id, class_name');
    check('parent selecting students sees only linked child', (p1Students.data ?? []).length === 1 && p1Students.data[0].id === s1.id, `rows=${(p1Students.data ?? []).length}`);
    const p1Other = await p1.from('students').select('id').eq('id', s2.id);
    check('parent cannot read another family student by id', (p1Other.data ?? []).length === 0);
    const st1Students = await st1.from('students').select('id');
    check('student selecting students sees only self', (st1Students.data ?? []).length === 1 && st1Students.data[0].id === s1.id, `rows=${(st1Students.data ?? []).length}`);
    const tStudents = await t.from('students').select('id').in('id', [s1.id, s2.id]);
    check('teacher can read students in the school', (tStudents.data ?? []).length === 2, `rows=${(tStudents.data ?? []).length}`);
    const libStudents = await lib.from('students').select('id').in('id', [s1.id, s2.id]);
    check('librarian portal staff can read student names for loans', (libStudents.data ?? []).length === 2);

    // Parent write restrictions.
    const p1StudentInsert = await p1.from('students').insert({ admission_no: `PC-${tag}-X`, first_name: 'X', surname: 'X', class_name: CLASS_A });
    check('parent cannot insert a student', Boolean(p1StudentInsert.error));
    const p1PointsInsert = await p1.from('point_entries').insert({ student_id: s1.id, points: 500, reason: 'self award', category: 'admin' });
    check('parent cannot insert point entries', Boolean(p1PointsInsert.error));
    const p1SubInsert = await p1.from('assignment_submissions').insert({ assignment_id: refs.assignmentId, student_id: s1.id, answers: {} });
    check('parent cannot submit an assignment as the child', Boolean(p1SubInsert.error));
    const p1AttemptInsert = await p1.from('assessment_attempts').insert({ assessment_id: refs.quizId, student_id: s1.id, attempt_number: 1, score: 0, total: 7, answers: {} });
    check('parent cannot create assessment attempts', Boolean(p1AttemptInsert.error));
    const p1ReadingInsert = await p1.from('reading_submissions').insert({ resource_id: refs.readingId, student_id: s1.id, answers: {} });
    check('parent cannot submit reading responses', Boolean(p1ReadingInsert.error));
    const p1CharInsert = await p1.from('character_entries').insert({ challenge_id: refs.challengeId, student_id: s1.id, response: 'A parent-written reflection that should be rejected.' });
    check('parent cannot submit character reflections', Boolean(p1CharInsert.error));
    const st1PointsInsert = await st1.from('point_entries').insert({ student_id: s1.id, points: 500, reason: 'self award', category: 'admin' });
    check('student cannot insert point entries', Boolean(st1PointsInsert.error));
    const st1AttInsert = await st1.from('attendance_records').insert({ student_id: s1.id, date: '2026-01-05', status: 'present' });
    check('student cannot insert attendance records', Boolean(st1AttInsert.error));

    // Family visibility.
    const p1Results = await p1.from('term_results').select('*');
    check('parent sees only own published term results', (p1Results.data ?? []).length === 1 && p1Results.data[0].student_id === s1.id && p1Results.data[0].published === true, `rows=${(p1Results.data ?? []).length}`);
    const p1Assignments = await p1.from('assignments').select('*');
    check('parent sees class assignments', (p1Assignments.data ?? []).some((a) => a.id === refs.assignmentId));
    const p1Loans = await p1.from('library_loans').select('*');
    check('parent sees only own library loans', (p1Loans.data ?? []).every((l) => l.student_id !== s2.id) && !(p1Loans.data ?? []).some((l) => l.id === loan.id), `rows=${(p1Loans.data ?? []).length}`);
    const p1Redemptions = await p1.from('reward_redemptions').select('*');
    check('parent sees only own reward redemptions', (p1Redemptions.data ?? []).every((r) => r.student_id !== s2.id), `rows=${(p1Redemptions.data ?? []).length}`);
    const p1Profiles = await p1.from('profiles').select('id, role');
    check('parent cannot list staff profiles', (p1Profiles.data ?? []).every((p) => p.id === parent1.id), `rows=${(p1Profiles.data ?? []).length}`);
    const p1PaymentSettings = await sa.from('payment_settings').select('*');
    check('school admin cannot read payment_settings via RLS', (p1PaymentSettings.data ?? []).length === 0, `rows=${(p1PaymentSettings.data ?? []).length}, error=${Boolean(p1PaymentSettings.error)}`);
    const saUpdatePayment = await sa.from('payment_settings').update({ enabled: true }).eq('id', 1);
    const { data: paySettings } = await admin.from('payment_settings').select('enabled').eq('id', 1).maybeSingle();
    check('school admin cannot enable payment_settings via RLS', Boolean(saUpdatePayment.error) || paySettings?.enabled !== true);

    // Teacher allowed writes.
    const tPoint = await t.from('point_entries').insert({ student_id: s1.id, points: 7, reason: `PC points ${tag}`, category: 'admin', awarded_by: u.teacher.id }).select('id').single();
    check('teacher can award points', !tPoint.error && Boolean(tPoint.data?.id));
    if (tPoint.data?.id) refs.createdPointsIds.push(tPoint.data.id);
    const tProfileUpdate = await t.from('profiles').update({ full_name: 'PC Teacher Renamed' }).eq('id', u.teacher.id).select('id, full_name');
    check('teacher can update own non-privileged profile fields', !tProfileUpdate.error && (tProfileUpdate.data ?? []).length === 1);

    // Librarian.
    const libItem = await lib.from('library_items').insert({ title: `PC Librarian Item ${tag}`, item_type: 'book', copies: 1, available: 1 }).select('id').single();
    check('librarian can add catalogue items', !libItem.error && Boolean(libItem.data?.id));
    if (libItem.data?.id) refs.miscIds.push({ table: 'library_items', id: libItem.data.id });
    const libAssign = await lib.from('assignments').insert({ title: 'x', class_name: CLASS_A });
    check('librarian cannot create assignments', Boolean(libAssign.error));
    const libPoints = await lib.from('point_entries').insert({ student_id: s1.id, points: 50, reason: 'nope', category: 'admin' });
    check('librarian cannot award points', Boolean(libPoints.error));

    // Accountant.
    const accFee = await acc.from('fee_categories').insert({ name: `PC Fee ${tag}`, category_type: 'other', amount: 1000, is_active: false }).select('id').single();
    check('accountant can create fee categories', !accFee.error && Boolean(accFee.data?.id));
    if (accFee.data?.id) refs.feeCategoryIds.push(accFee.data.id);
    const accMat = await acc.from('learning_materials').insert({ title: 'x', class_name: CLASS_A });
    check('accountant cannot create learning materials', Boolean(accMat.error));

    // Family bank-transfer/POS payment submissions and approval workflow.
    const familyPaymentInsert = await p1.from('payments').insert({
      student_id: s1.id,
      amount: 2500,
      method: 'bank_transfer',
      reference: `CHA-PC-DIRECT-${tag}`,
      status: 'pending',
    });
    check('family cannot insert payments directly (server action only)', Boolean(familyPaymentInsert.error));

    const pendingRef = `CHA-TEST-BT-${tag}`;
    const pendingExternalRef = `PC-TRF-${tag}`;
    const { data: pendingPayment, error: pendingPaymentError } = await admin
      .from('payments')
      .insert({
        student_id: s1.id,
        category_id: activeFee.id,
        amount: 2500,
        method: 'bank_transfer',
        reference: pendingRef,
        external_reference: pendingExternalRef,
        status: 'pending',
        submitted_by: parent1.id,
        paid_at: new Date().toISOString(),
        notes: `PC approval test ${tag}`,
      })
      .select('*')
      .single();
    must(pendingPaymentError, 'create pending family payment');
    refs.paymentIds.push(pendingPayment.id);

    const p1Approve = await p1.from('payments').update({ status: 'completed', reviewed_by: parent1.id }).eq('id', pendingPayment.id).select('id');
    const { data: pendingAfterFamily } = await admin.from('payments').select('status, reviewed_by').eq('id', pendingPayment.id).maybeSingle();
    check(
      'family cannot approve own payment directly',
      pendingAfterFamily?.status === 'pending' && !pendingAfterFamily?.reviewed_by && (Boolean(p1Approve.error) || (p1Approve.data ?? []).length === 0),
      `status=${pendingAfterFamily?.status}`,
    );

    const parentFeesPending = await expectOk('/portal/fees', cookies.parent1, 'parent fees page shows pending payment');
    check(
      'parent fees page shows pending submission awaiting approval',
      parentFeesPending.text.includes('awaiting school approval') &&
        parentFeesPending.text.includes(pendingRef) &&
        parentFeesPending.text.includes(pendingExternalRef),
    );
    const accountantFeesPending = await expectOk('/portal/fees', cookies.accountant, 'accountant fees page shows approval queue');
    check(
      'accountant sees pending bank-transfer submission to approve',
      accountantFeesPending.text.includes(pendingRef) &&
        accountantFeesPending.text.includes(pendingExternalRef) &&
        (accountantFeesPending.text.includes('Approve &amp; confirm') || accountantFeesPending.text.includes('Approve & confirm')) &&
        accountantFeesPending.text.includes('Reject submission'),
    );

    const accApprove = await acc
      .from('payments')
      .update({
        status: 'completed',
        recorded_by: u.accountant.id,
        reviewed_by: u.accountant.id,
        reviewed_at: new Date().toISOString(),
      })
      .eq('id', pendingPayment.id)
      .eq('status', 'pending')
      .select('id');
    const { data: approvedPayment } = await admin
      .from('payments')
      .select('status, recorded_by, reviewed_by, reviewed_at')
      .eq('id', pendingPayment.id)
      .maybeSingle();
    check(
      'accountant can approve pending family payment',
      !accApprove.error &&
        (accApprove.data ?? []).length === 1 &&
        approvedPayment?.status === 'completed' &&
        approvedPayment?.recorded_by === u.accountant.id &&
        approvedPayment?.reviewed_by === u.accountant.id,
      `status=${approvedPayment?.status}`,
    );
    const parentFeesApproved = await expectOk('/portal/fees', cookies.parent1, 'parent fees page shows approved payment');
    check(
      'parent fees page shows approved payment as completed',
      parentFeesApproved.text.includes(pendingRef) && parentFeesApproved.text.includes('Completed'),
    );

    const rejectRef = `CHA-TEST-POS-${tag}`;
    const { data: rejectPayment, error: rejectPaymentError } = await admin
      .from('payments')
      .insert({
        student_id: s1.id,
        category_id: activeFee.id,
        amount: 1800,
        method: 'pos',
        reference: rejectRef,
        external_reference: `PC-POS-${tag}`,
        status: 'pending',
        submitted_by: parent1.id,
        paid_at: new Date().toISOString(),
        notes: `PC rejection test ${tag}`,
      })
      .select('*')
      .single();
    must(rejectPaymentError, 'create rejectable family payment');
    refs.paymentIds.push(rejectPayment.id);
    const accReject = await acc
      .from('payments')
      .update({
        status: 'rejected',
        reviewed_by: u.accountant.id,
        reviewed_at: new Date().toISOString(),
        review_notes: `PC reason ${tag}`,
      })
      .eq('id', rejectPayment.id)
      .eq('status', 'pending')
      .select('id');
    const { data: rejectedPayment } = await admin
      .from('payments')
      .select('status, reviewed_by, review_notes')
      .eq('id', rejectPayment.id)
      .maybeSingle();
    check(
      'accountant can reject pending family payment with a reason',
      !accReject.error &&
        (accReject.data ?? []).length === 1 &&
        rejectedPayment?.status === 'rejected' &&
        rejectedPayment?.reviewed_by === u.accountant.id &&
        rejectedPayment?.review_notes === `PC reason ${tag}`,
      `status=${rejectedPayment?.status}`,
    );
    const parentFeesRejected = await expectOk('/portal/fees', cookies.parent1, 'parent fees page shows rejected submission');
    check(
      'parent fees page shows rejected status and reason',
      parentFeesRejected.text.includes(rejectRef) &&
        parentFeesRejected.text.includes('Rejected') &&
        parentFeesRejected.text.includes('Reason:') &&
        parentFeesRejected.text.includes(`PC reason ${tag}`),
    );

    // Attendance accepts only present/absent at the database level.
    const lateAttendance = await admin
      .from('attendance_records')
      .insert({ student_id: s1.id, date: '2026-01-06', status: 'late', class_name: CLASS_A, marked_by: u.teacher.id });
    check('attendance database rejects Late status', Boolean(lateAttendance.error));
    const absentAttendance = await admin
      .from('attendance_records')
      .insert({ student_id: s1.id, date: '2026-01-06', status: 'absent', class_name: CLASS_A, marked_by: u.teacher.id })
      .select('id')
      .single();
    check('attendance database accepts Absent status', !absentAttendance.error && Boolean(absentAttendance.data?.id));
    if (absentAttendance.data?.id) refs.attendanceIds.push(absentAttendance.data.id);

    // Registrar.
    const regStudent = await reg.from('students').insert({ admission_no: `PC-${tag}-R`, first_name: `Registrar${tag}`, surname: 'Created', class_name: CLASS_B }).select('id').single();
    check('registrar can enrol students', !regStudent.error && Boolean(regStudent.data?.id));
    if (regStudent.data?.id) refs.studentIds.push(regStudent.data.id);
    const regAssessment = await reg.from('assessments').insert({ kind: 'quiz', title: 'x', class_name: CLASS_A });
    check('registrar cannot create assessments', Boolean(regAssessment.error));

    // Student submissions: direct browser writes are blocked; submissions are
    // written by server actions (service role) after server-side validation.
    const st1Sub = await st1.from('assignment_submissions').insert({ assignment_id: refs.assignmentId, student_id: s1.id, answers: { [`q1-${tag}`]: '42' } });
    check('student cannot insert assignment submissions directly', Boolean(st1Sub.error));
    const st1Reading = await st1.from('reading_submissions').insert({ resource_id: refs.readingId, student_id: s1.id, answers: { [`q1-${tag}`]: '42' }, score: 100, total: 100 });
    check('student cannot insert reading submissions directly', Boolean(st1Reading.error));
    const st1Attempt = await st1.from('assessment_attempts').insert({ assessment_id: refs.quizId, student_id: s1.id, attempt_number: 1, score: 7, total: 7, answers: {} });
    check('student cannot insert assessment attempts directly', Boolean(st1Attempt.error));
    const st1Char = await st1.from('character_entries').insert({ challenge_id: refs.challengeId, student_id: s1.id, response: `I showed patience by waiting quietly for my turn in class. ${tag}` });
    check('student cannot insert character entries directly', Boolean(st1Char.error));

    // A genuine submission (server-written) cannot be regraded by a student.
    const { data: genuineSub, error: genuineSubError } = await admin
      .from('assignment_submissions')
      .insert({ assignment_id: refs.assignmentId, student_id: s1.id, answers: { [`q1-${tag}`]: '42' }, score: 1, submitted_at: new Date().toISOString() })
      .select('*')
      .single();
    must(genuineSubError, 'create genuine submission');
    refs.miscIds.push({ table: 'assignment_submissions', id: genuineSub.id });
    const st1OwnSub = await st1.from('assignment_submissions').select('id, score').eq('id', genuineSub.id);
    check('student can read own assignment submission', (st1OwnSub.data ?? []).length === 1);
    const st1Forge = await st1.from('assignment_submissions').update({ score: 100, feedback: 'self graded' }).eq('id', genuineSub.id).select('id, score');
    const { data: subAfter } = await admin.from('assignment_submissions').select('score, feedback').eq('id', genuineSub.id).maybeSingle();
    check('student cannot regrade own assignment submission', Number(subAfter?.score) === 1 && !subAfter?.feedback && (Boolean(st1Forge.error) || (st1Forge.data ?? []).length === 0), `score=${subAfter?.score}`);
    const st1OtherSub = await st1.from('assignment_submissions').insert({ assignment_id: refs.assignmentId, student_id: s2.id, answers: {} });
    check('student cannot insert a submission for another student', Boolean(st1OtherSub.error));

    // Family reward requests: valid pending request at the listed cost only.
    const p1RedemptionBad = await p1.from('reward_redemptions').insert({ student_id: s1.id, reward_id: refs.rewardId, cost: 20, status: 'fulfilled' });
    check('family cannot insert an already-fulfilled redemption', Boolean(p1RedemptionBad.error));
    const p1RedemptionCheap = await p1.from('reward_redemptions').insert({ student_id: s1.id, reward_id: refs.rewardId, cost: 1, status: 'pending' });
    check('family cannot forge a reward cost', Boolean(p1RedemptionCheap.error));
    const p1RedemptionOther = await p1.from('reward_redemptions').insert({ student_id: s2.id, reward_id: refs.rewardId, cost: 20, status: 'pending' });
    check('family cannot request a reward for another family', Boolean(p1RedemptionOther.error));
    const p1Redemption = await p1.from('reward_redemptions').insert({ student_id: s1.id, reward_id: refs.rewardId, cost: 20, status: 'pending' }).select('id').single();
    check('family can request a valid pending reward for linked child', !p1Redemption.error && Boolean(p1Redemption.data?.id));
    if (p1Redemption.data?.id) refs.miscIds.push({ table: 'reward_redemptions', id: p1Redemption.data.id });
    // Library requests go through the server action only.
    const p1Loan = await p1.from('library_loans').insert({ item_id: refs.libraryItemId, student_id: s1.id, requested_by: parent1.id, status: 'requested' });
    check('family cannot insert library loans directly (server action only)', Boolean(p1Loan.error));
    const p1LoanOther = await p1.from('library_loans').insert({ item_id: refs.libraryItemId, student_id: s2.id, requested_by: parent1.id, status: 'requested' });
    check('family cannot request a library loan for another child', Boolean(p1LoanOther.error));
  } finally {
    // ------------------------------------------------------------------
    // Cleanup (service role). Never throw from cleanup.
    // ------------------------------------------------------------------
    async function safeDelete(table, column, values) {
      try {
        if (!values || values.length === 0) return;
        const { error } = await admin.from(table).delete().in(column, values);
        if (error) console.error(`cleanup ${table}: ${error.message}`);
      } catch (error) {
        console.error(`cleanup ${table} failed: ${error.message ?? error}`);
      }
    }
    try {
      for (const { table, id } of refs.miscIds) await safeDelete(table, 'id', [id]);
      await safeDelete('payments', 'id', refs.paymentIds);
      await safeDelete('reward_redemptions', 'reward_id', refs.rewardId ? [refs.rewardId] : []);
      await safeDelete('library_loans', 'id', refs.libraryIds);
      await safeDelete('point_entries', 'id', refs.createdPointsIds);
      await safeDelete('students', 'id', refs.studentIds);
      await safeDelete('assignments', 'id', refs.assignmentId ? [refs.assignmentId] : []);
      await safeDelete('assessments', 'id', [refs.quizId, refs.cbtId].filter(Boolean));
      await safeDelete('reading_resources', 'id', refs.readingId ? [refs.readingId] : []);
      await safeDelete('character_challenges', 'id', refs.challengeId ? [refs.challengeId] : []);
      await safeDelete('library_items', 'id', refs.libraryItemId ? [refs.libraryItemId] : []);
      await safeDelete('competitions', 'id', refs.competitionId ? [refs.competitionId] : []);
      await safeDelete('fee_categories', 'id', refs.feeCategoryIds);
      await safeDelete('rewards', 'id', refs.rewardId ? [refs.rewardId] : []);
      await safeDelete('timetable_slots', 'id', refs.slotId ? [refs.slotId] : []);
      for (const id of refs.userIds) {
        try {
          await admin.from('profiles').delete().eq('id', id);
          await admin.auth.admin.deleteUser(id);
        } catch (error) {
          console.error(`cleanup user failed: ${error.message ?? error}`);
        }
      }
    } catch (error) {
      console.error('cleanup error', error);
    }
  }

  console.log(`\n${failures === 0 ? 'All portal verification checks passed.' : `${failures} portal verification check(s) failed.`}`);
  process.exitCode = failures === 0 ? 0 : 1;
}

main().catch((error) => {
  console.error('Verification aborted:', error?.message ?? error);
  process.exitCode = 1;
});
