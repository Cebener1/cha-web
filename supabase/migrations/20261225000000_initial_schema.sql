-- ============================================================================
-- Creative Hands Academy — website + CMS schema
-- ============================================================================

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- Roles & helper functions
-- ---------------------------------------------------------------------------
do $$
begin
  create type public.app_role as enum ('super_admin', 'website_admin', 'content_editor');
exception
  when duplicate_object then null;
end $$;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  full_name text,
  role public.app_role not null default 'content_editor',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.my_role()
returns public.app_role
language sql
stable
security definer
set search_path = public
as $$
  select role from public.profiles where id = auth.uid()
$$;

create or replace function public.is_staff()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(public.my_role() in ('super_admin', 'website_admin', 'content_editor'), false)
$$;

create or replace function public.can_manage()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(public.my_role() in ('super_admin', 'website_admin'), false)
$$;

create or replace function public.is_super_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(public.my_role() = 'super_admin', false)
$$;

grant execute on function public.my_role() to anon, authenticated;
grant execute on function public.is_staff() to anon, authenticated;
grant execute on function public.can_manage() to anon, authenticated;
grant execute on function public.is_super_admin() to anon, authenticated;

-- Auto-create a profile whenever an auth user is created.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, role)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    'content_editor'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- updated_at helper
create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- Site settings (single row)
-- ---------------------------------------------------------------------------
create table if not exists public.site_settings (
  id int primary key default 1 check (id = 1),
  school_name text not null default 'Creative Hands Academy',
  tagline text,
  address text,
  phone_primary text,
  phone_secondary text,
  email text,
  whatsapp text,
  facebook_url text,
  instagram_url text,
  twitter_url text,
  youtube_url text,
  map_embed_url text,
  logo_url text,
  footer_text text,
  seo_title text,
  seo_description text,
  og_image_url text,
  updated_at timestamptz not null default now()
);

drop trigger if exists touch_site_settings on public.site_settings;
create trigger touch_site_settings
  before update on public.site_settings
  for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------------
-- Editable content blocks (homepage, about, academics, admissions, boarding,
-- student life, gallery, news, contact)
-- ---------------------------------------------------------------------------
create table if not exists public.content_blocks (
  id uuid primary key default gen_random_uuid(),
  page text not null,
  block_key text not null,
  title text,
  subtitle text,
  body text,
  image_url text,
  items jsonb not null default '[]'::jsonb,
  sort_order int not null default 0,
  published boolean not null default true,
  updated_at timestamptz not null default now(),
  unique (page, block_key)
);

create index if not exists content_blocks_page_idx on public.content_blocks (page, sort_order);

drop trigger if exists touch_content_blocks on public.content_blocks;
create trigger touch_content_blocks
  before update on public.content_blocks
  for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------------
