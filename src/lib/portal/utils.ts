import type { PortalStudent } from './types';

export function fullName(student: Pick<PortalStudent, 'first_name' | 'middle_name' | 'surname'>) {
  return [student.first_name, student.middle_name, student.surname].filter(Boolean).join(' ');
}

export function formatNaira(value: number | null | undefined) {
  const amount = Number(value ?? 0);
  return new Intl.NumberFormat('en-NG', {
    style: 'currency',
    currency: 'NGN',
    maximumFractionDigits: Number.isInteger(amount) ? 0 : 2,
  }).format(amount);
}

export function formatPortalDate(value: string | null | undefined, opts?: Intl.DateTimeFormatOptions) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleDateString('en-GB', opts ?? { day: 'numeric', month: 'short', year: 'numeric' });
}

export function formatPortalDateTime(value: string | null | undefined) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

export function todayISO() {
  const now = new Date();
  const offset = now.getTimezoneOffset();
  return new Date(now.getTime() - offset * 60_000).toISOString().slice(0, 10);
}

export function toDateInput(value: string | null | undefined) {
  if (!value) return '';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  return d.toISOString().slice(0, 10);
}

export function toDateTimeLocal(value: string | null | undefined) {
  if (!value) return '';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  const offset = d.getTimezoneOffset();
  return new Date(d.getTime() - offset * 60_000).toISOString().slice(0, 16);
}

export const ADMISSION_STATUS_LABELS: Record<string, string> = {
  new: 'New',
  contacted: 'Contacted',
  under_review: 'Under Review',
  assessment: 'Assessment',
  offered: 'Offered',
  accepted: 'Accepted',
  declined: 'Declined',
  closed: 'Closed',
};

export const ADMISSION_STATUSES = [
  'new',
  'contacted',
  'under_review',
  'assessment',
  'offered',
  'accepted',
  'declined',
  'closed',
] as const;

export const MESSAGE_STATUSES = ['new', 'read', 'replied', 'closed'] as const;

export const PAYMENT_METHOD_LABELS: Record<string, string> = {
  paystack: 'Paystack',
  bank_transfer: 'Bank Transfer',
  cash: 'Cash',
  pos: 'POS',
};

export const FEE_TYPE_LABELS: Record<string, string> = {
  tuition: 'Tuition',
  exam: 'Examination',
  library: 'Library',
  activity: 'Activity',
  boarding: 'Boarding',
  other: 'Other',
};

export const MATERIAL_TYPE_LABELS: Record<string, string> = {
  note: 'Note',
  video: 'Video',
  assignment: 'Assignment',
  quiz: 'Quiz',
  practice_test: 'Practice Test',
  cbt: 'CBT',
};

export const RESOURCE_TYPE_LABELS: Record<string, string> = {
  book: 'Book',
  ebook: 'E-book',
  journal: 'Journal',
  past_questions: 'Past Questions',
  video: 'Video',
};

export const READING_CATEGORY_LABELS: Record<string, string> = {
  folktale: 'Folk tale',
  educational_story: 'Educational story',
  moral_instruction: 'Moral instruction',
  science_discovery: 'Science & discovery',
  general_knowledge: 'General knowledge',
  literature: 'Literature',
  comprehension: 'Comprehension',
};

export const QUESTION_TYPE_LABELS: Record<string, string> = {
  multiple_choice: 'Multiple choice',
  true_false: 'True or false',
  fill_gap: 'Fill in the gap',
  short_answer: 'Short answer',
  calculation: 'Calculation',
  essay: 'Essay',
};

export const STUDENT_STATUS_LABELS: Record<string, string> = {
  active: 'Active',
  graduated: 'Graduated',
  transferred: 'Transferred',
  withdrawn: 'Withdrawn',
  suspended: 'Suspended',
};

export const AUDIENCE_LABELS: Record<string, string> = {
  everyone: 'Everyone',
  parents: 'Parents',
  students: 'Students',
  staff: 'Staff',
};

export const LOAN_STATUS_LABELS: Record<string, string> = {
  requested: 'Requested',
  borrowed: 'Borrowed',
  returned: 'Returned',
  declined: 'Declined',
};

export const COMPETITION_STATUS_LABELS: Record<string, string> = {
  announced: 'Announced',
  in_progress: 'In progress',
  completed: 'Completed',
};

export function gradeLetter(percent: number) {
  if (percent >= 80) return 'A';
  if (percent >= 70) return 'B';
  if (percent >= 60) return 'C';
  if (percent >= 50) return 'D';
  if (percent >= 40) return 'E';
  return 'F';
}
