import Link from 'next/link';
import { ArrowLeft, CheckCircle2, Clock, FileQuestion, ListChecks, MonitorCheck, Plus, Trash2 } from 'lucide-react';
import { PortalPageHeader, Panel, Field, Badge, EmptyState, Notice } from '@/components/portal/ui';
import { ActionForm } from '@/components/admin/ActionForm';
import { QuestionsBuilder } from '@/components/portal/QuestionsBuilder';
import { AssessmentRunner } from '@/components/portal/AssessmentRunner';
import { requirePortal } from '@/lib/portal/auth';
import { canManage, isFamilyRole, type PortalFeature } from '@/lib/portal/access';
import { getPortalClient } from '@/lib/portal/scoped-client';
import { getAcademicOptions } from '@/lib/portal/data';
import { parseQuestions, sanitiseQuestionsForStudent } from '@/lib/portal/grading';
import { QUESTION_TYPE_LABELS, formatPortalDateTime, fullName, toDateTimeLocal } from '@/lib/portal/utils';
import { deleteAssessmentAction, deleteAttemptAction, saveAssessmentAction, submitAttemptAction } from '@/actions/portal/learning';
import type { Assessment, AssessmentAttempt, LearningQuestion, PortalStudent } from '@/lib/portal/types';

const deleteButton = 'inline-flex items-center gap-2 rounded-xl border border-red-200 bg-white px-3.5 py-2 text-xs font-semibold text-red-600 transition hover:bg-red-50';
const TERMS = ['First Term', 'Second Term', 'Third Term'];

function featureFor(kind: 'quiz' | 'cbt'): PortalFeature {
  return kind === 'quiz' ? 'quizzes' : 'cbt';
}

function labelFor(kind: 'quiz' | 'cbt') {
  return kind === 'quiz' ? 'Weekly quiz' : 'CBT test';
}

function windowState(item: Assessment) {
  const now = Date.now();
  if (item.opens_at && new Date(item.opens_at).getTime() > now) return 'upcoming' as const;
  if (item.closes_at && new Date(item.closes_at).getTime() < now) return 'closed' as const;
  return 'open' as const;
}

function formatDuration(seconds: number) {
  const s = Math.max(0, Math.trunc(seconds || 0));
  return `${Math.floor(s / 60)}m ${s % 60}s`;
}

function shuffle<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    const temp = copy[i];
    copy[i] = copy[j];
    copy[j] = temp;
  }
  return copy;
}

function prepareForStudent(item: Assessment, questions: LearningQuestion[]): LearningQuestion[] {
  const clean = sanitiseQuestionsForStudent(questions);
  const ordered = item.shuffle_questions ? shuffle(clean) : clean;
  return ordered.map((q) => (item.shuffle_options && q.options && q.options.length > 0 ? { ...q, options: shuffle(q.options) } : q));
}

