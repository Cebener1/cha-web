-- Allow the same subject name in both school sections (e.g. Mathematics in
-- Nursery & Primary and in High School). Uniqueness is now per name + code.
alter table public.subjects drop constraint if exists subjects_name_key;
alter table public.subjects drop constraint if exists subjects_name_code_key;
alter table public.subjects add constraint subjects_name_code_key unique (name, code);
