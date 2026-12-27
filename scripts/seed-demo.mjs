// Seeds Creative Hands Academy's Supabase project with KOK-style demo portal
// records and demo accounts, adapted for CHA and split into the two school
// sections: Nursery & Primary and High School.
//
// Run:  node scripts/seed-demo.mjs
// Reads NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY and
// SUPABASE_SERVICE_ROLE_KEY from .env.local (or the process environment).
//
// The script is idempotent: every row uses a fixed UUID and is upserted, and
// auth users are reused when their email already exists. All records are
// clearly demo data for evaluation; remove or rotate the accounts before real
// school use. The demo password is never hardcoded here: set CHA_DEMO_PASSWORD,
// or reuse the password in the existing git-ignored DEMO_ACCOUNTS.txt, or a
// random one is generated and written to DEMO_ACCOUNTS.txt (git-ignored).
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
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
loadEnvLocal();

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !serviceKey) {
  console.error('Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY.');
  process.exit(1);
}
const admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });

function resolveDemoPassword() {
  if (process.env.CHA_DEMO_PASSWORD) return process.env.CHA_DEMO_PASSWORD;
  const creds = resolve(process.cwd(), 'DEMO_ACCOUNTS.txt');
  if (existsSync(creds)) {
    const m = readFileSync(creds, 'utf8').match(/^Shared password for every demo account:\s*(.+)$/m);
    if (m && m[1].trim()) return m[1].trim();
  }
  return `ChaDemo-${randomBytes(12).toString('base64url')}`;
}
const PASSWORD = resolveDemoPassword();
const SESSION = '2026/2027';
const TERM = 'First Term';

function fid(prefix, n) {
  return `${prefix}-0000-4000-8000-${String(n).padStart(12, '0')}`;
}
function fail(label, error) {
  if (error) throw new Error(`${label}: ${error.message ?? JSON.stringify(error)}`);
}

// ---------------------------------------------------------------------------
// 1. Demo accounts
// ---------------------------------------------------------------------------
const ACCOUNTS = [
  { key: 'super', email: 'superadmin@cha.com.ng', role: 'super_admin', division: 'all', full_name: 'CHA Demo Super Administrator', title: 'Mr', label: 'Super Administrator (demo)' },
  { key: 'admin', email: 'admin@cha.com.ng', role: 'school_admin', division: 'all', full_name: 'Demilade Ogunbiyi', title: 'Mrs', label: 'School Administrator (whole school, demo)' },
  { key: 'primaryAdmin', email: 'primary.admin@cha.com.ng', role: 'school_admin', division: 'nursery_primary', full_name: 'Adebimpe Falana', title: 'Mrs', label: 'School Administrator - Nursery & Primary (demo)' },
  { key: 'highAdmin', email: 'high.admin@cha.com.ng', role: 'school_admin', division: 'high_school', full_name: 'Oluwaseun Alabi', title: 'Mr', label: 'School Administrator - High School (demo)' },
  { key: 'registrar', email: 'registrar@cha.com.ng', role: 'registrar', division: 'all', full_name: 'Kemi Adebisi', title: 'Mrs', label: 'Registrar (demo)' },
  { key: 'accountant', email: 'accountant@cha.com.ng', role: 'accountant', division: 'all', full_name: 'Ngozi Umeh', title: 'Miss', label: 'Accountant (demo)' },
  { key: 'librarian', email: 'librarian@cha.com.ng', role: 'librarian', division: 'all', full_name: 'Damilola Oyelaran', title: 'Mr', label: 'Librarian (demo)' },
  { key: 'primaryTeacher', email: 'primary.teacher@cha.com.ng', role: 'teacher', division: 'nursery_primary', full_name: 'Adebola Ojo', title: 'Mrs', label: 'Teacher - Nursery & Primary (demo)' },
  { key: 'highTeacher', email: 'high.teacher@cha.com.ng', role: 'teacher', division: 'high_school', full_name: 'Tunde Adeyemi', title: 'Mr', label: 'Teacher - High School (demo)' },
  { key: 'parent', email: 'parent@cha.com.ng', role: 'parent', division: 'all', full_name: 'Wale Johnson', title: 'Mr', label: 'Parent with children in both sections (demo)' },
  { key: 'primaryParent', email: 'primary.parent@cha.com.ng', role: 'parent', division: 'all', full_name: 'Funke Balogun', title: 'Mrs', label: 'Parent - Nursery & Primary (demo)' },
  { key: 'highParent', email: 'high.parent@cha.com.ng', role: 'parent', division: 'all', full_name: 'Samuel Okeke', title: 'Mr', label: 'Parent - High School (demo)' },
  { key: 'primaryStudent', email: 'primary.student@cha.com.ng', role: 'student', division: 'all', full_name: 'Miracle Johnson', title: null, label: 'Student - Primary 4 (demo)' },
  { key: 'highStudent', email: 'high.student@cha.com.ng', role: 'student', division: 'all', full_name: 'Chidera Okeke', title: null, label: 'Student - JSS 2 (demo)' },
  { key: 'highStudent2', email: 'high.student2@cha.com.ng', role: 'student', division: 'all', full_name: 'Aisha Bello', title: null, label: 'Student - SS 1 (demo)' },
];

async function listAllUsers() {
  const users = [];
  for (let page = 1; page <= 20; page += 1) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 200 });
    fail('listUsers', error);
    users.push(...(data?.users ?? []));
    if (!data?.users || data.users.length < 200) break;
  }
  return users;
}

async function ensureUser(account) {
  let users = await listAllUsers();
  let user = users.find((u) => (u.email ?? '').toLowerCase() === account.email.toLowerCase());
  if (!user) {
    const { data, error } = await admin.auth.admin.createUser({
      email: account.email,
      password: PASSWORD,
      email_confirm: true,
      user_metadata: { full_name: account.full_name },
    });
    fail(`createUser ${account.email}`, error);
    user = data.user;
    if (!user) throw new Error(`No user returned for ${account.email}`);
  } else {
    fail(`updateUser ${account.email}`, (await admin.auth.admin.updateUserById(user.id, { password: PASSWORD, email_confirm: true, user_metadata: { full_name: account.full_name } })).error);
  }
  const { error } = await admin.from('profiles').upsert(
    {
      id: user.id,
      email: account.email,
      full_name: account.full_name,
      role: account.role,
      division: account.division,
      title: account.title,
      phone: '0803 555 01' + String(ACCOUNTS.indexOf(account) + 10).padStart(2, '0'),
      active: true,
    },
    { onConflict: 'id' },
  );
  fail(`profile ${account.email}`, error);
  return user.id;
}