function AssessmentFields({
  kind,
  item,
  classes,
  subjects,
  defaults,
}: {
  kind: 'quiz' | 'cbt';
  item?: Assessment;
  classes: { name: string }[];
  subjects: { name: string }[];
  defaults: { current_session: string; current_term: string };
}) {
  const key = item?.id ?? 'new';
  const questions = item ? parseQuestions(item.questions) : [];
  return (
    <>
      <input type="hidden" name="kind" value={kind} />
      <datalist id="classes-list">{classes.map((c) => <option key={c.name} value={c.name} />)}</datalist>
      <datalist id="subjects-list">{subjects.map((s) => <option key={s.name} value={s.name} />)}</datalist>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Field label="Title *" htmlFor={`as-title-${key}`} className="md:col-span-2">
          <input inputMode="text" id={`as-title-${key}`} name="title" defaultValue={item?.title ?? ''} required maxLength={180} className="admin-input" placeholder={kind === 'quiz' ? 'e.g. Week 4 Mathematics Quiz' : 'e.g. First Term CBT — English'} />
        </Field>
        <Field label="Class *" htmlFor={`as-class-${key}`}>
          <input inputMode="text" id={`as-class-${key}`} name="class_name" list="classes-list" defaultValue={item?.class_name ?? ''} required maxLength={80} className="admin-input" placeholder="e.g. JSS 1" />
        </Field>
        <Field label="Subject" htmlFor={`as-subject-${key}`}>
          <input inputMode="text" id={`as-subject-${key}`} name="subject" list="subjects-list" defaultValue={item?.subject ?? ''} maxLength={80} className="admin-input" placeholder="e.g. Mathematics" />
        </Field>
        <Field label="Instructions" htmlFor={`as-instructions-${key}`} className="md:col-span-2 lg:col-span-4">
          <textarea id={`as-instructions-${key}`} name="instructions" defaultValue={item?.instructions ?? ''} rows={2} maxLength={3000} className="admin-input" placeholder="Optional guidance shown to students before they begin…" />
        </Field>
        <Field label="Session" htmlFor={`as-session-${key}`}>
          <input inputMode="text" id={`as-session-${key}`} name="session" defaultValue={item?.session ?? defaults.current_session} maxLength={20} className="admin-input" placeholder="2026/2027" />
        </Field>
        <Field label="Term" htmlFor={`as-term-${key}`}>
          <select id={`as-term-${key}`} name="term" defaultValue={item?.term ?? defaults.current_term} className="admin-input">
            <option value="">Not set</option>
            {TERMS.map((term) => <option key={term} value={term}>{term}</option>)}
          </select>
        </Field>
        <Field label="Opens at" htmlFor={`as-opens-${key}`} hint="Leave blank to open immediately.">
          <input id={`as-opens-${key}`} name="opens_at" type="datetime-local" defaultValue={toDateTimeLocal(item?.opens_at)} className="admin-input" />
        </Field>
        <Field label="Closes at" htmlFor={`as-closes-${key}`} hint="Leave blank for no closing time.">
          <input id={`as-closes-${key}`} name="closes_at" type="datetime-local" defaultValue={toDateTimeLocal(item?.closes_at)} className="admin-input" />
        </Field>
        <Field label="Duration (minutes) *" htmlFor={`as-duration-${key}`}>
          <input inputMode="numeric" id={`as-duration-${key}`} name="duration_minutes" type="number" min={1} max={300} defaultValue={item?.duration_minutes ?? 30} required className="admin-input" />
        </Field>
        <Field label="Pass mark (%) *" htmlFor={`as-pass-${key}`}>
          <input inputMode="decimal" id={`as-pass-${key}`} name="pass_mark" type="number" min={0} max={100} defaultValue={item?.pass_mark ?? 50} required className="admin-input" />
        </Field>
        <Field label="Attempts allowed *" htmlFor={`as-attempts-${key}`}>
          <input inputMode="numeric" id={`as-attempts-${key}`} name="attempts_allowed" type="number" min={1} max={20} defaultValue={item?.attempts_allowed ?? 1} required className="admin-input" />
        </Field>
        <div className="flex flex-col justify-end gap-2 pb-1">
          <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
            <input type="checkbox" name="shuffle_questions" defaultChecked={item?.shuffle_questions ?? false} className="h-4 w-4 accent-brand-blue" /> Shuffle questions
          </label>
          <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
            <input type="checkbox" name="shuffle_options" defaultChecked={item?.shuffle_options ?? false} className="h-4 w-4 accent-brand-blue" /> Shuffle options
          </label>
        </div>
        <div className="flex flex-col justify-end gap-2 pb-1 lg:col-span-2">
          <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
            <input type="checkbox" name="show_score_immediately" defaultChecked={item?.show_score_immediately ?? true} className="h-4 w-4 accent-brand-blue" /> Show score immediately after submission
          </label>
          <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
            <input type="checkbox" name="published" defaultChecked={item?.published ?? false} className="h-4 w-4 accent-brand-blue" /> Published to students
          </label>
        </div>
      </div>
      <div className="mt-5">
        <p className="font-heading text-sm font-bold text-slate-900">Questions</p>
        <p className="mb-3 text-[11px] leading-5 text-slate-500">Add at least one question. Questions with a correct answer are auto-marked; essays and questions without an answer key score 0 until reviewed.</p>
        <QuestionsBuilder initial={questions} />
      </div>
    </>
  );
}

