import Link from 'next/link';
import { ArrowLeft, CheckCircle2, Clock, ExternalLink, FileText, Send, Trash2 } from 'lucide-react';
import { PortalPageHeader, Panel, Field, Badge, EmptyState, Notice } from '@/components/portal/ui';
import { ActionForm } from '@/components/admin/ActionForm';
import { requirePortal } from '@/lib/portal/auth';
import { canManage, isFamilyRole } from '@/lib/portal/access';
import { getPortalClient } from '@/lib/portal/scoped-client';
import { parseQuestions, sanitiseQuestionsForStudent } from '@/lib/portal/grading';
import { QUESTION_TYPE_LABELS, formatPortalDateTime, fullName } from '@/lib/portal/utils';
import { deleteAssignmentAction, gradeSubmissionAction, submitAssignmentStudentAction } from '@/actions/portal/learning';
import type { Assignment, AssignmentSubmission, LearningQuestion, PortalStudent } from '@/lib/portal/types';

export const dynamic = 'force-dynamic';
const deleteButton = 'inline-flex items-center gap-2 rounded-xl border border-red-200 bg-white px-3.5 py-2 text-xs font-semibold text-red-600 transition hover:bg-red-50';

function ReadOnlyAnswer({ question, value }: { question: LearningQuestion; value?: string }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white px-4 py-3">
      <p className="text-xs font-semibold leading-6 text-slate-800">
        {question.prompt} <span className="ml-1 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-500">{question.marks} {question.marks === 1 ? 'mark' : 'marks'}</span>
      </p>
      <p className="mt-1.5 text-xs text-slate-600">
        <span className="font-semibold text-slate-500">Answer: </span>
        {value && value.trim() ? value : <span className="italic text-slate-400">No answer given</span>}
      </p>
    </div>
  );
}

