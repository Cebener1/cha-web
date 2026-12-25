-- ============================================================================
-- Software Owner console: multi-school platform controls
-- ============================================================================
-- The software owner (Super Administrator) sits above school tenants and can
-- manage tenant plans, subscriptions, invoices, per-school feature overrides,
-- platform support settings and an audit trail. Every table is readable and
-- writable only by a profile whose role is `super_admin` (enforced by RLS).
-- Secret payment keys are never stored here; the school's Paystack keys live
-- in `payment_settings`, readable only through the school's own server code.
-- ============================================================================

create table if not exists public.platform_schools (
  id text primary key,
  name text not null,
  short_name text not null,
  division text not null default 'all',
  admin_name text not null default '',
  admin_email text not null default '',
  phone text not null default '',
  address text not null default '',
  plan text not null default 'Basic' check (plan in ('Basic', 'Starter', 'Premium', 'Professional')),
  subscription text not null default 'Trial' check (subscription in ('Active', 'Trial', 'Past due', 'Suspended')),
  monthly_fee integer not null default 0 check (monthly_fee >= 0),
  student_count integer not null default 0 check (student_count >= 0),
  active boolean not null default true,
  maintenance boolean not null default false,
  paystack_mode text not null default 'test' check (paystack_mode in ('test', 'live')),
  last_payment_at date,
  next_renewal date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.platform_schools enable row level security;

create table if not exists public.platform_invoices (
  id uuid primary key default gen_random_uuid(),
  school_id text not null references public.platform_schools(id) on delete cascade,
  school_name text not null default '',
  amount integer not null default 0 check (amount >= 0),
  period text not null,
  reference text not null unique,
  status text not null default 'Pending' check (status in ('Paid', 'Pending', 'Failed')),
  paid_at date,
  created_at timestamptz not null default now()
);
create index if not exists platform_invoices_school_idx on public.platform_invoices (school_id, created_at desc);
alter table public.platform_invoices enable row level security;

create table if not exists public.platform_school_features (
  school_id text not null references public.platform_schools(id) on delete cascade,
  feature text not null,
  enabled boolean not null default true,
  updated_at timestamptz not null default now(),
  primary key (school_id, feature)
);
alter table public.platform_school_features enable row level security;

create table if not exists public.platform_audit (
  id uuid primary key default gen_random_uuid(),
  at timestamptz not null default now(),
  actor text not null default '',
  actor_email text not null default '',
  action text not null,
  scope text not null default '',
  tone text not null default 'sky' check (tone in ('emerald', 'red', 'sky', 'amber'))
);
create index if not exists platform_audit_at_idx on public.platform_audit (at desc);
alter table public.platform_audit enable row level security;

create table if not exists public.platform_settings (
  id text primary key default 'owner' check (id = 'owner'),
  mode text not null default 'live' check (mode in ('test', 'live')),
  support_email text not null default '',
  support_phone text not null default '',
  notice text not null default '',
  updated_at timestamptz not null default now()
);
alter table public.platform_settings enable row level security;

insert into public.platform_settings (id) values ('owner') on conflict (id) do nothing;

-- Seed the school as the first tenant on a fresh database. Existing tenants
-- are left untouched.
insert into public.platform_schools (id, name, short_name, division, plan, subscription, monthly_fee, active, paystack_mode)
values ('creative-hands-academy', 'Creative Hands Academy', 'CHA', 'Nursery, Primary & High School', 'Professional', 'Active', 0, true, 'test')
on conflict (id) do nothing;

-- Updated-at triggers ---------------------------------------------------------
drop trigger if exists touch_platform_schools on public.platform_schools;
create trigger touch_platform_schools
  before update on public.platform_schools
  for each row execute function public.touch_updated_at();

drop trigger if exists touch_platform_settings on public.platform_settings;
create trigger touch_platform_settings
  before update on public.platform_settings
  for each row execute function public.touch_updated_at();

drop trigger if exists touch_platform_school_features on public.platform_school_features;
create trigger touch_platform_school_features
  before update on public.platform_school_features
  for each row execute function public.touch_updated_at();

-- Owner-only RLS --------------------------------------------------------------
do $$
declare
  t text;
begin
  foreach t in array array['platform_schools', 'platform_invoices', 'platform_school_features', 'platform_audit', 'platform_settings'] loop
    execute format('drop policy if exists %I on public.%I', t || '_owner_all', t);
    execute format(
      'create policy %I on public.%I for all to authenticated using ((select public.my_role()) = ''super_admin'') with check ((select public.my_role()) = ''super_admin'')',
      t || '_owner_all', t
    );
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('grant all on public.%I to service_role', t);
  end loop;
end $$;