// ---------------------------------------------------------------------------
// 2. Reference data
// ---------------------------------------------------------------------------
const CLASSES = [
  ['Nursery 1', 'nursery_primary'], ['Nursery 2', 'nursery_primary'],
  ['Primary 1', 'nursery_primary'], ['Primary 2', 'nursery_primary'], ['Primary 3', 'nursery_primary'],
  ['Primary 4', 'nursery_primary'], ['Primary 5', 'nursery_primary'], ['Primary 6', 'nursery_primary'],
  ['JSS 1', 'high_school'], ['JSS 2', 'high_school'], ['JSS 3', 'high_school'],
  ['SS 1', 'high_school'], ['SS 2', 'high_school'], ['SS 3', 'high_school'],
];
const SUBJECTS = [
  ['English Studies', 'ENG-P', 'nursery_primary'], ['Mathematics', 'MTH-P', 'nursery_primary'],
  ['Basic Science and Technology', 'BST-P', 'nursery_primary'], ['National Values Education', 'NVE-P', 'nursery_primary'],
  ['Creative Arts', 'CRA-P', 'nursery_primary'], ['Yoruba Language', 'YOR-P', 'nursery_primary'],
  ['Christian Religious Studies', 'CRS-P', 'nursery_primary'], ['Physical and Health Education', 'PHE-P', 'nursery_primary'],
  ['English Language', 'ENG-H', 'high_school'], ['Mathematics', 'MTH-H', 'high_school'],
  ['Basic Science', 'BSC-H', 'high_school'], ['Basic Technology', 'BTC-H', 'high_school'],
  ['Civic Education', 'CIV-H', 'high_school'], ['Business Studies', 'BUS-H', 'high_school'],
  ['Agricultural Science', 'AGR-H', 'high_school'], ['Computer Studies', 'CMP-H', 'high_school'],
  ['Yoruba Language', 'YOR-H', 'high_school'], ['Christian Religious Studies', 'CRS-H', 'high_school'],
];

const students = [
  { n: 1, admission_no: 'CHA/2026/001', first_name: 'Miracle', surname: 'Johnson', gender: 'female', dob: '2016-04-12', class_name: 'Primary 4', division: 'nursery_primary', guardian: 'Wale Johnson', phone: '0803 555 0110', profile: 'primaryStudent' },
  { n: 2, admission_no: 'CHA/2026/002', first_name: 'Daniel', surname: 'Johnson', gender: 'male', dob: '2014-09-03', class_name: 'JSS 1', division: 'high_school', guardian: 'Wale Johnson', phone: '0803 555 0110' },
  { n: 3, admission_no: 'CHA/2026/003', first_name: 'Chidera', surname: 'Okeke', gender: 'female', dob: '2013-06-21', class_name: 'JSS 2', division: 'high_school', guardian: 'Samuel Okeke', phone: '0803 555 0112', profile: 'highStudent' },
  { n: 4, admission_no: 'CHA/2026/004', first_name: 'Aisha', surname: 'Bello', gender: 'female', dob: '2011-01-30', class_name: 'SS 1', division: 'high_school', guardian: 'Samuel Okeke', phone: '0803 555 0112', profile: 'highStudent2' },
  { n: 5, admission_no: 'CHA/2026/005', first_name: 'Tobi', surname: 'Balogun', gender: 'male', dob: '2015-11-17', class_name: 'Primary 5', division: 'nursery_primary', guardian: 'Funke Balogun', phone: '0803 555 0111' },
  { n: 6, admission_no: 'CHA/2026/006', first_name: 'Grace', surname: 'Balogun', gender: 'female', dob: '2019-02-08', class_name: 'Nursery 2', division: 'nursery_primary', guardian: 'Funke Balogun', phone: '0803 555 0111' },
  { n: 7, admission_no: 'CHA/2026/007', first_name: 'Emmanuel', surname: 'Ojo', gender: 'male', dob: '2017-07-19', class_name: 'Primary 3', division: 'nursery_primary', guardian: 'Bosede Ojo', phone: '0803 555 0120' },
  { n: 8, admission_no: 'CHA/2026/008', first_name: 'Favour', surname: 'Adeyemi', gender: 'female', dob: '2015-05-05', class_name: 'Primary 6', division: 'nursery_primary', guardian: 'Kunle Adeyemi', phone: '0803 555 0121' },
  { n: 9, admission_no: 'CHA/2026/009', first_name: 'Precious', surname: 'Ogunleye', gender: 'female', dob: '2020-08-14', class_name: 'Nursery 1', division: 'nursery_primary', guardian: 'Yemi Ogunleye', phone: '0803 555 0122' },
  { n: 10, admission_no: 'CHA/2026/010', first_name: 'Samuel', surname: 'Ajayi', gender: 'male', dob: '2018-12-01', class_name: 'Primary 2', division: 'nursery_primary', guardian: 'Racheal Ajayi', phone: '0803 555 0123' },
  { n: 11, admission_no: 'CHA/2026/011', first_name: 'Temiloluwa', surname: 'Adebayo', gender: 'female', dob: '2012-03-25', class_name: 'JSS 3', division: 'high_school', guardian: 'Olumide Adebayo', phone: '0803 555 0124' },
  { n: 12, admission_no: 'CHA/2026/012', first_name: 'Ibrahim', surname: 'Musa', gender: 'male', dob: '2010-10-10', class_name: 'SS 2', division: 'high_school', guardian: 'Hauwa Musa', phone: '0803 555 0125' },
  { n: 13, admission_no: 'CHA/2026/013', first_name: 'Blessing', surname: 'Eze', gender: 'female', dob: '2009-04-02', class_name: 'SS 3', division: 'high_school', guardian: 'Chinedu Eze', phone: '0803 555 0126' },
  { n: 14, admission_no: 'CHA/2026/014', first_name: 'Kayode', surname: 'Ojo', gender: 'male', dob: '2014-12-12', class_name: 'JSS 1', division: 'high_school', guardian: 'Bosede Ojo', phone: '0803 555 0120' },
];

const feeCategories = [
  { n: 1, name: 'Tuition Fee (Nursery & Primary)', type: 'tuition', division: 'nursery_primary', amount: 45000, description: 'Demo termly tuition for the Nursery & Primary section.' },
  { n: 2, name: 'Books & Stationery (Nursery & Primary)', type: 'other', division: 'nursery_primary', amount: 8500, description: 'Demo termly books and stationery levy.' },
  { n: 3, name: 'Uniform & PTA Levy (Nursery & Primary)', type: 'other', division: 'nursery_primary', amount: 6000, description: 'Demo PTA and uniform levy.' },
  { n: 4, name: 'Creative Arts Materials (Nursery & Primary)', type: 'activity', division: 'nursery_primary', amount: 3500, description: 'Demo art and craft materials levy.' },
  { n: 5, name: 'Tuition Fee (High School)', type: 'tuition', division: 'high_school', amount: 65000, description: 'Demo termly tuition for the High School section.' },
  { n: 6, name: 'Science Laboratory Levy (High School)', type: 'other', division: 'high_school', amount: 7500, description: 'Demo laboratory levy for High School students.' },
  { n: 7, name: 'Examination Fee (High School)', type: 'exam', division: 'high_school', amount: 5000, description: 'Demo termly examination fee.' },
  { n: 8, name: 'ICT & Library Fee (High School)', type: 'library', division: 'high_school', amount: 4000, description: 'Demo ICT and library fee.' },
  { n: 9, name: 'PTA & Development Levy (High School)', type: 'other', division: 'high_school', amount: 5000, description: 'Demo PTA and development levy.' },
];

