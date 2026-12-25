'use server';

import { revalidatePath } from 'next/cache';
import { requirePortalFeatureAction, requirePortalManageAction } from '@/lib/portal/auth';
import { isFamilyRole } from '@/lib/portal/access';
import { createAdminClient } from '@/lib/supabase/admin';
import { getPortalClient } from '@/lib/portal/scoped-client';
import { checked, int, optionalStr, splitList, str } from '@/lib/portal/form';
import type { ActionState } from '@/lib/types';

const POINT_CATEGORIES = ['assignment', 'quiz', 'reading', 'challenge', 'streak', 'conduct', 'competition', 'admin'];
const COMPETITION_STATUSES = ['announced', 'in_progress', 'completed'];

function friendly(error: { code?: string; message?: string } | null, fallback: string) {
  if (!error) return fallback;
  if (error.code === '23505' || /duplicate/i.test(error.message ?? '')) return 'This record already exists.';
  console.error(fallback, error.message);
  return fallback;
}

function revalidateAchievements() {
  revalidatePath('/portal/achievements');
  revalidatePath('/portal/progress');
  revalidatePath('/portal/character');
  revalidatePath('/portal/competitions');
  revalidatePath('/portal');
}

// ---------------------------------------------------------------------------
// Points
// ---------------------------------------------------------------------------
export async function awardPointsAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const { session, error } = await requirePortalManageAction('achievements');
  if (error || !session) return { ok: false, message: error ?? 'Not allowed.' };
  const student_id = str(fd, 'student_id');
  const points = int(fd, 'points', 0);
  const reason = str(fd, 'reason');
  const category = str(fd, 'category') || 'admin';
  if (!student_id) return { ok: false, message: 'Select a student.' };
  if (points === 0 || Math.abs(points) > 10000) return { ok: false, message: 'Enter points between -10000 and 10000 (not zero).' };
  if (reason.length < 2 || reason.length > 300) return { ok: false, message: 'Give a short reason for the points.' };
  if (!POINT_CATEGORIES.includes(category)) return { ok: false, message: 'Select a valid points category.' };

  const supabase = await getPortalClient();
  const { error: dbError } = await supabase.from('point_entries').insert({
    student_id,
    points,
    reason,
    category,
    awarded_by: session.user.id,
  });
  if (dbError) return { ok: false, message: friendly(dbError, 'Could not award points.') };
  revalidateAchievements();
  return { ok: true, message: `${points > 0 ? 'Awarded' : 'Deducted'} ${Math.abs(points)} point${Math.abs(points) === 1 ? '' : 's'}.` };
}

export async function deletePointEntryAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const { error } = await requirePortalManageAction('achievements');
  if (error) return { ok: false, message: error };
  const id = str(fd, 'id');
  if (!id) return { ok: false, message: 'Missing point entry.' };
  const supabase = await getPortalClient();
  const { error: dbError } = await supabase.from('point_entries').delete().eq('id', id);
  if (dbError) return { ok: false, message: friendly(dbError, 'Could not remove the point entry.') };
  revalidateAchievements();
  return { ok: true, message: 'Point entry removed.' };
}

// ---------------------------------------------------------------------------
// Badges
// ---------------------------------------------------------------------------
export async function saveBadgeAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const { error } = await requirePortalManageAction('achievements');
  if (error) return { ok: false, message: error };
  const id = optionalStr(fd, 'id');
  const name = str(fd, 'name');
  const icon = str(fd, 'icon') || 'award';
  const tone = str(fd, 'tone') || 'gold';
  if (name.length < 2 || name.length > 100) return { ok: false, message: 'Enter a badge name (2–100 characters).' };
  if (!['award', 'star', 'medal', 'trophy', 'heart', 'zap', 'book', 'sparkles'].includes(icon)) return { ok: false, message: 'Select an icon.' };
  if (!['gold', 'blue', 'green', 'orange', 'purple'].includes(tone)) return { ok: false, message: 'Select a badge colour.' };

  const payload = {
    name,
    description: optionalStr(fd, 'description'),
    icon,
    tone,
    active: checked(fd, 'active'),
  };
  const supabase = await getPortalClient();
  const result = id
    ? await supabase.from('badges').update(payload).eq('id', id)
    : await supabase.from('badges').insert(payload);
  if (result.error) return { ok: false, message: friendly(result.error, 'Could not save the badge.') };
  revalidateAchievements();
  return { ok: true, message: id ? 'Badge updated.' : 'Badge created.' };
}

