import Link from 'next/link';
import { BookMarked, CheckCircle2, Clock, ExternalLink, FileText, Headphones, PlayCircle, Plus, Send, Trash2 } from 'lucide-react';
import { PortalPageHeader, Panel, Field, Badge, EmptyState, Notice, StatCard } from '@/components/portal/ui';
import { ActionForm } from '@/components/admin/ActionForm';
import { QuestionsBuilder } from '@/components/portal/QuestionsBuilder';
import { requirePortal } from '@/lib/portal/auth';
import { canManage, isFamilyRole } from '@/lib/portal/access';
import { getPortalClient } from '@/lib/portal/scoped-client';
import { getAcademicOptions } from '@/lib/portal/data';
import { parseQuestions, sanitiseQuestionsForStudent } from '@/lib/portal/grading';
import { READING_CATEGORY_LABELS, formatPortalDateTime, fullName } from '@/lib/portal/utils';
import { deleteReadingResourceAction, saveReadingResourceAction, submitReadingAction } from '@/actions/portal/library';
import type { PortalStudent, ReadingResource, ReadingSubmission } from '@/lib/portal/types';

export const dynamic = 'force-dynamic';
const CATEGORIES = ['folktale', 'educational_story', 'moral_instruction', 'science_discovery', 'general_knowledge', 'literature', 'comprehension'] as const;
const FORMATS = ['text', 'pdf', 'audio', 'video'] as const;
const FORMAT_LABELS: Record<string, string> = { text: 'Reading text', pdf: 'PDF', audio: 'Audio', video: 'Video' };
const deleteButton = 'inline-flex items-center gap-2 rounded-xl border border-red-200 bg-white px-3.5 py-2 text-xs font-semibold text-red-600 transition hover:bg-red-50';

function FormatIcon({ format }: { format: string }) {
  if (format === 'audio') return <Headphones className="h-4 w-4" />;
  if (format === 'video') return <PlayCircle className="h-4 w-4" />;
  return <FileText className="h-4 w-4" />;
}

function ResourceFields({
  item,
  classes,
}: {
  item?: ReadingResource;
  classes: { name: string }[];
}) {
  const key = item?.id ?? 'new';
  const questions = item ? parseQuestions(item.questions) : [];
  return (
    <>
      <datalist id="classes-list">{classes.map((c) => <option key={c.name} value={c.name} />)}</datalist>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Field label="Title *" htmlFor={`rd-title-${key}`} className="md:col-span-2">
          <input inputMode="text" id={`rd-title-${key}`} name="title" defaultValue={item?.title ?? ''} required maxLength={200} className="admin-input" placeholder="e.g. The Tortoise and the Wisdom Pot" />
        </Field>
        <Field label="Author" htmlFor={`rd-author-${key}`}>
          <input inputMode="text" id={`rd-author-${key}`} name="author" defaultValue={item?.author ?? ''} maxLength={160} className="admin-input" placeholder="Author or storyteller" />
        </Field>
        <Field label="Category *" htmlFor={`rd-category-${key}`}>
          <select id={`rd-category-${key}`} name="category" defaultValue={item?.category ?? 'general_knowledge'} className="admin-input">
            {CATEGORIES.map((category) => <option key={category} value={category}>{READING_CATEGORY_LABELS[category]}</option>)}
          </select>
        </Field>
        <Field label="Format *" htmlFor={`rd-format-${key}`}>
          <select id={`rd-format-${key}`} name="format" defaultValue={item?.format ?? 'text'} className="admin-input">
            {FORMATS.map((format) => <option key={format} value={format}>{FORMAT_LABELS[format]}</option>)}
          </select>
        </Field>
        <Field label="Class (optional)" htmlFor={`rd-class-${key}`} hint="Leave blank for every class.">
          <input inputMode="text" id={`rd-class-${key}`} name="class_name" list="classes-list" defaultValue={item?.class_name ?? ''} maxLength={80} className="admin-input" placeholder="All classes" />
        </Field>
        <Field label="Points *" htmlFor={`rd-points-${key}`} hint="Awarded when the learner scores at least 50% on at least one auto-marked question.">
          <input inputMode="numeric" id={`rd-points-${key}`} name="points" type="number" min={0} max={1000} defaultValue={item?.points ?? 10} required className="admin-input" />
        </Field>
        <Field label="Link (optional)" htmlFor={`rd-link-${key}`} hint="For PDFs, audio, video or longer texts. Must start with https://, http:// or /.">
          <input inputMode="url" id={`rd-link-${key}`} name="link" type="url" defaultValue={item?.link ?? ''} maxLength={600} className="admin-input" placeholder="https://…" />
        </Field>
        <div className="flex flex-col justify-end gap-2 pb-1">
          <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
            <input type="checkbox" name="weekend" defaultChecked={item?.weekend ?? false} className="h-4 w-4 accent-brand-blue" /> Weekend reading
          </label>
          <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
            <input type="checkbox" name="published" defaultChecked={item?.published ?? true} className="h-4 w-4 accent-brand-blue" /> Published to families
          </label>
        </div>
        <Field label="Summary" htmlFor={`rd-summary-${key}`} className="md:col-span-2 lg:col-span-4">
          <textarea id={`rd-summary-${key}`} name="summary" defaultValue={item?.summary ?? ''} rows={2} maxLength={1500} className="admin-input" placeholder="A short teaser shown on the reading list…" />
        </Field>
        <Field label="Reading text" htmlFor={`rd-content-${key}`} className="md:col-span-2 lg:col-span-4" hint="Required for text resources without a link. Pasted text is displayed in full on the reading page.">
          <textarea id={`rd-content-${key}`} name="content" defaultValue={item?.content ?? ''} rows={6} maxLength={40000} className="admin-input" placeholder="Paste or type the reading passage here…" />
        </Field>
      </div>
      <div className="mt-5">
        <p className="font-heading text-sm font-bold text-slate-900">Comprehension questions</p>
        <p className="mb-3 text-[11px] leading-5 text-slate-500">
          Optional. Objective questions with a correct answer are auto-marked when a student submits. Students see the questions but never the answer key.
        </p>
        <QuestionsBuilder initial={questions} />
      </div>
    </>
  );
}