const questions = {
  fractions: [
    { id: 'q1', type: 'multiple_choice', prompt: 'What is 1/2 + 1/4?', options: ['1/2', '3/4', '2/6', '1/6'], answer: '3/4', marks: 2 },
    { id: 'q2', type: 'fill_gap', prompt: 'Type the missing number: 2/4 = ?/8', options: [], answer: '4', marks: 1 },
    { id: 'q3', type: 'true_false', prompt: '3/4 is greater than 1/2.', options: ['True', 'False'], answer: 'True', marks: 1 },
  ],
  livingThings: [
    { id: 'q1', type: 'multiple_choice', prompt: 'Which of these is a living thing?', options: ['Stone', 'Mango tree', 'Water', 'Chair'], answer: 'Mango tree', marks: 2 },
    { id: 'q2', type: 'true_false', prompt: 'Living things grow and reproduce.', options: ['True', 'False'], answer: 'True', marks: 1 },
    { id: 'q3', type: 'short_answer', prompt: 'Name one characteristic of living things.', options: [], answer: 'growth', marks: 1 },
  ],
  quadratics: [
    { id: 'q1', type: 'multiple_choice', prompt: 'Factorise x^2 - 5x + 6.', options: ['(x - 2)(x - 3)', '(x + 2)(x + 3)', '(x - 1)(x - 6)', '(x + 1)(x - 6)'], answer: '(x - 2)(x - 3)', marks: 2 },
    { id: 'q2', type: 'calculation', prompt: 'Solve for x: x + 7 = 12.', options: [], answer: '5', marks: 1 },
    { id: 'q3', type: 'true_false', prompt: 'The quadratic formula is x = (-b +/- sqrt(b^2 - 4ac)) / 2a.', options: ['True', 'False'], answer: 'True', marks: 1 },
  ],
  englishCbt: [
    { id: 'q1', type: 'multiple_choice', prompt: 'Choose the correct plural of "child".', options: ['childs', 'childes', "children", 'childrens'], answer: 'children', marks: 2 },
    { id: 'q2', type: 'fill_gap', prompt: 'Complete the sentence with the correct pronoun: "This is the boy ___ won the prize."', options: [], answer: 'who', marks: 1 },
    { id: 'q3', type: 'short_answer', prompt: 'Give one example of a proper noun.', options: [], answer: 'Nigeria', marks: 1 },
  ],
  reading: [
    { id: 'q1', type: 'multiple_choice', prompt: 'Who was the main character in the passage?', options: ['Tortoise', 'Farmer', 'Teacher', 'Dog'], answer: 'Tortoise', marks: 2 },
    { id: 'q2', type: 'true_false', prompt: 'The passage teaches that wisdom is better than strength.', options: ['True', 'False'], answer: 'True', marks: 1 },
  ],
  numeracy: [
    { id: 'q1', type: 'calculation', prompt: 'What is 8 + 9?', options: [], answer: '17', marks: 2 },
    { id: 'q2', type: 'multiple_choice', prompt: 'Which number comes after 19?', options: ['18', '20', '21', '90'], answer: '20', marks: 1 },
  ],
};

