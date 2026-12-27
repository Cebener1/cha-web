-- ---------------------------------------------------------------------------
-- Fee payment approval workflow + Present/Absent-only attendance
--
-- 1. Families (students/parents) submit bank-transfer or POS payment notices
--    through a server action using the service-role client; those rows are
--    stored as `pending` and are not counted towards balances, daily
--    collection or analytics until an accounts admin/accountant approves them.
-- 2. Adds approval metadata and a `rejected` status to public.payments.
-- 3. Removes `late` from attendance: existing rows become `absent` and the
--    check constraint only allows `present` / `absent`.
-- ---------------------------------------------------------------------------

alter table public.payments
  add column if not exists submitted_by uuid references public.profiles(id) on delete set null,
  add column if not exists external_reference text,
  add column if not exists reviewed_by uuid references public.profiles(id) on delete set null,
  add column if not exists reviewed_at timestamptz,
  add column if not exists review_notes text;

alter table public.payments
  drop constraint if exists payments_status_check;

alter table public.payments
  add constraint payments_status_check
  check (status in ('pending', 'completed', 'failed', 'rejected'));

create index if not exists payments_submitted_by_idx on public.payments (submitted_by);
create index if not exists payments_reviewed_by_idx on public.payments (reviewed_by);
create index if not exists payments_manual_pending_idx
  on public.payments (created_at desc)
  where status = 'pending' and method in ('bank_transfer', 'pos');

-- Attendance is now a simple Present / Absent register.
update public.attendance_records
  set status = 'absent'
  where status = 'late';

alter table public.attendance_records
  drop constraint if exists attendance_records_status_check;

alter table public.attendance_records
  add constraint attendance_records_status_check
  check (status in ('present', 'absent'));

notify pgrst, 'reload schema';
