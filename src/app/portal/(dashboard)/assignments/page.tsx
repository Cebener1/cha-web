import Link from 'next/link';
import { CheckCircle2, ClipboardList, ClipboardPen, Clock, Plus, Trash2 } from 'lucide-react';
import { PortalPageHeader, Panel, Field, Badge, EmptyState, Notice } from '@/components/portal/ui';
import { ActionForm } from '@/components/admin/ActionForm';
import { QuestionsBuilder } from '@/components/portal/QuestionsBuilder';
import { requirePortal } from '@/lib/portal/auth';
import { canManage, isFamilyRole } from '@/lib/portal/access';
import { getPortalClient } from '@/lib/portal/scoped-client';
import { getAcademicOptions } from '@/lib/portal/data';
import { parseQuestions } from '@/lib/portal/grading';
import { formatPortalDateTime, fullName, toDateTimeLocal } from '@/lib/portal/utils';
import { deleteAssignmentAction, saveAssignmentAction } from '@/actions/portal/learning';
import type { Assignment, AssignmentSubmission, PortalStudent } from '@/lib/portal/types';

export const dynamic = 'force-dynamic';
const deleteButton = 'inline-flex items-center gap-2 rounded-xl border border-red-200 bg-white px-3.5 py-2 text-xs font-semibold text-red-600 transition hover:bg-red-50';

function AssignmentFields({
  item,
  classes,
  subjects,
  teacherName,
}: {
  item?: Assignment;
  classes: { name: string }[];
  subjects: { name: string }[];
  teacherName: string;
}) {
  const key = item?.id ?? 'new';
  const questions = item ? parseQuestions(item.questions) : [];
  return (
    <>
      <datalist id="classes-list">{classes.map((c) => <option key={c.name} value={c.name} />)}</datalist>
      <datalist id="subjects-list">{subjects.map((s) => <option key={s.name} value={s.name} />)}</datalist>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Field label="Title *" htmlFor={`asg-title-${key}`} className="md:col-span-2">
          <input inputMode="text" id={`asg-title-${key}`} name="title" defaultValue={item?.title ?? ''} required maxLength={180} className="admin-input" placeholder="e.g. Fractions practice worksheet" />
        </Field>
        <Field label="Class *" htmlFor={`asg-class-${key}`}>
          <input inputMode="text" id={`asg-class-${key}`} name="class_name" list="classes-list" defaultValue={item?.class_name ?? ''} required maxLength={80} className="admin-input" placeholder="e.g. JSS 1" />
        </Field>
        <Field label="Subject" htmlFor={`asg-subject-${key}`}>
          <input inputMode="text" id={`asg-subject-${key}`} name="subject" list="subjects-list" defaultValue={item?.subject ?? ''} maxLength={80} className="admin-input" placeholder="e.g. Mathematics" />
        </Field>
        <Field label="Teacher name" htmlFor={`asg-teacher-${key}`}>
          <input inputMode="text" id={`asg-teacher-${key}`} name="teacher_name" defaultValue={item?.teacher_name ?? teacherName} maxLength={120} className="admin-input" />
        </Field>
        <Field label="Due date & time" htmlFor={`asg-due-${key}`} hint="Optional. Students cannot submit after this time.">
          <input id={`asg-due-${key}`} name="due_date" type="datetime-local" defaultValue={toDateTimeLocal(item?.due_date)} className="admin-input" />
        </Field>
        <Field label="Total points" htmlFor={`asg-points-${key}`} hint="Used when auto-marking.">
          <input inputMode="numeric" id={`asg-points-${key}`} name="points" type="number" min={0} max={10000} defaultValue={item?.points ?? 0} className="admin-input" />
        </Field>
        <div className="flex flex-col justify-end gap-2 pb-1">
          <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
            <input type="checkbox" name="allow_file_upload" defaultChecked={item?.allow_file_upload ?? false} className="h-4 w-4 accent-brand-blue" /> Allow a file/external link
          </label>
          <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
            <input type="checkbox" name="published" defaultChecked={item?.published ?? true} className="h-4 w-4 accent-brand-blue" /> Published to families
          </label>
        </div>
        <Field label="Instructions" htmlFor={`asg-instructions-${key}`} className="md:col-span-2 lg:col-span-4">
          <textarea id={`asg-instructions-${key}`} name="instructions" defaultValue={item?.instructions ?? ''} rows={3} maxLength={4000} className="admin-input" placeholder="Explain what students should do, how much detail is expected and how to submit…" />
        </Field>
      </div>
      <div className="mt-5">
        <p className="font-heading text-sm font-bold text-slate-900">Questions</p>
        <p className="mb-3 text-[11px] leading-5 text-slate-500">
          Questions with a correct answer are marked automatically. Essay questions and questions without an answer key are reviewed and graded by the teacher.
        </p>
        <QuestionsBuilder initial={questions} />
      </div>
    </>
  );
}

