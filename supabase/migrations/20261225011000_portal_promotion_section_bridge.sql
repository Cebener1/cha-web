-- ============================================================================
-- Promotion engine + section bridge
-- ============================================================================
-- A section-scoped school administrator may promote their own pupils across a
-- section boundary (Primary 6 -> JSS 1). The enforce_division_scope trigger
-- would otherwise reject that update because the destination division differs
-- from the actor's section. The promotion function marks the transaction with
-- the authenticated actor id while it runs its server-validated updates, and
-- the trigger skips only that check for that exact actor. All role/section
-- validation still happens in promote_students before any row is touched.
-- ============================================================================

create or replace function public.enforce_division_scope()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  actor text;
  promotion_actor text;
begin
  if auth.uid() is null or auth.role() = 'service_role' then
    return new;
  end if;
  promotion_actor := coalesce(current_setting('cha.promotion_actor', true), '');
  if promotion_actor <> '' and promotion_actor = auth.uid()::text then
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

create or replace function public.promote_students(
  p_student_ids uuid[],
  p_target_session text
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_actor_id uuid := auth.uid();
  v_actor_role text;
  v_actor_division text;
  v_actor_name text;
  v_actor_email text;
  v_session text := btrim(coalesce(p_target_session, ''));
  v_rec record;
  v_history jsonb;
  v_old_class text;
  v_class text;
  v_next_class_raw text;
  v_next_class text;
  v_old_division text;
  v_expected_division text;
  v_next_division text;
  v_graduated boolean;
  v_already boolean;
  v_now timestamptz := now();
  v_now_iso text := to_char(now() at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"');
  v_today date := (now() at time zone 'UTC')::date;
  v_updated jsonb := '[]'::jsonb;
  v_skipped jsonb := '[]'::jsonb;
  v_ids uuid[];
begin
  if v_actor_id is null then
    raise exception 'authentication required' using errcode = '28000';
  end if;

  select p.role::text, p.division, p.full_name, p.email
    into v_actor_role, v_actor_division, v_actor_name, v_actor_email
  from public.profiles p
  where p.id = v_actor_id;

  if v_actor_role is null
     or v_actor_role not in ('super_admin', 'school_admin', 'registrar') then
    raise exception 'not allowed to promote students' using errcode = '42501';
  end if;

  if v_session = '' or char_length(v_session) > 80 then
    raise exception 'a valid target session is required' using errcode = '22023';
  end if;

  select coalesce(array_agg(distinct id), '{}'::uuid[])
    into v_ids
  from unnest(coalesce(p_student_ids, '{}'::uuid[])) as id
  where id is not null;

  if coalesce(cardinality(v_ids), 0) = 0 then
    raise exception 'select at least one student to promote' using errcode = '22023';
  end if;
  if cardinality(v_ids) > 5000 then
    raise exception 'too many students selected for one promotion' using errcode = '22023';
  end if;

  perform set_config('cha.promotion_actor', v_actor_id::text, true);

  for v_rec in
    select s.id, s.class_name, s.division, s.status, s.promotion_history
    from public.students s
    where s.id = any(v_ids)
    order by s.surname nulls last, s.first_name, s.id
    for update
  loop
    v_old_class := btrim(coalesce(v_rec.class_name, ''));
    v_old_division := v_rec.division;

    if coalesce(v_actor_division, 'all') <> 'all' and v_old_division is distinct from v_actor_division then
      raise exception 'not allowed to promote students outside your section' using errcode = '42501';
    end if;

    if coalesce(v_rec.status, '') <> 'active' then
      v_skipped := v_skipped || jsonb_build_object('id', v_rec.id, 'reason', 'Not an active student');
      continue;
    end if;

    v_history := case
      when jsonb_typeof(v_rec.promotion_history) = 'array' then v_rec.promotion_history
      else '[]'::jsonb
    end;

    select exists (
      select 1
      from jsonb_array_elements(v_history) h
      where lower(btrim(coalesce(h ->> 'session', ''))) = lower(v_session)
    ) into v_already;

    if v_already then
      v_skipped := v_skipped || jsonb_build_object('id', v_rec.id, 'reason', 'Already promoted for this session');
      continue;
    end if;

    -- Normalise common spellings/whitespace before matching the progression.
    v_class := regexp_replace(v_old_class, '\s+', ' ', 'g');
    v_class := regexp_replace(v_class, '^SSS\s*([123])$', 'SS \1', 'i');
    v_class := regexp_replace(v_class, '^SS\s*([123])$', 'SS \1', 'i');
    v_class := regexp_replace(v_class, '^JSS\s*([123])$', 'JSS \1', 'i');
    v_class := regexp_replace(v_class, '^Primary\s*([1-6])$', 'Primary \1', 'i');
    v_class := regexp_replace(v_class, '^Nursery\s*([12])$', 'Nursery \1', 'i');
    if v_class ~* '^(kindergarten|kg\s*([12])?)$' then
      v_class := 'Kindergarten';
    end if;

    v_next_class_raw := case v_class
      when 'Nursery 1' then 'Nursery 2'
      when 'Nursery 2' then 'Primary 1'
      when 'Kindergarten' then 'Primary 1'
      when 'Primary 1' then 'Primary 2'
      when 'Primary 2' then 'Primary 3'
      when 'Primary 3' then 'Primary 4'
      when 'Primary 4' then 'Primary 5'
      when 'Primary 5' then 'Primary 6'
      when 'Primary 6' then 'JSS 1'
      when 'JSS 1' then 'JSS 2'
      when 'JSS 2' then 'JSS 3'
      when 'JSS 3' then 'SS 1'
      when 'SS 1' then 'SS 2'
      when 'SS 2' then 'SS 3'
      when 'SS 3' then 'Graduated'
      else null
    end;

    if v_next_class_raw is null then
      v_skipped := v_skipped || jsonb_build_object('id', v_rec.id, 'reason', 'Class is not in the promotion progression');
      continue;
    end if;

    v_expected_division := case
      when v_class in ('JSS 1', 'JSS 2', 'JSS 3', 'SS 1', 'SS 2', 'SS 3') then 'high_school'
      else 'nursery_primary'
    end;
    if v_old_division is distinct from v_expected_division then
      v_skipped := v_skipped || jsonb_build_object('id', v_rec.id, 'reason', 'Class and section do not match');
      continue;
    end if;

    v_graduated := v_next_class_raw = 'Graduated';
    if v_graduated then
      v_next_class := v_class;
      v_next_division := 'high_school';
    elsif v_class = 'Primary 6' then
      v_next_class := 'JSS 1';
      v_next_division := 'high_school';
    else
      v_next_class := v_next_class_raw;
      v_next_division := v_expected_division;
    end if;

    v_history := v_history || jsonb_build_object(
      'session', v_session,
      'at', v_now_iso,
      'fromClass', coalesce(nullif(v_old_class, ''), v_class),
      'toClass', v_next_class,
      'fromDivision', v_old_division,
      'toDivision', v_next_division,
      'outcome', case when v_graduated then 'Graduated' else 'Promoted' end,
      'by', coalesce(nullif(v_actor_name, ''), nullif(v_actor_email, ''), v_actor_id::text),
      'byEmail', coalesce(v_actor_email, '')
    );

    update public.students s
       set class_name = v_next_class,
           division = v_next_division,
           promotion_history = v_history,
           last_promoted_session = v_session,
           last_promotion_at = v_now,
           status = case when v_graduated then 'graduated' else s.status end,
           graduated_at = case when v_graduated then v_today else s.graduated_at end
     where s.id = v_rec.id;

    v_updated := v_updated || jsonb_build_object(
      'id', v_rec.id,
      'fromClass', v_old_class,
      'toClass', v_next_class,
      'toDivision', v_next_division,
      'outcome', case when v_graduated then 'Graduated' else 'Promoted' end
    );
  end loop;

  perform set_config('cha.promotion_actor', '', true);

  return jsonb_build_object(
    'ok', true,
    'session', v_session,
    'updated', v_updated,
    'skipped', v_skipped
  );
end;
$$;

revoke execute on function public.promote_students(uuid[], text) from public, anon;
grant execute on function public.promote_students(uuid[], text) to authenticated;
