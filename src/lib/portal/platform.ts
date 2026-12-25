import type { PlatformPlan, PlatformSubscription } from './types';

export const PLATFORM_PLANS: PlatformPlan[] = ['Basic', 'Starter', 'Premium', 'Professional'];
export const PLATFORM_SUBSCRIPTIONS: PlatformSubscription[] = ['Active', 'Trial', 'Past due', 'Suspended'];

/** Suggested monthly software fee per school in Naira. */
export const PLAN_PRICES: Record<PlatformPlan, number> = {
  Basic: 45000,
  Starter: 90000,
  Premium: 150000,
  Professional: 250000,
};

export const PLAN_HINTS: Record<PlatformPlan, string> = {
  Basic: 'Core portal: records, results, attendance, timetable and learning materials.',
  Starter: 'Adds assignments, weekly quizzes, library, reading club and admissions tools.',
  Premium: 'Adds CBT tests, achievements, competitions, character builders and fee analytics.',
  Professional: 'Every portal feature including the personal study coach.',
};

/** Portal features the software owner can override per school. */
export const OWNER_FEATURES: { key: string; label: string }[] = [
  { key: 'admissions', label: 'Admissions pipeline' },
  { key: 'students', label: 'Student records' },
  { key: 'fees', label: 'Fees & payments' },
  { key: 'fee-categories', label: 'Fee categories' },
  { key: 'fee-analytics', label: 'Fee analytics' },
  { key: 'payment-settings', label: 'School Paystack settings' },
  { key: 'results', label: 'Results' },
  { key: 'attendance', label: 'Attendance' },
  { key: 'timetable', label: 'Timetable' },
  { key: 'announcements', label: 'Announcements' },
  { key: 'messages', label: 'Contact messages' },
  { key: 'team', label: 'Team & accounts' },
  { key: 'lms', label: 'Learning materials' },
  { key: 'assignments', label: 'Assignments' },
  { key: 'quizzes', label: 'Weekly quizzes' },
  { key: 'cbt', label: 'CBT tests' },
  { key: 'library', label: 'Library' },
  { key: 'reading', label: 'Reading club' },
  { key: 'progress', label: 'Progress' },
  { key: 'achievements', label: 'Achievements' },
  { key: 'competitions', label: 'Competitions' },
  { key: 'character', label: 'Character Builders' },
  { key: 'tutor', label: 'Study coach' },
  { key: 'academics', label: 'Academic settings' },
];

const STARTER_AND_UP = new Set([
  'assignments',
  'quizzes',
  'library',
  'reading',
  'messages',
  'progress',
  'admissions',
  'fee-categories',
]);

const PREMIUM_AND_UP = new Set([
  ...STARTER_AND_UP,
  'cbt',
  'achievements',
  'competitions',
  'character',
  'tutor',
  'fee-analytics',
]);

const BASIC = new Set([
  'dashboard',
  'students',
  'fees',
  'results',
  'attendance',
  'timetable',
  'announcements',
  'team',
  'lms',
  'profile',
  'academics',
]);

/** Baseline feature entitlement implied by a plan (before owner overrides). */
export function planIncludesFeature(plan: PlatformPlan, feature: string): boolean {
  if (feature === 'owner') return false;
  if (plan === 'Professional') return true;
  if (plan === 'Premium') return PREMIUM_AND_UP.has(feature);
  if (plan === 'Starter') return STARTER_AND_UP.has(feature);
  return BASIC.has(feature);
}

export function slugifySchoolId(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
}
