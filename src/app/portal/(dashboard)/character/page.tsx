import { Award, CalendarDays, CheckCircle2, Clock, HeartHandshake, Medal, PenLine, Plus, Sparkles, Trash2 } from 'lucide-react';
import { PortalPageHeader, Panel, Field, Badge, EmptyState, StatCard, Notice } from '@/components/portal/ui';
import { ActionForm } from '@/components/admin/ActionForm';
import { requirePortal } from '@/lib/portal/auth';
import { canManage, isFamilyRole } from '@/lib/portal/access';
import { getPortalClient } from '@/lib/portal/scoped-client';
import { formatPortalDate, formatPortalDateTime, fullName } from '@/lib/portal/utils';
import {
  deleteCharacterChallengeAction,
  nominateCharacterAction,
  saveCharacterChallengeAction,
  submitCharacterEntryAction,
} from '@/actions/portal/achievements';
import type { CharacterChallenge, CharacterEntry, CharacterNomination, PortalStudent } from '@/lib/portal/types';

export const dynamic = 'force-dynamic';
const deleteButton = 'inline-flex items-center gap-2 rounded-xl border border-red-200 bg-white px-3.5 py-2 text-xs font-semibold text-red-600 transition hover:bg-red-50';

function ChallengeFields({ item }: { item?: CharacterChallenge }) {
  const key = item?.id ?? 'new';
  return (
    <>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Field label="Challenge title *" htmlFor={`ch-title-${key}`} className="md:col-span-2">
          <input inputMode="text" id={`ch-title-${key}`} name="title" defaultValue={item?.title ?? ''} required maxLength={180} className="admin-input" placeholder="e.g. Practise patience this week" />
        </Field>
        <Field label="Week label" htmlFor={`ch-week-${key}`}>
          <input inputMode="text" id={`ch-week-${key}`} name="week_label" defaultValue={item?.week_label ?? ''} maxLength={40} className="admin-input" placeholder="e.g. Week 4" />
        </Field>
        <Field label="Due date" htmlFor={`ch-due-${key}`}>
          <input id={`ch-due-${key}`} name="due_date" type="date" defaultValue={item?.due_date ?? ''} className="admin-input" />
        </Field>
        <Field label="Points *" htmlFor={`ch-points-${key}`} hint="Awarded when the student submits a reflection.">
          <input inputMode="numeric" id={`ch-points-${key}`} name="points" type="number" min={0} max={1000} defaultValue={item?.points ?? 10} required className="admin-input" />
        </Field>
        <div className="flex items-end pb-2 lg:col-span-3">
          <label className="flex items-center gap-2 text-sm font-medium text-slate-700">
            <input type="checkbox" name="published" defaultChecked={item?.published ?? true} className="h-4 w-4 accent-brand-blue" /> Published to families
          </label>
        </div>
        <Field label="Description" htmlFor={`ch-desc-${key}`} className="md:col-span-2 lg:col-span-4">
          <textarea id={`ch-desc-${key}`} name="description" defaultValue={item?.description ?? ''} rows={3} maxLength={3000} className="admin-input" placeholder="Explain the character habit or value students are practising this week…" />
        </Field>
        <Field label="Reflection prompt" htmlFor={`ch-prompt-${key}`} className="md:col-span-2 lg:col-span-4">
          <textarea id={`ch-prompt-${key}`} name="reflection_prompt" defaultValue={item?.reflection_prompt ?? ''} rows={2} maxLength={1000} className="admin-input" placeholder="e.g. Describe one time this week you chose patience. What happened and how did you feel?" />
        </Field>
      </div>
    </>
  );
}