async function main() {
  // Accounts
  const ids = {};
  for (const account of ACCOUNTS) {
    ids[account.key] = await ensureUser(account);
    console.log('account ready:', account.email, '(', account.role, '/', account.division, ')');
  }

  // Portal settings: current session/term (keeps existing fee gate choice).
  const { data: existingSettings } = await admin.from('portal_settings').select('id').eq('id', 1).maybeSingle();
  if (existingSettings) {
    fail('portal_settings', (await admin.from('portal_settings').update({ current_session: SESSION, current_term: TERM, school_motto: 'Fidel, Integritas, et Industria', academic_year_label: SESSION }).eq('id', 1)).error);
  } else {
    fail('portal_settings', (await admin.from('portal_settings').insert({ id: 1, current_session: SESSION, current_term: TERM, result_gate_percent: 0, school_motto: 'Fidel, Integritas, et Industria', academic_year_label: SESSION })).error);
  }

  // Classes & subjects
  fail('classes', (await admin.from('classes').upsert(CLASSES.map(([name, division], i) => ({ id: fid('c1a55000', i + 1), name, division, sort_order: i + 1, active: true })), { onConflict: 'id' })).error);
  fail('subjects', (await admin.from('subjects').upsert(SUBJECTS.map(([name, code, division], i) => ({ id: fid('5ab1ec00', i + 1), name, code, division, sort_order: i + 1, active: true })), { onConflict: 'id' })).error);

  // Students
  const studentId = Object.fromEntries(students.map((s) => [s.n, fid('57ade000', s.n)]));
  fail('students', (await admin.from('students').upsert(students.map((s) => ({
    id: studentId[s.n],
    admission_no: s.admission_no,
    first_name: s.first_name,
    middle_name: null,
    surname: s.surname,
    gender: s.gender,
    date_of_birth: s.dob,
    class_name: s.class_name,
    division: s.division,
    session_of_admission: SESSION,
    date_of_admission: '2026-09-07',
    address: 'Oye-Ekiti, Ekiti State (demo)',
    previous_school: null,
    guardian_name: s.guardian,
    guardian_phone: s.phone,
    guardian_email: null,
    emergency_contact_name: s.guardian,
    emergency_contact_phone: s.phone,
    medical_notes: null,
    status: 'active',
    profile_id: s.profile ? ids[s.profile] : null,
    notes: 'Demo student record seeded for portal evaluation.',
  })), { onConflict: 'id' })).error);

  const guardianLinks = [
    { student_id: studentId[1], profile_id: ids.parent, relationship: 'Father' },
    { student_id: studentId[2], profile_id: ids.parent, relationship: 'Father' },
    { student_id: studentId[3], profile_id: ids.highParent, relationship: 'Father' },
    { student_id: studentId[4], profile_id: ids.highParent, relationship: 'Guardian' },
    { student_id: studentId[5], profile_id: ids.primaryParent, relationship: 'Mother' },
    { student_id: studentId[6], profile_id: ids.primaryParent, relationship: 'Mother' },
  ];
  fail('student_guardians', (await admin.from('student_guardians').upsert(guardianLinks, { onConflict: 'student_id,profile_id' })).error);

  // Fee categories
  const feeId = Object.fromEntries(feeCategories.map((c) => [c.n, fid('fee00000', c.n)]));
  fail('fee_categories', (await admin.from('fee_categories').upsert(feeCategories.map((c) => ({
    id: feeId[c.n], name: c.name, category_type: c.type, class_name: null, division: c.division,
    amount: c.amount, is_active: true, description: c.description, result_gate_percent: 0,
  })), { onConflict: 'id' })).error);

  // Payments
  const payments = [
    { n: 1, student: 1, cat: 1, amount: 45000, method: 'paystack', status: 'completed', ref: 'CHA-DEMO-PAY-0001', paid_at: '2026-09-10T09:15:00.000Z', gateway: 'paystack' },
    { n: 2, student: 1, cat: 2, amount: 8500, method: 'cash', status: 'completed', ref: 'CHA-DEMO-PAY-0002', paid_at: '2026-09-10T09:20:00.000Z', gateway: null },
    { n: 3, student: 2, cat: 5, amount: 65000, method: 'bank_transfer', status: 'completed', ref: 'CHA-DEMO-PAY-0003', paid_at: '2026-09-11T11:00:00.000Z', gateway: null },
    { n: 4, student: 2, cat: 8, amount: 4000, method: 'bank_transfer', status: 'completed', ref: 'CHA-DEMO-PAY-0004', paid_at: '2026-09-11T11:05:00.000Z', gateway: null },
    { n: 5, student: 3, cat: 5, amount: 65000, method: 'paystack', status: 'completed', ref: 'CHA-DEMO-PAY-0005', paid_at: '2026-09-12T08:30:00.000Z', gateway: 'paystack' },
    { n: 6, student: 3, cat: 7, amount: 5000, method: 'paystack', status: 'pending', ref: 'CHA-DEMO-PAY-0006', paid_at: '2026-12-20T09:00:00.000Z', gateway: 'paystack' },
    { n: 7, student: 4, cat: 5, amount: 20000, method: 'bank_transfer', status: 'completed', ref: 'CHA-DEMO-PAY-0007', paid_at: '2026-09-15T14:00:00.000Z', gateway: null },
    { n: 8, student: 5, cat: 1, amount: 45000, method: 'cash', status: 'completed', ref: 'CHA-DEMO-PAY-0008', paid_at: '2026-09-16T10:10:00.000Z', gateway: null },
    { n: 9, student: 6, cat: 1, amount: 15000, method: 'cash', status: 'completed', ref: 'CHA-DEMO-PAY-0009', paid_at: '2026-09-16T10:12:00.000Z', gateway: null },
    { n: 10, student: 7, cat: 1, amount: 45000, method: 'paystack', status: 'completed', ref: 'CHA-DEMO-PAY-0010', paid_at: '2026-09-17T07:45:00.000Z', gateway: 'paystack' },
    { n: 11, student: 12, cat: 5, amount: 30000, method: 'bank_transfer', status: 'completed', ref: 'CHA-DEMO-PAY-0011', paid_at: '2026-09-18T12:25:00.000Z', gateway: null },
  ];
  fail('payments', (await admin.from('payments').upsert(payments.map((p) => ({
    id: fid('9a9e0000', p.n), student_id: studentId[p.student], category_id: feeId[p.cat], amount: p.amount,
    method: p.method, reference: p.ref, term: TERM, session: SESSION, status: p.status,
    gateway: p.gateway, gateway_reference: p.gateway === 'paystack' ? `demo-${p.n}` : null,
    paid_at: p.paid_at, recorded_by: ids.accountant, notes: 'Demo payment for portal evaluation.',
  })), { onConflict: 'id' })).error);

  // Announcements
  const announcements = [
    { n: 1, title: 'First Term Resumption and Orientation', body: 'Welcome back to the 2026/2027 academic session. Orientation for new pupils and their families holds on the first Monday of term. This is a demo announcement for the portal.', audience: 'everyone', division: 'all', class_name: null, category: 'Event' },
    { n: 2, title: 'Primary Section Reading Challenge Begins', body: 'Pupils in the Nursery & Primary section are invited to read one story book each week and share what they learned. This is a demo announcement.', audience: 'students', division: 'nursery_primary', class_name: null, category: 'Reminder' },
    { n: 3, title: 'JSS 3 and SS 3 Mock Examination Timetable', body: 'Mock examinations for JSS 3 and SS 3 begin on 12 January 2027. The timetable is available from class teachers. This is a demo announcement.', audience: 'students', division: 'high_school', class_name: null, category: 'Event' },
    { n: 4, title: 'High School Science Fair Project Registration', body: 'Students in JSS 2 to SS 2 may register in pairs for the science fair. This is a demo announcement.', audience: 'students', division: 'high_school', class_name: null, category: 'Reminder' },
    { n: 5, title: 'Nursery Art Showcase for Parents', body: 'Parents of Nursery 1 and Nursery 2 pupils are invited to view the children\'s artwork on display. This is a demo announcement.', audience: 'parents', division: 'nursery_primary', class_name: null, category: 'Event' },
    { n: 6, title: 'Staff Development Workshop', body: 'All teaching and non-teaching staff are invited to the termly staff development workshop. This is a demo announcement.', audience: 'staff', division: 'all', class_name: null, category: 'Reminder' },
  ];
  fail('announcements', (await admin.from('portal_announcements').upsert(announcements.map((a) => ({
    id: fid('a0c00000', a.n), title: a.title, body: a.body, audience: a.audience, class_name: a.class_name,
    division: a.division, category: a.category, author_name: 'CHA School Portal (demo)',
    published_at: `2026-12-${String(10 + a.n).padStart(2, '0')}T08:00:00.000Z`, created_by: ids.admin,
  })), { onConflict: 'id' })).error);

  // Timetable (3 sample classes x 5 days x 4 periods)
  const periods = [['08:00', '08:40'], ['08:45', '09:25'], ['09:45', '10:25'], ['10:30', '11:10']];
  const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
  const rotations = {
    'Primary 4': { division: 'nursery_primary', teacher: 'Adebola Ojo', room: 'Primary Block A', subjects: ['Mathematics', 'English Studies', 'Basic Science and Technology', 'Creative Arts', 'Yoruba Language'] },
    'JSS 2': { division: 'high_school', teacher: 'Tunde Adeyemi', room: 'High School Block B', subjects: ['English Language', 'Mathematics', 'Basic Science', 'Business Studies', 'Civic Education'] },
    'SS 1': { division: 'high_school', teacher: 'Tunde Adeyemi', room: 'High School Block C', subjects: ['English Language', 'Mathematics', 'Agricultural Science', 'Computer Studies', 'Yoruba Language'] },
  };
  const slots = [];
  let slotNo = 0;
  for (const [className, cfg] of Object.entries(rotations)) {
    days.forEach((day, d) => {
      periods.forEach(([start, end], p) => {
        slotNo += 1;
        slots.push({
          id: fid('71ae0000', slotNo), class_name: className, day, start_time: start, end_time: end,
          subject: cfg.subjects[(d + p) % cfg.subjects.length], teacher_name: cfg.teacher, room: cfg.room,
          division: cfg.division, created_by: cfg.division === 'nursery_primary' ? ids.primaryTeacher : ids.highTeacher,
        });
      });
    });
  }
  fail('timetable_slots', (await admin.from('timetable_slots').upsert(slots, { onConflict: 'id' })).error);

  // Learning materials
  const materials = [
    { n: 1, title: 'Primary 4 Mathematics Notes: Fractions', type: 'note', division: 'nursery_primary', subject: 'Mathematics', class_name: 'Primary 4', desc: 'Demo lesson notes introducing halves, quarters and equivalent fractions.', by: ids.primaryTeacher },
    { n: 2, title: 'Nursery Rhymes and Phonics Practice', type: 'note', division: 'nursery_primary', subject: 'English Studies', class_name: 'Nursery 2', desc: 'Demo phonics activities with letter sounds and simple rhymes.', by: ids.primaryTeacher },
    { n: 3, title: 'Creative Arts: Drawing with Shapes', type: 'video', division: 'nursery_primary', subject: 'Creative Arts', class_name: 'Primary 5', desc: 'Demo video lesson on combining circles, squares and triangles to draw everyday objects.', by: ids.primaryTeacher },
    { n: 4, title: 'Primary 5 Reading Comprehension Practice', type: 'practice_test', division: 'nursery_primary', subject: 'English Studies', class_name: 'Primary 5', desc: 'Demo comprehension passage with questions.', by: ids.primaryTeacher },
    { n: 5, title: 'JSS 2 Basic Science: Living Things', type: 'note', division: 'high_school', subject: 'Basic Science', class_name: 'JSS 2', desc: 'Demo notes on the characteristics of living things and their habitats.', by: ids.highTeacher },
    { n: 6, title: 'SS 1 Mathematics: Quadratic Equations', type: 'note', division: 'high_school', subject: 'Mathematics', class_name: 'SS 1', desc: 'Demo notes on factorisation and the quadratic formula.', by: ids.highTeacher },
    { n: 7, title: 'JSS 1 English: Parts of Speech', type: 'video', division: 'high_school', subject: 'English Language', class_name: 'JSS 1', desc: 'Demo video lesson on nouns, pronouns, verbs and adjectives.', by: ids.highTeacher },
    { n: 8, title: 'SS 2 Agricultural Science: Soil Types', type: 'note', division: 'high_school', subject: 'Agricultural Science', class_name: 'SS 2', desc: 'Demo revision notes on sandy, clayey and loamy soils.', by: ids.highTeacher },
  ];
  fail('learning_materials', (await admin.from('learning_materials').upsert(materials.map((m) => ({
    id: fid('1ea00000', m.n), title: m.title, description: m.desc, material_type: m.type, subject: m.subject,
    class_name: m.class_name, division: m.division, due_date: null, link: null, published: true, created_by: m.by,
  })), { onConflict: 'id' })).error);

  // Assignments
  const assignments = [
    { n: 1, title: 'Fractions Worksheet', instructions: 'Complete questions 1 to 10 on equivalent fractions. Show your working.', subject: 'Mathematics', class_name: 'Primary 4', division: 'nursery_primary', teacher: 'Adebola Ojo', due: '2027-01-08T23:59:00.000Z', by: ids.primaryTeacher },
    { n: 2, title: 'Reading Comprehension: A Visit to the Farm', instructions: 'Read the short passage and answer the questions in full sentences.', subject: 'English Studies', class_name: 'Primary 4', division: 'nursery_primary', teacher: 'Adebola Ojo', due: '2027-01-12T23:59:00.000Z', by: ids.primaryTeacher },
    { n: 3, title: 'Design a Pattern', instructions: 'Use repeating shapes and colours to create a pattern for your art journal.', subject: 'Creative Arts', class_name: 'Primary 5', division: 'nursery_primary', teacher: 'Adebola Ojo', due: '2027-01-15T23:59:00.000Z', by: ids.primaryTeacher },
    { n: 4, title: 'Living and Non-Living Things', instructions: 'List five living things and five non-living things found in your environment. Explain your choices.', subject: 'Basic Science', class_name: 'JSS 2', division: 'high_school', teacher: 'Tunde Adeyemi', due: '2027-01-09T23:59:00.000Z', by: ids.highTeacher },
    { n: 5, title: 'Simple Equations Practice', instructions: 'Solve the ten equations in your exercise book and check each answer.', subject: 'Mathematics', class_name: 'JSS 2', division: 'high_school', teacher: 'Tunde Adeyemi', due: '2027-01-11T23:59:00.000Z', by: ids.highTeacher },
    { n: 6, title: 'Essay Writing: My Community', instructions: 'Write a 250-word essay describing your community and one way to improve it.', subject: 'English Language', class_name: 'SS 1', division: 'high_school', teacher: 'Tunde Adeyemi', due: '2027-01-14T23:59:00.000Z', by: ids.highTeacher },
  ];
  fail('assignments', (await admin.from('assignments').upsert(assignments.map((a) => ({
    id: fid('a5519000', a.n), title: a.title, instructions: a.instructions, subject: a.subject, class_name: a.class_name,
    division: a.division, teacher_name: a.teacher, due_date: a.due, points: 20, allow_file_upload: false,
    published: true, questions: [], created_by: a.by,
  })), { onConflict: 'id' })).error);

  // Assessments (weekly quizzes + CBT tests)
  const assessments = [
    { n: 1, kind: 'quiz', title: 'Week 3 Quiz: Fractions', division: 'nursery_primary', class_name: 'Primary 4', subject: 'Mathematics', duration: 15, pass: 50, attempts: 2, q: 'fractions', by: ids.primaryTeacher },
    { n: 2, kind: 'quiz', title: 'Week 3 Quiz: The Clever Tortoise', division: 'nursery_primary', class_name: 'Primary 5', subject: 'English Studies', duration: 10, pass: 50, attempts: 2, q: 'reading', by: ids.primaryTeacher },
    { n: 3, kind: 'quiz', title: 'Week 3 Quiz: Living Things', division: 'high_school', class_name: 'JSS 2', subject: 'Basic Science', duration: 15, pass: 50, attempts: 2, q: 'livingThings', by: ids.highTeacher },
    { n: 4, kind: 'quiz', title: 'Quadratic Equations Quiz', division: 'high_school', class_name: 'SS 1', subject: 'Mathematics', duration: 20, pass: 50, attempts: 2, q: 'quadratics', by: ids.highTeacher },
    { n: 5, kind: 'cbt', title: 'First Term CBT - English Language', division: 'high_school', class_name: 'SS 1', subject: 'English Language', duration: 25, pass: 50, attempts: 1, q: 'englishCbt', by: ids.highTeacher },
    { n: 6, kind: 'cbt', title: 'First Term CBT - Primary Numeracy', division: 'nursery_primary', class_name: 'Primary 4', subject: 'Mathematics', duration: 20, pass: 50, attempts: 1, q: 'numeracy', by: ids.primaryTeacher },
  ];
  fail('assessments', (await admin.from('assessments').upsert(assessments.map((a) => ({
    id: fid('a55e5500', a.n), kind: a.kind, title: a.title, instructions: 'Demo assessment for portal evaluation. Read each question carefully before you answer.',
    subject: a.subject, class_name: a.class_name, division: a.division, session: SESSION, term: TERM,
    opens_at: '2026-12-20T08:00:00.000Z', closes_at: '2027-02-28T23:59:00.000Z', duration_minutes: a.duration,
    pass_mark: a.pass, attempts_allowed: a.attempts, shuffle_questions: false, shuffle_options: false,
    show_score_immediately: true, published: true, questions: questions[a.q], created_by: a.by,
  })), { onConflict: 'id' })).error);

  // Term results
  const termResults = [
    { n: 1, student: 1, class_name: 'Primary 4', division: 'nursery_primary', subjects: [
      { subject: 'English Studies', ca1: 16, ca2: 14, ca3: 15, exam: 52 }, { subject: 'Mathematics', ca1: 18, ca2: 17, ca3: 16, exam: 58 },
      { subject: 'Basic Science and Technology', ca1: 15, ca2: 15, ca3: 14, exam: 48 }, { subject: 'Creative Arts', ca1: 19, ca2: 18, ca3: 18, exam: 60 },
    ], comment: 'A cheerful and hardworking pupil. Keep practising fractions. (Demo result)' },
    { n: 2, student: 3, class_name: 'JSS 2', division: 'high_school', subjects: [
      { subject: 'English Language', ca1: 15, ca2: 14, ca3: 16, exam: 50 }, { subject: 'Mathematics', ca1: 17, ca2: 16, ca3: 15, exam: 55 },
      { subject: 'Basic Science', ca1: 18, ca2: 17, ca3: 17, exam: 56 }, { subject: 'Business Studies', ca1: 14, ca2: 15, ca3: 14, exam: 47 },
    ], comment: 'A steady term of progress across all subjects. (Demo result)' },
    { n: 3, student: 4, class_name: 'SS 1', division: 'high_school', subjects: [
      { subject: 'English Language', ca1: 17, ca2: 16, ca3: 17, exam: 54 }, { subject: 'Mathematics', ca1: 14, ca2: 13, ca3: 15, exam: 44 },
      { subject: 'Agricultural Science', ca1: 16, ca2: 17, ca3: 16, exam: 51 }, { subject: 'Computer Studies', ca1: 18, ca2: 18, ca3: 17, exam: 58 },
    ], comment: 'Good effort this term. More practice in Mathematics will help. (Demo result)' },
    { n: 4, student: 2, class_name: 'JSS 1', division: 'high_school', subjects: [
      { subject: 'English Language', ca1: 15, ca2: 15, ca3: 14, exam: 49 }, { subject: 'Mathematics', ca1: 16, ca2: 15, ca3: 16, exam: 52 },
      { subject: 'Basic Science', ca1: 17, ca2: 16, ca3: 15, exam: 50 },
    ], comment: 'Settling in well to High School. (Demo result)' },
  ];
  fail('term_results', (await admin.from('term_results').upsert(termResults.map((r) => ({
    id: fid('7e500000', r.n), student_id: studentId[r.student], session: SESSION, term: TERM, class_name: r.class_name,
    division: r.division, subjects: r.subjects, published: true, published_at: '2026-12-19T10:00:00.000Z',
    teacher_comment: r.comment, created_by: r.division === 'nursery_primary' ? ids.primaryTeacher : ids.highTeacher,
  })), { onConflict: 'id' })).error);

  // Attendance records
  const attendance = [];
  const attDates = ['2026-12-14', '2026-12-15', '2026-12-16', '2026-12-17', '2026-12-18', '2026-12-21', '2026-12-22'];
  const attPattern = { 1: ['present', 'present', 'present', 'absent', 'present', 'present', 'present'], 2: ['present', 'present', 'present', 'present', 'absent', 'present', 'present'], 3: ['present', 'absent', 'present', 'present', 'present', 'present', 'present'], 4: ['present', 'present', 'present', 'present', 'present', 'absent', 'present'], 5: ['present', 'present', 'absent', 'present', 'present', 'present', 'present'] };
  let attNo = 0;
  for (const [studentNo, statuses] of Object.entries(attPattern)) {
    const s = students[Number(studentNo) - 1];
    attDates.forEach((date, i) => {
      attNo += 1;
      attendance.push({
        id: fid('a77e0000', attNo), student_id: studentId[s.n], date, status: statuses[i], class_name: s.class_name,
        division: s.division, marked_by: s.division === 'nursery_primary' ? ids.primaryTeacher : ids.highTeacher,
      });
    });
  }
  fail('attendance_records', (await admin.from('attendance_records').upsert(attendance, { onConflict: 'id' })).error);

  // Library items
  const libItems = [
    { n: 1, title: 'Primary Mathematics Pupil Book 4', author: 'Demo Publishers', type: 'book', subject: 'Mathematics', division: 'nursery_primary', class_name: 'Primary 4', copies: 25, available: 20, desc: 'Demo library catalogue entry for Primary 4 Mathematics.' },
    { n: 2, title: 'The Tortoise and the Wisdom Pot', author: 'Demo Folktale Collection', type: 'book', subject: 'English Studies', division: 'nursery_primary', class_name: null, copies: 15, available: 12, desc: 'Demo folktale reader for the Nursery & Primary section.' },
    { n: 3, title: 'Nursery Phonics Picture Book', author: 'Demo Publishers', type: 'book', subject: 'English Studies', division: 'nursery_primary', class_name: 'Nursery 2', copies: 12, available: 9, desc: 'Demo phonics picture book.' },
    { n: 4, title: 'New General Mathematics for JSS 2', author: 'Demo Publishers', type: 'book', subject: 'Mathematics', division: 'high_school', class_name: 'JSS 2', copies: 30, available: 24, desc: 'Demo Mathematics textbook entry for JSS 2.' },
    { n: 5, title: 'Basic Science for JSS 2', author: 'Demo Publishers', type: 'book', subject: 'Basic Science', division: 'high_school', class_name: 'JSS 2', copies: 28, available: 22, desc: 'Demo Basic Science textbook entry for JSS 2.' },
    { n: 6, title: 'SS 1 English Language Textbook', author: 'Demo Publishers', type: 'book', subject: 'English Language', division: 'high_school', class_name: 'SS 1', copies: 24, available: 18, desc: 'Demo English Language textbook entry for SS 1.' },
    { n: 7, title: 'Past Questions: JSCE Basic Science', author: 'CHA Library (demo)', type: 'past_questions', subject: 'Basic Science', division: 'high_school', class_name: 'JSS 3', copies: 10, available: 8, desc: 'Demo past questions booklet entry for JSS 3.' },
    { n: 8, title: 'Introduction to Quadratic Equations', author: 'CHA Library (demo)', type: 'ebook', subject: 'Mathematics', division: 'high_school', class_name: 'SS 1', copies: 1, available: 1, desc: 'Demo ebook entry on quadratic equations (no file attached).' },
  ];
  fail('library_items', (await admin.from('library_items').upsert(libItems.map((l) => ({
    id: fid('11b00000', l.n), title: l.title, author: l.author, item_type: l.type, subject: l.subject, class_name: l.class_name,
    division: l.division, copies: l.copies, available: l.available, description: l.desc, link: null,
  })), { onConflict: 'id' })).error);

  // Reading resources
  const reading = [
    { n: 1, title: 'The Clever Tortoise and the Farmer', author: 'Demo Folktale', category: 'folktale', division: 'nursery_primary', class_name: 'Primary 4', weekend: false, summary: 'A short folktale about wisdom and patience.', content: 'Once upon a time, a clever tortoise lived near a farmer\'s field. Every morning he watched the farmer work and learned something new. One day the rains failed, and the animals needed a plan. This is a demo reading passage for the portal.' },
    { n: 2, title: 'Amina\'s First Day at School', author: 'Demo Story', category: 'educational_story', division: 'nursery_primary', class_name: null, weekend: false, summary: 'Amina discovers that trying new things can be fun.', content: 'Amina held her new pencil box tightly as she walked through the school gate. She did not know anyone in her class yet. By the end of the day she had made two new friends and learned a song. This is a demo reading passage.' },
    { n: 3, title: 'The Water Cycle', author: 'Demo Science Reader', category: 'science_discovery', division: 'nursery_primary', class_name: 'Primary 5', weekend: true, summary: 'How water moves between the earth and the sky.', content: 'The sun heats water in rivers and oceans. The water rises as vapour, forms clouds, and falls again as rain. This movement is called the water cycle. This is a demo reading passage.' },
    { n: 4, title: 'Reading Comprehension: The Power of Kindness', author: 'Demo Comprehension', category: 'comprehension', division: 'high_school', class_name: 'JSS 2', weekend: false, summary: 'A passage about small acts of kindness at school.', content: 'When a new pupil joined the class in the middle of the term, he sat alone at lunch. One classmate invited him to share a table, and soon others joined them. Small acts of kindness can change a person\'s day. This is a demo reading passage.' },
    { n: 5, title: 'The Solar System', author: 'Demo Science Reader', category: 'science_discovery', division: 'high_school', class_name: 'JSS 2', weekend: true, summary: 'An introduction to the sun, planets and their orbits.', content: 'Our solar system is made up of the sun and the objects that orbit it, including eight planets. Earth is the third planet from the sun. This is a demo reading passage.' },
    { n: 6, title: 'The Story of the Nigerian Flag', author: 'Demo General Knowledge', category: 'general_knowledge', division: 'high_school', class_name: 'SS 1', weekend: false, summary: 'A short general-knowledge passage about national symbols.', content: 'The Nigerian flag was designed in 1959 by a student, Taiwo Akinkunmi, and first flown in 1960. Its green stripes represent agriculture and its white stripe represents peace. This is a demo reading passage.' },
  ];
  fail('reading_resources', (await admin.from('reading_resources').upsert(reading.map((r) => ({
    id: fid('4ead0000', r.n), title: r.title, author: r.author, category: r.category, format: 'text', summary: r.summary,
    content: r.content, link: null, points: 10, weekend: r.weekend, class_name: r.class_name, division: r.division,
    questions: [], published: true, created_by: r.division === 'nursery_primary' ? ids.primaryTeacher : ids.highTeacher,
  })), { onConflict: 'id' })).error);

  // Badges, rewards, points
  const badges = [
    { n: 1, name: 'Mathematics Star', description: 'Outstanding effort in Mathematics.', icon: 'star', tone: 'blue' },
    { n: 2, name: 'Avid Reader', description: 'Reads widely and shares what they learn.', icon: 'book', tone: 'green' },
    { n: 3, name: 'Kindness Champion', description: 'Shows kindness and helpfulness to others.', icon: 'heart', tone: 'rose' },
    { n: 4, name: 'Perfect Attendance', description: 'Present at school every day for a term.', icon: 'zap', tone: 'amber' },
    { n: 5, name: 'Creative Artist', description: 'Shows imagination and care in creative work.', icon: 'sparkles', tone: 'violet' },
  ];
  fail('badges', (await admin.from('badges').upsert(badges.map((b) => ({ id: fid('bad00000', b.n), name: b.name, description: b.description, icon: b.icon, tone: b.tone, active: true })), { onConflict: 'id' })).error);
  const rewards = [
    { n: 1, name: 'Stationery Pack', description: 'A demo reward: pencils, ruler and exercise book.', cost: 40, stock: 20 },
    { n: 2, name: 'Library Book Voucher', description: 'A demo reward: choose a story book for the library.', cost: 60, stock: 10 },
    { n: 3, name: 'Creative Arts Kit', description: 'A demo reward: colour pencils and sketch pad.', cost: 80, stock: 8 },
    { n: 4, name: 'Classroom Helper Certificate', description: 'A demo reward recognising helpfulness.', cost: 30, stock: 30 },
    { n: 5, name: 'School Cap', description: 'A demo reward: Creative Hands Academy cap.', cost: 100, stock: 5 },
  ];
  fail('rewards', (await admin.from('rewards').upsert(rewards.map((r) => ({ id: fid('4e3a0000', r.n), name: r.name, description: r.description, cost: r.cost, stock: r.stock, active: true })), { onConflict: 'id' })).error);
  const pointEntries = [
    { n: 1, student: 1, points: 15, reason: 'Completed the Week 3 Fractions quiz.', category: 'quiz', by: ids.primaryTeacher },
    { n: 2, student: 1, points: 10, reason: 'Helped a classmate tidy the art corner.', category: 'conduct', by: ids.primaryTeacher },
    { n: 3, student: 3, points: 20, reason: 'Outstanding Basic Science assignment.', category: 'assignment', by: ids.highTeacher },
    { n: 4, student: 3, points: 10, reason: 'Finished a reading club passage.', category: 'reading', by: ids.highTeacher },
    { n: 5, student: 4, points: 15, reason: 'Led a group presentation in English Language.', category: 'conduct', by: ids.highTeacher },
    { n: 6, student: 2, points: 10, reason: 'Settled in well during the first term.', category: 'admin', by: ids.highTeacher },
  ];
  fail('point_entries', (await admin.from('point_entries').upsert(pointEntries.map((p) => ({
    id: fid('901a7000', p.n), student_id: studentId[p.student], points: p.points, reason: p.reason, category: p.category, awarded_by: p.by,
  })), { onConflict: 'id' })).error);
  const studentBadges = [
    { n: 1, student: 1, badge: 1, note: 'Top effort in fractions this term.' },
    { n: 2, student: 1, badge: 5, note: 'Beautiful butterfly drawing.' },
    { n: 3, student: 3, badge: 2, note: 'Read three extra books this term.' },
    { n: 4, student: 4, badge: 3, note: 'Welcomed a new classmate.' },
  ];
  fail('student_badges', (await admin.from('student_badges').upsert(studentBadges.map((b) => ({
    id: fid('5bad0000', b.n), student_id: studentId[b.student], badge_id: fid('bad00000', b.badge), note: b.note,
    awarded_by: b.student <= 2 ? ids.primaryTeacher : ids.highTeacher, awarded_at: '2026-12-18T10:00:00.000Z',
  })), { onConflict: 'id' })).error);

  // Competitions
  const competitions = [
    { n: 1, title: 'Inter-House Mathematics Challenge', division: 'all', term: TERM, subjects: ['Mathematics'], classes: ['Primary 4', 'Primary 5', 'JSS 1', 'JSS 2', 'SS 1'], status: 'in_progress', opens: '2027-01-15', prize: 'House cup and certificates (demo)', desc: 'A friendly inter-house mathematics challenge for pupils in Primary 4 and above. Demo competition.', rules: 'Each house enters two pupils per class band. No calculators.', prep: 'Number operations, fractions, simple equations and mental maths.' },
    { n: 2, title: 'Primary Creative Arts Exhibition', division: 'nursery_primary', term: TERM, subjects: ['Creative Arts'], classes: ['Primary 1', 'Primary 2', 'Primary 3', 'Primary 4', 'Primary 5', 'Primary 6'], status: 'announced', opens: '2027-01-22', prize: 'Art set and certificate (demo)', desc: 'Pupils display drawings, paintings or craft work. Demo competition.', rules: 'One entry per pupil. Artwork must be completed in school.', prep: 'Practise drawing with shapes, patterns and colour mixing.' },
    { n: 3, title: 'JSS Science Quiz', division: 'high_school', term: TERM, subjects: ['Basic Science', 'Basic Technology'], classes: ['JSS 1', 'JSS 2', 'JSS 3'], status: 'announced', opens: '2027-01-29', prize: 'Science kit and certificate (demo)', desc: 'Teams answer questions on living things, matter, energy and simple machines. Demo competition.', rules: 'Teams of three from each JSS class.', prep: 'Revise Basic Science and Basic Technology notes for the term.' },
  ];
  fail('competitions', (await admin.from('competitions').upsert(competitions.map((c) => ({
    id: fid('c0a9e000', c.n), title: c.title, term: c.term, description: c.desc, rules: c.rules, subjects: c.subjects, classes: c.classes,
    opens_at: c.opens, status: c.status, prize: c.prize, prep_materials: c.prep, division: c.division, created_by: ids.admin,
  })), { onConflict: 'id' })).error);
  fail('competition_scores', (await admin.from('competition_scores').upsert([
    { id: fid('c0a9c000', 1), competition_id: fid('c0a9e000', 1), class_name: 'Primary 4', score: 78, division: 'nursery_primary', recorded_by: ids.primaryTeacher },
    { id: fid('c0a9c000', 2), competition_id: fid('c0a9e000', 1), class_name: 'JSS 2', score: 85, division: 'high_school', recorded_by: ids.highTeacher },
  ], { onConflict: 'id' })).error);

  // Character challenges
  const challenges = [
    { n: 1, title: 'Practise Patience This Week', division: 'all', week: 'Week 1', due: '2027-01-09', prompt: 'Describe one time this week you chose to be patient. What happened and how did you feel?', desc: 'This week we are practising patience at home and in school. Demo character challenge.' },
    { n: 2, title: 'Be a Kind Helper', division: 'nursery_primary', week: 'Week 2', due: '2027-01-16', prompt: 'Write about a time you helped someone without being asked.', desc: 'Look for one way to help at home or in class each day. Demo character challenge.' },
    { n: 3, title: 'Keep Your Word', division: 'high_school', week: 'Week 2', due: '2027-01-16', prompt: 'Share how you kept a promise you made this week, even when it was difficult.', desc: 'This week we focus on integrity: doing what we say we will do. Demo character challenge.' },
  ];
  fail('character_challenges', (await admin.from('character_challenges').upsert(challenges.map((c) => ({
    id: fid('c4a10000', c.n), title: c.title, description: c.desc, week_label: c.week, due_date: c.due, points: 10,
    reflection_prompt: c.prompt, division: c.division, published: true, created_by: ids.admin,
  })), { onConflict: 'id' })).error);

  // Demo credentials file (git-ignored) and summary
  const lines = [
    'CREATIVE HANDS ACADEMY - DEMO PORTAL ACCOUNTS (seeded by scripts/seed-demo.mjs)',
    `Shared password for every demo account: ${PASSWORD}`,
    'Portal login: /portal/login    (change or remove these accounts before real school use)',
    '',
    ...ACCOUNTS.map((a) => `${a.role.padEnd(13)} ${a.division.padEnd(16)} ${a.email.padEnd(30)} ${a.label}`),
    '',
    'Nursery & Primary students: Primary 1-6 and Nursery 1-2. High School students: JSS 1-3 and SS 1-3.',
  ];
  writeFileSync(resolve(process.cwd(), 'DEMO_ACCOUNTS.txt'), lines.join('\n') + '\n');
  console.log('Wrote DEMO_ACCOUNTS.txt');
  console.log('Demo seed complete.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
