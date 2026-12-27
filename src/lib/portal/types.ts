export type Division = 'nursery_primary' | 'high_school' | 'all';
export type DivisionKey = Exclude<Division, 'all'>;

export type StudentStatus = 'active' | 'graduated' | 'transferred' | 'withdrawn' | 'suspended';

export interface PortalStudent {
  division?: Division;
  id: string;
  admission_no: string;
  first_name: string;
  middle_name: string | null;
  surname: string | null;
  gender: string | null;
  date_of_birth: string | null;
  class_name: string;
  session_of_admission: string | null;
  date_of_admission: string | null;
  address: string | null;
  previous_school: string | null;
  guardian_name: string | null;
  guardian_phone: string | null;
  guardian_email: string | null;
  emergency_contact_name: string | null;
  emergency_contact_phone: string | null;
  medical_notes: string | null;
  status: StudentStatus;
  profile_id: string | null;
  notes: string | null;
  promotion_history?: PromotionHistoryEntry[];
  last_promoted_session?: string | null;
  last_promotion_at?: string | null;
  graduated_at?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface PromotionHistoryEntry {
  session: string;
  at?: string;
  fromClass?: string;
  toClass?: string;
  fromDivision?: string;
  toDivision?: string;
  outcome?: 'Promoted' | 'Graduated';
  by?: string;
  byEmail?: string;
}

export interface StudentGuardian {
  student_id: string;
  profile_id: string;
  relationship: string | null;
  created_at?: string;
}

export interface PortalSettings {
  id: number;
  current_session: string;
  current_term: string;
  result_gate_percent: number;
}

export interface SchoolClass {
  division?: Division;
  id: string;
  name: string;
  sort_order: number;
  active: boolean;
}

export interface Subject {
  division?: Division;
  id: string;
  name: string;
  code: string | null;
  sort_order: number;
  active: boolean;
}

export interface FeeCategory {
  division?: Division;
  id: string;
  name: string;
  category_type: 'tuition' | 'exam' | 'library' | 'activity' | 'boarding' | 'other';
  class_name: string | null;
  amount: number;
  is_active: boolean;
  description: string | null;
  result_gate_percent: number;
  created_at?: string;
}

export interface Payment {
  id: string;
  student_id: string;
  category_id: string | null;
  amount: number;
  method: 'paystack' | 'bank_transfer' | 'cash' | 'pos';
  reference: string;
  term: string | null;
  session: string | null;
  status: 'pending' | 'completed' | 'failed' | 'rejected';
  gateway: string | null;
  gateway_reference: string | null;
  /** Bank/POS transaction reference or teller number supplied by the family. */
  external_reference?: string | null;
  paid_at: string;
  recorded_by: string | null;
  /** Portal user (parent/student) who submitted a manual payment for approval. */
  submitted_by?: string | null;
  /** Staff member who approved or rejected a submitted payment. */
  reviewed_by?: string | null;
  reviewed_at?: string | null;
  review_notes?: string | null;
  notes: string | null;
  created_at?: string;
}

export interface LearningMaterial {
  division?: Division;
  id: string;
  title: string;
  description: string | null;
  material_type: 'note' | 'video' | 'assignment' | 'quiz' | 'practice_test' | 'cbt';
  subject: string | null;
  class_name: string | null;
  due_date: string | null;
  link: string | null;
  published: boolean;
  created_by: string | null;
  created_at?: string;
}

export type QuestionType = 'multiple_choice' | 'true_false' | 'fill_gap' | 'short_answer' | 'calculation' | 'essay';

export interface LearningQuestion {
  id: string;
  type: QuestionType;
  prompt: string;
  options?: string[];
  answer?: string;
  marks: number;
}

export interface Assignment {
  division?: Division;
  id: string;
  title: string;
  instructions: string | null;
  subject: string | null;
  class_name: string;
  teacher_name: string | null;
  due_date: string | null;
  points: number;
  allow_file_upload: boolean;
  published: boolean;
  questions: LearningQuestion[];
  created_by: string | null;
  created_at?: string;
}

export interface AssignmentSubmission {
  id: string;
  assignment_id: string;
  student_id: string;
  answers: Record<string, string>;
  file_url: string | null;
  submitted_at: string;
  score: number | null;
  feedback: string | null;
  graded_at: string | null;
}

export interface Assessment {
  division?: Division;
  id: string;
  kind: 'quiz' | 'cbt';
  title: string;
  instructions: string | null;
  subject: string | null;
  class_name: string;
  session: string | null;
  term: string | null;
  opens_at: string | null;
  closes_at: string | null;
  duration_minutes: number;
  pass_mark: number;
  attempts_allowed: number;
  shuffle_questions: boolean;
  shuffle_options: boolean;
  show_score_immediately: boolean;
  published: boolean;
  questions: LearningQuestion[];
  created_by: string | null;
  created_at?: string;
}

export interface AssessmentAttempt {
  id: string;
  assessment_id: string;
  student_id: string;
  attempt_number: number;
  started_at: string;
  submitted_at: string;
  time_spent_seconds: number;
  answers: Record<string, string>;
  score: number;
  total: number;
}

export interface SubjectResult {
  subject: string;
  ca1?: number;
  ca2?: number;
  ca3?: number;
  exam?: number;
}

export interface TermResult {
  id: string;
  student_id: string;
  session: string;
  term: string;
  class_name: string | null;
  subjects: SubjectResult[];
  published: boolean;
  published_at: string | null;
  teacher_comment: string | null;
  created_at?: string;
}

export interface AttendanceRecord {
  id: string;
  student_id: string;
  date: string;
  status: 'present' | 'absent';
  class_name: string | null;
  marked_by: string | null;
}

export interface TimetableSlot {
  division?: Division;
  id: string;
  class_name: string;
  day: 'Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday';
  start_time: string;
  end_time: string;
  subject: string;
  teacher_name: string | null;
  room: string | null;
}

export interface PortalAnnouncement {
  division?: Division;
  id: string;
  title: string;
  body: string;
  audience: 'everyone' | 'parents' | 'students' | 'staff';
  class_name: string | null;
  category: string | null;
  author_name: string | null;
  published_at: string;
  created_by: string | null;
}

export interface LibraryItem {
  division?: Division;
  id: string;
  title: string;
  author: string | null;
  item_type: 'book' | 'ebook' | 'journal' | 'past_questions' | 'video';
  subject: string | null;
  class_name: string | null;
  copies: number;
  available: number;
  description: string | null;
  link: string | null;
}

export interface LibraryLoan {
  id: string;
  item_id: string;
  student_id: string;
  requested_by: string | null;
  status: 'requested' | 'borrowed' | 'returned' | 'declined';
  requested_at: string;
  due_date: string | null;
  returned_at: string | null;
  notes: string | null;
}

export interface ReadingResource {
  division?: Division;
  id: string;
  title: string;
  author: string | null;
  category: string;
  format: 'text' | 'pdf' | 'audio' | 'video';
  summary: string | null;
  content: string | null;
  link: string | null;
  points: number;
  weekend: boolean;
  class_name: string | null;
  questions: LearningQuestion[];
  published: boolean;
  created_at?: string;
}

export interface ReadingSubmission {
  id: string;
  resource_id: string;
  student_id: string;
  answers: Record<string, string>;
  score: number | null;
  total: number | null;
  submitted_at: string;
}

export interface PointEntry {
  id: string;
  student_id: string;
  points: number;
  reason: string;
  category: string;
  created_at: string;
}

export interface Badge {
  id: string;
  name: string;
  description: string | null;
  icon: string;
  tone: string;
  active: boolean;
}

export interface StudentBadge {
  id: string;
  student_id: string;
  badge_id: string;
  note: string | null;
  awarded_at: string;
}

export interface Reward {
  id: string;
  name: string;
  description: string | null;
  cost: number;
  stock: number;
  active: boolean;
}

export interface RewardRedemption {
  id: string;
  student_id: string;
  reward_id: string;
  cost: number;
  status: 'pending' | 'fulfilled' | 'declined';
  requested_at: string;
  handled_at: string | null;
}

export interface Competition {
  division?: Division;
  id: string;
  title: string;
  term: string | null;
  description: string | null;
  rules: string | null;
  subjects: string[];
  classes: string[];
  opens_at: string | null;
  status: 'announced' | 'in_progress' | 'completed';
  prize: string | null;
  prep_materials: string | null;
}

export interface CompetitionScore {
  id: string;
  competition_id: string;
  class_name: string;
  score: number;
  recorded_at: string;
}

export interface CharacterChallenge {
  division?: Division;
  id: string;
  title: string;
  description: string | null;
  week_label: string | null;
  due_date: string | null;
  points: number;
  reflection_prompt: string | null;
  published: boolean;
}

export interface CharacterEntry {
  id: string;
  challenge_id: string;
  student_id: string;
  response: string;
  submitted_at: string;
}

export interface CharacterNomination {
  id: string;
  student_id: string;
  teacher_id: string | null;
  note: string;
  points: number;
  created_at: string;
}

export interface PortalProfile {
  division?: Division;
  id: string;
  email: string | null;
  full_name: string | null;
  role: string;
  phone?: string | null;
  title?: string | null;
  avatar_url?: string | null;
  active?: boolean;
  created_at?: string;
}

export type PlatformPlan = 'Basic' | 'Starter' | 'Premium' | 'Professional';
export type PlatformSubscription = 'Active' | 'Trial' | 'Past due' | 'Suspended';
export type PlatformInvoiceStatus = 'Paid' | 'Pending' | 'Failed';

export interface PlatformSchool {
  id: string;
  name: string;
  short_name: string;
  division: string;
  admin_name: string;
  admin_email: string;
  phone: string;
  address: string;
  plan: PlatformPlan;
  subscription: PlatformSubscription;
  monthly_fee: number;
  student_count: number;
  active: boolean;
  maintenance: boolean;
  paystack_mode: 'test' | 'live';
  last_payment_at: string | null;
  next_renewal: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface PlatformInvoice {
  id: string;
  school_id: string;
  school_name: string;
  amount: number;
  period: string;
  reference: string;
  status: PlatformInvoiceStatus;
  paid_at: string | null;
  created_at?: string;
}

export interface PlatformSchoolFeature {
  school_id: string;
  feature: string;
  enabled: boolean;
  updated_at?: string;
}

export interface PlatformAuditEntry {
  id: string;
  at: string;
  actor: string;
  actor_email: string;
  action: string;
  scope: string;
  tone: 'emerald' | 'red' | 'sky' | 'amber';
}

export interface PlatformSettings {
  id: 'owner';
  mode: 'test' | 'live';
  support_email: string;
  support_phone: string;
  notice: string;
  updated_at?: string;
}
