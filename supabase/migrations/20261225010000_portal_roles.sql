-- Add the school portal roles to the existing role enum.
-- Kept in its own migration so the new values are committed before the next
-- migration references them in helper functions and RLS policies.
alter type public.app_role add value if not exists 'school_admin';
alter type public.app_role add value if not exists 'registrar';
alter type public.app_role add value if not exists 'accountant';
alter type public.app_role add value if not exists 'teacher';
alter type public.app_role add value if not exists 'librarian';
alter type public.app_role add value if not exists 'parent';
alter type public.app_role add value if not exists 'student';