export default async function AssignmentDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await requirePortal('assignments');
  const { id } = await params;
  const role = session.profile.role;
  const family = isFamilyRole(role);
  const canEdit = canManage(role, 'assignments');
  const supabase = await getPortalClient();

  const { data: assignmentData } = await supabase.from('assignments').select('*').eq('id', id).maybeSingle();
  const assignment = assignmentData as Assignment | null;

  if (!assignment) {
    return (
      <div>
        <Link href="/portal/assignments" className="mb-4 inline-flex items-center gap-1.5 text-xs font-semibold text-brand-blue hover:underline"><ArrowLeft className="h-3.5 w-3.5" /> Back to assignments</Link>
        <Panel>
          <EmptyState icon={<FileText className="h-5 w-5" />} title="Assignment not found" description="This assignment may have been removed, or it is not available for your class." />
        </Panel>
      </div>
    );
  }

  const [subsRes, studentsRes] = await Promise.all([
    supabase.from('assignment_submissions').select('*').eq('assignment_id', assignment.id).order('submitted_at', { ascending: false }),
    supabase.from('students').select('*').order('first_name', { ascending: true }),
  ]);
  const submissions = (subsRes.data ?? []) as AssignmentSubmission[];
  const students = (studentsRes.data ?? []) as PortalStudent[];
  const studentMap = new Map(students.map((s) => [s.id, s]));
  const questions = parseQuestions(assignment.questions);
  const sanitised = sanitiseQuestionsForStudent(questions);
  const overdue = Boolean(assignment.due_date && new Date(assignment.due_date).getTime() < Date.now());

  const header = (
    <div className="mb-4">
      <Link href="/portal/assignments" className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-blue hover:underline"><ArrowLeft className="h-3.5 w-3.5" /> Back to assignments</Link>
    </div>
  );

  // ------------------------------------------------------------------
  // Teacher / admin view
  // ------------------------------------------------------------------
  if (canEdit) {
    return (
      <div>
        {header}
        <PortalPageHeader
          title={assignment.title}
          description={`${assignment.class_name}${assignment.subject ? ` · ${assignment.subject}` : ''} · ${assignment.teacher_name || 'Teacher'}`}
          actions={<Badge tone={assignment.published ? 'green' : 'orange'}>{assignment.published ? 'Published' : 'Draft'}</Badge>}
        />

        <div className="mb-6 grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
          <Panel title="Instructions & questions" description={`${questions.length} question${questions.length === 1 ? '' : 's'} · ${assignment.points} points`}>
            {assignment.instructions ? <p className="mb-4 whitespace-pre-wrap rounded-xl bg-slate-50 px-4 py-3 text-xs leading-6 text-slate-700">{assignment.instructions}</p> : null}
            {questions.length === 0 ? (
              <p className="rounded-xl border border-dashed border-slate-300 px-4 py-5 text-center text-xs text-slate-500">This assignment has no questions. Students can still submit a response and optional file link.</p>
            ) : (
              <ol className="space-y-2">
                {questions.map((q, index) => (
                  <li key={q.id} className="rounded-xl border border-slate-200 px-4 py-3">
                    <p className="text-xs font-semibold leading-6 text-slate-800">
                      <span className="mr-1.5 inline-flex h-5 w-5 items-center justify-center rounded-md bg-brand-blueSoft text-[10px] font-bold text-brand-blue">{index + 1}</span>
                      {q.prompt}
                    </p>
                    <p className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
                      <Badge tone="slate">{QUESTION_TYPE_LABELS[q.type] ?? q.type}</Badge>
                      <span>{q.marks} {q.marks === 1 ? 'mark' : 'marks'}</span>
                      {q.options && q.options.length > 0 ? <span>Options: {q.options.join(' · ')}</span> : null}
                    </p>
                    <p className="mt-1 text-[11px] text-emerald-700"><strong>Correct answer:</strong> {q.answer && String(q.answer).trim() ? q.answer : 'Not auto-marked (teacher review)'}</p>
                  </li>
                ))}
              </ol>
            )}
          </Panel>

          <div className="space-y-6">
            <Panel title="Assignment details">
              <dl className="space-y-3 text-xs">
                <div className="flex justify-between gap-3"><dt className="text-slate-500">Class</dt><dd className="font-semibold text-slate-800">{assignment.class_name}</dd></div>
                <div className="flex justify-between gap-3"><dt className="text-slate-500">Subject</dt><dd className="font-semibold text-slate-800">{assignment.subject || '—'}</dd></div>
                <div className="flex justify-between gap-3"><dt className="text-slate-500">Due</dt><dd className="font-semibold text-slate-800">{assignment.due_date ? formatPortalDateTime(assignment.due_date) : 'No deadline'}</dd></div>
                <div className="flex justify-between gap-3"><dt className="text-slate-500">Total points</dt><dd className="font-semibold text-slate-800">{assignment.points}</dd></div>
                <div className="flex justify-between gap-3"><dt className="text-slate-500">File link allowed</dt><dd className="font-semibold text-slate-800">{assignment.allow_file_upload ? 'Yes' : 'No'}</dd></div>
                <div className="flex justify-between gap-3"><dt className="text-slate-500">Status</dt><dd><Badge tone={overdue && assignment.published ? 'red' : assignment.published ? 'green' : 'orange'}>{!assignment.published ? 'Draft' : overdue ? 'Closed (deadline passed)' : 'Open'}</Badge></dd></div>
              </dl>
              <div className="mt-4 border-t border-slate-100 pt-4">
                <ActionForm action={deleteAssignmentAction} submitLabel="Delete assignment" compact confirmText={`Delete "${assignment.title}"? Student submissions for it will also be removed. This cannot be undone.`} submitClassName={deleteButton}>
                  <input type="hidden" name="id" value={assignment.id} />
                  <Trash2 className="h-3.5 w-3.5" />
                </ActionForm>
              </div>
            </Panel>

            <Panel title="How marking works">
              <ul className="space-y-2 text-xs leading-6 text-slate-600">
                <li>• Short answers, calculations, multiple choice and true/false with a correct answer are marked automatically when the student submits.</li>
                <li>• Essay questions and questions without an answer key stay ungraded until you record a score below.</li>
                <li>• You can override an auto-marked score after reviewing the student&apos;s work.</li>
              </ul>
            </Panel>
          </div>
        </div>

        <Panel title="Submissions" description={`${submissions.length} submission${submissions.length === 1 ? '' : 's'} received.`}>
          {submissions.length === 0 ? (
            <EmptyState icon={<FileText className="h-5 w-5" />} title="No submissions yet" description="Student submissions will appear here as soon as they are sent." />
          ) : (
            <div className="space-y-4">
              {submissions.map((submission) => {
                const student = studentMap.get(submission.student_id);
                const graded = submission.score !== null;
                return (
                  <article key={submission.id} className="rounded-xl sm:rounded-2xl border border-slate-200 p-3 sm:p-4">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <h3 className="font-heading text-sm font-bold text-slate-900">{student ? fullName(student) : 'Student'}</h3>
                        <p className="text-[11px] text-slate-500">{student ? `${student.class_name} · ${student.admission_no}` : ''} · Submitted {formatPortalDateTime(submission.submitted_at)}</p>
                      </div>
                      <Badge tone={graded ? 'green' : 'orange'}>{graded ? `Score: ${submission.score}${assignment.points > 0 ? ` / ${assignment.points}` : ''}` : 'Awaiting grade'}</Badge>
                    </div>

                    {submission.file_url ? (
                      <a href={submission.file_url} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-brand-blue hover:underline">
                        <ExternalLink className="h-3.5 w-3.5" /> Open submitted file link
                      </a>
                    ) : null}

                    {sanitised.length > 0 ? (
                      <div className="mt-3 space-y-2">
                        {sanitised.map((q) => <ReadOnlyAnswer key={q.id} question={q} value={submission.answers?.[q.id]} />)}
                      </div>
                    ) : null}

                    {submission.feedback ? (
                      <p className="mt-3 rounded-xl bg-slate-50 px-4 py-3 text-xs leading-6 text-slate-600"><strong className="text-slate-800">Feedback given:</strong> {submission.feedback}</p>
                    ) : null}

                    <details className="mt-4 border-t border-slate-100 pt-3" open={!graded}>
                      <summary className="cursor-pointer text-xs font-semibold text-brand-blue">{graded ? 'Adjust score or feedback' : 'Grade this submission'}</summary>
                      <div className="mt-3">
                        <ActionForm action={gradeSubmissionAction} submitLabel="Save grade" compact>
                          <input type="hidden" name="id" value={submission.id} />
                          <div className="grid gap-3 sm:grid-cols-[160px_1fr]">
                            <Field label="Score" htmlFor={`grade-score-${submission.id}`} hint={assignment.points > 0 ? `Out of ${assignment.points}` : undefined}>
                              <input inputMode="decimal" id={`grade-score-${submission.id}`} name="score" type="number" min={0} max={10000} step="0.01" defaultValue={submission.score ?? ''} className="admin-input" placeholder="0" />
                            </Field>
                            <Field label="Feedback" htmlFor={`grade-feedback-${submission.id}`}>
                              <textarea id={`grade-feedback-${submission.id}`} name="feedback" defaultValue={submission.feedback ?? ''} rows={2} maxLength={2000} className="admin-input" placeholder="Encouragement and what to improve next time…" />
                            </Field>
                          </div>
                        </ActionForm>
                      </div>
                    </details>
                  </article>
                );
              })}
            </div>
          )}
        </Panel>
      </div>
    );
  }

  // ------------------------------------------------------------------
  // Family view (parent / student)
  // ------------------------------------------------------------------
  const eligibleStudents = students.filter((s) => s.class_name === assignment.class_name);

  return (
    <div>
      {header}
      <PortalPageHeader
        title={assignment.title}
        description={`${assignment.class_name}${assignment.subject ? ` · ${assignment.subject}` : ''} · ${assignment.teacher_name || 'Teacher'}`}
        actions={
          <Badge tone={!assignment.published ? 'orange' : overdue ? 'red' : 'green'}>
            {!assignment.published ? 'Draft' : overdue ? 'Closed' : 'Open'}
          </Badge>
        }
      />

      <div className="mb-6 grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-4">
        <div className="rounded-xl sm:rounded-2xl border border-slate-200 bg-white p-3 sm:p-4 shadow-sm">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Due</p>
          <p className="mt-1 font-heading text-sm font-bold text-slate-900">{assignment.due_date ? formatPortalDateTime(assignment.due_date) : 'No deadline'}</p>
        </div>
        <div className="rounded-xl sm:rounded-2xl border border-slate-200 bg-white p-3 sm:p-4 shadow-sm">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Points</p>
          <p className="mt-1 font-heading text-sm font-bold text-slate-900">{assignment.points}</p>
        </div>
        <div className="rounded-xl sm:rounded-2xl border border-slate-200 bg-white p-3 sm:p-4 shadow-sm">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Questions</p>
          <p className="mt-1 font-heading text-sm font-bold text-slate-900">{sanitised.length}</p>
        </div>
      </div>

      {assignment.instructions ? (
        <Panel title="Instructions" className="mb-6">
          <p className="whitespace-pre-wrap text-sm leading-7 text-slate-700">{assignment.instructions}</p>
        </Panel>
      ) : null}

      {eligibleStudents.length === 0 ? (
        <div className="mb-6"><Notice tone="amber">No student linked to your account is in {assignment.class_name}, so this assignment cannot be submitted from your account.</Notice></div>
      ) : null}

      {eligibleStudents.map((student) => {
        const submission = submissions.find((s) => s.student_id === student.id);
        const isStudent = role === 'student';
        return (
          <Panel
            key={student.id}
            title={`${fullName(student)} · ${student.class_name}`}
            description={`Admission no: ${student.admission_no}`}
            className="mb-6"
            actions={
              submission ? (
                <Badge tone={submission.score !== null ? 'green' : 'gold'}>
                  {submission.score !== null ? `Score: ${submission.score}${assignment.points > 0 ? ` / ${assignment.points}` : ''}` : 'Submitted · awaiting grade'}
                </Badge>
              ) : (
                <Badge tone={overdue ? 'red' : 'orange'}>{overdue ? 'Not submitted · deadline passed' : 'Not submitted yet'}</Badge>
              )
            }
          >
            {sanitised.length > 0 ? (
              <div className="space-y-2">
                {sanitised.map((q, index) => (
                  <div key={q.id} className="rounded-xl border border-slate-200 px-4 py-3">
                    <p className="text-xs font-semibold leading-6 text-slate-800">
                      <span className="mr-1.5 inline-flex h-5 w-5 items-center justify-center rounded-md bg-brand-blueSoft text-[10px] font-bold text-brand-blue">{index + 1}</span>
                      {q.prompt} <span className="ml-1 text-[10px] font-semibold text-slate-400">({q.marks} {q.marks === 1 ? 'mark' : 'marks'})</span>
                    </p>
                    {submission ? (
                      <p className="mt-1.5 text-xs text-slate-600"><span className="font-semibold text-slate-500">Answer: </span>{submission.answers?.[q.id]?.trim() || <span className="italic text-slate-400">No answer given</span>}</p>
                    ) : q.options && q.options.length > 0 ? (
                      <p className="mt-1 text-[11px] text-slate-500">Options: {q.options.join(' · ')}</p>
                    ) : null}
                  </div>
                ))}
              </div>
            ) : null}

            {submission ? (
              <div className="mt-4 space-y-2">
                <p className="flex items-center gap-1.5 text-[11px] text-slate-500"><CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" /> Submitted {formatPortalDateTime(submission.submitted_at)}</p>
                {submission.file_url ? (
                  <a href={submission.file_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-blue hover:underline"><ExternalLink className="h-3.5 w-3.5" /> Open submitted file link</a>
                ) : null}
                {submission.feedback ? (
                  <p className="rounded-xl bg-brand-blueSoft/50 px-4 py-3 text-xs leading-6 text-slate-700"><strong className="text-brand-blue">Teacher&apos;s feedback:</strong> {submission.feedback}</p>
                ) : submission.score === null ? (
                  <p className="rounded-xl bg-amber-50 px-4 py-3 text-xs leading-6 text-amber-800">Your teacher will review and grade this submission. Check back later for feedback.</p>
                ) : null}
              </div>
            ) : isStudent && !overdue ? (
              <div className="mt-5 border-t border-slate-100 pt-5">
                <h3 className="mb-3 font-heading text-sm font-bold text-slate-900">Submit your work</h3>
                <ActionForm action={submitAssignmentStudentAction} submitLabel={assignment.allow_file_upload ? 'Submit assignment' : 'Submit assignment'}>
                  <input type="hidden" name="assignment_id" value={assignment.id} />
                  <input type="hidden" name="student_id" value={student.id} />

                  {sanitised.length > 0 ? (
                    <div className="space-y-4">
                      {sanitised.map((q, index) => (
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
                              <textarea name={`q_${q.id}`} rows={5} maxLength={6000} className="admin-input" placeholder="Write your answer here…" />
                            ) : (
                              <input
                                inputMode="text"
                                name={`q_${q.id}`}
                                className="admin-input"
                                placeholder={q.type === 'calculation' ? 'Type your answer (numbers only)' : 'Type your answer'}
                                autoComplete="off"
                              />
                            )}
                          </div>
                        </fieldset>
                      ))}
                    </div>
                  ) : (
                    <p className="rounded-xl bg-slate-50 px-4 py-3 text-xs leading-6 text-slate-600">This assignment has no questions to fill in. Submit below to mark it as done; your teacher will give further instructions in class.</p>
                  )}

                  {assignment.allow_file_upload ? (
                    <div className="mt-4">
                      <Field label="File link (optional)" htmlFor={`asg-file-${student.id}`} hint="Paste a link to your uploaded work starting with https:// or http://. You can also submit without a link.">
                        <input inputMode="url" id={`asg-file-${student.id}`} name="file_url" type="url" maxLength={800} className="admin-input" placeholder="https://…" />
                      </Field>
                    </div>
                  ) : null}

                  <p className="mt-3 flex items-center gap-1.5 text-[11px] text-slate-500"><Clock className="h-3.5 w-3.5" /> You can resubmit and replace your answers before the deadline.</p>
                </ActionForm>
              </div>
            ) : isStudent && overdue ? (
              <Notice tone="amber">The deadline for this assignment has passed. Speak to your teacher if you have a genuine reason for submitting late.</Notice>
            ) : (
              <p className="mt-4 text-xs text-slate-500">This assignment has not been submitted yet.</p>
            )}
          </Panel>
        );
      })}

      {role === 'parent' && eligibleStudents.length === 0 ? (
        <Notice tone="blue">Only students can submit assignments. Your child should sign in with their student account to submit work.</Notice>
      ) : null}
    </div>
  );
}