export default async function AssignmentsPage({ searchParams }: { searchParams: Promise<{ class?: string }> }) {
  const session = await requirePortal('assignments');
  const role = session.profile.role;
  const family = isFamilyRole(role);
  const canEdit = canManage(role, 'assignments');
  const params = await searchParams;
  const supabase = await getPortalClient();
  const { classes, subjects } = await getAcademicOptions(supabase);

  const [assignmentsRes, submissionsRes, studentsRes] = await Promise.all([
    supabase.from('assignments').select('*').order('created_at', { ascending: false }).limit(300),
    supabase.from('assignment_submissions').select('*'),
    supabase.from('students').select('*').order('first_name', { ascending: true }),
  ]);
  const assignments = (assignmentsRes.data ?? []) as Assignment[];
  const submissions = (submissionsRes.data ?? []) as AssignmentSubmission[];
  const students = (studentsRes.data ?? []) as PortalStudent[];

  const classChoices = Array.from(new Set([...classes.map((c) => c.name), ...assignments.map((a) => a.class_name)])).sort();
  const classFilter = params.class && classChoices.includes(params.class) ? params.class : '';
  const visible = classFilter ? assignments.filter((a) => a.class_name === classFilter) : assignments;
  const familyStudents = students.filter((s) => s.status === 'active' || students.length <= 3);

  return (
    <div>
      <PortalPageHeader
        title="Assignments"
        description={canEdit ? 'Create homework and classwork with auto-marked questions or teacher-graded tasks. Families see assignments for their children\'s classes once published.' : 'Assignments for you and your children. Open an assignment to submit answers or see feedback.'}
      />

      {family ? (
        familyStudents.length === 0 ? (
          <div className="mb-5"><Notice tone="amber">No student is linked to your account yet. Please contact the school office to link your child's record.</Notice></div>
        ) : null
      ) : null}

      {canEdit ? (
        <details className="mb-6 rounded-xl sm:rounded-2xl border border-slate-200 bg-white shadow-sm" open={assignments.length === 0}>
          <summary className="flex cursor-pointer list-none items-center gap-2 px-5 py-4 font-heading text-sm font-bold text-slate-900">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-blue text-white"><Plus className="h-4 w-4" /></span> Create an assignment
          </summary>
          <div className="border-t border-slate-100 p-3 sm:p-5">
            {classes.length === 0 ? (
              <Notice tone="amber">Add classes in <Link href="/portal/academics" className="font-semibold underline">Academic settings</Link> before creating assignments.</Notice>
            ) : (
              <ActionForm action={saveAssignmentAction} submitLabel="Save assignment">
                <AssignmentFields classes={classes} subjects={subjects} teacherName={session.profile.full_name ?? ''} />
              </ActionForm>
            )}
          </div>
        </details>
      ) : null}

      {classChoices.length > 0 ? (
        <div className="mb-5 flex flex-wrap gap-2">
          <Link href="/portal/assignments" className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${!classFilter ? 'bg-brand-blue text-white' : 'border border-slate-200 bg-white text-slate-600 hover:border-brand-blue hover:text-brand-blue'}`}>All classes ({assignments.length})</Link>
          {classChoices.map((name) => (
            <Link key={name} href={`/portal/assignments?class=${encodeURIComponent(name)}`} className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${classFilter === name ? 'bg-brand-blue text-white' : 'border border-slate-200 bg-white text-slate-600 hover:border-brand-blue hover:text-brand-blue'}`}>
              {name} ({assignments.filter((a) => a.class_name === name).length})
            </Link>
          ))}
        </div>
      ) : null}

      {visible.length === 0 ? (
        <Panel>
          <EmptyState
            icon={<ClipboardPen className="h-5 w-5" />}
            title="No assignments yet"
            description={canEdit ? 'Create an assignment above. It will appear for the class when published.' : 'No assignments have been published for your class yet.'}
          />
        </Panel>
      ) : (
        <div className="space-y-4">
          {visible.map((item) => {
            const graded = submissions.filter((s) => s.assignment_id === item.id);
            const questions = parseQuestions(item.questions);
            const overdue = Boolean(item.due_date && new Date(item.due_date).getTime() < Date.now());
            const myStudents = familyStudents.filter((s) => s.class_name === item.class_name);
            return (
              <article key={item.id} className="rounded-xl sm:rounded-2xl border border-slate-200 bg-white p-3 sm:p-5 shadow-sm">
                <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-heading text-base font-bold text-slate-900">{item.title}</h2>
                      <Badge tone="blue">{item.class_name}</Badge>
                      {item.subject ? <Badge tone="gold">{item.subject}</Badge> : null}
                      {!item.published ? <Badge tone="orange">Draft</Badge> : null}
                      {overdue ? <Badge tone="red">Closed</Badge> : item.due_date ? <Badge tone="green">Open</Badge> : <Badge tone="slate">No deadline</Badge>}
                    </div>
                    <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500">
                      <span>{item.teacher_name || 'Teacher'}</span>
                      <span>{questions.length} question{questions.length === 1 ? '' : 's'}</span>
                      <span>{item.points > 0 ? `${item.points} points` : 'Ungraded points'}</span>
                      {item.due_date ? <span className="inline-flex items-center gap-1"><Clock className="h-3 w-3" /> Due {formatPortalDateTime(item.due_date)}</span> : null}
                    </p>
                    {item.instructions ? <p className="mt-2 line-clamp-2 text-xs leading-6 text-slate-600">{item.instructions}</p> : null}

                    {family && myStudents.length > 0 ? (
                      <div className="mt-3 flex flex-wrap gap-2">
                        {myStudents.map((student) => {
                          const submission = graded.find((s) => s.student_id === student.id);
                          return (
                            <span key={student.id} className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ${submission ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>
                              {submission ? <CheckCircle2 className="h-3 w-3" /> : <Clock className="h-3 w-3" />}
                              {fullName(student)}: {submission ? `Submitted${submission.score !== null ? ` · ${submission.score}/${item.points || '—'}` : ' · awaiting grade'}` : 'Not submitted'}
                            </span>
                          );
                        })}
                      </div>
                    ) : null}

                    {canEdit ? (
                      <p className="mt-3 text-[11px] text-slate-500">
                        <ClipboardList className="mr-1 inline h-3.5 w-3.5 text-brand-blue" /> {graded.length} submission{graded.length === 1 ? '' : 's'} received
                        {graded.filter((s) => s.score === null).length > 0 ? ` · ${graded.filter((s) => s.score === null).length} awaiting grade` : ''}
                      </p>
                    ) : null}
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    <Link href={`/portal/assignments/${item.id}`} className="inline-flex items-center gap-2 rounded-xl bg-brand-blue px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-brand-blueDark">
                      <ClipboardPen className="h-4 w-4" /> {canEdit ? 'Open & grade' : role === 'student' ? 'Open to submit' : 'View details'}
                    </Link>
                  </div>
                </div>

                {canEdit ? (
                  <details className="mt-4 border-t border-slate-100 pt-3">
                    <summary className="cursor-pointer text-xs font-semibold text-brand-blue">Edit or delete this assignment</summary>
                    <div className="mt-4">
                      <ActionForm action={saveAssignmentAction} submitLabel="Save changes">
                        <input type="hidden" name="id" value={item.id} />
                        <AssignmentFields item={item} classes={classes} subjects={subjects} teacherName={session.profile.full_name ?? ''} />
                      </ActionForm>
                      <div className="mt-4 border-t border-slate-100 pt-4">
                        <ActionForm action={deleteAssignmentAction} submitLabel="Delete assignment" confirmText={`Delete "${item.title}"? Student submissions for it will also be removed.`} submitClassName={deleteButton}>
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
