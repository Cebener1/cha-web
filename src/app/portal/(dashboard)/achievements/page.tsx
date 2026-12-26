import { Award, BookOpen, CheckCircle2, Gift, Heart, Medal, Plus, Sparkles, Star, Trash2, Trophy, XCircle, Zap } from 'lucide-react';
import { PortalPageHeader, Panel, Field, Badge, EmptyState, StatCard, Notice } from '@/components/portal/ui';
import { ActionForm } from '@/components/admin/ActionForm';
import { requirePortal } from '@/lib/portal/auth';
import { canManage, isFamilyRole } from '@/lib/portal/access';
import { getPortalClient } from '@/lib/portal/scoped-client';
import { formatPortalDateTime, fullName } from '@/lib/portal/utils';
import {
  awardBadgeAction,
  awardPointsAction,
  deleteBadgeAction,
  deletePointEntryAction,
  deleteRewardAction,
  deleteStudentBadgeAction,
  processRedemptionAction,
  requestRedemptionAction,
  saveBadgeAction,
  saveRewardAction,
} from '@/actions/portal/achievements';
import type { Badge as BadgeRow, PointEntry, PortalStudent, Reward, RewardRedemption, StudentBadge } from '@/lib/portal/types';

export const dynamic = 'force-dynamic';

const POINT_CATEGORIES = ['assignment', 'quiz', 'reading', 'challenge', 'streak', 'conduct', 'competition', 'admin'] as const;
const POINT_CATEGORY_LABELS: Record<string, string> = {
  assignment: 'Assignment',
  quiz: 'Quiz / CBT',
  reading: 'Reading club',
  challenge: 'Character challenge',
  streak: 'Streak',
  conduct: 'Conduct',
  competition: 'Competition',
  admin: 'Manual adjustment',
};
const BADGE_ICONS = ['award', 'star', 'medal', 'trophy', 'heart', 'zap', 'book', 'sparkles'] as const;
const BADGE_ICON_LABELS: Record<string, string> = {
  award: 'Award rosette',
  star: 'Star',
  medal: 'Medal',
  trophy: 'Trophy',
  heart: 'Heart',
  zap: 'Bolt',
  book: 'Book',
  sparkles: 'Sparkles',
};
const BADGE_TONES = ['gold', 'blue', 'green', 'orange', 'purple'] as const;
const deleteButton = 'inline-flex items-center gap-2 rounded-xl border border-red-200 bg-white px-3.5 py-2 text-xs font-semibold text-red-600 transition hover:bg-red-50';

function badgeTone(tone: string): 'gold' | 'blue' | 'green' | 'orange' | 'purple' {
  return (BADGE_TONES as readonly string[]).includes(tone) ? (tone as 'gold' | 'blue' | 'green' | 'orange' | 'purple') : 'gold';
}

function BadgeIcon({ icon, className = 'h-4 w-4' }: { icon: string; className?: string }) {
  switch (icon) {
    case 'star':
      return <Star className={className} />;
    case 'medal':
      return <Medal className={className} />;
    case 'trophy':
      return <Trophy className={className} />;
    case 'heart':
      return <Heart className={className} />;
    case 'zap':
      return <Zap className={className} />;
    case 'book':
      return <BookOpen className={className} />;
    case 'sparkles':
      return <Sparkles className={className} />;
    default:
      return <Award className={className} />;
  }
}

function redemptionTone(status: string): 'green' | 'orange' | 'red' | 'slate' {
  return status === 'fulfilled' ? 'green' : status === 'pending' ? 'orange' : status === 'declined' ? 'red' : 'slate';
}
const REDEMPTION_LABELS: Record<string, string> = { pending: 'Pending', fulfilled: 'Fulfilled', declined: 'Declined' };

function BadgeFields({ item }: { item?: BadgeRow }) {
  const key = item?.id ?? 'new';
  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-5">
      <Field label="Badge name *" htmlFor={`bdg-name-${key}`}>
        <input inputMode="text" id={`bdg-name-${key}`} name="name" defaultValue={item?.name ?? ''} required maxLength={100} className="admin-input" placeholder="e.g. Maths Star" />
      </Field>
      <Field label="Description" htmlFor={`bdg-desc-${key}`} className="lg:col-span-2">
        <input inputMode="text" id={`bdg-desc-${key}`} name="description" defaultValue={item?.description ?? ''} maxLength={400} className="admin-input" placeholder="What is this badge awarded for?" />
      </Field>
      <Field label="Icon *" htmlFor={`bdg-icon-${key}`}>
        <select id={`bdg-icon-${key}`} name="icon" defaultValue={item?.icon ?? 'award'} className="admin-input">
          {BADGE_ICONS.map((icon) => <option key={icon} value={icon}>{BADGE_ICON_LABELS[icon]}</option>)}
        </select>
      </Field>
      <Field label="Colour *" htmlFor={`bdg-tone-${key}`}>
        <select id={`bdg-tone-${key}`} name="tone" defaultValue={item?.tone ?? 'gold'} className="admin-input">
          {BADGE_TONES.map((tone) => <option key={tone} value={tone}>{tone.charAt(0).toUpperCase() + tone.slice(1)}</option>)}
        </select>
      </Field>
      <div className="flex items-end pb-2 lg:col-span-5">
        <label className="flex items-center gap-2 text-sm font-medium text-slate-700">
          <input type="checkbox" name="active" defaultChecked={item?.active ?? true} className="h-4 w-4 accent-brand-blue" /> Active (available to award)
        </label>
      </div>
    </div>
  );
}

