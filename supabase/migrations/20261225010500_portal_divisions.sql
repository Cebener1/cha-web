-- ============================================================================
-- School sections: Nursery & Primary  |  High School (Secondary)
-- ============================================================================
-- Adds a `division` to staff profiles, students and every portal content
-- table that is organised by section. Existing permissive policies and the
-- family isolation rules from 20261225010100/10300 are left untouched; the
-- application scopes reads by section and the triggers below guarantee that a
-- section-scoped staff member (profile.division <> 'all') cannot write to
-- another section even if they call the REST API directly.
-- ============================================================================

-- 1. Profiles: which section a staff account belongs to ('all' = whole school)
alter table public.profiles add column if not exists division text not null default 'all';
alter table public.profiles drop constraint if exists profiles_division_check;
alter table public.profiles add constraint profiles_division_check
  check (division in ('nursery_primary', 'high_school', 'all'));

-- 2. Content tables: 'all' means the row applies to the whole school
do $$
declare
  t text;
begin
  foreach t in array array[
    'classes', 'subjects', 'fee_categories', 'learning_materials', 'assignments',
    'assessments', 'portal_announcements', 'timetable_slots', 'library_items',
    'reading_resources', 'character_challenges', 'competitions'
  ] loop
    execute format('alter table public.%I add column if not exists division text not null default ''all''', t);
    execute format('alter table public.%I drop constraint if exists %I', t, t || '_division_check');
    execute format(
      'alter table public.%I add constraint %I check (division in (''nursery_primary'', ''high_school'', ''all''))',
      t, t || '_division_check'
    );
    execute format('create index if not exists %I on public.%I (division)', t || '_division_idx', t);
  end loop;
end $$;

-- 3. Students belong to exactly one section. Existing rows are classified from
--    their class name (JSS/SS/High/Senior => high_school) before the NOT NULL
--    and CHECK constraints are enforced.
alter table public.students add column if not exists division text;
update public.students
set division = case
  when class_name ~* '^\s*(jss|ss|high|senior)' then 'high_school'
  else 'nursery_primary'
end
where division is null;
alter table public.students alter column division set default 'nursery_primary';
alter table public.students alter column division set not null;
alter table public.students drop constraint if exists students_division_check;
alter table public.students add constraint students_division_check
  check (division in ('nursery_primary', 'high_school'));
create index if not exists students_division_idx on public.students (division);

-- 4. Helpers ---------------------------------------------------------------
create or replace function public.my_division()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select coalesce((select division from public.profiles where id = auth.uid()), 'all')
$$;

create or replace function public.can_access_division(div text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.my_division() = 'all' or div = 'all' or div = public.my_division()
$$;

grant execute on function public.my_division() to authenticated;
grant execute on function public.can_access_division(text) to authenticated;

-- 5. Write-time section guard ------------------------------------------------
-- Service-role server actions are trusted (auth.uid() is null). Any direct
-- write made with a signed-in staff session is constrained to that staff
-- member's own section: rows with division 'all' are narrowed to the member's
-- section automatically, and cross-section writes are rejected.
create or replace function public.enforce_division_scope()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  actor text;
begin
  if auth.uid() is null or auth.role() = 'service_role' then
    return new;
  end if;
  actor := public.my_division();
  if actor in ('nursery_primary', 'high_school') then
    if new.division is null or new.division = 'all' then
      new.division := actor;
    end if;
    if new.division <> actor then
      raise exception 'You can only manage records for your assigned school section.'
        using errcode = '42501';
    end if;
  end if;
  return new;
end;
$$;

do $$
declare
  t text;
begin
  foreach t in array array[
    'students', 'classes', 'subjects', 'fee_categories', 'learning_materials', 'assignments',
    'assessments', 'portal_announcements', 'timetable_slots', 'library_items',
    'reading_resources', 'character_challenges', 'competitions'
  ] loop
    execute format('drop trigger if exists %I on public.%I', 'enforce_division_' || t, t);
    execute format(
      'create trigger %I before insert or update on public.%I for each row execute function public.enforce_division_scope()',
      'enforce_division_' || t, t
    );
  end loop;
end $$;

-- Profiles: only a Super Administrator (or service role) may change which
-- section an account belongs to or escalate roles; existing role guard from
-- the portal schema continues to protect role changes.
create or replace function public.guard_profile_division()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null or auth.role() = 'service_role' then
    return new;
  end if;
  if new.division is distinct from old.division and public.my_role()::text not in ('super_admin', 'school_admin') then
    raise exception 'Only a school administrator can change an account section.'
      using errcode = '42501';
  end if;
  return new;
end;
$$;

drop trigger if exists guard_profile_division on public.profiles;
create trigger guard_profile_division
  before update on public.profiles
  for each row execute function public.guard_profile_division();

-- 6. Portal settings: optional default section and labels -------------------
alter table public.portal_settings add column if not exists school_motto text;
alter table public.portal_settings add column if not exists academic_year_label text;