-- Academic programmes
-- ---------------------------------------------------------------------------
create table if not exists public.academic_programmes (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  age_range text,
  objectives text[] not null default '{}',
  image_url text,
  sort_order int not null default 0,
  published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists touch_academic_programmes on public.academic_programmes;
create trigger touch_academic_programmes
  before update on public.academic_programmes
  for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------------
-- Leadership profiles
-- ---------------------------------------------------------------------------
create table if not exists public.leadership_profiles (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  role_title text,
  bio text,
  photo_url text,
  sort_order int not null default 0,
  published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists touch_leadership_profiles on public.leadership_profiles;
create trigger touch_leadership_profiles
  before update on public.leadership_profiles
  for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------------
-- Student life activities
-- ---------------------------------------------------------------------------
create table if not exists public.student_life_activities (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  category text,
  image_url text,
  sort_order int not null default 0,
  published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists touch_student_life_activities on public.student_life_activities;
create trigger touch_student_life_activities
  before update on public.student_life_activities
  for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------------
-- Gallery
-- ---------------------------------------------------------------------------
create table if not exists public.gallery_categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.gallery_images (
  id uuid primary key default gen_random_uuid(),
  category_id uuid references public.gallery_categories(id) on delete set null,
  title text,
  caption text,
  image_url text not null,
  alt_text text,
  is_placeholder boolean not null default false,
  sort_order int not null default 0,
  published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists touch_gallery_images on public.gallery_images;
create trigger touch_gallery_images
  before update on public.gallery_images
  for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------------
-- News & events
-- ---------------------------------------------------------------------------
create table if not exists public.news_posts (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  excerpt text,
  body text,
  featured_image_url text,
  category text,
  status text not null default 'draft' check (status in ('draft', 'scheduled', 'published')),
  published_at timestamptz,
  seo_title text,
  seo_description text,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists news_posts_status_idx on public.news_posts (status, published_at desc);

drop trigger if exists touch_news_posts on public.news_posts;
create trigger touch_news_posts
  before update on public.news_posts
  for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------------
-- Testimonials
-- ---------------------------------------------------------------------------
create table if not exists public.testimonials (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  role text,
  quote text not null,
  photo_url text,
  sort_order int not null default 0,
  published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists touch_testimonials on public.testimonials;
create trigger touch_testimonials
  before update on public.testimonials
  for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------------
-- Public forms
-- ---------------------------------------------------------------------------
create table if not exists public.admission_enquiries (
  id uuid primary key default gen_random_uuid(),
  parent_name text not null,
  phone text not null,
  email text,
  student_name text not null,
  intended_class text,
  message text,
  status text not null default 'new' check (status in ('new', 'contacted', 'closed')),
  created_at timestamptz not null default now()
);

create table if not exists public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null,
  phone text,
  subject text,
  message text not null,
  status text not null default 'new' check (status in ('new', 'read', 'replied', 'closed')),
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Grants
-- ---------------------------------------------------------------------------
grant usage on schema public to anon, authenticated;

grant select on public.site_settings to anon, authenticated;
grant select on public.content_blocks to anon, authenticated;
grant select on public.academic_programmes to anon, authenticated;
grant select on public.leadership_profiles to anon, authenticated;
grant select on public.student_life_activities to anon, authenticated;
grant select on public.gallery_categories to anon, authenticated;
grant select on public.gallery_images to anon, authenticated;
grant select on public.news_posts to anon, authenticated;
grant select on public.testimonials to anon, authenticated;

grant select, insert, update, delete on public.profiles to authenticated;
grant select, insert, update, delete on public.site_settings to authenticated;
grant select, insert, update, delete on public.content_blocks to authenticated;
grant select, insert, update, delete on public.academic_programmes to authenticated;
grant select, insert, update, delete on public.leadership_profiles to authenticated;
grant select, insert, update, delete on public.student_life_activities to authenticated;
grant select, insert, update, delete on public.gallery_categories to authenticated;
grant select, insert, update, delete on public.gallery_images to authenticated;
grant select, insert, update, delete on public.news_posts to authenticated;
grant select, insert, update, delete on public.testimonials to authenticated;
grant select, insert, update, delete on public.admission_enquiries to authenticated;
grant select, insert, update, delete on public.contact_messages to authenticated;

grant insert on public.admission_enquiries to anon;
grant insert on public.contact_messages to anon;

grant all on all tables in schema public to service_role;

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.site_settings enable row level security;
alter table public.content_blocks enable row level security;
alter table public.academic_programmes enable row level security;
alter table public.leadership_profiles enable row level security;
alter table public.student_life_activities enable row level security;
alter table public.gallery_categories enable row level security;
alter table public.gallery_images enable row level security;
alter table public.news_posts enable row level security;
alter table public.testimonials enable row level security;
alter table public.admission_enquiries enable row level security;
alter table public.contact_messages enable row level security;

-- profiles
drop policy if exists "profiles_select" on public.profiles;
create policy "profiles_select" on public.profiles
  for select to authenticated
  using (id = auth.uid() or public.can_manage());

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles
  for update to authenticated
  using (id = auth.uid())
  with check (id = auth.uid() and role = public.my_role());

-- site settings
drop policy if exists "site_settings_read" on public.site_settings;
create policy "site_settings_read" on public.site_settings
  for select to anon, authenticated using (true);

drop policy if exists "site_settings_write" on public.site_settings;
create policy "site_settings_write" on public.site_settings
  for all to authenticated
  using (public.can_manage())
  with check (public.can_manage());

-- content blocks
drop policy if exists "content_blocks_read" on public.content_blocks;
create policy "content_blocks_read" on public.content_blocks
  for select to anon, authenticated
  using (published or public.is_staff());

drop policy if exists "content_blocks_write" on public.content_blocks;
create policy "content_blocks_write" on public.content_blocks
  for all to authenticated
  using (public.is_staff())
  with check (public.is_staff());

-- academic programmes
drop policy if exists "programmes_read" on public.academic_programmes;
create policy "programmes_read" on public.academic_programmes
  for select to anon, authenticated
  using (published or public.is_staff());

drop policy if exists "programmes_write" on public.academic_programmes;
create policy "programmes_write" on public.academic_programmes
  for all to authenticated
  using (public.is_staff())
  with check (public.is_staff());

-- leadership profiles
drop policy if exists "leadership_read" on public.leadership_profiles;
create policy "leadership_read" on public.leadership_profiles
  for select to anon, authenticated
  using (published or public.is_staff());

drop policy if exists "leadership_write" on public.leadership_profiles;
create policy "leadership_write" on public.leadership_profiles
  for all to authenticated
  using (public.is_staff())
  with check (public.is_staff());

-- student life activities
drop policy if exists "student_life_read" on public.student_life_activities;
create policy "student_life_read" on public.student_life_activities
  for select to anon, authenticated
  using (published or public.is_staff());

drop policy if exists "student_life_write" on public.student_life_activities;
create policy "student_life_write" on public.student_life_activities
  for all to authenticated
  using (public.is_staff())
  with check (public.is_staff());

-- gallery categories
drop policy if exists "gallery_categories_read" on public.gallery_categories;
create policy "gallery_categories_read" on public.gallery_categories
  for select to anon, authenticated using (true);

drop policy if exists "gallery_categories_write" on public.gallery_categories;
create policy "gallery_categories_write" on public.gallery_categories
  for all to authenticated
  using (public.is_staff())
  with check (public.is_staff());

-- gallery images
drop policy if exists "gallery_images_read" on public.gallery_images;
create policy "gallery_images_read" on public.gallery_images
  for select to anon, authenticated
  using (published or public.is_staff());

drop policy if exists "gallery_images_write" on public.gallery_images;
create policy "gallery_images_write" on public.gallery_images
  for all to authenticated
  using (public.is_staff())
  with check (public.is_staff());

-- news posts
drop policy if exists "news_posts_read" on public.news_posts;
create policy "news_posts_read" on public.news_posts
  for select to anon, authenticated
  using ((status = 'published' and published_at <= now()) or public.is_staff());

drop policy if exists "news_posts_write" on public.news_posts;
create policy "news_posts_write" on public.news_posts
  for all to authenticated
  using (public.is_staff())
  with check (public.is_staff());

-- testimonials
drop policy if exists "testimonials_read" on public.testimonials;
create policy "testimonials_read" on public.testimonials
  for select to anon, authenticated
  using (published or public.is_staff());

drop policy if exists "testimonials_write" on public.testimonials;
create policy "testimonials_write" on public.testimonials
  for all to authenticated
  using (public.is_staff())
  with check (public.is_staff());

-- admission enquiries: anonymous insert only, managers read/update/delete
drop policy if exists "admission_enquiries_public_insert" on public.admission_enquiries;
create policy "admission_enquiries_public_insert" on public.admission_enquiries
  for insert to anon, authenticated
  with check (
    char_length(parent_name) between 2 and 200
    and char_length(phone) between 7 and 40
    and char_length(student_name) between 2 and 200
    and (message is null or char_length(message) <= 4000)
  );

drop policy if exists "admission_enquiries_manage" on public.admission_enquiries;
create policy "admission_enquiries_manage" on public.admission_enquiries
  for select to authenticated
  using (public.can_manage());

drop policy if exists "admission_enquiries_update" on public.admission_enquiries;
create policy "admission_enquiries_update" on public.admission_enquiries
  for update to authenticated
  using (public.can_manage())
  with check (public.can_manage());

drop policy if exists "admission_enquiries_delete" on public.admission_enquiries;
create policy "admission_enquiries_delete" on public.admission_enquiries
  for delete to authenticated
  using (public.can_manage());

-- contact messages: anonymous insert only, managers read/update/delete
drop policy if exists "contact_messages_public_insert" on public.contact_messages;
create policy "contact_messages_public_insert" on public.contact_messages
  for insert to anon, authenticated
  with check (
    char_length(name) between 2 and 200
    and char_length(email) between 5 and 320
    and char_length(message) between 5 and 5000
  );

drop policy if exists "contact_messages_manage" on public.contact_messages;
create policy "contact_messages_manage" on public.contact_messages
  for select to authenticated
  using (public.can_manage());

drop policy if exists "contact_messages_update" on public.contact_messages;
create policy "contact_messages_update" on public.contact_messages
  for update to authenticated
  using (public.can_manage())
  with check (public.can_manage());

drop policy if exists "contact_messages_delete" on public.contact_messages;
create policy "contact_messages_delete" on public.contact_messages
  for delete to authenticated
  using (public.can_manage());

-- ---------------------------------------------------------------------------
-- Storage bucket + policies (uploaded photos, logo, news images)
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('media', 'media', true, 8388608, array['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/svg+xml'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "media_public_read" on storage.objects;
create policy "media_public_read" on storage.objects
  for select to anon, authenticated
  using (bucket_id = 'media');

drop policy if exists "media_staff_insert" on storage.objects;
create policy "media_staff_insert" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'media' and public.is_staff());

drop policy if exists "media_staff_update" on storage.objects;
create policy "media_staff_update" on storage.objects
  for update to authenticated
  using (bucket_id = 'media' and public.is_staff())
  with check (bucket_id = 'media' and public.is_staff());

drop policy if exists "media_staff_delete" on storage.objects;
create policy "media_staff_delete" on storage.objects
  for delete to authenticated
  using (bucket_id = 'media' and public.is_staff());

-- ---------------------------------------------------------------------------
-- Initial content (provisional — editable from the CMS)
-- ---------------------------------------------------------------------------
insert into public.site_settings (
  id, school_name, tagline, address, phone_primary, phone_secondary, whatsapp,
  facebook_url, map_embed_url, logo_url, footer_text, seo_title, seo_description, og_image_url
) values (
  1,
  'Creative Hands Academy',
  'Nurturing creativity, character and academic excellence',
  'Km 4, CHA Arena, Oye-Are Road, Oye-Ekiti, Ekiti State, Nigeria.',
  '0806 091 5447',
  '0815 585 7170',
  '2348060915447',
  'https://www.facebook.com/creativehandsacademy',
  'https://www.google.com/maps?q=Creative+Hands+Academy,+Oye-Ekiti,+Ekiti+State,+Nigeria&output=embed',
  null,
  'Creative Hands Academy — a caring learning community in Oye-Ekiti, Ekiti State, Nigeria.',
  'Creative Hands Academy | Oye-Ekiti, Ekiti State',
  'Creative Hands Academy is a caring learning community in Oye-Ekiti, Ekiti State, Nigeria, providing an innovative, encouraging and character-based learning environment.',
  '/assets/hero/placeholder-hero.svg'
) on conflict (id) do nothing;

insert into public.content_blocks (page, block_key, title, subtitle, body, image_url, items, sort_order, published) values
-- HOME -----------------------------------------------------------------------
('home', 'hero',
 'Where Creativity Meets Excellence in Education',
 'At Creative Hands Academy, we nurture young minds, encourage creativity and build the character and confidence children need to thrive.',
 null, null, '[]'::jsonb, 1, true),
('home', 'welcome',
 'Welcome to Creative Hands Academy',
 'A caring learning community in Oye-Ekiti, Ekiti State',
 'Creative Hands Academy is a caring learning community committed to providing students with an innovative, encouraging and character-based learning environment. We promote educational growth and development through individualized learning and a supportive educational experience.',
 null, '[]'::jsonb, 2, true),
('home', 'philosophy',
 'Our educational philosophy',
 'Encouragement, creativity and character',
 'We believe every child can thrive when learning is encouraging, personal and rooted in strong values. Our approach focuses on individualized learning, creativity and character development in a supportive environment.',
 null, '[]'::jsonb, 3, true),
('home', 'why_us',
 'Why parents choose Creative Hands Academy',
 'A supportive place to learn and grow',
 null, null,
 '[{"title":"A caring learning community","text":"A supportive environment where every child is known, valued and encouraged."},{"title":"Character-based learning","text":"Strong values, confidence and responsibility are at the heart of school life."},{"title":"Individualised learning","text":"Learning is shaped around each child''s needs, strengths and pace."},{"title":"Boarding facilities","text":"Boarding facilities are available. Contact the school to discuss arrangements."}]'::jsonb,
 4, true),
('home', 'programmes',
 'Academic programmes',
 'Learning pathways tailored to every child',
 null, null, '[]'::jsonb, 5, true),
('home', 'learning_environment',
 'Our learning environment',
 'Welcoming, encouraging and child-friendly',
 'Children learn best when they feel safe, valued and encouraged. Our learning community is built around positive relationships, creativity and a love of learning.',
 null, '[]'::jsonb, 6, true),
('home', 'boarding',
 'Boarding facilities',
 'A supportive home away from home',
 'Boarding facilities are available at Creative Hands Academy. Contact the school to discuss boarding arrangements, student welfare and daily routines.',
 null, '[]'::jsonb, 7, true),
('home', 'student_life',
 'Student activities',
 'Beyond the classroom',
 'We encourage children to discover their talents through creative, cultural and sporting activities confirmed by the school.',
 null, '[]'::jsonb, 8, true),
('home', 'gallery',
 'School gallery',
 'A window into life at Creative Hands Academy',
 null, null, '[]'::jsonb, 9, true),
('home', 'news',
 'News & announcements',
 'The latest from our school community',
 null, null, '[]'::jsonb, 10, true),
('home', 'testimonials',
 'Parent testimonials',
 'What our families say',
 null, null, '[]'::jsonb, 11, true),
('home', 'cta',
 'Ready to join the Creative Hands Academy family?',
 'We would love to hear from you',
 'Begin with an admission enquiry and our team will guide you through the next steps.',
 null,
 '[{"title":"Apply for Admission","text":"/admissions"},{"title":"Call the school","text":"tel:08060915447"}]'::jsonb,
 12, true),
('home', 'contact',
 'Visit or contact us',
 'We''re here to help',
 'Km 4, CHA Arena, Oye-Are Road, Oye-Ekiti, Ekiti State, Nigeria.',
 null, '[]'::jsonb, 13, true),

-- ABOUT ----------------------------------------------------------------------
('about', 'intro',
 'About Creative Hands Academy',
 'A caring learning community in Oye-Ekiti',
 'Creative Hands Academy is a caring learning community committed to providing students with an innovative, encouraging and character-based learning environment. The school promotes educational growth and development through individualized learning and a supportive educational experience.',
 null, '[]'::jsonb, 1, true),
('about', 'story',
 'Our story',
 'Who we are',
 'Creative Hands Academy is a caring learning community in Oye-Ekiti, Ekiti State. We are committed to an innovative, encouraging and character-based learning environment. Further details of our history will be published by the school.',
 null, '[]'::jsonb, 2, true),
('about', 'mission',
 'Our mission',
 null,
 'To provide an innovative, encouraging and character-based learning environment where every student can grow academically, creatively and personally through individualized learning and a supportive educational experience.',
 null, '[]'::jsonb, 3, true),
('about', 'vision',
 'Our vision',
 null,
 'To nurture confident, creative and responsible learners who are prepared to thrive and contribute positively to their communities.',
 null, '[]'::jsonb, 4, true),
('about', 'values',
 'Our core values',
 'The values that shape our community',
 null, null,
 '[{"title":"Character","text":"Integrity, respect and responsibility."},{"title":"Creativity","text":"Curiosity, imagination and hands-on learning."},{"title":"Excellence","text":"Diligence and continuous improvement."},{"title":"Care","text":"A supportive and encouraging community."}]'::jsonb,
 5, true),
('about', 'philosophy',
 'Educational philosophy',
 'Learning with purpose',
 'We believe every child can thrive when learning is encouraging, personal and rooted in strong values. Our approach focuses on individualized learning, creativity and character development in a supportive environment.',
 null, '[]'::jsonb, 6, true),
('about', 'leadership',
 'Leadership & management',
 'The people guiding our school',
 'Leadership profiles will be published here by the school.',
 null, '[]'::jsonb, 7, true),

-- ACADEMICS ------------------------------------------------------------------
('academics', 'intro',
 'Academics',
 'Learning that inspires every child',
 'Our academic programmes are currently being updated. Please contact the school for the latest information on programmes, classes and learning objectives.',
 null, '[]'::jsonb, 1, true),

-- ADMISSIONS -----------------------------------------------------------------
('admissions', 'intro',
 'Admissions',
 'A warm welcome to prospective families',
 'Thank you for your interest in Creative Hands Academy. Complete the enquiry form below and our team will get in touch. You can also reach us on WhatsApp or by phone.',
 null, '[]'::jsonb, 1, true),
('admissions', 'process',
 'Application process',
 'How to get started',
 null, null,
 '[{"title":"Make an enquiry","text":"Send us the enquiry form or contact the school directly by phone or WhatsApp."},{"title":"Speak with our team","text":"Our team will contact you to discuss your child and answer your questions."},{"title":"Visit the school","text":"Arrange a visit to see the school and meet our team."},{"title":"Complete admission","text":"The school will guide you through the required steps and documents."}]'::jsonb,
 2, true),
('admissions', 'requirements',
 'Admission requirements',
 'What you will need',
 null, null,
 '[{"title":"Enquiry details","text":"Parent or guardian name, phone number, email, student''s name and intended class or programme."},{"title":"Required documents","text":"Required documents will be confirmed by the school during the admission process."}]'::jsonb,
 3, true),
('admissions', 'faqs',
 'Frequently asked questions',
 'Answers to common questions',
 null, null,
 '[{"title":"How do I make an enquiry?","text":"Use the enquiry form on this page, call the school or send a WhatsApp message."},{"title":"Are online applications available?","text":"Please contact the school for the current admission procedure. Online applications are only advertised when activated by school management."},{"title":"Is boarding available?","text":"Boarding facilities are listed for the school. Please contact the school to discuss availability and arrangements."},{"title":"Where is the school located?","text":"Km 4, CHA Arena, Oye-Are Road, Oye-Ekiti, Ekiti State, Nigeria."}]'::jsonb,
 4, true),
('admissions', 'contact',
 'Need help with your enquiry?',
 'Talk to our team',
 'Call us on 0806 091 5447 or 0815 585 7170, or send a WhatsApp message.',
 null, '[]'::jsonb, 5, true),

-- BOARDING -------------------------------------------------------------------
('boarding', 'intro',
 'Boarding Facilities',
 'A supportive home away from home',
 'Creative Hands Academy offers boarding facilities for families who need them. Contact the school to discuss arrangements, welfare and daily routine.',
 null, '[]'::jsonb, 1, true),
('boarding', 'accommodation',
 'Accommodation',
 null,
 'Details of boarding accommodation will be confirmed by school management. Please contact the school for current information.',
 null, '[]'::jsonb, 2, true),
('boarding', 'welfare',
 'Student welfare',
 null,
 'Please contact the school to learn about the welfare and pastoral support available to boarding students.',
 null, '[]'::jsonb, 3, true),
('boarding', 'supervision',
 'Supervision',
 null,
 'Supervision arrangements will be published here once confirmed by school management.',
 null, '[]'::jsonb, 4, true),
('boarding', 'daily_routines',
 'Daily routines',
 null,
 'Daily routines will be published here once confirmed by school management.',
 null, '[]'::jsonb, 5, true),
('boarding', 'safety',
 'Safety',
 null,
 'Safety arrangements will be published here once confirmed by school management.',
 null, '[]'::jsonb, 6, true),
('boarding', 'meals',
 'Meals',
 null,
 'Meal arrangements will be published here once confirmed by school management.',
 null, '[]'::jsonb, 7, true),
('boarding', 'enquiries',
 'Boarding enquiries',
 'Talk to us',
 'For boarding enquiries, call the school or send a WhatsApp message and our team will be happy to help.',
 null, '[]'::jsonb, 8, true),

-- STUDENT LIFE ---------------------------------------------------------------
('student-life', 'intro',
 'Student Life',
 'Learning beyond the classroom',
 'We believe learning extends beyond the classroom. Activities confirmed by the school will be published in each area below.',
 null, '[]'::jsonb, 1, true),
('student-life', 'sports',
 'Sports',
 null,
 'Confirmed sports activities will be published here.',
 null, '[]'::jsonb, 2, true),
('student-life', 'creative',
 'Creative Activities',
 null,
 'Confirmed creative activities will be published here.',
 null, '[]'::jsonb, 3, true),
('student-life', 'arts',
 'Arts & Crafts',
 null,
 'Confirmed arts and crafts activities will be published here.',
 null, '[]'::jsonb, 4, true),
('student-life', 'cultural',
 'Cultural Activities',
 null,
 'Confirmed cultural activities will be published here.',
 null, '[]'::jsonb, 5, true),
('student-life', 'clubs',
 'Clubs & Societies',
 null,
 'Confirmed clubs and societies will be published here.',
 null, '[]'::jsonb, 6, true),
('student-life', 'competitions',
 'Competitions',
 null,
 'Confirmed competitions will be published here.',
 null, '[]'::jsonb, 7, true),
('student-life', 'events',
 'School Events',
 null,
 'Confirmed school events will be published here.',
 null, '[]'::jsonb, 8, true),

-- GALLERY --------------------------------------------------------------------
('gallery', 'intro',
 'Gallery',
 'Moments from Creative Hands Academy',
 'Official school photographs can be uploaded by the school through the CMS. Images marked as illustrative are temporary placeholders, not actual school photographs.',
 null, '[]'::jsonb, 1, true),

-- NEWS -----------------------------------------------------------------------
('news', 'intro',
 'News & Announcements',
 'Stay up to date with Creative Hands Academy',
 'School news, announcements and upcoming events will appear here.',
 null, '[]'::jsonb, 1, true),

-- CONTACT --------------------------------------------------------------------
('contact', 'intro',
 'Contact Us',
 'We''re here to help',
 'Reach out with questions about admissions, boarding or school life. Use the form below, call us, or connect with us on WhatsApp.',
 null, '[]'::jsonb, 1, true)
on conflict (page, block_key) do nothing;

-- Gallery categories + clearly-labelled illustrative placeholders -------------
insert into public.gallery_categories (name, slug, sort_order) values
  ('Campus', 'campus', 1),
  ('Students', 'students', 2),
  ('Classrooms', 'classrooms', 3),
  ('Activities', 'activities', 4),
  ('Events', 'events', 5)
on conflict (slug) do nothing;

insert into public.gallery_images (category_id, title, caption, image_url, alt_text, is_placeholder, sort_order, published)
select c.id, v.title, v.caption, v.image_url, v.alt_text, true, v.sort_order, true
from (values
  ('campus', 'Illustrative campus image', 'Temporary illustrative placeholder — not an actual school photograph.', '/assets/gallery/placeholder-1.svg', 'Illustrative placeholder artwork of a school building', 1),
  ('students', 'Illustrative students image', 'Temporary illustrative placeholder — not an actual school photograph.', '/assets/gallery/placeholder-2.svg', 'Illustrative placeholder artwork of students learning together', 2),
  ('classrooms', 'Illustrative classroom image', 'Temporary illustrative placeholder — not an actual school photograph.', '/assets/gallery/placeholder-3.svg', 'Illustrative placeholder artwork of a classroom', 3),
  ('activities', 'Illustrative activities image', 'Temporary illustrative placeholder — not an actual school photograph.', '/assets/gallery/placeholder-4.svg', 'Illustrative placeholder artwork of creative activities', 4),
  ('events', 'Illustrative events image', 'Temporary illustrative placeholder — not an actual school photograph.', '/assets/gallery/placeholder-5.svg', 'Illustrative placeholder artwork of a school event', 5),
  ('campus', 'Illustrative campus image 2', 'Temporary illustrative placeholder — not an actual school photograph.', '/assets/gallery/placeholder-6.svg', 'Illustrative placeholder artwork of school grounds', 6)
) as v(slug, title, caption, image_url, alt_text, sort_order)
join public.gallery_categories c on c.slug = v.slug
where not exists (select 1 from public.gallery_images where image_url = v.image_url);