function RewardFields({ item }: { item?: Reward }) {
  const key = item?.id ?? 'new';
  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
      <Field label="Reward name *" htmlFor={`rwd-name-${key}`}>
        <input inputMode="text" id={`rwd-name-${key}`} name="name" defaultValue={item?.name ?? ''} required maxLength={120} className="admin-input" placeholder="e.g. Stationery pack" />
      </Field>
      <Field label="Description" htmlFor={`rwd-desc-${key}`}>
        <input inputMode="text" id={`rwd-desc-${key}`} name="description" defaultValue={item?.description ?? ''} maxLength={500} className="admin-input" placeholder="What the student receives" />
      </Field>
      <Field label="Cost in points *" htmlFor={`rwd-cost-${key}`}>
        <input inputMode="decimal" id={`rwd-cost-${key}`} name="cost" type="number" min={1} max={100000} defaultValue={item?.cost ?? 50} required className="admin-input" />
      </Field>
      <Field label="Stock *" htmlFor={`rwd-stock-${key}`} hint="Number available in the rewards shop.">
        <input inputMode="numeric" id={`rwd-stock-${key}`} name="stock" type="number" min={0} max={100000} defaultValue={item?.stock ?? 0} required className="admin-input" />
      </Field>
      <div className="flex items-end pb-2 lg:col-span-4">
        <label className="flex items-center gap-2 text-sm font-medium text-slate-700">
          <input type="checkbox" name="active" defaultChecked={item?.active ?? true} className="h-4 w-4 accent-brand-blue" /> Active (visible in the rewards shop)
        </label>
      </div>
    </div>
  );
}