function ReadingQuestionsForm({
  resource,
  student,
  questions,
}: {
  resource: ReadingResource;
  student: PortalStudent;
  questions: ReadingResource['questions'];
}) {
  const clean = sanitiseQuestionsForStudent(parseQuestions(questions));
  return (
    <div className="mt-4 border-t border-slate-100 pt-4">
      <h3 className="mb-1 font-heading text-sm font-bold text-slate-900">Submit your reading response</h3>
      <p className="mb-3 text-[11px] text-slate-500">
        Signed in as {fullName(student)} · {student.class_name}. Each reading response can be submitted once.
      </p>
      <ActionForm action={submitReadingAction} submitLabel="Submit response">
        <input type="hidden" name="resource_id" value={resource.id} />
        <input type="hidden" name="student_id" value={student.id} />
        {clean.length > 0 ? (
          <div className="space-y-4">
            {clean.map((q, index) => (
              <fieldset key={q.id} className="rounded-xl border border-slate-200 p-3 sm:p-4">
                <legend className="text-xs font-semibold leading-6 text-slate-800">
                  <span className="mr-1.5 inline-flex h-5 w-5 items-center justify-center rounded-md bg-brand-blueSoft text-[10px] font-bold text-brand-blue">{index + 1}</span>
                  {q.prompt} <span className="ml-1 text-[10px] font-semibold text-slate-400">({q.marks} {q.marks === 1 ? 'mark' : 'marks'})</span>
                </legend>
                <div className="mt-3">
                  {q.type === 'multiple_choice' || q.type === 'true_false' ? (
                    <div className="space-y-2">
                      {(q.options ?? []).map((option, oIndex) => (
                        <label key={`${q.id}-${oIndex}`} className="flex cursor-pointer items-center gap-3 rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-700 transition hover:border-brand-blue hover:bg-brand-blueSoft/40">
                          <input type="radio" name={`q_${q.id}`} value={option} className="h-4 w-4 accent-brand-blue" />
                          <span><span className="mr-2 font-semibold text-slate-400">{String.fromCharCode(65 + oIndex)}.</span>{option}</span>
                        </label>
                      ))}
                    </div>
                  ) : q.type === 'essay' ? (
                    <textarea name={`q_${q.id}`} rows={4} maxLength={4000} className="admin-input" placeholder="Write your answer here…" />
                  ) : (
                    <input inputMode="text" name={`q_${q.id}`} className="admin-input" placeholder={q.type === 'calculation' ? 'Type your answer (numbers only)' : 'Type your answer'} autoComplete="off" />
                  )}
                </div>
              </fieldset>
            ))}
          </div>
        ) : (
          <p className="rounded-xl bg-slate-50 px-4 py-3 text-xs leading-6 text-slate-600">
            This reading has no questions. Submit below to record that you have read it.
          </p>
        )}
        <p className="mt-3 flex items-center gap-1.5 text-[11px] text-slate-500">
          <Send className="h-3.5 w-3.5" /> Your answers go to your teachers and can be reviewed with you in class.
        </p>
      </ActionForm>
    </div>
  );
}

