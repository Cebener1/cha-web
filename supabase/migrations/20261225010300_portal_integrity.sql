-- ============================================================================
-- Portal integrity hardening
-- ============================================================================
-- Student submissions and family requests are written by the portal's Next.js
-- server actions, which validate role, linked student, availability windows and
-- grading server-side, then write with the service-role client. Removing the
-- direct insert/update policies below stops a signed-in browser from bypassing
-- those actions with the public anon key to forge scores, attempt numbers,
-- reward costs or loan state.
--
-- Reads and staff write policies are unchanged.
-- ============================================================================

drop policy if exists "assignment_submissions_student_insert" on public.assignment_submissions;
drop policy if exists "assignment_submissions_student_update" on public.assignment_submissions;

drop policy if exists "assessment_attempts_student_insert" on public.assessment_attempts;

drop policy if exists "reading_submissions_student_insert" on public.reading_submissions;

drop policy if exists "character_entries_student_insert" on public.character_entries;

drop policy if exists "reward_redemptions_family_insert" on public.reward_redemptions;

drop policy if exists "library_loans_family_insert" on public.library_loans;

-- Defense in depth for the reward shop: even staff inserts of a pending
-- redemption must reference an active, in-stock reward at its listed cost.
-- (Replaces the old family policy with a restrictive insert policy for all
-- non-service clients; staff can still process redemptions.)
drop policy if exists "reward_redemptions_valid_insert" on public.reward_redemptions;
create policy "reward_redemptions_valid_insert" on public.reward_redemptions
  for insert to authenticated
  with check (
    status = 'pending'
    and exists (
      select 1 from public.rewards r
      where r.id = reward_id
        and r.active
        and r.stock > 0
        and r.cost = reward_redemptions.cost
    )
    and (
      public.is_portal_admin()
      or public.my_role()::text = 'teacher'
      or (public.is_family() and student_id in (select public.my_student_ids()))
    )
  );