export default async function AchievementsPage() {
  const session = await requirePortal('achievements');
  const role = session.profile.role;
  const family = isFamilyRole(role);
  const canEdit = canManage(role, 'achievements');
  const supabase = await getPortalClient();

  const [studentsRes, pointsRes, badgesRes, studentBadgesRes, rewardsRes, redemptionsRes] = await Promise.all([
    supabase.from('students').select('*').order('first_name', { ascending: true }).limit(800),
    supabase.from('point_entries').select('*').order('created_at', { ascending: false }).limit(4000),
    supabase.from('badges').select('*').order('created_at', { ascending: true }).limit(300),
    supabase.from('student_badges').select('*').order('awarded_at', { ascending: false }).limit(2000),
    supabase.from('rewards').select('*').order('cost', { ascending: true }).limit(300),
    supabase.from('reward_redemptions').select('*').order('requested_at', { ascending: false }).limit(2000),
  ]);
  const students = (studentsRes.data ?? []) as PortalStudent[];
  const points = (pointsRes.data ?? []) as PointEntry[];
  const badges = (badgesRes.data ?? []) as BadgeRow[];
  const studentBadges = (studentBadgesRes.data ?? []) as StudentBadge[];
  const rewards = (rewardsRes.data ?? []) as Reward[];
  const redemptions = (redemptionsRes.data ?? []) as RewardRedemption[];
  const studentMap = new Map(students.map((s) => [s.id, s]));
  const badgeMap = new Map(badges.map((b) => [b.id, b]));
  const rewardMap = new Map(rewards.map((r) => [r.id, r]));

  function balanceFor(studentId: string) {
    return points.filter((p) => p.student_id === studentId).reduce((sum, p) => sum + Number(p.points || 0), 0);
  }
  function reservedFor(studentId: string) {
    return redemptions.filter((r) => r.student_id === studentId && r.status === 'pending').reduce((sum, r) => sum + Number(r.cost || 0), 0);
  }

  // ------------------------------------------------------------------
  // Family view
  // ------------------------------------------------------------------
  if (family) {
    const activeRewards = rewards.filter((r) => r.active);
    const totalBalance = students.reduce((sum, s) => sum + balanceFor(s.id), 0);
    const ownBadges = studentBadges.filter((sb) => students.some((s) => s.id === sb.student_id));

    return (
      <div>
        <PortalPageHeader
          title="Achievements"
          description="Points earned across assignments, quizzes, reading, character challenges and competitions. Spend available points on rewards from the school shop; a teacher or administrator confirms each request."
        />

        {students.length === 0 ? (
          <div className="mb-5"><Notice tone="amber">No student is linked to your account yet. Please contact the school office so your child&apos;s record is linked before using points and rewards.</Notice></div>
        ) : null}

        <div className="mb-6 grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-4">
          <StatCard label="Total points" value={totalBalance} hint="Across linked children" tone="gold" icon={<Award className="h-4 w-4" />} />
          <StatCard label="Badges earned" value={ownBadges.length} hint="Awarded by teachers" tone="blue" icon={<Medal className="h-4 w-4" />} />
          <StatCard label="Pending reward requests" value={redemptions.filter((r) => r.status === 'pending').length} hint="Awaiting confirmation" tone="orange" icon={<Gift className="h-4 w-4" />} />
        </div>

        <div className="mb-6 space-y-4">
          {students.map((student) => {
            const own = points.filter((p) => p.student_id === student.id);
            const balance = balanceFor(student.id);
            const reserved = reservedFor(student.id);
            const available = Math.max(0, balance - reserved);
            const earnedBadges = studentBadges.filter((sb) => sb.student_id === student.id);
            return (
              <Panel
                key={student.id}
                title={`${fullName(student)} · ${student.class_name}`}
                description={`Admission no: ${student.admission_no}`}
                actions={<Badge tone="gold">{available} points available</Badge>}
              >
                <div className="mb-4 grid gap-3 sm:grid-cols-3">
                  <div className="rounded-xl bg-slate-50 px-4 py-3"><p className="text-[10px] font-bold uppercase tracking-wide text-slate-500">Balance</p><p className="mt-0.5 font-heading text-lg font-bold text-slate-900">{balance}</p></div>
                  <div className="rounded-xl bg-slate-50 px-4 py-3"><p className="text-[10px] font-bold uppercase tracking-wide text-slate-500">Reserved for pending rewards</p><p className="mt-0.5 font-heading text-lg font-bold text-slate-900">{reserved}</p></div>
                  <div className="rounded-xl bg-slate-50 px-4 py-3"><p className="text-[10px] font-bold uppercase tracking-wide text-slate-500">Spendable now</p><p className="mt-0.5 font-heading text-lg font-bold text-slate-900">{available}</p></div>
                </div>

                <div className="mb-5">
                  <p className="mb-2 font-heading text-xs font-bold uppercase tracking-wide text-slate-500">Badges</p>
                  {earnedBadges.length === 0 ? (
                    <p className="text-xs text-slate-500">No badges have been awarded yet. They will appear here with the teacher&apos;s note.</p>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {earnedBadges.map((sb) => {
                        const badge = badgeMap.get(sb.badge_id);
                        return (
                          <span key={sb.id} className="inline-flex items-center gap-2 rounded-xl sm:rounded-2xl border border-slate-200 bg-white px-3 py-2 shadow-sm">
                            <span className={`flex h-7 w-7 items-center justify-center rounded-lg ${badgeTone(badge?.tone ?? 'gold') === 'gold' ? 'bg-brand-goldSoft text-brand-blue' : badgeTone(badge?.tone ?? 'gold') === 'blue' ? 'bg-brand-blueSoft text-brand-blue' : badgeTone(badge?.tone ?? 'gold') === 'green' ? 'bg-emerald-50 text-emerald-700' : badgeTone(badge?.tone ?? 'gold') === 'orange' ? 'bg-brand-orangeSoft text-brand-orange' : 'bg-purple-50 text-purple-700'}`}>
                              <BadgeIcon icon={badge?.icon ?? 'award'} className="h-4 w-4" />
                            </span>
                            <span className="min-w-0">
                              <span className="block text-xs font-semibold text-slate-800">{badge?.name ?? 'Badge'}</span>
                              <span className="block text-[10px] text-slate-500">{sb.note ? `${sb.note} · ` : ''}{formatPortalDateTime(sb.awarded_at)}</span>
                            </span>
                          </span>
                        );
                      })}
                    </div>
                  )}
                </div>

                <div>
                  <p className="mb-2 font-heading text-xs font-bold uppercase tracking-wide text-slate-500">Points history</p>
                  {own.length === 0 ? (
                    <p className="text-xs text-slate-500">No points have been earned yet. Completing assignments, quizzes, reading and character challenges earns points.</p>
                  ) : (
                    <div className="overflow-x-auto rounded-xl sm:rounded-2xl border border-slate-200">
                      <table className="w-full min-w-[520px] text-left text-xs">
                        <thead className="bg-slate-50 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                          <tr><th className="px-4 py-3">Date</th><th className="px-4 py-3">Reason</th><th className="px-4 py-3">Category</th><th className="px-4 py-3 text-right">Points</th></tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {own.slice(0, 40).map((entry) => (
                            <tr key={entry.id}>
                              <td className="px-4 py-3 text-slate-500">{formatPortalDateTime(entry.created_at)}</td>
                              <td className="px-4 py-3 font-semibold text-slate-800">{entry.reason}</td>
                              <td className="px-4 py-3 text-slate-500">{POINT_CATEGORY_LABELS[entry.category] ?? entry.category}</td>
                              <td className={`px-4 py-3 text-right font-bold ${entry.points >= 0 ? 'text-emerald-700' : 'text-red-600'}`}>{entry.points > 0 ? `+${entry.points}` : entry.points}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </Panel>
            );
          })}
        </div>

        <Panel title="Rewards shop" description="Request a reward using your child's spendable points. The school confirms and hands over the reward in person." className="mb-6">
          {activeRewards.length === 0 ? (
            <p className="text-sm text-slate-500">The rewards shop is empty right now. Please check back later.</p>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {activeRewards.map((reward) => {
                const eligible = students.filter((s) => balanceFor(s.id) - reservedFor(s.id) >= reward.cost);
                const outOfStock = reward.stock <= 0;
                return (
                  <article key={reward.id} className="flex flex-col rounded-xl sm:rounded-2xl border border-slate-200 bg-white p-3 sm:p-4 shadow-sm">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-heading text-sm font-bold text-slate-900">{reward.name}</h3>
                      <Badge tone="gold"><Gift className="mr-1 h-3 w-3" /> {reward.cost} pts</Badge>
                    </div>
                    {reward.description ? <p className="mt-2 flex-1 text-xs leading-6 text-slate-600">{reward.description}</p> : <div className="flex-1" />}
                    <p className={`mt-3 text-[11px] font-semibold ${outOfStock ? 'text-red-600' : 'text-emerald-700'}`}>{outOfStock ? 'Out of stock' : `${reward.stock} available`}</p>
                    <div className="mt-3 border-t border-slate-100 pt-3">
                      {outOfStock ? (
                        <p className="text-[11px] text-slate-500">This reward is out of stock. Please check back later.</p>
                      ) : eligible.length === 0 ? (
                        <p className="text-[11px] text-slate-500">Not enough available points yet. Keep earning to unlock this reward.</p>
                      ) : (
                        <ActionForm action={requestRedemptionAction} submitLabel="Request reward" compact>
                          <input type="hidden" name="reward_id" value={reward.id} />
                          <Field label="Redeem for" htmlFor={`redeem-student-${reward.id}`}>
                            <select id={`redeem-student-${reward.id}`} name="student_id" defaultValue={eligible[0]?.id ?? ''} required className="admin-input">
                              {eligible.map((s) => <option key={s.id} value={s.id}>{fullName(s)} · {Math.max(0, balanceFor(s.id) - reservedFor(s.id))} pts available</option>)}
                            </select>
                          </Field>
                        </ActionForm>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </Panel>

        <Panel title="My reward requests" description="Track requests and see when they are fulfilled or declined.">
          {redemptions.length === 0 ? (
            <p className="text-sm text-slate-500">No reward requests have been made yet.</p>
          ) : (
            <div className="overflow-x-auto rounded-xl sm:rounded-2xl border border-slate-200">
              <table className="w-full min-w-[560px] text-left text-xs">
                <thead className="bg-slate-50 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  <tr><th className="px-4 py-3">Reward</th><th className="px-4 py-3">Student</th><th className="px-4 py-3 text-right">Cost</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Requested</th><th className="px-4 py-3">Handled</th></tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {redemptions.map((redemption) => (
                    <tr key={redemption.id}>
                      <td className="px-4 py-3 font-semibold text-slate-800">{rewardMap.get(redemption.reward_id)?.name ?? 'Reward removed'}</td>
                      <td className="px-4 py-3 text-slate-600">{studentMap.get(redemption.student_id) ? fullName(studentMap.get(redemption.student_id)!) : 'Student'}</td>
                      <td className="px-4 py-3 text-right text-slate-700">{redemption.cost}</td>
                      <td className="px-4 py-3"><Badge tone={redemptionTone(redemption.status)}>{REDEMPTION_LABELS[redemption.status] ?? redemption.status}</Badge></td>
                      <td className="px-4 py-3 text-slate-500">{formatPortalDateTime(redemption.requested_at)}</td>
                      <td className="px-4 py-3 text-slate-500">{redemption.handled_at ? formatPortalDateTime(redemption.handled_at) : '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Panel>
      </div>
    );
  }

  // ------------------------------------------------------------------
  // Staff view
  // ------------------------------------------------------------------
  if (!canEdit) {
    return (
      <Panel>
        <EmptyState icon={<Trophy className="h-5 w-5" />} title="Achievements" description="Points, badges and rewards are managed by teachers and school administrators." />
      </Panel>
    );
  }

  const leaderboard = students
    .map((student) => ({ student, balance: balanceFor(student.id) }))
    .sort((a, b) => b.balance - a.balance);
  const pendingRedemptions = redemptions.filter((r) => r.status === 'pending');
  const activeBadges = badges.filter((b) => b.active);

  return (
    <div>
      <PortalPageHeader
        title="Achievements"
        description="Reward effort with behaviour points, badges and a rewards shop. Points are earned automatically from learning activity and can be awarded or adjusted here; families request rewards and staff confirm them."
      />

      <div className="mb-6 grid grid-cols-2 gap-2 sm:gap-4 xl:grid-cols-4">
        <StatCard label="Points awarded" value={points.filter((p) => p.points > 0).reduce((sum, p) => sum + Number(p.points), 0)} hint={`${points.length} point entr${points.length === 1 ? 'y' : 'ies'} recorded`} tone="gold" icon={<Award className="h-4 w-4" />} />
        <StatCard label="Badges awarded" value={studentBadges.length} hint={`${badges.length} badge${badges.length === 1 ? '' : 's'} in the catalogue`} tone="blue" icon={<Medal className="h-4 w-4" />} />
        <StatCard label="Pending redemptions" value={pendingRedemptions.length} hint="Requests waiting for confirmation" tone={pendingRedemptions.length > 0 ? 'orange' : 'green'} icon={<Gift className="h-4 w-4" />} />
        <StatCard label="Rewards in shop" value={rewards.filter((r) => r.active).length} hint={`${rewards.reduce((sum, r) => sum + Number(r.stock || 0), 0)} items in stock`} tone="green" icon={<Trophy className="h-4 w-4" />} />
      </div>

      <Panel title="Points leaderboard" description="Total behaviour points per student. Award or deduct points manually when needed." className="mb-6">
        {leaderboard.length === 0 ? (
          <EmptyState icon={<Award className="h-5 w-5" />} title="No students yet" description="Add students before awarding points." />
        ) : (
          <div className="grid gap-5 lg:grid-cols-[1fr_360px]">
            <div className="overflow-x-auto rounded-xl sm:rounded-2xl border border-slate-200 self-start">
              <table className="w-full min-w-[520px] text-left text-xs">
                <thead className="bg-slate-50 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  <tr><th className="px-4 py-3">#</th><th className="px-4 py-3">Student</th><th className="px-4 py-3">Class</th><th className="px-4 py-3 text-right">Points</th><th className="px-4 py-3 text-right">Reserved</th><th className="px-4 py-3 text-right">Available</th></tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {leaderboard.map((row, index) => {
                    const reserved = reservedFor(row.student.id);
                    return (
                      <tr key={row.student.id}>
                        <td className="px-4 py-3 font-semibold text-slate-400">{index + 1}</td>
                        <td className="px-4 py-3 font-semibold text-slate-800">{fullName(row.student)}<span className="ml-1 text-[10px] font-normal text-slate-400">{row.student.admission_no}</span></td>
                        <td className="px-4 py-3 text-slate-600">{row.student.class_name}</td>
                        <td className="px-4 py-3 text-right font-bold text-slate-900">{row.balance}</td>
                        <td className="px-4 py-3 text-right text-slate-500">{reserved}</td>
                        <td className="px-4 py-3 text-right font-semibold text-emerald-700">{Math.max(0, row.balance - reserved)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="rounded-xl sm:rounded-2xl border border-slate-200 bg-slate-50/60 p-3 sm:p-4">
              <h3 className="font-heading text-sm font-bold text-slate-900">Award or deduct points</h3>
              <p className="mb-3 mt-1 text-[11px] leading-5 text-slate-500">Use a positive number to award points or a negative number to deduct them.</p>
              <ActionForm action={awardPointsAction} submitLabel="Save points">
                <div className="space-y-3">
                  <Field label="Student *" htmlFor="points-student">
                    <select id="points-student" name="student_id" required defaultValue="" className="admin-input">
                      <option value="">Select a student…</option>
                      {students.map((s) => <option key={s.id} value={s.id}>{fullName(s)} · {s.class_name}</option>)}
                    </select>
                  </Field>
                  <div className="grid grid-cols-2 gap-3">
                    <Field label="Points *" htmlFor="points-value">
                      <input inputMode="numeric" id="points-value" name="points" type="number" min={-10000} max={10000} defaultValue={10} required className="admin-input" />
                    </Field>
                    <Field label="Category *" htmlFor="points-category">
                      <select id="points-category" name="category" defaultValue="admin" className="admin-input">
                        {POINT_CATEGORIES.map((category) => <option key={category} value={category}>{POINT_CATEGORY_LABELS[category]}</option>)}
                      </select>
                    </Field>
                  </div>
                  <Field label="Reason *" htmlFor="points-reason">
                    <input inputMode="text" id="points-reason" name="reason" required minLength={2} maxLength={300} className="admin-input" placeholder="e.g. Helping a classmate" />
                  </Field>
                </div>
              </ActionForm>
            </div>
          </div>
        )}
      </Panel>

      <Panel title="Recent points entries" description="Newest first. Removing an entry recalculates the student's balance immediately." className="mb-6">
        {points.length === 0 ? (
          <p className="text-sm text-slate-500">No points have been recorded yet.</p>
        ) : (
          <div className="overflow-x-auto rounded-xl sm:rounded-2xl border border-slate-200">
            <table className="w-full min-w-[760px] text-left text-xs">
              <thead className="bg-slate-50 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                <tr><th className="px-4 py-3">Date</th><th className="px-4 py-3">Student</th><th className="px-4 py-3">Reason</th><th className="px-4 py-3">Category</th><th className="px-4 py-3 text-right">Points</th><th className="px-4 py-3 text-right">Action</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {points.slice(0, 150).map((entry) => {
                  const student = studentMap.get(entry.student_id);
                  return (
                    <tr key={entry.id}>
                      <td className="px-4 py-3 text-slate-500">{formatPortalDateTime(entry.created_at)}</td>
                      <td className="px-4 py-3 font-semibold text-slate-800">{student ? fullName(student) : 'Student'}</td>
                      <td className="max-w-[320px] truncate px-4 py-3 text-slate-600" title={entry.reason}>{entry.reason}</td>
                      <td className="px-4 py-3 text-slate-500">{POINT_CATEGORY_LABELS[entry.category] ?? entry.category}</td>
                      <td className={`px-4 py-3 text-right font-bold ${entry.points >= 0 ? 'text-emerald-700' : 'text-red-600'}`}>{entry.points > 0 ? `+${entry.points}` : entry.points}</td>
                      <td className="px-4 py-3 text-right">
                        <ActionForm action={deletePointEntryAction} submitLabel="Delete" compact confirmText={`Delete this ${entry.points > 0 ? '+' : ''}${entry.points} point entry for ${student ? fullName(student) : 'this student'}?`} submitClassName="rounded-lg border border-red-200 px-2.5 py-1 text-[11px] font-semibold text-red-600 hover:bg-red-50">
                          <input type="hidden" name="id" value={entry.id} />
                        </ActionForm>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      <div className="mb-6 grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
        <Panel title="Badges" description="Create badges and award them to students for character, effort and achievement.">
          <details className="mb-5 rounded-xl sm:rounded-2xl border border-slate-200" open={badges.length === 0}>
            <summary className="flex cursor-pointer list-none items-center gap-2 px-4 py-3 font-heading text-sm font-bold text-slate-900">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-brand-blue text-white"><Plus className="h-3.5 w-3.5" /></span> Create a badge
            </summary>
            <div className="border-t border-slate-100 p-3 sm:p-4">
              <ActionForm action={saveBadgeAction} submitLabel="Create badge" resetOnSuccess>
                <BadgeFields />
              </ActionForm>
            </div>
          </details>

          {badges.length === 0 ? (
            <p className="mb-5 text-sm text-slate-500">No badges have been created yet.</p>
          ) : (
            <div className="mb-5 space-y-2">
              {badges.map((badge) => (
                <details key={badge.id} className="rounded-xl sm:rounded-2xl border border-slate-200">
                  <summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-2 px-4 py-3">
                    <span className="flex items-center gap-2">
                      <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-brand-blueSoft text-brand-blue"><BadgeIcon icon={badge.icon} /></span>
                      <span>
                        <span className="block text-xs font-bold text-slate-800">{badge.name}</span>
                        <span className="block text-[10px] text-slate-500">{badge.description || 'No description'}</span>
                      </span>
                    </span>
                    <span className="flex items-center gap-2">
                      <Badge tone={badgeTone(badge.tone)}>{badge.tone}</Badge>
                      {!badge.active ? <Badge tone="slate">Inactive</Badge> : null}
                    </span>
                  </summary>
                  <div className="border-t border-slate-100 p-3 sm:p-4">
                    <ActionForm action={saveBadgeAction} submitLabel="Save changes">
                      <input type="hidden" name="id" value={badge.id} />
                      <BadgeFields item={badge} />
                    </ActionForm>
                    <div className="mt-4 border-t border-slate-100 pt-4">
                      <ActionForm action={deleteBadgeAction} submitLabel="Delete badge" confirmText={`Delete "${badge.name}"? Students who received it will lose the award.`} submitClassName={deleteButton}>
                        <input type="hidden" name="id" value={badge.id} />
                        <Trash2 className="h-3.5 w-3.5" />
                      </ActionForm>
                    </div>
                  </div>
                </details>
              ))}
            </div>
          )}

          <div className="rounded-xl sm:rounded-2xl border border-slate-200 bg-slate-50/60 p-3 sm:p-4">
            <h3 className="font-heading text-sm font-bold text-slate-900">Award a badge</h3>
            {students.length === 0 || activeBadges.length === 0 ? (
              <p className="mt-2 text-xs text-slate-500">{students.length === 0 ? 'Add students first.' : 'Create an active badge first.'}</p>
            ) : (
              <div className="mt-3">
                <ActionForm action={awardBadgeAction} submitLabel="Award badge">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Field label="Student *" htmlFor="award-badge-student">
                      <select id="award-badge-student" name="student_id" required defaultValue="" className="admin-input">
                        <option value="">Select a student…</option>
                        {students.map((s) => <option key={s.id} value={s.id}>{fullName(s)} · {s.class_name}</option>)}
                      </select>
                    </Field>
                    <Field label="Badge *" htmlFor="award-badge-id">
                      <select id="award-badge-id" name="badge_id" required defaultValue="" className="admin-input">
                        <option value="">Select a badge…</option>
                        {activeBadges.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
                      </select>
                    </Field>
                    <Field label="Note (optional)" htmlFor="award-badge-note" className="sm:col-span-2">
                      <input inputMode="text" id="award-badge-note" name="note" maxLength={300} className="admin-input" placeholder="Why is this badge being awarded?" />
                    </Field>
                  </div>
                </ActionForm>
              </div>
            )}
          </div>
        </Panel>

        <Panel title="Badge awards" description="Badges students have received, newest first.">
          {studentBadges.length === 0 ? (
            <p className="text-sm text-slate-500">No badges have been awarded yet.</p>
          ) : (
            <ul className="space-y-2">
              {studentBadges.slice(0, 80).map((award) => {
                const student = studentMap.get(award.student_id);
                const badge = badgeMap.get(award.badge_id);
                return (
                  <li key={award.id} className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 px-3.5 py-2.5">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-brand-blueSoft text-brand-blue"><BadgeIcon icon={badge?.icon ?? 'award'} /></span>
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-slate-800">{student ? fullName(student) : 'Student'} · {badge?.name ?? 'Badge removed'}</p>
                        <p className="truncate text-[10px] text-slate-500">{award.note ? `${award.note} · ` : ''}{formatPortalDateTime(award.awarded_at)}</p>
                      </div>
                    </div>
                    <ActionForm action={deleteStudentBadgeAction} submitLabel="Remove" compact confirmText={`Remove "${badge?.name ?? 'this badge'}" from ${student ? fullName(student) : 'this student'}?`} submitClassName="shrink-0 rounded-lg border border-red-200 px-2.5 py-1 text-[11px] font-semibold text-red-600 hover:bg-red-50">
                      <input type="hidden" name="id" value={award.id} />
                    </ActionForm>
                  </li>
                );
              })}
            </ul>
          )}
        </Panel>
      </div>

      <Panel title="Rewards & redemptions" description="Set up the rewards shop and confirm family requests. Fulfilling a request deducts the points and reduces stock; declining releases any reserved points.">
        <details className="mb-5 rounded-xl sm:rounded-2xl border border-slate-200" open={rewards.length === 0}>
          <summary className="flex cursor-pointer list-none items-center gap-2 px-4 py-3 font-heading text-sm font-bold text-slate-900">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-brand-blue text-white"><Plus className="h-3.5 w-3.5" /></span> Add a reward
          </summary>
          <div className="border-t border-slate-100 p-3 sm:p-4">
            <ActionForm action={saveRewardAction} submitLabel="Add reward" resetOnSuccess>
              <RewardFields />
            </ActionForm>
          </div>
        </details>

        <div className="mb-6">
          <h3 className="mb-2 font-heading text-sm font-bold text-slate-900">Pending requests</h3>
          {pendingRedemptions.length === 0 ? (
            <p className="rounded-xl bg-slate-50 px-4 py-4 text-xs text-slate-500">No reward requests are waiting for confirmation.</p>
          ) : (
            <div className="space-y-2">
              {pendingRedemptions.map((redemption) => {
                const student = studentMap.get(redemption.student_id);
                const reward = rewardMap.get(redemption.reward_id);
                const balance = student ? balanceFor(student.id) : 0;
                return (
                  <article key={redemption.id} className="flex flex-col gap-3 rounded-xl sm:rounded-2xl border border-amber-200 bg-amber-50/50 p-3 sm:p-4 lg:flex-row lg:items-center lg:justify-between">
                    <div className="min-w-0">
                      <p className="font-heading text-sm font-bold text-slate-900">{reward?.name ?? 'Reward removed'} <span className="ml-1 rounded-full bg-white px-2 py-0.5 text-[11px] font-semibold text-brand-blue">{redemption.cost} pts</span></p>
                      <p className="mt-1 text-[11px] leading-5 text-slate-600">
                        {student ? `${fullName(student)} · ${student.class_name}` : 'Student'} · Balance {balance} pts · Requested {formatPortalDateTime(redemption.requested_at)}
                        {reward ? ` · Stock ${reward.stock}` : ' · Reward removed'}
                      </p>
                    </div>
                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                      <ActionForm action={processRedemptionAction} submitLabel="Fulfil reward" compact confirmText={`Fulfil "${reward?.name ?? 'reward'}" for ${student ? fullName(student) : 'this student'} and deduct ${redemption.cost} points?`} submitClassName="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-emerald-700">
                        <input type="hidden" name="id" value={redemption.id} />
                        <input type="hidden" name="action" value="fulfill" />
                        <CheckCircle2 className="h-3.5 w-3.5" />
                      </ActionForm>
                      <ActionForm action={processRedemptionAction} submitLabel="Decline" compact confirmText="Decline this reward request? The student's points will become available again." submitClassName="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3 py-1.5 text-[11px] font-semibold text-red-600 hover:bg-red-50">
                        <input type="hidden" name="id" value={redemption.id} />
                        <input type="hidden" name="action" value="decline" />
                        <XCircle className="h-3.5 w-3.5" />
                      </ActionForm>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>

        <div className="mb-6">
          <h3 className="mb-2 font-heading text-sm font-bold text-slate-900">Rewards shop</h3>
          {rewards.length === 0 ? (
            <p className="text-xs text-slate-500">No rewards have been added yet. Use the form above to add the first reward.</p>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {rewards.map((reward) => (
                <article key={reward.id} className="rounded-xl sm:rounded-2xl border border-slate-200 bg-white p-3 sm:p-4 shadow-sm">
                  <div className="flex items-start justify-between gap-2">
                    <h4 className="font-heading text-sm font-bold text-slate-900">{reward.name}</h4>
                    <Badge tone="gold">{reward.cost} pts</Badge>
                  </div>
                  {reward.description ? <p className="mt-1.5 text-xs leading-6 text-slate-600">{reward.description}</p> : null}
                  <p className="mt-2 text-[11px] font-semibold text-slate-500">Stock: {reward.stock} {reward.active ? '· Active' : '· Inactive'}</p>
                  <details className="mt-3 border-t border-slate-100 pt-3">
                    <summary className="cursor-pointer text-xs font-semibold text-brand-blue">Edit or delete this reward</summary>
                    <div className="mt-4">
                      <ActionForm action={saveRewardAction} submitLabel="Save changes">
                        <input type="hidden" name="id" value={reward.id} />
                        <RewardFields item={reward} />
                      </ActionForm>
                      <div className="mt-4 border-t border-slate-100 pt-4">
                        <ActionForm action={deleteRewardAction} submitLabel="Delete reward" confirmText={`Delete "${reward.name}"? Its redemption history will also be removed.`} submitClassName={deleteButton}>
                          <input type="hidden" name="id" value={reward.id} />
                          <Trash2 className="h-3.5 w-3.5" />
                        </ActionForm>
                      </div>
                    </div>
                  </details>
                </article>
              ))}
            </div>
          )}
        </div>

        <div>
          <h3 className="mb-2 font-heading text-sm font-bold text-slate-900">Redemption history</h3>
          {redemptions.length === 0 ? (
            <p className="text-xs text-slate-500">No reward requests have been made yet.</p>
          ) : (
            <div className="overflow-x-auto rounded-xl sm:rounded-2xl border border-slate-200">
              <table className="w-full min-w-[720px] text-left text-xs">
                <thead className="bg-slate-50 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  <tr><th className="px-4 py-3">Reward</th><th className="px-4 py-3">Student</th><th className="px-4 py-3 text-right">Cost</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Requested</th><th className="px-4 py-3">Handled</th></tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {redemptions.map((redemption) => {
                    const student = studentMap.get(redemption.student_id);
                    return (
                      <tr key={redemption.id}>
                        <td className="px-4 py-3 font-semibold text-slate-800">{rewardMap.get(redemption.reward_id)?.name ?? 'Reward removed'}</td>
                        <td className="px-4 py-3 text-slate-600">{student ? fullName(student) : 'Student'}</td>
                        <td className="px-4 py-3 text-right text-slate-700">{redemption.cost}</td>
                        <td className="px-4 py-3"><Badge tone={redemptionTone(redemption.status)}>{REDEMPTION_LABELS[redemption.status] ?? redemption.status}</Badge></td>
                        <td className="px-4 py-3 text-slate-500">{formatPortalDateTime(redemption.requested_at)}</td>
                        <td className="px-4 py-3 text-slate-500">{redemption.handled_at ? formatPortalDateTime(redemption.handled_at) : '—'}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </Panel>
    </div>
  );
}