export default async function ReadingPage({ searchParams }: { searchParams: Promise<{ category?: string; class?: string }> }) {
  const session = await requirePortal('reading');
  const role = session.profile.role;
  const family = isFamilyRole(role);
  const canEdit = canManage(role, 'reading');
  const params = await searchParams;
  const supabase = await getPortalClient();
  const { classes } = await getAcademicOptions(supabase);

  const [resourcesRes, submissionsRes, studentsRes] = await Promise.all([
    supabase.from('reading_resources').select('*').order('created_at', { ascending: false }).limit(300),
    supabase.from('reading_submissions').select('*').order('submitted_at', { ascending: false }).limit(1000),
    supabase.from('students').select('*').order('first_name', { ascending: true }),
  ]);
  const resources = (resourcesRes.data ?? []) as ReadingResource[];
  const submissions = (submissionsRes.data ?? []) as ReadingSubmission[];
  const students = (studentsRes.data ?? []) as PortalStudent[];
  const studentMap = new Map(students.map((s) => [s.id, s]));
  const resourceMap = new Map(resources.map((r) => [r.id, r]));

  const categoryFilter = CATEGORIES.includes((params.category ?? '') as (typeof CATEGORIES)[number]) ? (params.category as string) : '';

  // ------------------------------------------------------------------
  // Family view: parents read; students can submit responses
  // ------------------------------------------------------------------
  if (family) {
    const published = resources.filter((r) => r.published);
    const familyClasses = new Set(students.map((s) => s.class_name));
    const visible = published
      .filter((r) => !r.class_name || familyClasses.has(r.class_name))
      .filter((r) => !categoryFilter || r.category === categoryFilter);

    const ownSubmissions = submissions.filter((s) => students.some((st) => st.id === s.student_id));
    const completedCount = ownSubmissions.length;

    return (
      <div>
        <PortalPageHeader
          title="Reading club"
          description={
            role === 'student'
              ? 'Read stories, passages and discovery texts set by your teachers, then answer the comprehension questions to earn points.'
              : 'Reading passages and stories set by the school for your children. Students answer the questions from their own account.'
          }
        />

        {students.length === 0 ? (
          <div className="mb-5"><Notice tone="amber">No student is linked to your account yet, so class reading is not shown. Please contact the school office.</Notice></div>
        ) : null}

        <div className="mb-6 grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-4">
          <StatCard label="Reading available" value={visible.length} hint="Published for your children's classes" icon={<BookMarked className="h-4 w-4" />} />
          <StatCard label="Responses submitted" value={completedCount} hint="Across linked children" tone="green" icon={<CheckCircle2 className="h-4 w-4" />} />
          <StatCard label="Points available" value={visible.reduce((sum, r) => sum + Number(r.points || 0), 0)} hint="Maximum reading points still on offer" tone="gold" icon={<FileText className="h-4 w-4" />} />
        </div>

        <div className="mb-5 flex flex-wrap gap-2">
          <Link href="/portal/reading" className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${!categoryFilter ? 'bg-brand-blue text-white' : 'border border-slate-200 bg-white text-slate-600 hover:border-brand-blue hover:text-brand-blue'}`}>All ({published.length})</Link>
          {CATEGORIES.map((category) => (
            <Link key={category} href={`/portal/reading?category=${category}`} className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${categoryFilter === category ? 'bg-brand-blue text-white' : 'border border-slate-200 bg-white text-slate-600 hover:border-brand-blue hover:text-brand-blue'}`}>
              {READING_CATEGORY_LABELS[category]} ({published.filter((r) => r.category === category).length})
            </Link>
          ))}
        </div>

        {visible.length === 0 ? (
          <Panel>
            <EmptyState
              icon={<BookMarked className="h-5 w-5" />}
              title={categoryFilter ? 'No reading in this category yet' : 'No reading has been published yet'}
              description="When your teachers or librarian publish a story or passage for your class, it will appear here."
            />
          </Panel>
        ) : (
          <div className="space-y-5">
            {visible.map((resource) => {
              const eligible = students.filter((s) => !resource.class_name || s.class_name === resource.class_name);
              const resourceSubmissions = ownSubmissions.filter((s) => s.resource_id === resource.id);
              return (
                <article key={resource.id} className="rounded-xl sm:rounded-2xl border border-slate-200 bg-white p-3 sm:p-5 shadow-sm">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-blueSoft text-brand-blue"><FormatIcon format={resource.format} /></span>
                        <h2 className="font-heading text-base font-bold text-slate-900">{resource.title}</h2>
                        <Badge tone="gold">{READING_CATEGORY_LABELS[resource.category] ?? resource.category}</Badge>
                        <Badge tone="blue">{FORMAT_LABELS[resource.format] ?? resource.format}</Badge>
                        {resource.weekend ? <Badge tone="purple">Weekend</Badge> : null}
                      </div>
                      <p className="mt-1.5 text-[11px] text-slate-500">
                        {resource.author ? `${resource.author} · ` : ''}{resource.class_name ?? 'All classes'} · {resource.points} points · Added {formatPortalDateTime(resource.created_at)}
                      </p>
                    </div>
                  </div>

                  {resource.summary ? <p className="mt-3 text-sm leading-7 text-slate-700">{resource.summary}</p> : null}

                  {resource.content ? (
                    <details className="mt-3 rounded-xl sm:rounded-2xl border border-slate-200 bg-slate-50/60" open={resource.content.length < 700}>
                      <summary className="cursor-pointer list-none px-4 py-3 text-xs font-semibold text-brand-blue">Read the passage</summary>
                      <div className="max-h-[520px] overflow-y-auto border-t border-slate-200 bg-white px-4 py-4 text-sm leading-8 text-slate-700 whitespace-pre-wrap rounded-b-2xl">
                        {resource.content}
                      </div>
                    </details>
                  ) : null}

                  {resource.link && (resource.link.startsWith('https://') || resource.link.startsWith('http://') || resource.link.startsWith('/')) ? (
                    <div className="mt-3">
                      <a href={resource.link} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-xl bg-brand-blue px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-brand-blueDark">
                        <ExternalLink className="h-3.5 w-3.5" /> Open {FORMAT_LABELS[resource.format]?.toLowerCase() ?? 'resource'}
                      </a>
                    </div>
                  ) : null}

                  <div className="mt-5 space-y-3 border-t border-slate-100 pt-4">
                    {eligible.length === 0 ? (
                      <p className="text-xs text-slate-500">This reading is set for {resource.class_name}, which is not your child&apos;s class.</p>
                    ) : (
                      eligible.map((student) => {
                        const submission = resourceSubmissions.find((s) => s.student_id === student.id);
                        const hasScore = submission && submission.score !== null && submission.total !== null;
                        return (
                          <div key={student.id} className="rounded-xl sm:rounded-2xl border border-slate-200 bg-slate-50/50 p-3 sm:p-4">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <p className="text-xs font-semibold text-slate-800">{fullName(student)} · {student.class_name}</p>
                              {submission ? (
                                <Badge tone={hasScore ? 'green' : 'blue'}>
                                  <CheckCircle2 className="mr-1 h-3 w-3" />
                                  {hasScore ? `Score ${submission.score}/${submission.total}` : 'Submitted'} · {formatPortalDateTime(submission.submitted_at)}
                                </Badge>
                              ) : (
                                <Badge tone="slate"><Clock className="mr-1 h-3 w-3" /> Not submitted</Badge>
                              )}
                            </div>

                            {submission && role === 'student' ? (
                              <p className="mt-2 text-[11px] leading-5 text-slate-500">
                                Your response has been recorded{hasScore ? `. You scored ${submission.score} out of ${submission.total}.` : '. Your teacher will review it.'}
                                {resource.points > 0 && submission.score !== null && submission.total !== null && submission.total > 0 && submission.score / submission.total >= 0.5 ? ` ${resource.points} points were awarded.` : ''}
                              </p>
                            ) : null}

                            {!submission && role === 'student' ? (
                              <ReadingQuestionsForm resource={resource} student={student} questions={resource.questions} />
                            ) : null}

                            {!submission && role === 'parent' ? (
                              <p className="mt-2 text-[11px] leading-5 text-slate-500">Not yet submitted. Your child should sign in with their student account to read and answer the questions.</p>
                            ) : null}
                          </div>
                        );
                      })
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  // ------------------------------------------------------------------
  // Staff view: teachers and librarians manage the reading club
  // ------------------------------------------------------------------
  if (!canEdit) {
    return (
      <Panel>
        <EmptyState icon={<BookMarked className="h-5 w-5" />} title="Reading club" description="Reading resources are managed by teachers, librarians and school administrators." />
      </Panel>
    );
  }

  const visibleResources = categoryFilter ? resources.filter((r) => r.category === categoryFilter) : resources;
  const recentSubmissions = submissions.slice(0, 30);

  return (
    <div>
      <PortalPageHeader
        title="Reading club"
        description="Publish stories, passages and discovery texts with optional comprehension questions. Objective questions are auto-marked; students earn the resource points when they score at least 50% on an auto-marked question."
      />

      <div className="mb-6 grid grid-cols-2 gap-2 sm:gap-4 xl:grid-cols-4">
        <StatCard label="Reading resources" value={resources.length} hint={`${resources.filter((r) => r.published).length} published`} icon={<BookMarked className="h-4 w-4" />} />
        <StatCard label="Weekend reading" value={resources.filter((r) => r.weekend).length} hint="Flagged as weekend reading" tone="gold" icon={<Clock className="h-4 w-4" />} />
        <StatCard label="Responses received" value={submissions.length} hint="Across all published resources" tone="green" icon={<CheckCircle2 className="h-4 w-4" />} />
        <StatCard label="Points on offer" value={resources.reduce((sum, r) => sum + Number(r.points || 0), 0)} hint="Maximum per learner across all resources" tone="blue" icon={<FileText className="h-4 w-4" />} />
      </div>

      <details className="mb-6 rounded-xl sm:rounded-2xl border border-slate-200 bg-white shadow-sm" open={resources.length === 0}>
        <summary className="flex cursor-pointer list-none items-center gap-2 px-5 py-4 font-heading text-sm font-bold text-slate-900">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-blue text-white"><Plus className="h-4 w-4" /></span> Add a reading resource
        </summary>
        <div className="border-t border-slate-100 p-3 sm:p-5">
          <ActionForm action={saveReadingResourceAction} submitLabel="Save reading resource" resetOnSuccess>
            <ResourceFields classes={classes} />
          </ActionForm>
        </div>
      </details>

      <div className="mb-5 flex flex-wrap gap-2">
        <Link href="/portal/reading" className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${!categoryFilter ? 'bg-brand-blue text-white' : 'border border-slate-200 bg-white text-slate-600 hover:border-brand-blue hover:text-brand-blue'}`}>All ({resources.length})</Link>
        {CATEGORIES.map((category) => (
          <Link key={category} href={`/portal/reading?category=${category}`} className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${categoryFilter === category ? 'bg-brand-blue text-white' : 'border border-slate-200 bg-white text-slate-600 hover:border-brand-blue hover:text-brand-blue'}`}>
            {READING_CATEGORY_LABELS[category]} ({resources.filter((r) => r.category === category).length})
          </Link>
        ))}
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.4fr_0.6fr]">
        <div className="space-y-4">
          {visibleResources.length === 0 ? (
            <Panel>
              <EmptyState icon={<BookMarked className="h-5 w-5" />} title={categoryFilter ? 'No reading in this category' : 'No reading resources yet'} description="Use the form above to publish the first story, passage or discovery text." />
            </Panel>
          ) : (
            visibleResources.map((resource) => {
              const questions = parseQuestions(resource.questions);
              const count = submissions.filter((s) => s.resource_id === resource.id).length;
              return (
                <article key={resource.id} className="rounded-xl sm:rounded-2xl border border-slate-200 bg-white p-3 sm:p-5 shadow-sm">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="font-heading text-base font-bold text-slate-900">{resource.title}</h2>
                        <Badge tone="gold">{READING_CATEGORY_LABELS[resource.category] ?? resource.category}</Badge>
                        <Badge tone="blue">{FORMAT_LABELS[resource.format] ?? resource.format}</Badge>
                        {resource.weekend ? <Badge tone="purple">Weekend</Badge> : null}
                        {resource.published ? <Badge tone="green">Published</Badge> : <Badge tone="orange">Draft</Badge>}
                      </div>
                      <p className="mt-1 text-[11px] text-slate-500">
                        {resource.author ? `${resource.author} · ` : ''}{resource.class_name ?? 'All classes'} · {resource.points} points · {questions.length} question{questions.length === 1 ? '' : 's'} · {count} response{count === 1 ? '' : 's'}
                      </p>
                    </div>
                  </div>
                  {resource.summary ? <p className="mt-2 text-xs leading-6 text-slate-600">{resource.summary}</p> : null}
                  {resource.content ? (
                    <details className="mt-3">
                      <summary className="cursor-pointer text-xs font-semibold text-brand-blue">Preview reading text</summary>
                      <div className="mt-2 max-h-64 overflow-y-auto whitespace-pre-wrap rounded-xl bg-slate-50 px-4 py-3 text-xs leading-7 text-slate-700">{resource.content}</div>
                    </details>
                  ) : null}

                  <details className="mt-4 border-t border-slate-100 pt-3">
                    <summary className="cursor-pointer text-xs font-semibold text-brand-blue">Edit or delete this resource</summary>
                    <div className="mt-4">
                      <ActionForm action={saveReadingResourceAction} submitLabel="Save changes">
                        <input type="hidden" name="id" value={resource.id} />
                        <ResourceFields item={resource} classes={classes} />
                      </ActionForm>
                      <div className="mt-4 border-t border-slate-100 pt-4">
                        <ActionForm action={deleteReadingResourceAction} submitLabel="Delete resource" confirmText={`Delete "${resource.title}"? Student reading responses for it will also be removed.`} submitClassName={deleteButton}>
                          <input type="hidden" name="id" value={resource.id} />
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

        <Panel title="Recent responses" description="Latest reading submissions across the school. Answer keys are never shown to learners." className="self-start">
          {recentSubmissions.length === 0 ? (
            <p className="text-sm text-slate-500">No reading responses have been submitted yet.</p>
          ) : (
            <ul className="space-y-2.5">
              {recentSubmissions.map((submission) => {
                const resource = resourceMap.get(submission.resource_id);
                const student = studentMap.get(submission.student_id);
                const percent = submission.score !== null && submission.total && submission.total > 0 ? Math.round((submission.score / submission.total) * 100) : null;
                return (
                  <li key={submission.id} className="rounded-xl border border-slate-200 px-3.5 py-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-slate-800">{student ? fullName(student) : 'Student'}</p>
                        <p className="truncate text-[11px] text-slate-500">{resource?.title ?? 'Reading removed'}</p>
                      </div>
                      {percent !== null ? <Badge tone={percent >= 50 ? 'green' : 'orange'}>{submission.score}/{submission.total}</Badge> : <Badge tone="slate">Read</Badge>}
                    </div>
                    <p className="mt-1 text-[10px] text-slate-400">{formatPortalDateTime(submission.submitted_at)}</p>
                  </li>
                );
              })}
            </ul>
          )}
        </Panel>
      </div>
    </div>
  );
}