export async function deleteBadgeAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const { error } = await requirePortalManageAction('achievements');
  if (error) return { ok: false, message: error };
  const id = str(fd, 'id');
  if (!id) return { ok: false, message: 'Missing badge.' };
  const supabase = await getPortalClient();
  const { error: dbError } = await supabase.from('badges').delete().eq('id', id);
  if (dbError) return { ok: false, message: friendly(dbError, 'Could not delete the badge.') };
  revalidateAchievements();
  return { ok: true, message: 'Badge deleted.' };
}

export async function awardBadgeAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const { session, error } = await requirePortalManageAction('achievements');
  if (error || !session) return { ok: false, message: error ?? 'Not allowed.' };
  const student_id = str(fd, 'student_id');
  const badge_id = str(fd, 'badge_id');
  if (!student_id || !badge_id) return { ok: false, message: 'Select a student and a badge.' };
  const supabase = await getPortalClient();
  const { error: dbError } = await supabase.from('student_badges').insert({
    student_id,
    badge_id,
    note: optionalStr(fd, 'note'),
    awarded_by: session.user.id,
  });
  if (dbError) return { ok: false, message: friendly(dbError, 'Could not award the badge.') };
  revalidateAchievements();
  return { ok: true, message: 'Badge awarded.' };
}

export async function deleteStudentBadgeAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const { error } = await requirePortalManageAction('achievements');
  if (error) return { ok: false, message: error };
  const id = str(fd, 'id');
  if (!id) return { ok: false, message: 'Missing badge award.' };
  const supabase = await getPortalClient();
  const { error: dbError } = await supabase.from('student_badges').delete().eq('id', id);
  if (dbError) return { ok: false, message: friendly(dbError, 'Could not remove the badge award.') };
  revalidateAchievements();
  return { ok: true, message: 'Badge award removed.' };
}

// ---------------------------------------------------------------------------
// Rewards & redemptions
// ---------------------------------------------------------------------------
export async function saveRewardAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const { error } = await requirePortalManageAction('achievements');
  if (error) return { ok: false, message: error };
  const id = optionalStr(fd, 'id');
  const name = str(fd, 'name');
  const cost = int(fd, 'cost', 0);
  const stock = int(fd, 'stock', 0);
  if (name.length < 2 || name.length > 120) return { ok: false, message: 'Enter a reward name.' };
  if (cost <= 0) return { ok: false, message: 'Reward cost must be greater than zero.' };
  if (stock < 0) return { ok: false, message: 'Stock cannot be negative.' };
  const payload = { name, description: optionalStr(fd, 'description'), cost, stock, active: checked(fd, 'active') };
  const supabase = await getPortalClient();
  const result = id
    ? await supabase.from('rewards').update(payload).eq('id', id)
    : await supabase.from('rewards').insert(payload);
  if (result.error) return { ok: false, message: friendly(result.error, 'Could not save the reward.') };
  revalidateAchievements();
  return { ok: true, message: id ? 'Reward updated.' : 'Reward added to the shop.' };
}

export async function deleteRewardAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const { error } = await requirePortalManageAction('achievements');
  if (error) return { ok: false, message: error };
  const id = str(fd, 'id');
  if (!id) return { ok: false, message: 'Missing reward.' };
  const supabase = await getPortalClient();
  const { error: dbError } = await supabase.from('rewards').delete().eq('id', id);
  if (dbError) return { ok: false, message: friendly(dbError, 'Could not delete the reward.') };
  revalidateAchievements();
  return { ok: true, message: 'Reward deleted.' };
}

