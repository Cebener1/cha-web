-- ============================================================================
-- Creative Hands Academy - school portal schema, helpers, RLS policies
-- ----------------------------------------------------------------------------
-- Covers: students & guardians, admissions pipeline, fees & payments,
-- academic settings (classes/subjects/session), results, attendance,
-- timetable, announcements, LMS, assignments, quizzes & CBT, library,
-- reading, achievements, competitions, character builders, AI tutor quota,
-- and private Paystack payment settings.
--
-- Design notes:
--  * Staff are trusted to read school records; writes are restricted by role.
--  * Parents and students are scoped to their own linked student record(s)
--    through public.my_student_ids() and public.my_class_names().
--  * Payment gateway secrets live in payment_settings (RLS enabled, no
--    policies) and are only read by the server using the service-role key.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- Extend profiles with portal profile fields
-- ---------------------------------------------------------------------------
alter table public.profiles add column if not exists phone text;
alter table public.profiles add column if not exists title text;
alter table public.profiles add column if not exists avatar_url text;
alter table public.profiles add column if not exists active boolean not null default true;

-- ---------------------------------------------------------------------------
-- Portal settings (single row: session, term, result fee gate)
-- ---------------------------------------------------------------------------
create table if not exists public.portal_settings (
  id int primary key default 1 check (id = 1),
  current_session text not null default '2026/2027',
  current_term text not null default 'First Term',
  result_gate_percent int not null default 0 check (result_gate_percent between 0 and 100),
  updated_at timestamptz not null default now()
);

insert into public.portal_settings (id) values (1) on conflict (id) do nothing;

drop trigger if exists touch_portal_settings on public.portal_settings;
create trigger touch_portal_settings
  before update on public.portal_settings
  for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------------
