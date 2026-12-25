import type { SessionInfo } from '@/lib/auth';
import type { AppRole } from '@/lib/types';

export type PortalRole =
  | 'super_admin'
  | 'school_admin'
  | 'registrar'
  | 'accountant'
  | 'teacher'
  | 'librarian'
  | 'parent'
  | 'student';

export type PortalFeature =
  | 'dashboard'
  | 'admissions'
  | 'students'
  | 'fees'
  | 'fee-categories'
  | 'fee-analytics'
  | 'payment-settings'
  | 'results'
  | 'attendance'
  | 'timetable'
  | 'announcements'
  | 'messages'
  | 'team'
  | 'profile'
  | 'lms'
  | 'assignments'
  | 'quizzes'
  | 'cbt'
  | 'library'
  | 'reading'
  | 'achievements'
  | 'competitions'
  | 'character'
  | 'progress'
  | 'tutor'
  | 'academics'
  | 'owner';

export type PortalNavItem = {
  href: string;
  label: string;
  icon: string;
  feature: PortalFeature;
  group: 'Overview' | 'Academics' | 'Learning' | 'Wellbeing' | 'Finance' | 'Administration' | 'Account';
};

export const PORTAL_ROLES: PortalRole[] = [
  'super_admin',
  'school_admin',
  'registrar',
  'accountant',
  'teacher',
  'librarian',
  'parent',
  'student',
];

export const PORTAL_ROLE_LABELS: Record<PortalRole, string> = {
  super_admin: 'Super Administrator',
  school_admin: 'School Administrator',
  registrar: 'Registrar',
  accountant: 'Accountant',
  teacher: 'Teacher',
  librarian: 'Librarian',
  parent: 'Parent / Guardian',
  student: 'Student',
};

export const SCHOOL_ROLE_LABELS: Record<string, string> = {
  school_admin: 'School Administrator',
  registrar: 'Registrar',
  accountant: 'Accountant',
  teacher: 'Teacher',
  librarian: 'Librarian',
  parent: 'Parent / Guardian',
  student: 'Student',
};

const ALL_FEATURES: PortalFeature[] = [
  'dashboard',
  'admissions',
  'students',
  'fees',
  'fee-categories',
  'fee-analytics',
  'payment-settings',
  'results',
  'attendance',
  'timetable',
  'announcements',
  'messages',
  'team',
  'profile',
  'lms',
  'assignments',
  'quizzes',
  'cbt',
  'library',
  'reading',
  'achievements',
  'competitions',
  'character',
  'progress',
  'tutor',
  'academics',
  'owner',
];

const SCHOOL_ADMIN_FEATURES = ALL_FEATURES.filter((f) => f !== 'payment-settings' && f !== 'owner');

const REGISTRAR_FEATURES: PortalFeature[] = [
  'dashboard',
  'admissions',
  'students',
  'results',
  'progress',
  'announcements',
  'messages',
  'fee-categories',
  'fee-analytics',
  'profile',
];

const ACCOUNTANT_FEATURES: PortalFeature[] = [
  'dashboard',
  'students',
  'fees',
  'fee-categories',
  'fee-analytics',
  'announcements',
  'profile',
];

const TEACHER_FEATURES: PortalFeature[] = [
  'dashboard',
  'students',
  'results',
  'attendance',
  'timetable',
  'announcements',
  'profile',
  'lms',
  'assignments',
  'quizzes',
  'cbt',
  'library',
  'reading',
  'achievements',
  'competitions',
  'character',
  'progress',
];

const LIBRARIAN_FEATURES: PortalFeature[] = [
  'dashboard',
  'library',
  'reading',
  'announcements',
  'profile',
];

const FAMILY_FEATURES: PortalFeature[] = [
  'dashboard',
  'fees',
  'library',
  'lms',
  'timetable',
  'results',
  'attendance',
  'announcements',
  'profile',
  'assignments',
  'quizzes',
  'cbt',
  'achievements',
  'reading',
  'tutor',
  'competitions',
  'character',
  'progress',
];

export const ROLE_FEATURES: Record<PortalRole, PortalFeature[]> = {
  super_admin: ALL_FEATURES,
  school_admin: SCHOOL_ADMIN_FEATURES,
  registrar: REGISTRAR_FEATURES,
  accountant: ACCOUNTANT_FEATURES,
  teacher: TEACHER_FEATURES,
  librarian: LIBRARIAN_FEATURES,
  parent: FAMILY_FEATURES,
  student: FAMILY_FEATURES,
};

export function isPortalRole(role: string | null | undefined): role is PortalRole {
  return Boolean(role) && (PORTAL_ROLES as string[]).includes(role as string);
}

export function isFamilyRole(role: string | null | undefined): boolean {
  return role === 'parent' || role === 'student';
}

export function canAccessFeature(role: string | null | undefined, feature: PortalFeature): boolean {
  if (!isPortalRole(role)) return false;
  return ROLE_FEATURES[role].includes(feature);
}