export async function requestRedemptionAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const { session, error } = await requirePortalFeatureAction('achievements');
  if (error || !session) return { ok: false, message: error ?? 'Not allowed.' };
  if (!isFamilyRole(session.profile.role)) return { ok: false, message: 'Only parents and students can request rewards.' };
  const reward_id = str(fd, 'reward_id');
  const student_id = str(fd, 'student_id');
  if (!reward_id || !student_id) return { ok: false, message: 'Select a student and reward.' };

  const supabase = await getPortalClient();
  const { data: student } = await supabase.from('students').select('id').eq('id', student_id).maybeSingle();
  if (!student) return { ok: false, message: 'This student is not linked to your account.' };
  const { data: reward } = await supabase.from('rewards').select('*').eq('id', reward_id).maybeSingle();
  if (!reward || !reward.active) return { ok: false, message: 'This reward is not available.' };
  if (reward.stock <= 0) return { ok: false, message: 'This reward is out of stock.' };

  const { data: points } = await supabase.from('point_entries').select('points').eq('student_id', student_id);
  const balance = (points ?? []).reduce((sum, entry) => sum + Number(entry.points || 0), 0);
  const { data: pending } = await supabase
    .from('reward_redemptions')
    .select('cost')
    .eq('student_id', student_id)
    .eq('status', 'pending');
  const reserved = (pending ?? []).reduce((sum, item) => sum + Number(item.cost || 0), 0);
  if (balance - reserved < reward.cost) {
    return { ok: false, message: `Not enough points. Available: ${Math.max(0, balance - reserved)}, required: ${reward.cost}.` };
  }

  // Cost and pending status are set from the reward row above, never from the
  // form; the service-role insert avoids trusting browser-supplied values.
  const admin = createAdminClient();
  const { error: dbError } = await admin.from('reward_redemptions').insert({
    student_id,
    reward_id,
    cost: reward.cost,
    status: 'pending',
  });
  if (dbError) return { ok: false, message: friendly(dbError, 'Could not request the reward.') };
  revalidateAchievements();
  return { ok: true, message: `Requested "${reward.name}". Your teacher or school administrator will confirm it.` };
}

export async function processRedemptionAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const { session, error } = await requirePortalManageAction('achievements');
  if (error || !session) return { ok: false, message: error ?? 'Not allowed.' };
  const id = str(fd, 'id');
  const action = str(fd, 'action');
  if (!id || !['fulfill', 'decline'].includes(action)) return { ok: false, message: 'Invalid redemption action.' };

  const admin = createAdminClient();
  const { data: redemption } = await admin.from('reward_redemptions').select('*').eq('id', id).maybeSingle();
  if (!redemption) return { ok: false, message: 'Redemption request not found.' };
  if (redemption.status !== 'pending') return { ok: false, message: 'This request has already been handled.' };

  if (action === 'decline') {
    const { error: declineError } = await admin
      .from('reward_redemptions')
      .update({ status: 'declined', handled_at: new Date().toISOString(), handled_by: session.user.id })
      .eq('id', id);
    if (declineError) return { ok: false, message: 'Could not decline the request.' };
    revalidateAchievements();
    return { ok: true, message: 'Redemption request declined.' };
  }

  const { data: reward } = await admin.from('rewards').select('*').eq('id', redemption.reward_id).maybeSingle();
  if (!reward) return { ok: false, message: 'Reward no longer exists.' };
  if (reward.stock <= 0) return { ok: false, message: 'Reward is out of stock. Restock it or decline the request.' };
  const { data: entries } = await admin.from('point_entries').select('points').eq('student_id', redemption.student_id);
  const balance = (entries ?? []).reduce((sum, entry) => sum + Number(entry.points || 0), 0);
  if (balance < redemption.cost) return { ok: false, message: `Student has only ${balance} points; ${redemption.cost} required. Decline the request instead.` };

  const { error: stockError } = await admin.from('rewards').update({ stock: reward.stock - 1 }).eq('id', reward.id);
  if (stockError) return { ok: false, message: 'Could not update reward stock.' };
  const { error: pointError } = await admin.from('point_entries').insert({
    student_id: redemption.student_id,
    points: -redemption.cost,
    reason: `Reward redeemed: ${reward.name}`,
    category: 'admin',
    awarded_by: session.user.id,
  });
  if (pointError) {
    await admin.from('rewards').update({ stock: reward.stock }).eq('id', reward.id);
    return { ok: false, message: 'Could not deduct points for the reward.' };
  }
  const { error: updateError } = await admin
    .from('reward_redemptions')
    .update({ status: 'fulfilled', handled_at: new Date().toISOString(), handled_by: session.user.id })
    .eq('id', id);
  if (updateError) return { ok: false, message: 'Points deducted but the request could not be marked fulfilled. Please check the record.' };
  revalidateAchievements();
  return { ok: true, message: `Reward fulfilled. ${redemption.cost} points deducted and stock updated.` };
}