export default async function CharacterPage() {
  const session = await requirePortal('character');
  const role = session.profile.role;
  const family = isFamilyRole(role);
  const canEdit = canManage(role, 'character');
  const supabase = await getPortalClient();

  const [challengesRes, entriesRes, nominationsRes, studentsRes] = await Promise.all([
    supabase.from('character_challenges').select('*').order('created_at', { ascending: false }).limit(200),
    supabase.from('character_entries').select('*').order('submitted_at', { ascending: false }).limit(1500),
    supabase.from('character_nominations').select('*').order('created_at', { ascending: false }).limit(500),
    supabase.from('students').select('*').order('first_name', { ascending: true }).limit(800),
  ]);
  const challenges = (challengesRes.data ?? []) as CharacterChallenge[];
  const entries = (entriesRes.data ?? []) as CharacterEntry[];
  const nominations = (nominationsRes.data ?? []) as CharacterNomination[];
  const students = (studentsRes.data ?? []) as PortalStudent[];
  const studentMap = new Map(students.map((s) => [s.id, s]));

  // ------------------------------------------------------------------
  // Family view
  // ------------------------------------------------------------------
  if (family) {
    const published = challenges.filter((c) => c.published);
    const ownEntries = entries.filter((e) => students.some((s) => s.id === e.student_id));
    const ownNominations = nominations.filter((n) => students.some((s) => s.id === n.student_id));
    const today = new Date().toISOString().slice(0, 10);

    return (
      <div>
        <PortalPageHeader
          title="Character Builders"
          description="CHA's character development programme. Each week students are invited to practise a value at school and at home, then share a short reflection from their student account to earn points."
        />

        {students.length === 0 ? (
          <div className="mb-5"><Notice tone="amber">No student is linked to your account yet. Please contact the school office so your child&apos;s record is linked.</Notice></div>
        ) : null}

        <div className="mb-6 grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-4">
          <StatCard label="Open challenges" value={published.length} hint="Published by the school" icon={<HeartHandshake className="h-4 w-4" />} />
          <StatCard label="Reflections submitted" value={ownEntries.length} hint="Across linked children" tone="green" icon={<CheckCircle2 className="h-4 w-4" />} />
          <StatCard label="Teacher nominations" value={ownNominations.length} hint="Recognition for character shown in school" tone="gold" icon={<Medal className="h-4 w-4" />} />
        </div>

        {published.length === 0 ? (
          <Panel>
            <EmptyState icon={<HeartHandshake className="h-5 w-5" />} title="No character challenges yet" description="When the school publishes this week's character challenge it will appear here." />
          </Panel>
        ) : (
          <div className="space-y-5">
            {published.map((challenge) => {
              const challengeEntries = ownEntries.filter((e) => e.challenge_id === challenge.id);
              return (
                <article key={challenge.id} className="rounded-xl sm:rounded-2xl border border-slate-200 bg-white p-3 sm:p-5 shadow-sm">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-goldSoft text-brand-blue"><HeartHandshake className="h-5 w-5" /></span>
                    <h2 className="font-heading text-lg font-bold text-slate-900">{challenge.title}</h2>
                    {challenge.week_label ? <Badge tone="purple">{challenge.week_label}</Badge> : null}
                    <Badge tone="gold"><Sparkles className="mr-1 h-3 w-3" /> {challenge.points} points</Badge>
                    {challenge.due_date ? <Badge tone={challenge.due_date < today ? 'slate' : 'blue'}><Clock className="mr-1 h-3 w-3" /> Due {formatPortalDate(challenge.due_date)}</Badge> : null}
                  </div>

                  {challenge.description ? <p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-slate-700">{challenge.description}</p> : null}

                  {challenge.reflection_prompt ? (
                    <div className="mt-4 rounded-xl sm:rounded-2xl border border-brand-blue/15 bg-brand-blueSoft/40 px-4 py-3">
                      <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-brand-blue"><PenLine className="h-3.5 w-3.5" /> Reflection prompt</p>
                      <p className="mt-1 whitespace-pre-wrap text-sm leading-7 text-slate-700">{challenge.reflection_prompt}</p>
                    </div>
                  ) : null}

                  <div className="mt-5 space-y-3 border-t border-slate-100 pt-4">
                    {students.map((student) => {
                      const entry = challengeEntries.find((e) => e.student_id === student.id);
                      return (
                        <div key={student.id} className="rounded-xl sm:rounded-2xl border border-slate-200 bg-slate-50/50 p-3 sm:p-4">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <p className="text-xs font-semibold text-slate-800">{fullName(student)} · {student.class_name}</p>
                            {entry ? (
                              <Badge tone="green"><CheckCircle2 className="mr-1 h-3 w-3" /> Reflection submitted · {formatPortalDateTime(entry.submitted_at)}</Badge>
                            ) : (
                              <Badge tone="slate"><Clock className="mr-1 h-3 w-3" /> Not yet submitted</Badge>
                            )}
                          </div>

                          {entry ? (
                            <div className="mt-3 rounded-xl border border-slate-200 bg-white px-4 py-3">
                              <p className="text-[11px] font-bold uppercase tracking-wide text-slate-500">Reflection</p>
                              <p className="mt-1 whitespace-pre-wrap text-xs leading-6 text-slate-700">{entry.response}</p>
                            </div>
                          ) : null}

                          {!entry && role === 'student' ? (
                            <div className="mt-4">
                              <ActionForm action={submitCharacterEntryAction} submitLabel="Submit reflection">
                                <input type="hidden" name="challenge_id" value={challenge.id} />
                                <input type="hidden" name="student_id" value={student.id} />
                                <Field label="Your reflection *" htmlFor={`entry-${challenge.id}-${student.id}`} hint="Write at least 10 characters. Be honest and specific about what you did and learned.">
                                  <textarea id={`entry-${challenge.id}-${student.id}`} name="response" required minLength={10} maxLength={4000} rows={4} className="admin-input" placeholder={challenge.reflection_prompt || 'Share what you did and what you learned…'} />
                                </Field>
                              </ActionForm>
                            </div>
                          ) : null}

                          {!entry && role === 'parent' ? (
                            <p className="mt-2 text-[11px] leading-5 text-slate-500">Not yet submitted. Your child should sign in with their student account to write and submit a reflection, which will earn {challenge.points} points.</p>
                          ) : null}
                        </div>
                      );
                    })}
                  </div>
                </article>
              );
            })}
          </div>
        )}

        <Panel title="Teacher nominations" description="Notes from teachers recognising your child's character in school. Each nomination may carry points." className="mt-6">
          {ownNominations.length === 0 ? (
            <p className="text-sm text-slate-500">No nominations have been recorded yet. Nominations appear here when a teacher recognises your child for showing good character.</p>
          ) : (
            <div className="space-y-2">
              {ownNominations.map((nomination) => {
                const student = studentMap.get(nomination.student_id);
                return (
                  <div key={nomination.id} className="rounded-xl border border-slate-200 px-4 py-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-xs font-semibold text-slate-800">{student ? fullName(student) : 'Student'} · {formatPortalDateTime(nomination.created_at)}</p>
                      {nomination.points > 0 ? <Badge tone="gold">+{nomination.points} points</Badge> : null}
                    </div>
                    <p className="mt-1 whitespace-pre-wrap text-xs leading-6 text-slate-600">{nomination.note}</p>
                  </div>
                );
              })}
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
        <EmptyState icon={<HeartHandshake className="h-5 w-5" />} title="Character Builders" description="Character challenges and nominations are managed by teachers and school administrators." />
      </Panel>
    );
  }

  const reflectionCount = entries.length;
  const rate = students.length > 0 && challenges.filter((c) => c.published).length > 0
    ? Math.round((reflectionCount / (students.length * challenges.filter((c) => c.published).length)) * 100)
    : 0;

  return (
    <div>
      <PortalPageHeader
        title="Character Builders"
        description="Run CHA's character development programme: publish weekly challenges, review student reflections and nominate students who show outstanding character. Students earn challenge points automatically on submission."
      />

      <div className="mb-6 grid grid-cols-2 gap-2 sm:gap-4 xl:grid-cols-4">
        <StatCard label="Challenges" value={challenges.length} hint={`${challenges.filter((c) => c.published).length} published`} icon={<HeartHandshake className="h-4 w-4" />} />
        <StatCard label="Reflections received" value={reflectionCount} hint={`${entries.length} total submission${entries.length === 1 ? '' : 's'}`} tone="green" icon={<CheckCircle2 className="h-4 w-4" />} />
        <StatCard label="Engagement" value={`${rate}%`} hint="Reflections out of published challenge opportunities" tone="gold" icon={<Award className="h-4 w-4" />} />
        <StatCard label="Nominations" value={nominations.length} hint={`${nominations.reduce((sum, n) => sum + Number(n.points || 0), 0)} recognition points given`} tone="blue" icon={<Medal className="h-4 w-4" />} />
      </div>

      <details className="mb-6 rounded-xl sm:rounded-2xl border border-slate-200 bg-white shadow-sm" open={challenges.length === 0}>
        <summary className="flex cursor-pointer list-none items-center gap-2 px-5 py-4 font-heading text-sm font-bold text-slate-900">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-blue text-white"><Plus className="h-4 w-4" /></span> Publish a character challenge
        </summary>
        <div className="border-t border-slate-100 p-3 sm:p-5">
          <ActionForm action={saveCharacterChallengeAction} submitLabel="Save challenge" resetOnSuccess>
            <ChallengeFields />
          </ActionForm>
        </div>
      </details>

      <div className="grid gap-6 xl:grid-cols-[1.15fr_0.85fr]">
        <div className="space-y-5">
          <h2 className="font-heading text-lg font-bold text-slate-900">Challenges</h2>
          {challenges.length === 0 ? (
            <Panel><EmptyState icon={<HeartHandshake className="h-5 w-5" />} title="No character challenges yet" description="Publish the first challenge using the form above." /></Panel>
          ) : (
            challenges.map((challenge) => {
              const ownEntries = entries.filter((e) => e.challenge_id === challenge.id);
              return (
                <article key={challenge.id} className="rounded-xl sm:rounded-2xl border border-slate-200 bg-white p-3 sm:p-5 shadow-sm">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-heading text-base font-bold text-slate-900">{challenge.title}</h3>
                        {challenge.week_label ? <Badge tone="purple">{challenge.week_label}</Badge> : null}
                        <Badge tone="gold">{challenge.points} points</Badge>
                        {challenge.published ? <Badge tone="green">Published</Badge> : <Badge tone="orange">Draft</Badge>}
                      </div>
                      <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500">
                        <span className="inline-flex items-center gap-1"><CalendarDays className="h-3 w-3" /> {challenge.due_date ? `Due ${formatPortalDate(challenge.due_date)}` : 'No due date'}</span>
                        <span>{ownEntries.length} reflection{ownEntries.length === 1 ? '' : 's'} received</span>
                      </p>
                    </div>
                  </div>
                  {challenge.description ? <p className="mt-2 whitespace-pre-wrap text-xs leading-6 text-slate-600">{challenge.description}</p> : null}
                  {challenge.reflection_prompt ? (
                    <p className="mt-2 rounded-xl bg-brand-blueSoft/40 px-4 py-2.5 text-xs leading-6 text-slate-700"><strong className="text-brand-blue">Reflection prompt:</strong> {challenge.reflection_prompt}</p>
                  ) : null}

                  {ownEntries.length > 0 ? (
                    <details className="mt-4 border-t border-slate-100 pt-3">
                      <summary className="cursor-pointer text-xs font-semibold text-brand-blue">Read {ownEntries.length} reflection{ownEntries.length === 1 ? '' : 's'}</summary>
                      <div className="mt-3 space-y-2">
                        {ownEntries.map((entry) => {
                          const student = studentMap.get(entry.student_id);
                          return (
                            <div key={entry.id} className="rounded-xl border border-slate-200 px-4 py-3">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <p className="text-xs font-semibold text-slate-800">{student ? `${fullName(student)} · ${student.class_name}` : 'Student'}</p>
                                <span className="text-[10px] text-slate-400">{formatPortalDateTime(entry.submitted_at)}</span>
                              </div>
                              <p className="mt-1.5 whitespace-pre-wrap text-xs leading-6 text-slate-700">{entry.response}</p>
                            </div>
                          );
                        })}
                      </div>
                    </details>
                  ) : null}

                  <details className="mt-4 border-t border-slate-100 pt-3">
                    <summary className="cursor-pointer text-xs font-semibold text-brand-blue">Edit or delete this challenge</summary>
                    <div className="mt-4">
                      <ActionForm action={saveCharacterChallengeAction} submitLabel="Save changes">
                        <input type="hidden" name="id" value={challenge.id} />
                        <ChallengeFields item={challenge} />
                      </ActionForm>
                      <div className="mt-4 border-t border-slate-100 pt-4">
                        <ActionForm action={deleteCharacterChallengeAction} submitLabel="Delete challenge" confirmText={`Delete "${challenge.title}"? Student reflections for it will also be removed.`} submitClassName={deleteButton}>
                          <input type="hidden" name="id" value={challenge.id} />
                          <Trash2 className="h-3.5 w-3.5" />
                        </ActionForm>
                      </div>
                    </div>
                  </details>
                </article>
              );
            })
          )}
        </div>

        <div className="space-y-6">
          <Panel title="Nominate a student" description="Recognise a student for showing strong character. Nominations can carry points and are visible to the student's family.">
            {students.length === 0 ? (
              <Notice tone="amber">Add students before making nominations.</Notice>
            ) : (
              <ActionForm action={nominateCharacterAction} submitLabel="Save nomination" resetOnSuccess>
                <div className="space-y-3">
                  <Field label="Student *" htmlFor="nom-student">
                    <select id="nom-student" name="student_id" required defaultValue="" className="admin-input">
                      <option value="">Select a student…</option>
                      {students.map((s) => <option key={s.id} value={s.id}>{fullName(s)} · {s.class_name}</option>)}
                    </select>
                  </Field>
                  <Field label="Points" htmlFor="nom-points" hint="Between 0 and 500. Leave at 0 for recognition without points.">
                    <input inputMode="numeric" id="nom-points" name="points" type="number" min={0} max={500} defaultValue={5} className="admin-input" />
                  </Field>
                  <Field label="Note *" htmlFor="nom-note" hint="At least 5 characters. Describe what the student did.">
                    <textarea id="nom-note" name="note" required minLength={5} maxLength={1000} rows={3} className="admin-input" placeholder="e.g. Helped a new pupil settle in without being asked…" />
                  </Field>
                </div>
              </ActionForm>
            )}
          </Panel>

          <Panel title="Recent nominations" description="Latest recognitions recorded by staff.">
            {nominations.length === 0 ? (
              <p className="text-sm text-slate-500">No nominations have been recorded yet.</p>
            ) : (
              <ul className="space-y-2">
                {nominations.slice(0, 30).map((nomination) => {
                  const student = studentMap.get(nomination.student_id);
                  return (
                    <li key={nomination.id} className="rounded-xl border border-slate-200 px-3.5 py-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-xs font-semibold text-slate-800">{student ? fullName(student) : 'Student'}</p>
                        {nomination.points > 0 ? <Badge tone="gold">+{nomination.points} pts</Badge> : <Badge tone="slate">Recognition</Badge>}
                      </div>
                      <p className="mt-1 whitespace-pre-wrap text-xs leading-6 text-slate-600">{nomination.note}</p>
                      <p className="mt-1 text-[10px] text-slate-400">{formatPortalDateTime(nomination.created_at)}</p>
                    </li>
                  );
                })}
              </ul>
            )}
          </Panel>
        </div>
      </div>
    </div>
  );
}
