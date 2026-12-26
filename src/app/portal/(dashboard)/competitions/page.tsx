import { Award, CalendarDays, Clock, Medal, Plus, ScrollText, Trash2, Trophy } from 'lucide-react';
import { PortalPageHeader, Panel, Field, Badge, EmptyState, StatCard, Notice } from '@/components/portal/ui';
import { ActionForm } from '@/components/admin/ActionForm';
import { requirePortal } from '@/lib/portal/auth';
import { canManage, isFamilyRole } from '@/lib/portal/access';
import { getPortalClient } from '@/lib/portal/scoped-client';
import { getAcademicOptions } from '@/lib/portal/data';
import { COMPETITION_STATUS_LABELS, formatPortalDate } from '@/lib/portal/utils';
import {
  addCompetitionScoreAction,
  deleteCompetitionAction,
  deleteCompetitionScoreAction,
  saveCompetitionAction,
} from '@/actions/portal/achievements';
import type { Competition, CompetitionScore } from '@/lib/portal/types';

export const dynamic = 'force-dynamic';
const STATUSES = ['announced', 'in_progress', 'completed'] as const;
const STATUS_TONE: Record<string, 'blue' | 'green' | 'slate'> = { announced: 'blue', in_progress: 'green', completed: 'slate' };
const deleteButton = 'inline-flex items-center gap-2 rounded-xl border border-red-200 bg-white px-3.5 py-2 text-xs font-semibold text-red-600 transition hover:bg-red-50';

function CompetitionFields({
  item,
  classes,
  subjects,
  termOptions,
}: {
  item?: Competition;
  classes: { name: string }[];
  subjects: { name: string }[];
  termOptions: string[];
}) {
  const key = item?.id ?? 'new';
  return (
    <>
      <datalist id="comp-classes-list">{classes.map((c) => <option key={c.name} value={c.name} />)}</datalist>
      <datalist id="comp-subjects-list">{subjects.map((s) => <option key={s.name} value={s.name} />)}</datalist>
      <datalist id="comp-terms-list">{termOptions.map((t) => <option key={t} value={t} />)}</datalist>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Field label="Title *" htmlFor={`comp-title-${key}`} className="md:col-span-2">
          <input inputMode="text" id={`comp-title-${key}`} name="title" defaultValue={item?.title ?? ''} required maxLength={180} className="admin-input" placeholder="e.g. Inter-house Mathematics Challenge" />
        </Field>
        <Field label="Status *" htmlFor={`comp-status-${key}`}>
          <select id={`comp-status-${key}`} name="status" defaultValue={item?.status ?? 'announced'} className="admin-input">
            {STATUSES.map((status) => <option key={status} value={status}>{COMPETITION_STATUS_LABELS[status]}</option>)}
          </select>
        </Field>
        <Field label="Term" htmlFor={`comp-term-${key}`}>
          <input inputMode="text" id={`comp-term-${key}`} name="term" list="comp-terms-list" defaultValue={item?.term ?? ''} maxLength={40} className="admin-input" placeholder="e.g. First Term" />
        </Field>
        <Field label="Opens on" htmlFor={`comp-opens-${key}`}>
          <input id={`comp-opens-${key}`} name="opens_at" type="date" defaultValue={item?.opens_at ?? ''} className="admin-input" />
        </Field>
        <Field label="Prize / recognition" htmlFor={`comp-prize-${key}`}>
          <input inputMode="text" id={`comp-prize-${key}`} name="prize" defaultValue={item?.prize ?? ''} maxLength={200} className="admin-input" placeholder="e.g. Trophy, books, house points" />
        </Field>
        <Field label="Subjects (comma separated)" htmlFor={`comp-subjects-${key}`}>
          <input inputMode="text" id={`comp-subjects-${key}`} name="subjects" list="comp-subjects-list" defaultValue={(item?.subjects ?? []).join(', ')} maxLength={300} className="admin-input" placeholder="Mathematics, Science" />
        </Field>
        <Field label="Classes (comma separated)" htmlFor={`comp-classes-${key}`} hint="Leave blank for the whole school.">
          <input inputMode="text" id={`comp-classes-${key}`} name="classes" list="comp-classes-list" defaultValue={(item?.classes ?? []).join(', ')} maxLength={300} className="admin-input" placeholder="All classes" />
        </Field>
        <Field label="Description" htmlFor={`comp-desc-${key}`} className="md:col-span-2 lg:col-span-4">
          <textarea id={`comp-desc-${key}`} name="description" defaultValue={item?.description ?? ''} rows={3} maxLength={4000} className="admin-input" placeholder="What is the competition about, who can enter and what happens?" />
        </Field>
        <Field label="Rules" htmlFor={`comp-rules-${key}`} className="md:col-span-2">
          <textarea id={`comp-rules-${key}`} name="rules" defaultValue={item?.rules ?? ''} rows={3} maxLength={4000} className="admin-input" placeholder="Eligibility, format, timing and judging rules…" />
        </Field>
        <Field label="Preparation materials" htmlFor={`comp-prep-${key}`} className="md:col-span-2">
          <textarea id={`comp-prep-${key}`} name="prep_materials" defaultValue={item?.prep_materials ?? ''} rows={3} maxLength={4000} className="admin-input" placeholder="Topics to revise, past questions, recommended books or links…" />
        </Field>
      </div>
    </>
  );
}

