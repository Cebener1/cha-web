-- Security hardening for self-service profile updates and portal admin profile edits.
-- Without this trigger, a signed-in user could attempt to update their own role or
-- active flag through the "profiles_update_own" RLS policy. Teams and role changes
-- are handled by server actions using the service role after role checks.

create or replace function public.guard_profile_privileges()
returns trigger
language plpgsql
security invoker
set search_path = public
as $$
begin
  -- Service-role/server operations have no auth.uid() and are allowed through.
  if auth.uid() is null then
    return new;
  end if;

  if public.my_role()::text is distinct from 'super_admin' then
    if new.role is distinct from old.role
       or new.active is distinct from old.active
       or new.email is distinct from old.email then
      raise exception 'You cannot change your role, active status or email address.'
        using errcode = '42501';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists guard_profile_privileges on public.profiles;
create trigger guard_profile_privileges
  before update on public.profiles
  for each row execute function public.guard_profile_privileges();

-- Portal admins may edit portal-role profiles only; Super Administrators may edit all.
drop policy if exists "profiles_portal_admin_update" on public.profiles;
create policy "profiles_portal_admin_update" on public.profiles
  for update to authenticated
  using (
    public.my_role()::text = 'super_admin'
    or (
      public.my_role()::text = 'school_admin'
      and role::text in ('school_admin', 'registrar', 'accountant', 'teacher', 'librarian', 'parent', 'student')
    )
  )
  with check (
    public.my_role()::text = 'super_admin'
    or (
      public.my_role()::text = 'school_admin'
      and role::text in ('school_admin', 'registrar', 'accountant', 'teacher', 'librarian', 'parent', 'student')
    )
  );