// ---------------------------------------------------------------------------
// Competitions
// ---------------------------------------------------------------------------
export async function saveCompetitionAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const { session, error } = await requirePortalManageAction('competitions');
  if (error || !session) return { ok: false, message: error ?? 'Not allowed.' };
  const id = optionalStr(fd, 'id');
  const title = str(fd, 'title');
  const status = str(fd, 'status') || 'announced';
  if (title.length < 2 || title.length > 180) return { ok: false, message: 'Enter a competition title.' };
  if (!COMPETITION_STATUSES.includes(status)) return { ok: false, message: 'Select a valid status.' };
  const payload = {
    title,
    term: optionalStr(fd, 'term'),
    description: optionalStr(fd, 'description'),
    rules: optionalStr(fd, 'rules'),
    subjects: splitList(str(fd, 'subjects')),
    classes: splitList(str(fd, 'classes')),
    opens_at: optionalStr(fd, 'opens_at') || null,
    status,
    prize: optionalStr(fd, 'prize'),
    prep_materials: optionalStr(fd, 'prep_materials'),
  };
  const supabase = await getPortalClient();
  const result = id
    ? await supabase.from('competitions').update(payload).eq('id', id)
    : await supabase.from('competitions').insert({ ...payload, created_by: session.user.id });
  if (result.error) return { ok: false, message: friendly(result.error, 'Could not save the competition.') };
  revalidatePath('/portal/competitions');
  return { ok: true, message: id ? 'Competition updated.' : 'Competition created.' };
}

export async function deleteCompetitionAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const { error } = await requirePortalManageAction('competitions');
  if (error) return { ok: false, message: error };
  const id = str(fd, 'id');
  if (!id) return { ok: false, message: 'Missing competition.' };
  const supabase = await getPortalClient();
  const { error: dbError } = await supabase.from('competitions').delete().eq('id', id);
  if (dbError) return { ok: false, message: friendly(dbError, 'Could not delete the competition.') };
  revalidatePath('/portal/competitions');
  return { ok: true, message: 'Competition deleted.' };
}

export async function addCompetitionScoreAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const { session, error } = await requirePortalManageAction('competitions');
  if (error || !session) return { ok: false, message: error ?? 'Not allowed.' };
  const competition_id = str(fd, 'competition_id');
  const class_name = str(fd, 'class_name');
  const score = Number(str(fd, 'score'));
  if (!competition_id || !class_name) return { ok: false, message: 'Select a competition and class.' };
  if (!Number.isFinite(score) || score < 0 || score > 10000) return { ok: false, message: 'Enter a valid score.' };
  const supabase = await getPortalClient();
  const { error: dbError } = await supabase.from('competition_scores').insert({
    competition_id,
    class_name,
    score,
    recorded_by: session.user.id,
  });
  if (dbError) return { ok: false, message: friendly(dbError, 'Could not record the score.') };
  revalidatePath('/portal/competitions');
  return { ok: true, message: 'Score recorded.' };
}

export async function deleteCompetitionScoreAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const { error } = await requirePortalManageAction('competitions');
  if (error) return { ok: false, message: error };
  const id = str(fd, 'id');
  if (!id) return { ok: false, message: 'Missing score.' };
  const supabase = await getPortalClient();
  const { error: dbError } = await supabase.from('competition_scores').delete().eq('id', id);
  if (dbError) return { ok: false, message: friendly(dbError, 'Could not delete the score.') };
  revalidatePath('/portal/competitions');
  return { ok: true, message: 'Score deleted.' };
}

// ---------------------------------------------------------------------------
// Character Builders
// ---------------------------------------------------------------------------
export async function saveCharacterChallengeAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const { session, error } = await requirePortalManageAction('character');
  if (error || !session) return { ok: false, message: error ?? 'Not allowed.' };
  const id = optionalStr(fd, 'id');
  const title = str(fd, 'title');
  const points = int(fd, 'points', 10);
  if (title.length < 2 || title.length > 180) return { ok: false, message: 'Enter a challenge title.' };
  if (points < 0 || points > 1000) return { ok: false, message: 'Points must be between 0 and 1000.' };
  const payload = {
    title,
    description: optionalStr(fd, 'description'),
    week_label: optionalStr(fd, 'week_label'),
    due_date: optionalStr(fd, 'due_date') || null,
    points,
    reflection_prompt: optionalStr(fd, 'reflection_prompt'),
    published: checked(fd, 'published'),
  };
  const supabase = await getPortalClient();
  const result = id
    ? await supabase.from('character_challenges').update(payload).eq('id', id)
    : await supabase.from('character_challenges').insert({ ...payload, created_by: session.user.id });
  if (result.error) return { ok: false, message: friendly(result.error, 'Could not save the character challenge.') };
  revalidateAchievements();
  return { ok: true, message: id ? 'Challenge updated.' : 'Character challenge published.' };
}

