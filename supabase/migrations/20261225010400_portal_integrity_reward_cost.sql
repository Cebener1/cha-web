-- ============================================================================
-- Repair reward-redemption cost check
-- ============================================================================
-- In migration 20261225010300 the policy compared `r.cost = cost` inside a
-- subquery over public.rewards. The unqualified `cost` resolved to the
-- subquery's own rewards.cost, making the comparison a tautology. Qualify the
-- outer reward_redemptions.cost so a direct client insert can only request a
-- reward at its listed cost.
-- ============================================================================

drop policy if exists "reward_redemptions_valid_insert" on public.reward_redemptions;
create policy "reward_redemptions_valid_insert" on public.reward_redemptions
  for insert to authenticated
  with check (
    status = 'pending'
    and exists (
      select 1 from public.rewards r
      where r.id = reward_redemptions.reward_id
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