-- Classes & subjects (managed in Academic Settings; empty until school adds)
-- ---------------------------------------------------------------------------
create table if not exists public.classes (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  sort_order int not null default 0,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.subjects (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  code text,
  sort_order int not null default 0,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Students & guardians
-- ---------------------------------------------------------------------------
create table if not exists public.students (
  id uuid primary key default gen_random_uuid(),
  admission_no text not null unique,
  first_name text not null,
  middle_name text,
  surname text not null,
  gender text check (gender in ('male', 'female')),
  date_of_birth date,
  class_name text not null,
  session_of_admission text,
  date_of_admission date,
  address text,
  previous_school text,
  guardian_name text,
  guardian_phone text,
  guardian_email text,
  emergency_contact_name text,
  emergency_contact_phone text,
  medical_notes text,
  status text not null default 'active'
    check (status in ('active', 'graduated', 'transferred', 'withdrawn', 'suspended')),
  profile_id uuid references public.profiles(id) on delete set null,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists students_class_name_idx on public.students (class_name);
create index if not exists students_status_idx on public.students (status);
create unique index if not exists students_profile_id_key
  on public.students (profile_id) where profile_id is not null;

drop trigger if exists touch_students on public.students;
create trigger touch_students
  before update on public.students
  for each row execute function public.touch_updated_at();

create table if not exists public.student_guardians (
  student_id uuid not null references public.students(id) on delete cascade,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  relationship text,
  created_at timestamptz not null default now(),
  primary key (student_id, profile_id)
);

create index if not exists student_guardians_profile_idx on public.student_guardians (profile_id);

-- ---------------------------------------------------------------------------
-- Fees & payments
-- ---------------------------------------------------------------------------
create table if not exists public.fee_categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  category_type text not null default 'other'
    check (category_type in ('tuition', 'exam', 'library', 'activity', 'boarding', 'other')),
  class_name text,
  amount numeric(12, 2) not null check (amount >= 0),
  is_active boolean not null default true,
  description text,
  result_gate_percent int not null default 0 check (result_gate_percent between 0 and 100),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists touch_fee_categories on public.fee_categories;
create trigger touch_fee_categories
  before update on public.fee_categories
  for each row execute function public.touch_updated_at();

create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id) on delete cascade,
  category_id uuid references public.fee_categories(id) on delete set null,
  amount numeric(12, 2) not null check (amount > 0),
  method text not null default 'cash'
    check (method in ('paystack', 'bank_transfer', 'cash', 'pos')),
  reference text not null unique,
  term text,
  session text,
  status text not null default 'completed'
    check (status in ('pending', 'completed', 'failed')),
  gateway text,
  gateway_reference text,
  paid_at timestamptz not null default now(),
  recorded_by uuid references public.profiles(id) on delete set null,
  notes text,
  created_at timestamptz not null default now()
);

create index if not exists payments_student_idx on public.payments (student_id);
create index if not exists payments_status_idx on public.payments (status);

-- ---------------------------------------------------------------------------
-- LMS learning materials
-- ---------------------------------------------------------------------------
create table if not exists public.learning_materials (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  material_type text not null default 'note'
    check (material_type in ('note', 'video', 'assignment', 'quiz', 'practice_test', 'cbt')),
  subject text,
  class_name text,
  due_date date,
  link text,
  published boolean not null default true,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists touch_learning_materials on public.learning_materials;
create trigger touch_learning_materials
  before update on public.learning_materials
  for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------------
-- Assignments & submissions
-- ---------------------------------------------------------------------------
create table if not exists public.assignments (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  instructions text,
  subject text,
  class_name text not null,
  teacher_name text,
  due_date timestamptz,
  points int not null default 0 check (points >= 0),
  allow_file_upload boolean not null default false,
  published boolean not null default true,
  questions jsonb not null default '[]'::jsonb,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists touch_assignments on public.assignments;
create trigger touch_assignments
  before update on public.assignments
  for each row execute function public.touch_updated_at();

create table if not exists public.assignment_submissions (
  id uuid primary key default gen_random_uuid(),
  assignment_id uuid not null references public.assignments(id) on delete cascade,
  student_id uuid not null references public.students(id) on delete cascade,
  answers jsonb not null default '{}'::jsonb,
  file_url text,
  submitted_at timestamptz not null default now(),
  score numeric(8, 2),
  feedback text,
  graded_at timestamptz,
  graded_by uuid references public.profiles(id) on delete set null,
  unique (assignment_id, student_id)
);

create index if not exists assignment_submissions_student_idx on public.assignment_submissions (student_id);

-- ---------------------------------------------------------------------------
-- Quizzes & CBT (shared assessments table with kind)
-- ---------------------------------------------------------------------------
create table if not exists public.assessments (
  id uuid primary key default gen_random_uuid(),
  kind text not null default 'quiz' check (kind in ('quiz', 'cbt')),
  title text not null,
  instructions text,
  subject text,
  class_name text not null,
  session text,
  term text,
  opens_at timestamptz,
  closes_at timestamptz,
  duration_minutes int not null default 30 check (duration_minutes > 0),
  pass_mark int not null default 50 check (pass_mark between 0 and 100),
  attempts_allowed int not null default 1 check (attempts_allowed > 0),
  shuffle_questions boolean not null default false,
  shuffle_options boolean not null default false,
  show_score_immediately boolean not null default true,
  published boolean not null default false,
  questions jsonb not null default '[]'::jsonb,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists touch_assessments on public.assessments;
create trigger touch_assessments
  before update on public.assessments
  for each row execute function public.touch_updated_at();

create table if not exists public.assessment_attempts (
  id uuid primary key default gen_random_uuid(),
  assessment_id uuid not null references public.assessments(id) on delete cascade,
  student_id uuid not null references public.students(id) on delete cascade,
  attempt_number int not null default 1,
  started_at timestamptz not null default now(),
  submitted_at timestamptz not null default now(),
  time_spent_seconds int not null default 0,
  answers jsonb not null default '{}'::jsonb,
  score numeric(8, 2) not null default 0,
  total numeric(8, 2) not null default 0,
  unique (assessment_id, student_id, attempt_number)
);

create index if not exists assessment_attempts_student_idx on public.assessment_attempts (student_id);

-- ---------------------------------------------------------------------------
-- Results
-- ---------------------------------------------------------------------------
create table if not exists public.term_results (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id) on delete cascade,
  session text not null,
  term text not null,
  class_name text,
  subjects jsonb not null default '[]'::jsonb,
  published boolean not null default false,
  published_at timestamptz,
  teacher_comment text,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (student_id, session, term)
);

drop trigger if exists touch_term_results on public.term_results;
create trigger touch_term_results
  before update on public.term_results
  for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------------
-- Attendance
-- ---------------------------------------------------------------------------
create table if not exists public.attendance_records (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id) on delete cascade,
  date date not null,
  status text not null check (status in ('present', 'absent', 'late')),
  class_name text,
  marked_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (student_id, date)
);

create index if not exists attendance_records_date_idx on public.attendance_records (date);

drop trigger if exists touch_attendance_records on public.attendance_records;
create trigger touch_attendance_records
  before update on public.attendance_records
  for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------------
-- Timetable
-- ---------------------------------------------------------------------------
create table if not exists public.timetable_slots (
  id uuid primary key default gen_random_uuid(),
  class_name text not null,
  day text not null check (day in ('Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday')),
  start_time text not null,
  end_time text not null,
  subject text not null,
  teacher_name text,
  room text,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists timetable_slots_class_idx on public.timetable_slots (class_name, day);

drop trigger if exists touch_timetable_slots on public.timetable_slots;
create trigger touch_timetable_slots
  before update on public.timetable_slots
  for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------------
-- Portal announcements
-- ---------------------------------------------------------------------------
create table if not exists public.portal_announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  body text not null,
  audience text not null default 'everyone'
    check (audience in ('everyone', 'parents', 'students', 'staff')),
  class_name text,
  category text,
  author_name text,
  published_at timestamptz not null default now(),
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists portal_announcements_published_idx on public.portal_announcements (published_at desc);

drop trigger if exists touch_portal_announcements on public.portal_announcements;
create trigger touch_portal_announcements
  before update on public.portal_announcements
  for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------------
-- Library
-- ---------------------------------------------------------------------------
create table if not exists public.library_items (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  author text,
  item_type text not null default 'book'
    check (item_type in ('book', 'ebook', 'journal', 'past_questions', 'video')),
  subject text,
  class_name text,
  copies int not null default 1 check (copies >= 0),
  available int not null default 1 check (available >= 0),
  description text,
  link text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists touch_library_items on public.library_items;
create trigger touch_library_items
  before update on public.library_items
  for each row execute function public.touch_updated_at();

create table if not exists public.library_loans (
  id uuid primary key default gen_random_uuid(),
  item_id uuid not null references public.library_items(id) on delete cascade,
  student_id uuid not null references public.students(id) on delete cascade,
  requested_by uuid references public.profiles(id) on delete set null,
  status text not null default 'requested'
    check (status in ('requested', 'borrowed', 'returned', 'declined')),
  requested_at timestamptz not null default now(),
  due_date date,
  returned_at timestamptz,
  handled_by uuid references public.profiles(id) on delete set null,
  notes text
);

create index if not exists library_loans_student_idx on public.library_loans (student_id);

-- ---------------------------------------------------------------------------
-- Reading club
-- ---------------------------------------------------------------------------
create table if not exists public.reading_resources (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  author text,
  category text not null default 'general_knowledge'
    check (category in ('folktale', 'educational_story', 'moral_instruction', 'science_discovery', 'general_knowledge', 'literature', 'comprehension')),
  format text not null default 'text' check (format in ('text', 'pdf', 'audio', 'video')),
  summary text,
  content text,
  link text,
  points int not null default 10 check (points >= 0),
  weekend boolean not null default false,
  class_name text,
  questions jsonb not null default '[]'::jsonb,
  published boolean not null default true,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists touch_reading_resources on public.reading_resources;
create trigger touch_reading_resources
  before update on public.reading_resources
  for each row execute function public.touch_updated_at();

create table if not exists public.reading_submissions (
  id uuid primary key default gen_random_uuid(),
  resource_id uuid not null references public.reading_resources(id) on delete cascade,
  student_id uuid not null references public.students(id) on delete cascade,
  answers jsonb not null default '{}'::jsonb,
  score numeric(8, 2),
  total numeric(8, 2),
  submitted_at timestamptz not null default now(),
  unique (resource_id, student_id)
);

-- ---------------------------------------------------------------------------
-- Achievements: points, badges, rewards & redemptions
-- ---------------------------------------------------------------------------
create table if not exists public.point_entries (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id) on delete cascade,
  points int not null,
  reason text not null,
  category text not null default 'admin'
    check (category in ('assignment', 'quiz', 'reading', 'challenge', 'streak', 'conduct', 'competition', 'admin')),
  awarded_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists point_entries_student_idx on public.point_entries (student_id);

create table if not exists public.badges (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text,
  icon text not null default 'award',
  tone text not null default 'gold',
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.student_badges (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id) on delete cascade,
  badge_id uuid not null references public.badges(id) on delete cascade,
  note text,
  awarded_by uuid references public.profiles(id) on delete set null,
  awarded_at timestamptz not null default now()
);

create table if not exists public.rewards (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text,
  cost int not null check (cost > 0),
  stock int not null default 0 check (stock >= 0),
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.reward_redemptions (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id) on delete cascade,
  reward_id uuid not null references public.rewards(id) on delete cascade,
  cost int not null check (cost > 0),
  status text not null default 'pending' check (status in ('pending', 'fulfilled', 'declined')),
  requested_at timestamptz not null default now(),
  handled_at timestamptz,
  handled_by uuid references public.profiles(id) on delete set null
);

-- ---------------------------------------------------------------------------
-- Competitions
-- ---------------------------------------------------------------------------
create table if not exists public.competitions (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  term text,
  description text,
  rules text,
  subjects text[] not null default '{}',
  classes text[] not null default '{}',
  opens_at date,
  status text not null default 'announced' check (status in ('announced', 'in_progress', 'completed')),
  prize text,
  prep_materials text,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists touch_competitions on public.competitions;
create trigger touch_competitions
  before update on public.competitions
  for each row execute function public.touch_updated_at();

create table if not exists public.competition_scores (
  id uuid primary key default gen_random_uuid(),
  competition_id uuid not null references public.competitions(id) on delete cascade,
  class_name text not null,
  score numeric(8, 2) not null,
  recorded_by uuid references public.profiles(id) on delete set null,
  recorded_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Character Builders (CHA-adapted character development programme)
-- ---------------------------------------------------------------------------
create table if not exists public.character_challenges (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  week_label text,
  due_date date,
  points int not null default 10 check (points >= 0),
  reflection_prompt text,
  published boolean not null default true,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists touch_character_challenges on public.character_challenges;
create trigger touch_character_challenges
  before update on public.character_challenges
  for each row execute function public.touch_updated_at();

create table if not exists public.character_entries (
  id uuid primary key default gen_random_uuid(),
  challenge_id uuid not null references public.character_challenges(id) on delete cascade,
  student_id uuid not null references public.students(id) on delete cascade,
  response text not null,
  submitted_at timestamptz not null default now(),
  unique (challenge_id, student_id)
);

create table if not exists public.character_nominations (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id) on delete cascade,
  teacher_id uuid references public.profiles(id) on delete set null,
  note text not null,
  points int not null default 5 check (points >= 0),
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- AI tutor usage quota (private) & payment settings (private)
-- ---------------------------------------------------------------------------
create table if not exists public.tutor_usage (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  day date not null default current_date,
  count int not null default 0,
  unique (profile_id, day)
);

create table if not exists public.payment_settings (
  id int primary key default 1 check (id = 1),
  provider text not null default 'paystack',
  mode text not null default 'test' check (mode in ('test', 'live')),
  enabled boolean not null default false,
  test_public_key text,
  test_secret_key text,
  live_public_key text,
  live_secret_key text,
  updated_by uuid references public.profiles(id) on delete set null,
  updated_at timestamptz not null default now()
);

insert into public.payment_settings (id) values (1) on conflict (id) do nothing;

drop trigger if exists touch_payment_settings on public.payment_settings;
create trigger touch_payment_settings
  before update on public.payment_settings
  for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------------
-- Admissions pipeline: extra columns and richer statuses
-- ---------------------------------------------------------------------------
alter table public.admission_enquiries add column if not exists admin_notes text;
alter table public.admission_enquiries add column if not exists updated_at timestamptz not null default now();
alter table public.admission_enquiries drop constraint if exists admission_enquiries_status_check;
alter table public.admission_enquiries
  add constraint admission_enquiries_status_check
  check (status in ('new', 'contacted', 'under_review', 'assessment', 'offered', 'accepted', 'declined', 'closed'));

drop trigger if exists touch_admission_enquiries on public.admission_enquiries;
create trigger touch_admission_enquiries
  before update on public.admission_enquiries
  for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------------
-- Portal helper functions
-- ---------------------------------------------------------------------------
create or replace function public.is_portal_admin()
returns boolean
language sql stable security definer set search_path = public
as $$
  select coalesce(public.my_role()::text in ('super_admin', 'school_admin'), false)
$$;

create or replace function public.is_portal_staff()
returns boolean
language sql stable security definer set search_path = public
as $$
  select coalesce(public.my_role()::text in ('super_admin', 'school_admin', 'registrar', 'accountant', 'teacher', 'librarian'), false)
$$;

create or replace function public.is_family()
returns boolean
language sql stable security definer set search_path = public
as $$
  select coalesce(public.my_role()::text in ('parent', 'student'), false)
$$;

create or replace function public.is_portal_user()
returns boolean
language sql stable security definer set search_path = public
as $$
  select coalesce(public.my_role()::text in ('super_admin', 'school_admin', 'registrar', 'accountant', 'teacher', 'librarian', 'parent', 'student'), false)
$$;

create or replace function public.my_student_ids()
returns setof uuid
language sql stable security definer set search_path = public
as $$
  select s.id from public.students s where s.profile_id = auth.uid()
  union
  select sg.student_id from public.student_guardians sg where sg.profile_id = auth.uid()
$$;

create or replace function public.my_class_names()
returns setof text
language sql stable security definer set search_path = public
as $$
  select distinct s.class_name
  from public.students s
  where s.id in (select public.my_student_ids())
    and s.class_name is not null
$$;

grant execute on function public.is_portal_admin() to authenticated;
grant execute on function public.is_portal_staff() to authenticated;
grant execute on function public.is_family() to authenticated;
grant execute on function public.is_portal_user() to authenticated;
grant execute on function public.my_student_ids() to authenticated;
grant execute on function public.my_class_names() to authenticated;

-- AI tutor daily quota (atomic increment, callable by signed-in portal users)
create or replace function public.consume_tutor_question(p_limit int default 12)
returns boolean
language plpgsql security definer set search_path = public
as $$
declare
  v_count int;
begin
  if auth.uid() is null then
    return false;
  end if;
  insert into public.tutor_usage (profile_id, day, count)
  values (auth.uid(), current_date, 0)
  on conflict (profile_id, day) do nothing;

  update public.tutor_usage
     set count = count + 1
   where profile_id = auth.uid()
     and day = current_date
     and count < p_limit
  returning count into v_count;

  return v_count is not null;
end;
$$;

grant execute on function public.consume_tutor_question(int) to authenticated;

-- ---------------------------------------------------------------------------
-- Grants (RLS does the real restriction; portal tables are not granted to anon)
-- ---------------------------------------------------------------------------
grant select, insert, update, delete on
  public.portal_settings, public.classes, public.subjects, public.students,
  public.student_guardians, public.fee_categories, public.payments,
  public.learning_materials, public.assignments, public.assignment_submissions,
  public.assessments, public.assessment_attempts, public.term_results,
  public.attendance_records, public.timetable_slots, public.portal_announcements,
  public.library_items, public.library_loans, public.reading_resources,
  public.reading_submissions, public.point_entries, public.badges,
  public.student_badges, public.rewards, public.reward_redemptions,
  public.competitions, public.competition_scores, public.character_challenges,
  public.character_entries, public.character_nominations, public.tutor_usage,
  public.payment_settings
to authenticated;

grant all on all tables in schema public to service_role;

-- ---------------------------------------------------------------------------
-- Enable RLS on every new table
-- ---------------------------------------------------------------------------
alter table public.portal_settings enable row level security;
alter table public.classes enable row level security;
alter table public.subjects enable row level security;
alter table public.students enable row level security;
alter table public.student_guardians enable row level security;
alter table public.fee_categories enable row level security;
alter table public.payments enable row level security;
alter table public.learning_materials enable row level security;
alter table public.assignments enable row level security;
alter table public.assignment_submissions enable row level security;
alter table public.assessments enable row level security;
alter table public.assessment_attempts enable row level security;
alter table public.term_results enable row level security;
alter table public.attendance_records enable row level security;
alter table public.timetable_slots enable row level security;
alter table public.portal_announcements enable row level security;
alter table public.library_items enable row level security;
alter table public.library_loans enable row level security;
alter table public.reading_resources enable row level security;
alter table public.reading_submissions enable row level security;
alter table public.point_entries enable row level security;
alter table public.badges enable row level security;
alter table public.student_badges enable row level security;
alter table public.rewards enable row level security;
alter table public.reward_redemptions enable row level security;
alter table public.competitions enable row level security;
alter table public.competition_scores enable row level security;
alter table public.character_challenges enable row level security;
alter table public.character_entries enable row level security;
alter table public.character_nominations enable row level security;
alter table public.tutor_usage enable row level security;
alter table public.payment_settings enable row level security;

-- ---------------------------------------------------------------------------
-- Profiles: portal staff can view profiles; portal admins manage portal users
-- (user creation/deletion happens server-side with the service role after a
-- role check; these policies cover reading profiles for displays and links).
-- ---------------------------------------------------------------------------
drop policy if exists "profiles_select" on public.profiles;
create policy "profiles_select" on public.profiles
  for select to authenticated
  using (id = auth.uid() or public.can_manage() or public.is_portal_staff());

drop policy if exists "profiles_portal_admin_update" on public.profiles;
create policy "profiles_portal_admin_update" on public.profiles
  for update to authenticated
  using (public.is_portal_admin())
  with check (public.is_portal_admin());

-- ---------------------------------------------------------------------------
-- Portal settings / classes / subjects
-- ---------------------------------------------------------------------------
create policy "portal_settings_read" on public.portal_settings
  for select to authenticated using (public.is_portal_user());
create policy "portal_settings_write" on public.portal_settings
  for all to authenticated using (public.is_portal_admin()) with check (public.is_portal_admin());

create policy "classes_read" on public.classes
  for select to authenticated using (public.is_portal_user());
create policy "classes_write" on public.classes
  for all to authenticated using (public.is_portal_admin()) with check (public.is_portal_admin());

create policy "subjects_read" on public.subjects
  for select to authenticated using (public.is_portal_user());
create policy "subjects_write" on public.subjects
  for all to authenticated using (public.is_portal_admin()) with check (public.is_portal_admin());

-- ---------------------------------------------------------------------------
-- Students & guardians
-- ---------------------------------------------------------------------------
create policy "students_select" on public.students
  for select to authenticated
  using (public.is_portal_staff() or (public.is_family() and id in (select public.my_student_ids())));

create policy "students_insert" on public.students
  for insert to authenticated
  with check (public.is_portal_admin() or public.my_role()::text = 'registrar');

create policy "students_update" on public.students
  for update to authenticated
  using (public.is_portal_admin() or public.my_role()::text = 'registrar')
  with check (public.is_portal_admin() or public.my_role()::text = 'registrar');

create policy "students_delete" on public.students
  for delete to authenticated
  using (public.is_portal_admin() or public.my_role()::text = 'registrar');

create policy "student_guardians_select" on public.student_guardians
  for select to authenticated
  using (public.is_portal_staff() or profile_id = auth.uid());

create policy "student_guardians_write" on public.student_guardians
  for all to authenticated
  using (public.is_portal_admin() or public.my_role()::text = 'registrar')
  with check (public.is_portal_admin() or public.my_role()::text = 'registrar');

-- ---------------------------------------------------------------------------
-- Fees & payments
-- ---------------------------------------------------------------------------
create policy "fee_categories_select" on public.fee_categories
  for select to authenticated using (public.is_portal_staff() or public.is_family());

create policy "fee_categories_write" on public.fee_categories
  for all to authenticated
  using (public.is_portal_admin() or public.my_role()::text = 'accountant')
  with check (public.is_portal_admin() or public.my_role()::text = 'accountant');

create policy "payments_select" on public.payments
  for select to authenticated
  using (
    public.is_portal_admin()
    or public.my_role()::text in ('accountant', 'registrar')
    or (public.is_family() and student_id in (select public.my_student_ids()))
  );

create policy "payments_insert" on public.payments
  for insert to authenticated
  with check (public.is_portal_admin() or public.my_role()::text = 'accountant');

create policy "payments_update" on public.payments
  for update to authenticated
  using (public.is_portal_admin() or public.my_role()::text = 'accountant')
  with check (public.is_portal_admin() or public.my_role()::text = 'accountant');

create policy "payments_delete" on public.payments
  for delete to authenticated
  using (public.is_portal_admin() or public.my_role()::text = 'accountant');

-- ---------------------------------------------------------------------------
-- Learning materials
-- ---------------------------------------------------------------------------
create policy "learning_materials_select" on public.learning_materials
  for select to authenticated
  using (
    public.is_portal_staff()
    or (
      public.is_family()
      and published
      and (class_name is null or class_name in (select public.my_class_names()))
    )
  );

create policy "learning_materials_write" on public.learning_materials
  for all to authenticated
  using (public.is_portal_admin() or public.my_role()::text = 'teacher')
  with check (public.is_portal_admin() or public.my_role()::text = 'teacher');

-- ---------------------------------------------------------------------------
-- Assignments & submissions
-- ---------------------------------------------------------------------------
create policy "assignments_select" on public.assignments
  for select to authenticated
  using (
    public.is_portal_staff()
    or (
      public.is_family()
      and published
      and class_name in (select public.my_class_names())
    )
  );

create policy "assignments_write" on public.assignments
  for all to authenticated
  using (public.is_portal_admin() or public.my_role()::text = 'teacher')
  with check (public.is_portal_admin() or public.my_role()::text = 'teacher');

create policy "assignment_submissions_select" on public.assignment_submissions
  for select to authenticated
  using (public.is_portal_staff() or (public.is_family() and student_id in (select public.my_student_ids())));

create policy "assignment_submissions_student_insert" on public.assignment_submissions
  for insert to authenticated
  with check (public.my_role()::text = 'student' and student_id in (select public.my_student_ids()));

create policy "assignment_submissions_student_update" on public.assignment_submissions
  for update to authenticated
  using (public.my_role()::text = 'student' and student_id in (select public.my_student_ids()))
  with check (public.my_role()::text = 'student' and student_id in (select public.my_student_ids()));

create policy "assignment_submissions_staff_update" on public.assignment_submissions
  for update to authenticated
  using (public.is_portal_admin() or public.my_role()::text = 'teacher')
  with check (public.is_portal_admin() or public.my_role()::text = 'teacher');

create policy "assignment_submissions_staff_delete" on public.assignment_submissions
  for delete to authenticated
  using (public.is_portal_admin() or public.my_role()::text = 'teacher');

-- ---------------------------------------------------------------------------
-- Assessments & attempts
-- ---------------------------------------------------------------------------
create policy "assessments_select" on public.assessments
  for select to authenticated
  using (
    public.is_portal_staff()
    or (
      public.is_family()
      and published
      and class_name in (select public.my_class_names())
    )
  );

create policy "assessments_write" on public.assessments
  for all to authenticated
  using (public.is_portal_admin() or public.my_role()::text = 'teacher')
  with check (public.is_portal_admin() or public.my_role()::text = 'teacher');

create policy "assessment_attempts_select" on public.assessment_attempts
  for select to authenticated
  using (public.is_portal_staff() or (public.is_family() and student_id in (select public.my_student_ids())));

create policy "assessment_attempts_student_insert" on public.assessment_attempts
  for insert to authenticated
  with check (public.my_role()::text = 'student' and student_id in (select public.my_student_ids()));

create policy "assessment_attempts_staff_delete" on public.assessment_attempts
  for delete to authenticated
  using (public.is_portal_admin() or public.my_role()::text = 'teacher');

-- ---------------------------------------------------------------------------
-- Results
-- ---------------------------------------------------------------------------
create policy "term_results_select" on public.term_results
  for select to authenticated
  using (
    public.is_portal_admin()
    or public.my_role()::text in ('registrar', 'teacher')
    or (public.is_family() and published and student_id in (select public.my_student_ids()))
  );

create policy "term_results_write" on public.term_results
  for all to authenticated
  using (public.is_portal_admin() or public.my_role()::text = 'teacher')
  with check (public.is_portal_admin() or public.my_role()::text = 'teacher');

-- ---------------------------------------------------------------------------
-- Attendance
-- ---------------------------------------------------------------------------
create policy "attendance_records_select" on public.attendance_records
  for select to authenticated
  using (
    public.is_portal_staff()
    or (public.is_family() and student_id in (select public.my_student_ids()))
  );

create policy "attendance_records_write" on public.attendance_records
  for all to authenticated
  using (public.is_portal_admin() or public.my_role()::text = 'teacher')
  with check (public.is_portal_admin() or public.my_role()::text = 'teacher');

-- ---------------------------------------------------------------------------
-- Timetable
-- ---------------------------------------------------------------------------
create policy "timetable_slots_select" on public.timetable_slots
  for select to authenticated
  using (
    public.is_portal_staff()
    or (public.is_family() and class_name in (select public.my_class_names()))
  );

create policy "timetable_slots_write" on public.timetable_slots
  for all to authenticated
  using (public.is_portal_admin() or public.my_role()::text = 'teacher')
  with check (public.is_portal_admin() or public.my_role()::text = 'teacher');

-- ---------------------------------------------------------------------------
-- Portal announcements
-- ---------------------------------------------------------------------------
create policy "portal_announcements_select" on public.portal_announcements
  for select to authenticated
  using (
    public.is_portal_staff()
    or (
      public.is_family()
      and published_at <= now()
      and (class_name is null or class_name in (select public.my_class_names()))
      and (
        audience = 'everyone'
        or (audience = 'parents' and public.my_role()::text = 'parent')
        or (audience = 'students' and public.my_role()::text = 'student')
      )
    )
  );

create policy "portal_announcements_write" on public.portal_announcements
  for all to authenticated
  using (public.is_portal_admin() or public.my_role()::text in ('registrar', 'teacher'))
  with check (public.is_portal_admin() or public.my_role()::text in ('registrar', 'teacher'));

-- ---------------------------------------------------------------------------
-- Library
-- ---------------------------------------------------------------------------
create policy "library_items_select" on public.library_items
  for select to authenticated using (public.is_portal_user());

create policy "library_items_write" on public.library_items
  for all to authenticated
  using (public.is_portal_admin() or public.my_role()::text = 'librarian')
  with check (public.is_portal_admin() or public.my_role()::text = 'librarian');

create policy "library_loans_select" on public.library_loans
  for select to authenticated
  using (public.is_portal_staff() or (public.is_family() and student_id in (select public.my_student_ids())));

create policy "library_loans_family_insert" on public.library_loans
  for insert to authenticated
  with check (
    public.is_family()
    and student_id in (select public.my_student_ids())
    and status = 'requested'
  );

create policy "library_loans_staff_write" on public.library_loans
  for all to authenticated
  using (public.is_portal_admin() or public.my_role()::text = 'librarian')
  with check (public.is_portal_admin() or public.my_role()::text = 'librarian');

-- ---------------------------------------------------------------------------
-- Reading club
-- ---------------------------------------------------------------------------
create policy "reading_resources_select" on public.reading_resources
  for select to authenticated
  using (
    public.is_portal_staff()
    or (
      public.is_family()
      and published
      and (class_name is null or class_name in (select public.my_class_names()))
    )
  );

create policy "reading_resources_write" on public.reading_resources
  for all to authenticated
  using (public.is_portal_admin() or public.my_role()::text in ('teacher', 'librarian'))
  with check (public.is_portal_admin() or public.my_role()::text in ('teacher', 'librarian'));

create policy "reading_submissions_select" on public.reading_submissions
  for select to authenticated
  using (public.is_portal_staff() or (public.is_family() and student_id in (select public.my_student_ids())));

create policy "reading_submissions_student_insert" on public.reading_submissions
  for insert to authenticated
  with check (public.my_role()::text = 'student' and student_id in (select public.my_student_ids()));

-- ---------------------------------------------------------------------------
-- Achievements
-- ---------------------------------------------------------------------------
create policy "point_entries_select" on public.point_entries
  for select to authenticated
  using (public.is_portal_staff() or (public.is_family() and student_id in (select public.my_student_ids())));

create policy "point_entries_write" on public.point_entries
  for all to authenticated
  using (public.is_portal_admin() or public.my_role()::text = 'teacher')
  with check (public.is_portal_admin() or public.my_role()::text = 'teacher');

create policy "badges_select" on public.badges
  for select to authenticated using (public.is_portal_user());
create policy "badges_write" on public.badges
  for all to authenticated
  using (public.is_portal_admin() or public.my_role()::text = 'teacher')
  with check (public.is_portal_admin() or public.my_role()::text = 'teacher');

create policy "student_badges_select" on public.student_badges
  for select to authenticated
  using (public.is_portal_staff() or (public.is_family() and student_id in (select public.my_student_ids())));
create policy "student_badges_write" on public.student_badges
  for all to authenticated
  using (public.is_portal_admin() or public.my_role()::text = 'teacher')
  with check (public.is_portal_admin() or public.my_role()::text = 'teacher');

create policy "rewards_select" on public.rewards
  for select to authenticated using (public.is_portal_user());
create policy "rewards_write" on public.rewards
  for all to authenticated
  using (public.is_portal_admin() or public.my_role()::text = 'teacher')
  with check (public.is_portal_admin() or public.my_role()::text = 'teacher');

create policy "reward_redemptions_select" on public.reward_redemptions
  for select to authenticated
  using (public.is_portal_staff() or (public.is_family() and student_id in (select public.my_student_ids())));

create policy "reward_redemptions_family_insert" on public.reward_redemptions
  for insert to authenticated
  with check (
    public.is_family()
    and student_id in (select public.my_student_ids())
    and status = 'pending'
  );

create policy "reward_redemptions_staff_write" on public.reward_redemptions
  for all to authenticated
  using (public.is_portal_admin() or public.my_role()::text = 'teacher')
  with check (public.is_portal_admin() or public.my_role()::text = 'teacher');

-- ---------------------------------------------------------------------------
-- Competitions
-- ---------------------------------------------------------------------------
create policy "competitions_select" on public.competitions
  for select to authenticated using (public.is_portal_user());
create policy "competitions_write" on public.competitions
  for all to authenticated
  using (public.is_portal_admin() or public.my_role()::text = 'teacher')
  with check (public.is_portal_admin() or public.my_role()::text = 'teacher');

create policy "competition_scores_select" on public.competition_scores
  for select to authenticated using (public.is_portal_user());
create policy "competition_scores_write" on public.competition_scores
  for all to authenticated
  using (public.is_portal_admin() or public.my_role()::text = 'teacher')
  with check (public.is_portal_admin() or public.my_role()::text = 'teacher');

-- ---------------------------------------------------------------------------
-- Character Builders
-- ---------------------------------------------------------------------------
create policy "character_challenges_select" on public.character_challenges
  for select to authenticated
  using (public.is_portal_staff() or (public.is_family() and published));
create policy "character_challenges_write" on public.character_challenges
  for all to authenticated
  using (public.is_portal_admin() or public.my_role()::text = 'teacher')
  with check (public.is_portal_admin() or public.my_role()::text = 'teacher');

create policy "character_entries_select" on public.character_entries
  for select to authenticated
  using (public.is_portal_staff() or (public.is_family() and student_id in (select public.my_student_ids())));
create policy "character_entries_student_insert" on public.character_entries
  for insert to authenticated
  with check (public.my_role()::text = 'student' and student_id in (select public.my_student_ids()));

create policy "character_nominations_select" on public.character_nominations
  for select to authenticated
  using (public.is_portal_staff() or (public.is_family() and student_id in (select public.my_student_ids())));
create policy "character_nominations_write" on public.character_nominations
  for all to authenticated
  using (public.is_portal_admin() or public.my_role()::text = 'teacher')
  with check (public.is_portal_admin() or public.my_role()::text = 'teacher');

-- ---------------------------------------------------------------------------
-- Portal access to existing admission & contact inboxes
-- ---------------------------------------------------------------------------
create policy "admission_enquiries_portal_select" on public.admission_enquiries
  for select to authenticated
  using (public.is_portal_admin() or public.my_role()::text = 'registrar');

create policy "admission_enquiries_portal_update" on public.admission_enquiries
  for update to authenticated
  using (public.is_portal_admin() or public.my_role()::text = 'registrar')
  with check (public.is_portal_admin() or public.my_role()::text = 'registrar');

create policy "admission_enquiries_portal_delete" on public.admission_enquiries
  for delete to authenticated
  using (public.is_portal_admin() or public.my_role()::text = 'registrar');

create policy "contact_messages_portal_select" on public.contact_messages
  for select to authenticated
  using (public.is_portal_admin() or public.my_role()::text = 'registrar');

create policy "contact_messages_portal_update" on public.contact_messages
  for update to authenticated
  using (public.is_portal_admin() or public.my_role()::text = 'registrar')
  with check (public.is_portal_admin() or public.my_role()::text = 'registrar');

create policy "contact_messages_portal_delete" on public.contact_messages
  for delete to authenticated
  using (public.is_portal_admin() or public.my_role()::text = 'registrar');