export async function deleteCharacterChallengeAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const { error } = await requirePortalManageAction('character');
  if (error) return { ok: false, message: error };
  const id = str(fd, 'id');
  if (!id) return { ok: false, message: 'Missing challenge.' };
  const supabase = await getPortalClient();
  const { error: dbError } = await supabase.from('character_challenges').delete().eq('id', id);
  if (dbError) return { ok: false, message: friendly(dbError, 'Could not delete the challenge.') };
  revalidateAchievements();
  return { ok: true, message: 'Challenge deleted.' };
}

export async function submitCharacterEntryAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const { session, error } = await requirePortalFeatureAction('character');
  if (error || !session) return { ok: false, message: error ?? 'Not allowed.' };
  if (session.profile.role !== 'student') return { ok: false, message: 'Only students can submit character reflections.' };
  const challenge_id = str(fd, 'challenge_id');
  const student_id = str(fd, 'student_id');
  const response = str(fd, 'response');
  if (!challenge_id || !student_id) return { ok: false, message: 'Missing challenge or student.' };
  if (response.length < 10 || response.length > 4000) return { ok: false, message: 'Write a reflection between 10 and 4000 characters.' };

  const supabase = await getPortalClient();
  const { data: student } = await supabase.from('students').select('id').eq('id', student_id).maybeSingle();
  if (!student) return { ok: false, message: 'This student record is not linked to your account.' };
  const { data: challenge } = await supabase
    .from('character_challenges')
    .select('*')
    .eq('id', challenge_id)
    .maybeSingle();
  if (!challenge || !challenge.published) return { ok: false, message: 'This challenge is not available.' };

  // Service-role insert after validating role, linked student and published
  // challenge. There is no direct student insert policy on character_entries.
  const admin = createAdminClient();
  const { error: dbError } = await admin.from('character_entries').insert({
    challenge_id,
    student_id,
    response,
  });
  if (dbError) {
    if (dbError.code === '23505') return { ok: false, message: 'You have already submitted a reflection for this challenge.' };
    return { ok: false, message: friendly(dbError, 'Could not submit your reflection.') };
  }

  if (challenge.points > 0) {
    const { error: pointError } = await admin.from('point_entries').insert({
      student_id,
      points: challenge.points,
      reason: `Character Builders: ${challenge.title}`,
      category: 'challenge',
      awarded_by: session.user.id,
    });
    if (pointError) console.error('submitCharacterEntryAction points insert failed', pointError.message);
  }
  revalidateAchievements();
  return { ok: true, message: `Reflection submitted.${challenge.points > 0 ? ` +${challenge.points} points awarded.` : ''}` };
}

export async function nominateCharacterAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const { session, error } = await requirePortalManageAction('character');
  if (error || !session) return { ok: false, message: error ?? 'Not allowed.' };
  const student_id = str(fd, 'student_id');
  const note = str(fd, 'note');
  const points = int(fd, 'points', 5);
  if (!student_id) return { ok: false, message: 'Select a student.' };
  if (note.length < 5 || note.length > 1000) return { ok: false, message: 'Describe why this student is being nominated (at least 5 characters).' };
  if (points < 0 || points > 500) return { ok: false, message: 'Points must be between 0 and 500.' };

  const supabase = await getPortalClient();
  const { error: nomError } = await supabase.from('character_nominations').insert({
    student_id,
    teacher_id: session.user.id,
    note,
    points,
  });
  if (nomError) return { ok: false, message: friendly(nomError, 'Could not save the nomination.') };
  if (points > 0) {
    const { error: pointError } = await supabase.from('point_entries').insert({
      student_id,
      points,
      reason: `Character nomination: ${note.slice(0, 160)}`,
      category: 'conduct',
      awarded_by: session.user.id,
    });
    if (pointError) console.error('nominateCharacterAction points insert failed', pointError.message);
  }
  revalidateAchievements();
  return { ok: true, message: 'Nomination recorded.' };
}