/** Whether a role may create/update/delete records in a portal area. */
export function canManage(role: string | null | undefined, feature: PortalFeature): boolean {
  if (!isPortalRole(role)) return false;
  if (role === 'super_admin') return true;
  if (role === 'school_admin') return feature !== 'payment-settings' && feature !== 'owner';
  switch (feature) {
    case 'admissions':
    case 'messages':
    case 'students':
      return role === 'registrar';
    case 'announcements':
      return role === 'teacher' || role === 'registrar';
    case 'lms':
    case 'assignments':
    case 'quizzes':
    case 'cbt':
    case 'results':
    case 'attendance':
    case 'timetable':
    case 'achievements':
    case 'competitions':
    case 'character':
    case 'progress':
      return role === 'teacher';
    case 'fees':
    case 'fee-categories':
      return role === 'accountant';
    case 'library':
      return role === 'librarian';
    case 'reading':
      return role === 'teacher' || role === 'librarian';
    default:
      return false;
  }
}

export const PORTAL_NAV: PortalNavItem[] = [
  { href: '/portal', label: 'Dashboard', icon: 'layout-dashboard', feature: 'dashboard', group: 'Overview' },
  { href: '/portal/announcements', label: 'Announcements', icon: 'megaphone', feature: 'announcements', group: 'Overview' },

  { href: '/portal/students', label: 'Students', icon: 'graduation-cap', feature: 'students', group: 'Academics' },
  { href: '/portal/admissions', label: 'Admissions', icon: 'clipboard-list', feature: 'admissions', group: 'Academics' },
  { href: '/portal/results', label: 'Results', icon: 'award', feature: 'results', group: 'Academics' },
  { href: '/portal/attendance', label: 'Attendance', icon: 'calendar-check', feature: 'attendance', group: 'Academics' },
  { href: '/portal/timetable', label: 'Timetable', icon: 'calendar-days', feature: 'timetable', group: 'Academics' },
  { href: '/portal/academics', label: 'Academic settings', icon: 'sliders-horizontal', feature: 'academics', group: 'Academics' },

  { href: '/portal/lms', label: 'Learning materials', icon: 'book-open', feature: 'lms', group: 'Learning' },
  { href: '/portal/assignments', label: 'Assignments', icon: 'clipboard-pen', feature: 'assignments', group: 'Learning' },
  { href: '/portal/quizzes', label: 'Weekly quizzes', icon: 'circle-help', feature: 'quizzes', group: 'Learning' },
  { href: '/portal/cbt', label: 'CBT tests', icon: 'monitor-check', feature: 'cbt', group: 'Learning' },
  { href: '/portal/library', label: 'Library', icon: 'library', feature: 'library', group: 'Learning' },
  { href: '/portal/reading', label: 'Reading club', icon: 'book-marked', feature: 'reading', group: 'Learning' },
  { href: '/portal/progress', label: 'Progress', icon: 'trending-up', feature: 'progress', group: 'Learning' },

  { href: '/portal/achievements', label: 'Achievements', icon: 'trophy', feature: 'achievements', group: 'Wellbeing' },
  { href: '/portal/competitions', label: 'Competitions', icon: 'medal', feature: 'competitions', group: 'Wellbeing' },
  { href: '/portal/character', label: 'Character Builders', icon: 'heart-handshake', feature: 'character', group: 'Wellbeing' },
  { href: '/portal/tutor', label: 'Study coach', icon: 'sparkles', feature: 'tutor', group: 'Wellbeing' },

  { href: '/portal/fees', label: 'Fees & payments', icon: 'wallet', feature: 'fees', group: 'Finance' },
  { href: '/portal/fee-categories', label: 'Fee categories', icon: 'tags', feature: 'fee-categories', group: 'Finance' },
  { href: '/portal/fee-analytics', label: 'Fee analytics', icon: 'chart-column', feature: 'fee-analytics', group: 'Finance' },
  { href: '/portal/payment-settings', label: 'Payment settings', icon: 'credit-card', feature: 'payment-settings', group: 'Finance' },

  { href: '/portal/messages', label: 'Contact messages', icon: 'mail', feature: 'messages', group: 'Administration' },
  { href: '/portal/team', label: 'Team & accounts', icon: 'users', feature: 'team', group: 'Administration' },
  { href: '/portal/owner', label: 'Owner console', icon: 'building-2', feature: 'owner', group: 'Administration' },
  { href: '/portal/profile', label: 'My profile', icon: 'user-round', feature: 'profile', group: 'Account' },
];

export function isCmsRole(role: string | null | undefined): boolean {
  return role === 'super_admin' || role === 'website_admin' || role === 'content_editor';
}

export function roleHome(role: AppRole | string | null | undefined): string {
  if (isPortalRole(role)) return '/portal';
  if (isCmsRole(role)) return '/admin';
  return '/portal/login';
}

export type PortalSession = SessionInfo & { profile: SessionInfo['profile'] & { role: PortalRole } };