function ReadOnlyQuestions({ questions, showAnswers }: { questions: LearningQuestion[]; showAnswers: boolean }) {
  return (
    <ol className="space-y-2">
      {questions.map((q, index) => (
        <li key={q.id} className="rounded-xl border border-slate-200 bg-white px-4 py-3">
          <p className="text-xs font-semibold leading-6 text-slate-800">
            <span className="mr-1.5 inline-flex h-5 w-5 items-center justify-center rounded-md bg-brand-blueSoft text-[10px] font-bold text-brand-blue">{index + 1}</span>
            {q.prompt}
          </p>
          <p className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
            <Badge tone="slate">{QUESTION_TYPE_LABELS[q.type] ?? q.type}</Badge>
            <span>{q.marks} {q.marks === 1 ? 'mark' : 'marks'}</span>
            {showAnswers && q.options && q.options.length > 0 ? <span>Options: {q.options.join(' · ')}</span> : null}
          </p>
          {showAnswers ? (
            <p className="mt-1 text-[11px] text-emerald-700"><strong>Correct answer:</strong> {q.answer && String(q.answer).trim() ? q.answer : 'Not auto-marked'}</p>
          ) : null}
        </li>
      ))}
    </ol>
  );
}

export async function AssessmentListPage({ kind }: { kind: 'quiz' | 'cbt' }) {
  const feature = featureFor(kind);
  const label = labelFor(kind);
  const session = await requirePortal(feature);
  const role = session.profile.role;
  const family = isFamilyRole(role);
  const canEdit = canManage(role, feature);
  const supabase = await getPortalClient();
  const { classes, subjects, settings } = await getAcademicOptions(supabase);

  const [assessmentsRes, attemptsRes, studentsRes] = await Promise.all([
    supabase.from('assessments').select('*').eq('kind', kind).order('created_at', { ascending: false }).limit(300),
    supabase.from('assessment_attempts').select('*'),
    supabase.from('students').select('*').order('first_name', { ascending: true }),
  ]);
  const assessments = (assessmentsRes.data ?? []) as Assessment[];
  const attempts = (attemptsRes.data ?? []) as AssessmentAttempt[];
  const students = (studentsRes.data ?? []) as PortalStudent[];

  const title = kind === 'quiz' ? 'Weekly quizzes' : 'CBT tests';
  const description = canEdit
    ? kind === 'quiz'
      ? 'Short weekly quizzes with automatic marking, time limits and optional shuffling. Publish a quiz to make it available to its class.'
      : 'Computer-based tests with a timer, pass mark and controlled attempts. Students see the timer and submit before it runs out.'
    : kind === 'quiz'
      ? 'Weekly quizzes set by your teachers. Each quiz is timed and can be attempted the number of times shown.'
      : 'Computer-based tests set by your teachers. Each test is timed, and you must submit before the timer runs out.';

  return (
    <div>
      <PortalPageHeader title={title} description={description} />

      {family ? (
        students.length === 0 ? (
          <div className="mb-5"><Notice tone="amber">No student is linked to your account yet, so quizzes cannot be shown. Please contact the school office.</Notice></div>
        ) : (
          <div className="mb-5 flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span>Available for:</span>
            {students.map((s) => <Badge key={s.id} tone="blue">{fullName(s)} · {s.class_name}</Badge>)}
          </div>
        )
      ) : null}

      {canEdit ? (
        <details className="mb-6 rounded-xl sm:rounded-2xl border border-slate-200 bg-white shadow-sm" open={assessments.length === 0}>
          <summary className="flex cursor-pointer list-none items-center gap-2 px-5 py-4 font-heading text-sm font-bold text-slate-900">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-blue text-white"><Plus className="h-4 w-4" /></span> Create a {label.toLowerCase()}
          </summary>
          <div className="border-t border-slate-100 p-3 sm:p-5">
            {classes.length === 0 ? (
              <Notice tone="amber">Add classes in <Link href="/portal/academics" className="font-semibold underline">Academic settings</Link> before creating {label.toLowerCase()}s.</Notice>
            ) : (
              <ActionForm action={saveAssessmentAction} submitLabel={`Save ${label.toLowerCase()}`}>
                <AssessmentFields kind={kind} classes={classes} subjects={subjects} defaults={settings} />
              </ActionForm>
            )}
          </div>
        </details>
      ) : null}

      {assessments.length === 0 ? (
        <Panel>
          <EmptyState
            icon={kind === 'quiz' ? <ListChecks className="h-5 w-5" /> : <MonitorCheck className="h-5 w-5" />}
            title={`No ${kind === 'quiz' ? 'quizzes' : 'CBT tests'} yet`}
            description={canEdit ? `Use the form above to create the first ${label.toLowerCase()}.` : `Your teachers have not published any ${kind === 'quiz' ? 'quizzes' : 'CBT tests'} for your class yet.`}
          />
        </Panel>
      ) : (
        <div className="space-y-4">
          {assessments.map((item) => {
            const state = windowState(item);
            const questions = parseQuestions(item.questions);
            const itemAttempts = attempts.filter((a) => a.assessment_id === item.id);
            const myStudents = students.filter((s) => s.class_name === item.class_name);
            return (
              <article key={item.id} className="rounded-xl sm:rounded-2xl border border-slate-200 bg-white p-3 sm:p-5 shadow-sm">
                <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-heading text-base font-bold text-slate-900">{item.title}</h2>
                      <Badge tone="blue">{item.class_name}</Badge>
                      {item.subject ? <Badge tone="gold">{item.subject}</Badge> : null}
                      {!item.published ? <Badge tone="orange">Draft</Badge> : null}
                      <Badge tone={state === 'open' ? 'green' : state === 'upcoming' ? 'blue' : 'red'}>
                        {state === 'open' ? 'Open now' : state === 'upcoming' ? 'Opens later' : 'Closed'}
                      </Badge>
                    </div>
                    <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500">
                      <span>{questions.length} question{questions.length === 1 ? '' : 's'}</span>
                      <span className="inline-flex items-center gap-1"><Clock className="h-3 w-3" /> {item.duration_minutes} minutes</span>
                      <span>Pass mark {item.pass_mark}%</span>
                      <span>{item.attempts_allowed} attempt{item.attempts_allowed === 1 ? '' : 's'} allowed</span>
                      {item.session ? <span>{item.session}{item.term ? ` · ${item.term}` : ''}</span> : null}
                    </p>
                    {item.opens_at || item.closes_at ? (
                      <p className="mt-1 text-[11px] text-slate-500">
                        {item.opens_at ? `Opens ${formatPortalDateTime(item.opens_at)}` : 'No opening time'}
                        {' · '}
                        {item.closes_at ? `Closes ${formatPortalDateTime(item.closes_at)}` : 'No closing time'}
                      </p>
                    ) : null}
                    {item.instructions ? <p className="mt-2 line-clamp-2 text-xs leading-6 text-slate-600">{item.instructions}</p> : null}

                    {family && myStudents.length > 0 ? (
                      <div className="mt-3 flex flex-wrap gap-2">
                        {myStudents.map((student) => {
                          const used = itemAttempts.filter((a) => a.student_id === student.id).length;
                          const best = itemAttempts.filter((a) => a.student_id === student.id).reduce((max, a) => (a.total > 0 ? Math.max(max, Math.round((a.score / a.total) * 100)) : max), 0);
                          return (
                            <span key={student.id} className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ${used > 0 ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>
                              {used > 0 ? <CheckCircle2 className="h-3 w-3" /> : <Clock className="h-3 w-3" />}
                              {fullName(student)}: {used}/{item.attempts_allowed} attempts{used > 0 ? ` · best ${best}%` : ''}
                            </span>
                          );
                        })}
                      </div>
                    ) : null}

                    {canEdit ? (
                      <p className="mt-3 text-[11px] text-slate-500">{itemAttempts.length} attempt{itemAttempts.length === 1 ? '' : 's'} recorded across all students.</p>
                    ) : null}
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    <Link href={`/portal/${kind === 'quiz' ? 'quizzes' : 'cbt'}/${item.id}`} className="inline-flex items-center gap-2 rounded-xl bg-brand-blue px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-brand-blueDark">
                      {canEdit ? 'Open & view attempts' : role === 'student' ? (state === 'open' ? 'Open test' : 'View test') : 'View details'}
                    </Link>
                  </div>
                </div>

                {canEdit ? (
                  <details className="mt-4 border-t border-slate-100 pt-3">
                    <summary className="cursor-pointer text-xs font-semibold text-brand-blue">Edit or delete this {label.toLowerCase()}</summary>
                    <div className="mt-4">
                      <ActionForm action={saveAssessmentAction} submitLabel="Save changes">
                        <input type="hidden" name="id" value={item.id} />
                        <AssessmentFields kind={kind} item={item} classes={classes} subjects={subjects} defaults={settings} />
                      </ActionForm>
                      <div className="mt-4 border-t border-slate-100 pt-4">
                        <ActionForm action={deleteAssessmentAction} submitLabel={`Delete ${label.toLowerCase()}`} confirmText={`Delete "${item.title}"? All student attempts for it will also be removed.`} submitClassName={deleteButton}>
                          <input type="hidden" name="id" value={item.id} />
                          <Trash2 className="h-3.5 w-3.5" />
                        </ActionForm>
                      </div>
                    </div>
                  </details>
                ) : null}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

export async function AssessmentDetailPage({ kind, id }: { kind: 'quiz' | 'cbt'; id: string }) {
  const feature = featureFor(kind);
  const label = labelFor(kind);
  const listHref = kind === 'quiz' ? '/portal/quizzes' : '/portal/cbt';
  const session = await requirePortal(feature);
  const role = session.profile.role;
  const family = isFamilyRole(role);
  const canEdit = canManage(role, feature);
  const supabase = await getPortalClient();

  const { data: assessmentData } = await supabase.from('assessments').select('*').eq('id', id).maybeSingle();
  const assessment = assessmentData as Assessment | null;

  if (!assessment || assessment.kind !== kind) {
    return (
      <div>
        <Link href={listHref} className="mb-4 inline-flex items-center gap-1.5 text-xs font-semibold text-brand-blue hover:underline"><ArrowLeft className="h-3.5 w-3.5" /> Back to {label.toLowerCase()}s</Link>
        <Panel><EmptyState icon={kind === 'quiz' ? <ListChecks className="h-5 w-5" /> : <MonitorCheck className="h-5 w-5" />} title={`${label} not found`} description="This assessment may have been removed, or it is not available for your class." /></Panel>
      </div>
    );
  }

  const [attemptsRes, studentsRes] = await Promise.all([
    supabase.from('assessment_attempts').select('*').eq('assessment_id', assessment.id).order('submitted_at', { ascending: false }),
    supabase.from('students').select('*').order('first_name', { ascending: true }),
  ]);
  const attempts = (attemptsRes.data ?? []) as AssessmentAttempt[];
  const students = (studentsRes.data ?? []) as PortalStudent[];
  const studentMap = new Map(students.map((s) => [s.id, s]));
  const questions = parseQuestions(assessment.questions);
  const state = windowState(assessment);

  const backLink = (
    <div className="mb-4">
      <Link href={listHref} className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-blue hover:underline"><ArrowLeft className="h-3.5 w-3.5" /> Back to {kind === 'quiz' ? 'weekly quizzes' : 'CBT tests'}</Link>
    </div>
  );

  // ------------------------------------------------------------------
  // Teacher / admin view
  // ------------------------------------------------------------------
  if (canEdit) {
    return (
      <div>
        {backLink}
        <PortalPageHeader
          title={assessment.title}
          description={`${assessment.class_name}${assessment.subject ? ` · ${assessment.subject}` : ''} · ${assessment.duration_minutes} minutes · pass mark ${assessment.pass_mark}%`}
          actions={<Badge tone={assessment.published ? 'green' : 'orange'}>{assessment.published ? 'Published' : 'Draft'}</Badge>}
        />

        <div className="mb-6 grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
          <Panel title="Questions" description={`${questions.length} question${questions.length === 1 ? '' : 's'}`}>
            {questions.length === 0 ? (
              <p className="rounded-xl border border-dashed border-slate-300 px-4 py-5 text-center text-xs text-slate-500">No questions have been added. Edit the assessment from the list page to add questions.</p>
            ) : (
              <ReadOnlyQuestions questions={questions} showAnswers />
            )}
          </Panel>

          <div className="space-y-6">
            <Panel title="Assessment settings">
              <dl className="space-y-3 text-xs">
                <div className="flex justify-between gap-3"><dt className="text-slate-500">Class</dt><dd className="font-semibold text-slate-800">{assessment.class_name}</dd></div>
                <div className="flex justify-between gap-3"><dt className="text-slate-500">Subject</dt><dd className="font-semibold text-slate-800">{assessment.subject || '—'}</dd></div>
                <div className="flex justify-between gap-3"><dt className="text-slate-500">Session / term</dt><dd className="font-semibold text-slate-800">{assessment.session || '—'}{assessment.term ? ` · ${assessment.term}` : ''}</dd></div>
                <div className="flex justify-between gap-3"><dt className="text-slate-500">Availability</dt><dd><Badge tone={state === 'open' ? 'green' : state === 'upcoming' ? 'blue' : 'red'}>{state === 'open' ? 'Open' : state === 'upcoming' ? 'Upcoming' : 'Closed'}</Badge></dd></div>
                <div className="flex justify-between gap-3"><dt className="text-slate-500">Opens</dt><dd className="font-semibold text-slate-800">{assessment.opens_at ? formatPortalDateTime(assessment.opens_at) : 'Immediately'}</dd></div>
                <div className="flex justify-between gap-3"><dt className="text-slate-500">Closes</dt><dd className="font-semibold text-slate-800">{assessment.closes_at ? formatPortalDateTime(assessment.closes_at) : 'No closing time'}</dd></div>
                <div className="flex justify-between gap-3"><dt className="text-slate-500">Attempts allowed</dt><dd className="font-semibold text-slate-800">{assessment.attempts_allowed}</dd></div>
                <div className="flex justify-between gap-3"><dt className="text-slate-500">Shuffle questions</dt><dd className="font-semibold text-slate-800">{assessment.shuffle_questions ? 'Yes' : 'No'}</dd></div>
                <div className="flex justify-between gap-3"><dt className="text-slate-500">Shuffle options</dt><dd className="font-semibold text-slate-800">{assessment.shuffle_options ? 'Yes' : 'No'}</dd></div>
                <div className="flex justify-between gap-3"><dt className="text-slate-500">Show score immediately</dt><dd className="font-semibold text-slate-800">{assessment.show_score_immediately ? 'Yes' : 'No'}</dd></div>
              </dl>
              {assessment.instructions ? (
                <p className="mt-4 whitespace-pre-wrap rounded-xl bg-slate-50 px-4 py-3 text-xs leading-6 text-slate-600"><strong className="text-slate-800">Instructions:</strong> {assessment.instructions}</p>
              ) : null}
              <p className="mt-4 text-[11px] text-slate-500">To edit the settings or questions, use the edit option for this item on the <Link href={listHref} className="font-semibold text-brand-blue underline">list page</Link>.</p>
            </Panel>
          </div>
        </div>

        <Panel title="Attempts" description={`${attempts.length} attempt${attempts.length === 1 ? '' : 's'} recorded.`}>
          {attempts.length === 0 ? (
            <EmptyState icon={<FileQuestion className="h-5 w-5" />} title="No attempts yet" description="Student attempts will appear here as soon as they are submitted." />
          ) : (
            <div className="overflow-x-auto rounded-xl sm:rounded-2xl border border-slate-200">
              <table className="w-full min-w-[820px] text-left text-xs">
                <thead className="bg-slate-50 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Student</th>
                    <th className="px-4 py-3">Attempt</th>
                    <th className="px-4 py-3 text-right">Score</th>
                    <th className="px-4 py-3 text-right">Percent</th>
                    <th className="px-4 py-3">Result</th>
                    <th className="px-4 py-3">Time spent</th>
                    <th className="px-4 py-3">Submitted</th>
                    <th className="px-4 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {attempts.map((attempt) => {
                    const student = studentMap.get(attempt.student_id);
                    const percent = attempt.total > 0 ? Math.round((attempt.score / attempt.total) * 100) : 0;
                    const passed = percent >= assessment.pass_mark;
                    return (
                      <tr key={attempt.id}>
                        <td className="px-4 py-3 font-semibold text-slate-800">{student ? fullName(student) : 'Student'}{student ? <span className="ml-1 font-normal text-slate-400">· {student.class_name}</span> : null}</td>
                        <td className="px-4 py-3 text-slate-600">#{attempt.attempt_number}</td>
                        <td className="px-4 py-3 text-right font-semibold text-slate-900">{attempt.score} / {attempt.total}</td>
                        <td className="px-4 py-3 text-right text-slate-700">{percent}%</td>
                        <td className="px-4 py-3"><Badge tone={passed ? 'green' : 'red'}>{passed ? 'Pass' : 'Below pass mark'}</Badge></td>
                        <td className="px-4 py-3 text-slate-500">{formatDuration(attempt.time_spent_seconds)}</td>
                        <td className="px-4 py-3 text-slate-500">{formatPortalDateTime(attempt.submitted_at)}</td>
                        <td className="px-4 py-3 text-right">
                          <ActionForm action={deleteAttemptAction} submitLabel="Delete" compact confirmText={`Delete ${student ? fullName(student) : 'this student'}'s attempt #${attempt.attempt_number}? They may retake the assessment if attempts remain.`} submitClassName="rounded-lg border border-red-200 px-2.5 py-1 text-[11px] font-semibold text-red-600 hover:bg-red-50">
                            <input type="hidden" name="id" value={attempt.id} />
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
      </div>
    );
  }

  // ------------------------------------------------------------------
  // Family view
  // ------------------------------------------------------------------
  const eligibleStudents = students.filter((s) => s.class_name === assessment.class_name);

  return (
    <div>
      {backLink}
      <PortalPageHeader
        title={assessment.title}
        description={`${assessment.class_name}${assessment.subject ? ` · ${assessment.subject}` : ''} · ${assessment.duration_minutes} minutes · pass mark ${assessment.pass_mark}%`}
        actions={
          <Badge tone={!assessment.published ? 'orange' : state === 'open' ? 'green' : state === 'upcoming' ? 'blue' : 'red'}>
            {!assessment.published ? 'Not published' : state === 'open' ? 'Open now' : state === 'upcoming' ? 'Opens later' : 'Closed'}
          </Badge>
        }
      />

      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl sm:rounded-2xl border border-slate-200 bg-white p-3 sm:p-4 shadow-sm">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Questions</p>
          <p className="mt-1 font-heading text-lg font-bold text-slate-900">{questions.length}</p>
        </div>
        <div className="rounded-xl sm:rounded-2xl border border-slate-200 bg-white p-3 sm:p-4 shadow-sm">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Time limit</p>
          <p className="mt-1 font-heading text-lg font-bold text-slate-900">{assessment.duration_minutes} min</p>
        </div>
        <div className="rounded-xl sm:rounded-2xl border border-slate-200 bg-white p-3 sm:p-4 shadow-sm">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Attempts allowed</p>
          <p className="mt-1 font-heading text-lg font-bold text-slate-900">{assessment.attempts_allowed}</p>
        </div>
        <div className="rounded-xl sm:rounded-2xl border border-slate-200 bg-white p-3 sm:p-4 shadow-sm">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Opens / closes</p>
          <p className="mt-1 text-[11px] font-semibold leading-5 text-slate-800">
            {assessment.opens_at ? formatPortalDateTime(assessment.opens_at) : 'Immediately'}
            <br />
            {assessment.closes_at ? formatPortalDateTime(assessment.closes_at) : 'No closing time'}
          </p>
        </div>
      </div>

      {assessment.instructions ? (
        <Panel title="Instructions" className="mb-6">
          <p className="whitespace-pre-wrap text-sm leading-7 text-slate-700">{assessment.instructions}</p>
        </Panel>
      ) : null}

      {eligibleStudents.length === 0 ? (
        <Notice tone="amber">No student linked to your account is in {assessment.class_name}, so this {label.toLowerCase()} is not available from your account.</Notice>
      ) : null}

      {eligibleStudents.map((student) => {
        const ownAttempts = attempts
          .filter((a) => a.student_id === student.id)
          .sort((a, b) => b.attempt_number - a.attempt_number);
        const remaining = Math.max(0, assessment.attempts_allowed - ownAttempts.length);
        const canTake = role === 'student' && assessment.published && state === 'open' && remaining > 0;
        return (
          <div key={student.id} className="mb-6 space-y-4">
            <Panel
              title={`${fullName(student)} · ${student.class_name}`}
              description={`Admission no: ${student.admission_no}`}
              actions={
                <Badge tone={ownAttempts.length > 0 ? 'green' : 'slate'}>
                  {ownAttempts.length} of {assessment.attempts_allowed} attempt{assessment.attempts_allowed === 1 ? '' : 's'} used
                </Badge>
              }
            >
              {ownAttempts.length === 0 ? (
                <p className="text-xs text-slate-500">No attempts have been recorded for this student yet.</p>
              ) : (
                <div className="overflow-x-auto rounded-xl sm:rounded-2xl border border-slate-200">
                  <table className="w-full min-w-[520px] text-left text-xs">
                    <thead className="bg-slate-50 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                      <tr>
                        <th className="px-4 py-3">Attempt</th>
                        <th className="px-4 py-3 text-right">Score</th>
                        <th className="px-4 py-3 text-right">Percent</th>
                        <th className="px-4 py-3">Outcome</th>
                        <th className="px-4 py-3">Time spent</th>
                        <th className="px-4 py-3">Submitted</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {ownAttempts.map((attempt) => {
                        const percent = attempt.total > 0 ? Math.round((attempt.score / attempt.total) * 100) : 0;
                        const passed = percent >= assessment.pass_mark;
                        return (
                          <tr key={attempt.id}>
                            <td className="px-4 py-3 font-semibold text-slate-800">#{attempt.attempt_number}</td>
                            <td className="px-4 py-3 text-right font-semibold text-slate-900">{attempt.score} / {attempt.total}</td>
                            <td className="px-4 py-3 text-right text-slate-700">{percent}%</td>
                            <td className="px-4 py-3"><Badge tone={passed ? 'green' : 'red'}>{passed ? 'Pass' : 'Below pass mark'}</Badge></td>
                            <td className="px-4 py-3 text-slate-500">{formatDuration(attempt.time_spent_seconds)}</td>
                            <td className="px-4 py-3 text-slate-500">{formatPortalDateTime(attempt.submitted_at)}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}

              {role === 'parent' ? (
                <p className="mt-4 text-[11px] text-slate-500">Only students can take quizzes and CBT tests. Your child should sign in with their student account to start an assessment.</p>
              ) : null}

              {role === 'student' && !canTake ? (
                <div className="mt-4">
                  {!assessment.published ? (
                    <Notice tone="amber">This assessment is not published yet.</Notice>
                  ) : state === 'upcoming' ? (
                    <Notice tone="blue">This assessment opens {assessment.opens_at ? formatPortalDateTime(assessment.opens_at) : 'later'}. Come back then.</Notice>
                  ) : state === 'closed' ? (
                    <Notice tone="amber">This assessment has closed{assessment.closes_at ? ` on ${formatPortalDateTime(assessment.closes_at)}` : ''}. You can no longer submit an attempt.</Notice>
                  ) : remaining <= 0 ? (
                    <Notice tone="blue">You have used all {assessment.attempts_allowed} allowed attempt{assessment.attempts_allowed === 1 ? '' : 's'} for this assessment. Speak to your teacher if you need another attempt.</Notice>
                  ) : null}
                </div>
              ) : null}
            </Panel>

            {canTake ? (
              <Panel title="Start assessment" description={`The timer begins as soon as this section opens. You have ${assessment.duration_minutes} minutes; your answers submit automatically when the time is up.`}>
                <AssessmentRunner
                  action={submitAttemptAction}
                  assessmentId={assessment.id}
                  title={assessment.title}
                  instructions={assessment.instructions}
                  durationMinutes={assessment.duration_minutes}
                  questions={prepareForStudent(assessment, questions)}
                  studentId={student.id}
                  paged={assessment.kind === 'cbt'}
                />
              </Panel>
            ) : null}

            {role === 'parent' ? (
              <details className="rounded-xl sm:rounded-2xl border border-slate-200 bg-white shadow-sm">
                <summary className="cursor-pointer list-none px-5 py-4 font-heading text-sm font-bold text-slate-900">View the question paper</summary>
                <div className="border-t border-slate-100 p-3 sm:p-5">
                  <ReadOnlyQuestions questions={sanitiseQuestionsForStudent(questions)} showAnswers={false} />
                </div>
              </details>
            ) : null}
          </div>
        );
      })}

      {role === 'student' && eligibleStudents.length > 0 && state === 'closed' ? (
        <details className="mt-2 rounded-xl sm:rounded-2xl border border-slate-200 bg-white shadow-sm">
          <summary className="cursor-pointer list-none px-5 py-4 font-heading text-sm font-bold text-slate-900">View the question paper</summary>
          <div className="border-t border-slate-100 p-3 sm:p-5">
            <ReadOnlyQuestions questions={sanitiseQuestionsForStudent(questions)} showAnswers={false} />
          </div>
        </details>
      ) : null}
    </div>
  );
}
