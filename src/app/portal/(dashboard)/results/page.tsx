import Link from 'next/link';
import { Award, LockKeyhole, Plus, Trash2 } from 'lucide-react';
import { PortalPageHeader, Panel, Field, Badge, EmptyState, Notice } from '@/components/portal/ui';
import { ActionForm } from '@/components/admin/ActionForm';
import { ResultRows } from '@/components/portal/ResultRows';
import { requirePortal } from '@/lib/portal/auth';
import { canManage, isFamilyRole } from '@/lib/portal/access';
import { getPortalClient } from '@/lib/portal/scoped-client';
import { getAcademicOptions } from '@/lib/portal/data';
import { summariseStudentFees, canViewResultsWithGate } from '@/lib/portal/fees';
import { formatPortalDateTime, fullName, gradeLetter } from '@/lib/portal/utils';
import { deleteResultAction, saveResultAction, setResultPublishedAction } from '@/actions/portal/records';
import type { FeeCategory, Payment, PortalStudent, SubjectResult, TermResult } from '@/lib/portal/types';

export const dynamic = 'force-dynamic';
const TERMS = ['First Term', 'Second Term', 'Third Term'];
const deleteButton = 'inline-flex items-center gap-2 rounded-xl border border-red-200 bg-white px-3.5 py-2 text-xs font-semibold text-red-600 transition hover:bg-red-50';

function subjectTotal(row: SubjectResult) {
  return [row.ca1, row.ca2, row.ca3, row.exam].reduce<number>((sum, v) => sum + (Number(v) || 0), 0);
}