function ScoresList({ scores, showDelete }: { scores: CompetitionScore[]; showDelete?: boolean }) {
  if (scores.length === 0) return <p className="text-xs text-slate-500">No scores have been recorded for this competition yet.</p>;
  const sorted = [...scores].sort((a, b) => Number(b.score) - Number(a.score));
  const top = Number(sorted[0].score);
  return (
    <div className="overflow-x-auto rounded-xl sm:rounded-2xl border border-slate-200">
      <table className="w-full min-w-[460px] text-left text-xs">
        <thead className="bg-slate-50 text-[10px] font-bold uppercase tracking-wider text-slate-500">
          <tr>
            <th className="px-4 py-3">Position</th>
            <th className="px-4 py-3">Class</th>
            <th className="px-4 py-3 text-right">Score</th>
            <th className="px-4 py-3">Recorded</th>
            {showDelete ? <th className="px-4 py-3 text-right">Action</th> : null}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {sorted.map((score, index) => (
            <tr key={score.id}>
              <td className="px-4 py-3">
                {Number(score.score) === top && sorted.length > 1 ? (
                  <span className="inline-flex items-center gap-1 font-semibold text-amber-600"><Trophy className="h-3.5 w-3.5" /> Leading</span>
                ) : (
                  <span className="text-slate-500">#{index + 1}</span>
                )}
              </td>
              <td className="px-4 py-3 font-semibold text-slate-800">{score.class_name}</td>
              <td className="px-4 py-3 text-right font-heading text-sm font-bold text-brand-blue">{Number(score.score).toLocaleString('en-NG', { maximumFractionDigits: 2 })}</td>
              <td className="px-4 py-3 text-slate-500">{formatPortalDate(score.recorded_at)}</td>
              {showDelete ? (
                <td className="px-4 py-3 text-right">
                  <ActionForm action={deleteCompetitionScoreAction} submitLabel="Delete" compact confirmText={`Delete the ${score.class_name} score of ${score.score}?`} submitClassName="rounded-lg border border-red-200 px-2.5 py-1 text-[11px] font-semibold text-red-600 hover:bg-red-50">
                    <input type="hidden" name="id" value={score.id} />
                  </ActionForm>
                </td>
              ) : null}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default async function CompetitionsPage() {
  const session = await requirePortal('competitions');
  const role = session.profile.role;
  const family = isFamilyRole(role);
  const canEdit = canManage(role, 'competitions');
  const supabase = await getPortalClient();
  const { classes, subjects, settings } = await getAcademicOptions(supabase);

  const [competitionsRes, scoresRes] = await Promise.all([
    supabase.from('competitions').select('*').order('created_at', { ascending: false }).limit(300),
    supabase.from('competition_scores').select('*').order('recorded_at', { ascending: false }).limit(3000),
  ]);
  const competitions = (competitionsRes.data ?? []) as Competition[];
  const scores = (scoresRes.data ?? []) as CompetitionScore[];

  const termOptions = Array.from(new Set([settings.current_session, 'First Term', 'Second Term', 'Third Term', ...competitions.map((c) => c.term ?? '').filter(Boolean)]));
  const classOptions = Array.from(new Set([...classes.map((c) => c.name), ...scores.map((s) => s.class_name), ...competitions.flatMap((c) => c.classes ?? [])])).sort();
  const live = competitions.filter((c) => c.status !== 'completed');
  const completed = competitions.filter((c) => c.status === 'completed');

  return (
    <div>
      <PortalPageHeader
        title="Competitions"
        description={
          canEdit
            ? 'Announce inter-class and inter-house competitions, share rules and preparation materials, then record class scores as results come in.'
            : 'Inter-class and inter-house competitions announced by the school. Follow the rules, prepare with the materials shared and cheer your class on!'
        }
      />

      <div className="mb-6 grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-4">
        <StatCard label="Competitions" value={competitions.length} hint={`${live.length} upcoming or in progress`} icon={<Medal className="h-4 w-4" />} />
        <StatCard label="Completed" value={completed.length} hint="Finished competitions" tone={completed.length > 0 ? 'green' : 'slate'} icon={<Trophy className="h-4 w-4" />} />
        <StatCard label="Scores recorded" value={scores.length} hint="Across all competitions" tone="gold" icon={<Award className="h-4 w-4" />} />
      </div>

      {canEdit ? (
        <details className="mb-6 rounded-xl sm:rounded-2xl border border-slate-200 bg-white shadow-sm" open={competitions.length === 0}>
          <summary className="flex cursor-pointer list-none items-center gap-2 px-5 py-4 font-heading text-sm font-bold text-slate-900">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-blue text-white"><Plus className="h-4 w-4" /></span> Create a competition
          </summary>
          <div className="border-t border-slate-100 p-3 sm:p-5">
            <ActionForm action={saveCompetitionAction} submitLabel="Save competition" resetOnSuccess>
              <CompetitionFields classes={classes} subjects={subjects} termOptions={termOptions} />
            </ActionForm>
          </div>
        </details>
      ) : null}

      {competitions.length === 0 ? (
        <Panel>
          <EmptyState
            icon={<Medal className="h-5 w-5" />}
            title="No competitions announced yet"
            description={canEdit ? 'Use the form above to announce the first competition. Families will see it straight away.' : 'When the school announces a competition it will appear here with the rules and how to prepare.'}
          />
        </Panel>
      ) : (
        <div className="space-y-6">
          {competitions.map((competition) => {
            const ownScores = scores.filter((s) => s.competition_id === competition.id);
            return (
              <article key={competition.id} className="rounded-xl sm:rounded-2xl border border-slate-200 bg-white p-3 sm:p-5 shadow-sm">
                <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-heading text-lg font-bold text-slate-900">{competition.title}</h2>
                      <Badge tone={STATUS_TONE[competition.status] ?? 'slate'}>{COMPETITION_STATUS_LABELS[competition.status] ?? competition.status}</Badge>
                    </div>
                    <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500">
                      {competition.term ? <span className="inline-flex items-center gap-1"><CalendarDays className="h-3 w-3" /> {competition.term}</span> : null}
                      {competition.opens_at ? <span className="inline-flex items-center gap-1"><Clock className="h-3 w-3" /> Opens {formatPortalDate(competition.opens_at)}</span> : null}
                      {competition.subjects && competition.subjects.length > 0 ? <span>Subjects: {competition.subjects.join(', ')}</span> : null}
                      {competition.classes && competition.classes.length > 0 ? <span>Classes: {competition.classes.join(', ')}</span> : <span>All classes</span>}
                    </p>
                  </div>
                  {canEdit ? (
                    <span className="shrink-0"><Badge tone={ownScores.length > 0 ? 'green' : 'slate'}>{ownScores.length} score{ownScores.length === 1 ? '' : 's'} recorded</Badge></span>
                  ) : null}
                </div>

                <div className="mt-4 grid gap-4 lg:grid-cols-2">
                  {competition.description ? (
                    <div className="rounded-xl sm:rounded-2xl bg-slate-50 p-3 sm:p-4">
                      <p className="mb-1.5 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-slate-500"><ScrollText className="h-3.5 w-3.5" /> About this competition</p>
                      <p className="whitespace-pre-wrap text-xs leading-6 text-slate-700">{competition.description}</p>
                    </div>
                  ) : null}
                  {competition.prize ? (
                    <div className="rounded-xl sm:rounded-2xl bg-brand-goldSoft/50 p-3 sm:p-4">
                      <p className="mb-1.5 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-slate-500"><Trophy className="h-3.5 w-3.5" /> Prize &amp; recognition</p>
                      <p className="whitespace-pre-wrap text-xs leading-6 text-slate-700">{competition.prize}</p>
                    </div>
                  ) : null}
                  {competition.rules ? (
                    <div className="rounded-xl sm:rounded-2xl border border-slate-200 p-3 sm:p-4">
                      <p className="mb-1.5 text-[11px] font-bold uppercase tracking-wide text-slate-500">Rules</p>
                      <p className="whitespace-pre-wrap text-xs leading-6 text-slate-700">{competition.rules}</p>
                    </div>
                  ) : null}
                  {competition.prep_materials ? (
                    <div className="rounded-xl sm:rounded-2xl border border-slate-200 p-3 sm:p-4">
                      <p className="mb-1.5 text-[11px] font-bold uppercase tracking-wide text-slate-500">How to prepare</p>
                      <p className="whitespace-pre-wrap text-xs leading-6 text-slate-700">{competition.prep_materials}</p>
                    </div>
                  ) : null}
                </div>

                <div className="mt-5">
                  <h3 className="mb-2 font-heading text-sm font-bold text-slate-900">Scores</h3>
                  <ScoresList scores={ownScores} showDelete={canEdit} />
                </div>

                {canEdit ? (
                  <>
                    <div className="mt-4 rounded-xl sm:rounded-2xl border border-slate-200 bg-slate-50/60 p-3 sm:p-4">
                      <h3 className="mb-1 font-heading text-sm font-bold text-slate-900">Record a class score</h3>
                      <p className="mb-3 text-[11px] leading-5 text-slate-500">Add a score each time a class completes a round or the final. Scores are shown highest first.</p>
                      {classOptions.length === 0 ? (
                        <Notice tone="amber">Add classes in Academic settings first so scores can be recorded against a class.</Notice>
                      ) : (
                        <ActionForm action={addCompetitionScoreAction} submitLabel="Add score" resetOnSuccess>
                          <input type="hidden" name="competition_id" value={competition.id} />
                          <div className="grid gap-3 sm:grid-cols-2">
                            <Field label="Class *" htmlFor={`score-class-${competition.id}`}>
                              <input inputMode="text" id={`score-class-${competition.id}`} name="class_name" list="comp-classes-list" required maxLength={80} className="admin-input" placeholder="e.g. JSS 2" />
                            </Field>
                            <Field label="Score *" htmlFor={`score-value-${competition.id}`}>
                              <input inputMode="decimal" id={`score-value-${competition.id}`} name="score" type="number" min={0} max={10000} step="0.01" required className="admin-input" placeholder="0" />
                            </Field>
                          </div>
                        </ActionForm>
                      )}
                    </div>

                    <details className="mt-4 border-t border-slate-100 pt-3">
                      <summary className="cursor-pointer text-xs font-semibold text-brand-blue">Edit or delete this competition</summary>
                      <div className="mt-4">
                        <ActionForm action={saveCompetitionAction} submitLabel="Save changes">
                          <input type="hidden" name="id" value={competition.id} />
                          <CompetitionFields item={competition} classes={classes} subjects={subjects} termOptions={termOptions} />
                        </ActionForm>
                        <div className="mt-4 border-t border-slate-100 pt-4">
                          <ActionForm action={deleteCompetitionAction} submitLabel="Delete competition" confirmText={`Delete "${competition.title}"? All recorded scores for it will also be removed.`} submitClassName={deleteButton}>
                            <input type="hidden" name="id" value={competition.id} />
                            <Trash2 className="h-3.5 w-3.5" />
                          </ActionForm>
                        </div>
                      </div>
                    </details>
                  </>
                ) : null}
              </article>
            );
          })}
        </div>
      )}

      {family ? (
        <p className="mt-5 text-[11px] leading-5 text-slate-400">
          Competition results are recorded by teachers as rounds finish. Scores shown are for class teams; individual awards are shared by the school.
        </p>
      ) : null}
    </div>
  );
}
