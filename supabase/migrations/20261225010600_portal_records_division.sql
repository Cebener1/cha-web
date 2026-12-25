-- Section tagging for student-linked record tables so result, attendance and
-- competition score lists can be scoped to the active school section.
do $$
declare
  t text;
begin
  foreach t in array array['term_results', 'attendance_records', 'competition_scores'] loop
    execute format('alter table public.%I add column if not exists division text not null default ''all''', t);
    execute format('alter table public.%I drop constraint if exists %I', t, t || '_division_check');
    execute format(
      'alter table public.%I add constraint %I check (division in (''nursery_primary'', ''high_school'', ''all''))',
      t, t || '_division_check'
    );
    execute format('drop trigger if exists %I on public.%I', 'enforce_division_' || t, t);
    execute format(
      'create trigger %I before insert or update on public.%I for each row execute function public.enforce_division_scope()',
      'enforce_division_' || t, t
    );
  end loop;
end $$;

-- Backfill existing result/attendance rows from their student's section.
update public.term_results r
set division = s.division
from public.students s
where s.id = r.student_id and r.division = 'all';

update public.attendance_records a
set division = s.division
from public.students s
where s.id = a.student_id and a.division = 'all';