function ResultsTable({ subjects }: { subjects: SubjectResult[] }) {
  const graded = subjects.filter((s) => subjectTotal(s) > 0);
  const average = graded.length > 0 ? Math.round((graded.reduce((sum, s) => sum + subjectTotal(s), 0) / graded.length) * 10) / 10 : 0;
  return (
    <div>
      <div className="overflow-x-auto rounded-xl sm:rounded-2xl border border-slate-200">
        <table className="w-full min-w-[640px] text-left text-xs">
          <thead className="bg-slate-50 text-[10px] font-bold uppercase tracking-wider text-slate-500">
            <tr>
              <th className="px-4 py-3">Subject</th>
              <th className="px-4 py-3 text-right">CA 1</th>
              <th className="px-4 py-3 text-right">CA 2</th>
              <th className="px-4 py-3 text-right">CA 3</th>
              <th className="px-4 py-3 text-right">Exam</th>
              <th className="px-4 py-3 text-right">Total</th>
              <th className="px-4 py-3 text-right">Grade</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {subjects.map((row, index) => {
              const total = subjectTotal(row);
              return (
                <tr key={`${row.subject}-${index}`}>
                  <td className="px-4 py-3 font-semibold text-slate-800">{row.subject}</td>
                  <td className="px-4 py-3 text-right text-slate-600">{row.ca1 ?? '—'}</td>
                  <td className="px-4 py-3 text-right text-slate-600">{row.ca2 ?? '—'}</td>
                  <td className="px-4 py-3 text-right text-slate-600">{row.ca3 ?? '—'}</td>
                  <td className="px-4 py-3 text-right text-slate-600">{row.exam ?? '—'}</td>
                  <td className="px-4 py-3 text-right font-heading text-sm font-bold text-brand-blue">{total}</td>
                  <td className="px-4 py-3 text-right">
                    <Badge tone={total >= 70 ? 'green' : total >= 50 ? 'blue' : 'orange'}>{gradeLetter(total)}</Badge>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {graded.length > 0 ? (
        <p className="mt-2 text-[11px] text-slate-500">
          Subject average across {graded.length} graded subject{graded.length === 1 ? '' : 's'}: <strong className="text-slate-700">{average}</strong>
        </p>
      ) : null}
    </div>
  );
}

function ResultFields({
  students,
  settings,
  item,
  subjects,
}: {
  students: PortalStudent[];
  settings: { current_session: string; current_term: string };
  item?: TermResult;
  subjects: { name: string }[];
}) {
  const key = item?.id ?? 'new';
  return (
    <>
      <datalist id="subjects-list">
        {subjects.map((s) => <option key={s.name} value={s.name} />)}
      </datalist>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Field label="Student *" htmlFor={`res-student-${key}`}>
          <select id={`res-student-${key}`} name="student_id" defaultValue={item?.student_id ?? ''} required className="admin-input">
            <option value="">Select a student…</option>
            {students.map((s) => <option key={s.id} value={s.id}>{fullName(s)} · {s.class_name} · {s.admission_no}</option>)}
          </select>
        </Field>
        <Field label="Session *" htmlFor={`res-session-${key}`} hint="Format: 2026/2027">
          <input inputMode="text" id={`res-session-${key}`} name="session" defaultValue={item?.session ?? settings.current_session} required className="admin-input" placeholder="2026/2027" />
        </Field>
        <Field label="Term *" htmlFor={`res-term-${key}`}>
          <select id={`res-term-${key}`} name="term" defaultValue={item?.term ?? settings.current_term} className="admin-input">
            {TERMS.map((term) => <option key={term} value={term}>{term}</option>)}
          </select>
        </Field>
        <div className="flex items-end pb-2">
          <label className="flex items-center gap-2 text-sm font-medium text-slate-700">
            <input type="checkbox" name="published" defaultChecked={item?.published ?? false} className="h-4 w-4 accent-brand-blue" /> Publish to family
          </label>
        </div>
      </div>
      <div className="mt-5">
        <p className="mb-2 font-heading text-sm font-bold text-slate-900">Subject scores</p>
        <ResultRows initial={item?.subjects} />
        <p className="mt-2 text-[11px] text-slate-500">Scores are capped between 0 and 100. Blank fields are left blank on the result.</p>
      </div>
      <div className="mt-4">
        <Field label="Teacher's comment" htmlFor={`res-comment-${key}`} hint="Optional. Visible to the family when the result is published.">
          <textarea id={`res-comment-${key}`} name="teacher_comment" defaultValue={item?.teacher_comment ?? ''} rows={3} maxLength={2000} className="admin-input" placeholder="A short, encouraging comment about progress this term…" />
        </Field>
      </div>
    </>
  );
}

export default async function ResultsPage({ searchParams }: { searchParams: Promise<{ student?: string }> }) {
  const session = await requirePortal('results');
  const role = session.profile.role;
  const family = isFamilyRole(role);
  const canEdit = canManage(role, 'results');
  const params = await searchParams;
  const supabase = await getPortalClient();
  const { subjects: subjectOptions, settings } = await getAcademicOptions(supabase);

  const [studentsRes, resultsRes] = await Promise.all([
    supabase.from('students').select('*').order('surname', { ascending: true }).order('first_name', { ascending: true }).limit(800),
    supabase.from('term_results').select('*').order('created_at', { ascending: false }).limit(400),
  ]);
  const students = (studentsRes.data ?? []) as PortalStudent[];
  const allResults = (resultsRes.data ?? []) as TermResult[];
  const studentMap = new Map(students.map((s) => [s.id, s]));

  // ------------------------------------------------------------------
  // Family view with fee gate
  // ------------------------------------------------------------------
  if (family) {
    const [categoriesRes, paymentsRes] = await Promise.all([
      supabase.from('fee_categories').select('*'),
      supabase.from('payments').select('*').eq('status', 'completed'),
    ]);
    const categories = (categoriesRes.data ?? []) as FeeCategory[];
    const payments = (paymentsRes.data ?? []) as Payment[];
    const gate = Number(settings.result_gate_percent) || 0;

    return (
      <div>
        <PortalPageHeader
          title="Results"
          description="Termly results for your children. Only results published by the school are shown, and fee-related access rules may apply."
        />

        {students.length === 0 ? (
          <Panel><EmptyState icon={<Award className="h-5 w-5" />} title="No student is linked to your account" description="Please contact the school office so your child's record is linked to your portal account." /></Panel>
        ) : (
          <div className="space-y-6">
            {students.map((student) => {
              const summary = summariseStudentFees(student, categories, payments);
              const globalOk = canViewResultsWithGate(summary, gate);
              const categoryBlocks = summary.categories.filter(
                ({ category, amount, paid }) =>
                  category.result_gate_percent > 0 && Number(category.amount) > 0 && (paid / Number(category.amount)) * 100 < category.result_gate_percent,
              );
              const unlocked = globalOk && categoryBlocks.length === 0;
              const published = allResults
                .filter((r) => r.student_id === student.id && r.published)
                .sort((a, b) => String(b.published_at ?? '').localeCompare(String(a.published_at ?? '')));

              return (
                <Panel
                  key={student.id}
                  title={`${fullName(student)} · ${student.class_name}`}
                  description={`Admission no: ${student.admission_no}`}
                  actions={<Badge tone={unlocked ? 'green' : 'orange'}>{unlocked ? 'Results access open' : 'Results access limited'}</Badge>}
                >
                  {!unlocked ? (
                    <Notice tone="amber">
                      <span className="flex items-start gap-2">
                        <LockKeyhole className="mt-0.5 h-4 w-4 shrink-0" />
                        <span>
                          Results are locked while required fees are outstanding. You have paid {summary.percentPaid}% of billed fees
                          {gate > 0 ? ` (the school requires at least ${gate}%)` : ''}.
                          {categoryBlocks.length > 0
                            ? ` Some fees also require: ${categoryBlocks.map((b) => `${b.category.name} at ${b.category.result_gate_percent}%`).join(', ')}.`
                            : ''}{' '}
                          <Link href="/portal/fees" className="font-semibold underline">View fees &amp; payments</Link>.
                        </span>
                      </span>
                    </Notice>
                  ) : published.length === 0 ? (
                    <EmptyState icon={<Award className="h-5 w-5" />} title="No published results yet" description="When the school publishes a termly result for this student it will appear here." />
                  ) : (
                    <div className="space-y-6">
                      {published.map((result) => (
                        <div key={result.id} className="rounded-xl sm:rounded-2xl border border-slate-200 p-3 sm:p-4">
                          <div className="mb-3 flex flex-wrap items-center gap-2">
                            <h3 className="font-heading text-base font-bold text-slate-900">{result.term}</h3>
                            <Badge tone="blue">{result.session}</Badge>
                            {result.class_name ? <Badge tone="slate">{result.class_name}</Badge> : null}
                            <span className="text-[11px] text-slate-400">Published {formatPortalDateTime(result.published_at)}</span>
                          </div>
                          <ResultsTable subjects={result.subjects ?? []} />
                          {result.teacher_comment ? (
                            <p className="mt-4 rounded-xl bg-brand-blueSoft/50 px-4 py-3 text-xs leading-6 text-slate-700">
                              <strong className="text-brand-blue">Teacher&apos;s comment:</strong> {result.teacher_comment}
                            </p>
                          ) : null}
                        </div>
                      ))}
                    </div>
                  )}
                </Panel>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  // ------------------------------------------------------------------
  // Staff view
  // ------------------------------------------------------------------
  const filterStudent = (params.student ?? '').trim();
  const visible = filterStudent ? allResults.filter((r) => r.student_id === filterStudent) : allResults;

  return (
    <div>
      <PortalPageHeader
        title="Results"
        description={canEdit ? 'Record termly results, save drafts and publish them to families. Families only see published results and any fee gate configured in Academic settings.' : 'View termly results recorded by teachers. Only teachers and school administrators can add or publish results.'}
      />

      {canEdit ? (
        <details className="mb-6 rounded-xl sm:rounded-2xl border border-slate-200 bg-white shadow-sm" open={allResults.length === 0}>
          <summary className="flex cursor-pointer list-none items-center gap-2 px-5 py-4 font-heading text-sm font-bold text-slate-900">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-blue text-white"><Plus className="h-4 w-4" /></span> Enter a term result
          </summary>
          <div className="border-t border-slate-100 p-3 sm:p-5">
            {students.length === 0 ? (
              <Notice tone="amber">Add students first on the <Link href="/portal/students" className="font-semibold underline">Students</Link> page before entering results.</Notice>
            ) : (
              <ActionForm action={saveResultAction} submitLabel="Save result">
                <ResultFields students={students} settings={settings} subjects={subjectOptions} />
              </ActionForm>
            )}
          </div>
        </details>
      ) : null}

      <Panel className="mb-6">
        <form method="get" className="flex flex-wrap items-end gap-3">
          <Field label="Filter by student" htmlFor="result-student-filter" className="min-w-[260px] flex-1">
            <select id="result-student-filter" name="student" defaultValue={filterStudent} className="admin-input">
              <option value="">All students</option>
              {students.map((s) => <option key={s.id} value={s.id}>{fullName(s)} · {s.class_name} · {s.admission_no}</option>)}
            </select>
          </Field>
          <button type="submit" className="inline-flex items-center gap-2 rounded-xl bg-brand-blue px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-blueDark">Filter</button>
          {filterStudent ? <Link href="/portal/results" className="inline-flex items-center rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 hover:border-brand-blue hover:text-brand-blue">Clear</Link> : null}
        </form>
      </Panel>

      {visible.length === 0 ? (
        <Panel><EmptyState icon={<Award className="h-5 w-5" />} title="No results recorded yet" description={canEdit ? 'Use the form above to enter the first term result.' : 'Teachers have not recorded any results yet.'} /></Panel>
      ) : (
        <div className="space-y-4">
          {visible.map((result) => {
            const student = studentMap.get(result.student_id);
            return (
              <article key={result.id} className="rounded-xl sm:rounded-2xl border border-slate-200 bg-white p-3 sm:p-5 shadow-sm">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-heading text-base font-bold text-slate-900">{student ? fullName(student) : 'Student'}</h2>
                      <Badge tone="blue">{result.session}</Badge>
                      <Badge tone="slate">{result.term}</Badge>
                      <Badge tone={result.published ? 'green' : 'orange'}>{result.published ? 'Published' : 'Draft'}</Badge>
                    </div>
                    <p className="mt-1 text-xs text-slate-500">
                      {student ? `${student.class_name} · ${student.admission_no}` : 'Student record not loaded'}
                      {result.published && result.published_at ? ` · Published ${formatPortalDateTime(result.published_at)}` : ''}
                    </p>
                  </div>
                </div>

                <div className="mt-4">
                  <ResultsTable subjects={result.subjects ?? []} />
                </div>
                {result.teacher_comment ? (
                  <p className="mt-3 rounded-xl bg-slate-50 px-4 py-3 text-xs leading-6 text-slate-600">
                    <strong className="text-slate-800">Teacher&apos;s comment:</strong> {result.teacher_comment}
                  </p>
                ) : null}

                {canEdit ? (
                  <div className="mt-4 flex flex-wrap items-start gap-3 border-t border-slate-100 pt-4">
                    <details className="min-w-0 flex-1">
                      <summary className="cursor-pointer text-xs font-semibold text-brand-blue">Edit result</summary>
                      <div className="mt-4">
                        <ActionForm action={saveResultAction} submitLabel="Save changes">
                          <input type="hidden" name="id" value={result.id} />
                          <ResultFields students={students} settings={settings} item={result} subjects={subjectOptions} />
                        </ActionForm>
                      </div>
                    </details>
                    <div className="flex flex-wrap items-center gap-2">
                      {result.published ? (
                        <ActionForm action={setResultPublishedAction} submitLabel="Unpublish" compact submitClassName="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-600 hover:border-brand-blue hover:text-brand-blue">
                          <input type="hidden" name="id" value={result.id} />
                          <input type="hidden" name="published" value="false" />
                        </ActionForm>
                      ) : (
                        <ActionForm action={setResultPublishedAction} submitLabel="Publish to family" compact submitClassName="rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700">
                          <input type="hidden" name="id" value={result.id} />
                          <input type="hidden" name="published" value="true" />
                        </ActionForm>
                      )}
                      <ActionForm action={deleteResultAction} submitLabel="Delete" compact confirmText={`Delete this ${result.term} result? This cannot be undone.`} submitClassName={deleteButton}>
                        <input type="hidden" name="id" value={result.id} />
                        <Trash2 className="h-3.5 w-3.5" />
                      </ActionForm>
                    </div>
                  </div>
                ) : null}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
