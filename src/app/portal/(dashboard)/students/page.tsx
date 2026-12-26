import Link from 'next/link';
import { ArrowRight, GraduationCap, Search, Trash2, UserPlus, Users } from 'lucide-react';
import { PortalPageHeader, Panel, Field, Badge, EmptyState, StatCard, Notice } from '@/components/portal/ui';
import { ActionForm } from '@/components/admin/ActionForm';
import { requirePortal } from '@/lib/portal/auth';
import { canManage } from '@/lib/portal/access';
import { getPortalClient } from '@/lib/portal/scoped-client';
import { getAcademicOptions } from '@/lib/portal/data';
import { STUDENT_STATUS_LABELS, formatPortalDate, fullName, toDateInput } from '@/lib/portal/utils';
import {
  createStudentAction,
  deleteStudentAction,
  linkGuardianAction,
  linkStudentLoginAction,
  promoteStudentsAction,
  unlinkGuardianAction,
  unlinkStudentLoginAction,
  updateStudentAction,
} from '@/actions/portal/students';
import { nextSessionLabel, promotionTarget } from '@/lib/portal/promotion';
import type { PortalProfile, PortalStudent, StudentGuardian } from '@/lib/portal/types';

export const dynamic = 'force-dynamic';
const deleteButton = 'inline-flex items-center gap-2 rounded-xl border border-red-200 bg-white px-3.5 py-2 text-xs font-semibold text-red-600 transition hover:bg-red-50';

function statusTone(status: string) {
  return status === 'active' ? 'green' : status === 'suspended' ? 'red' : status === 'graduated' ? 'blue' : 'slate';
}

function StudentFields({ student, classes, settings }: { student?: PortalStudent; classes: { name: string }[]; settings: { current_session: string } }) {
  const key = student?.id ?? 'new';
  return (
    <>
      <datalist id="classes-list">{classes.map((c) => <option key={c.name} value={c.name} />)}</datalist>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Field label="Admission number *" htmlFor={`adm-${key}`}>
          <input inputMode="text" id={`adm-${key}`} name="admission_no" defaultValue={student?.admission_no ?? ''} required maxLength={40} className="admin-input" placeholder="e.g. CHA/2026/001" />
        </Field>
        <Field label="First name *" htmlFor={`first-${key}`}>
          <input inputMode="text" id={`first-${key}`} name="first_name" defaultValue={student?.first_name ?? ''} required maxLength={80} className="admin-input" />
        </Field>
        <Field label="Surname *" htmlFor={`sur-${key}`}>
          <input inputMode="text" id={`sur-${key}`} name="surname" defaultValue={student?.surname ?? ''} required maxLength={80} className="admin-input" />
        </Field>
        <Field label="Middle name" htmlFor={`mid-${key}`}>
          <input inputMode="text" id={`mid-${key}`} name="middle_name" defaultValue={student?.middle_name ?? ''} maxLength={80} className="admin-input" />
        </Field>
        <Field label="Class *" htmlFor={`class-${key}`} hint="Pick a configured class or type one.">
          <input inputMode="text" id={`class-${key}`} name="class_name" list="classes-list" defaultValue={student?.class_name ?? ''} required maxLength={80} className="admin-input" placeholder="e.g. JSS 1" />
        </Field>
        <Field label="Status *" htmlFor={`status-${key}`}>
          <select id={`status-${key}`} name="status" defaultValue={student?.status ?? 'active'} className="admin-input">
            {Object.entries(STUDENT_STATUS_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </Field>
        <Field label="Gender" htmlFor={`gender-${key}`}>
          <select id={`gender-${key}`} name="gender" defaultValue={student?.gender ?? ''} className="admin-input">
            <option value="">Not recorded</option>
            <option value="male">Male</option>
            <option value="female">Female</option>
          </select>
        </Field>
        <Field label="Date of birth" htmlFor={`dob-${key}`}>
          <input id={`dob-${key}`} name="date_of_birth" type="date" defaultValue={toDateInput(student?.date_of_birth)} className="admin-input" />
        </Field>
        <Field label="Date of admission" htmlFor={`doa-${key}`}>
          <input id={`doa-${key}`} name="date_of_admission" type="date" defaultValue={toDateInput(student?.date_of_admission)} className="admin-input" />
        </Field>
        <Field label="Session of admission" htmlFor={`soa-${key}`}>
          <input inputMode="text" id={`soa-${key}`} name="session_of_admission" defaultValue={student?.session_of_admission ?? settings.current_session} className="admin-input" placeholder="e.g. 2026/2027" />
        </Field>
        <Field label="Previous school" htmlFor={`prev-${key}`}>
          <input inputMode="text" id={`prev-${key}`} name="previous_school" defaultValue={student?.previous_school ?? ''} maxLength={160} className="admin-input" />
        </Field>
        <Field label="Guardian name" htmlFor={`gname-${key}`}>
          <input inputMode="text" id={`gname-${key}`} name="guardian_name" defaultValue={student?.guardian_name ?? ''} maxLength={160} className="admin-input" />
        </Field>
        <Field label="Guardian phone" htmlFor={`gphone-${key}`}>
          <input inputMode="tel" id={`gphone-${key}`} name="guardian_phone" type="tel" defaultValue={student?.guardian_phone ?? ''} maxLength={40} className="admin-input" />
        </Field>
        <Field label="Guardian email" htmlFor={`gemail-${key}`}>
          <input inputMode="email" id={`gemail-${key}`} name="guardian_email" type="email" defaultValue={student?.guardian_email ?? ''} maxLength={160} className="admin-input" />
        </Field>
        <Field label="Address" htmlFor={`addr-${key}`}>
          <input inputMode="text" id={`addr-${key}`} name="address" defaultValue={student?.address ?? ''} maxLength={300} className="admin-input" />
        </Field>
        <Field label="Emergency contact name" htmlFor={`ecn-${key}`}>
          <input inputMode="text" id={`ecn-${key}`} name="emergency_contact_name" defaultValue={student?.emergency_contact_name ?? ''} maxLength={160} className="admin-input" />
        </Field>
        <Field label="Emergency contact phone" htmlFor={`ecp-${key}`}>
          <input inputMode="tel" id={`ecp-${key}`} name="emergency_contact_phone" type="tel" defaultValue={student?.emergency_contact_phone ?? ''} maxLength={40} className="admin-input" />
        </Field>
        <Field label="Medical notes" htmlFor={`med-${key}`} className="sm:col-span-2 lg:col-span-3" hint="Only share what staff need to keep the student safe. Visible to portal staff only.">
          <textarea id={`med-${key}`} name="medical_notes" defaultValue={student?.medical_notes ?? ''} rows={2} maxLength={2000} className="admin-input" />
        </Field>
        <Field label="Internal notes" htmlFor={`notes-${key}`} className="sm:col-span-2 lg:col-span-3">
          <textarea id={`notes-${key}`} name="notes" defaultValue={student?.notes ?? ''} rows={2} maxLength={2000} className="admin-input" />
        </Field>
      </div>
    </>
  );
}

export default async function StudentsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; class?: string; status?: string; denied?: string }>;
}) {
  const session = await requirePortal('students');
  const canEdit = canManage(session.profile.role, 'students');
  const params = await searchParams;
  const q = (params.q ?? '').trim().slice(0, 80);
  const classFilter = (params.class ?? '').trim();
  const statusFilter = (params.status ?? '').trim();
  const supabase = await getPortalClient();
  const { classes, settings } = await getAcademicOptions(supabase);

  let query = supabase.from('students').select('*').order('surname', { ascending: true }).order('first_name', { ascending: true }).limit(300);
  if (q) {
    const safe = q.replace(/[,()%*]/g, ' ').trim();
    if (safe) query = query.or(`first_name.ilike.%${safe}%,surname.ilike.%${safe}%,admission_no.ilike.%${safe}%,guardian_name.ilike.%${safe}%`);
  }
  if (classFilter) query = query.eq('class_name', classFilter);
  if (statusFilter && Object.keys(STUDENT_STATUS_LABELS).includes(statusFilter)) query = query.eq('status', statusFilter);

  const [
    studentsRes,
    linksRes,
    parentsRes,
    studentAccountsRes,
    activeStudentsRes,
  ] = await Promise.all([
    query,
    canEdit ? supabase.from('student_guardians').select('*') : Promise.resolve({ data: [] }),
    canEdit ? supabase.from('profiles').select('id, full_name, email, role').eq('role', 'parent').order('full_name', { ascending: true }) : Promise.resolve({ data: [] }),
    canEdit ? supabase.from('profiles').select('id, full_name, email, role').eq('role', 'student').order('full_name', { ascending: true }) : Promise.resolve({ data: [] }),
    canEdit ? supabase.from('students').select('*').eq('status', 'active').order('class_name', { ascending: true }).order('surname', { ascending: true }) : Promise.resolve({ data: [] }),
  ]);
  const students = (studentsRes.data ?? []) as PortalStudent[];
  const activeStudents = (activeStudentsRes.data ?? []) as PortalStudent[];
  const promotable = activeStudents
    .map((student) => ({ student, target: promotionTarget(student.class_name) }))
    .filter((entry) => entry.target && entry.target.fromDivision === entry.student.division);
  const notPromotable = activeStudents.length - promotable.length;
  const suggestedSession = nextSessionLabel(settings.current_session);
  const links = (linksRes.data ?? []) as StudentGuardian[];
  const parents = (parentsRes.data ?? []) as PortalProfile[];
  const studentAccounts = (studentAccountsRes.data ?? []) as PortalProfile[];
  const studentAccountById = new Map(studentAccounts.map((p) => [p.id, p]));
  const { count: activeCount } = await supabase.from('students').select('id', { count: 'exact', head: true }).eq('status', 'active');
  const { count: totalCount } = await supabase.from('students').select('id', { count: 'exact', head: true });
  const classOptions = Array.from(new Set([...classes.map((c) => c.name), ...students.map((s) => s.class_name)])).sort();

  return (
    <div>
      <PortalPageHeader
        title="Students"
        description={canEdit ? 'Enrol students, keep their records accurate and link parent and student accounts so families see their own children and students can submit their work.' : 'View student records. Only school administrators and the registrar can add or edit students.'}
      />

      <div className="mb-5 grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-4">
        <StatCard label="Total students" value={totalCount ?? '—'} hint="All statuses" icon={<Users className="h-4 w-4" />} />
        <StatCard label="Active students" value={activeCount ?? '—'} hint="Currently enrolled" tone="green" icon={<GraduationCap className="h-4 w-4" />} />
        <StatCard label="Showing" value={students.length} hint={q || classFilter || statusFilter ? 'Matching filters' : 'All student records'} tone="gold" icon={<Search className="h-4 w-4" />} />
      </div>

      <Panel className="mb-6">
        <form method="get" className="grid gap-3 md:grid-cols-[1fr_200px_180px_auto] md:items-end">
          <Field label="Search students" htmlFor="student-search">
            <input inputMode="text" id="student-search" name="q" defaultValue={q} className="admin-input" placeholder="Name, admission number or guardian" />
          </Field>
          <Field label="Class" htmlFor="student-class-filter">
            <select id="student-class-filter" name="class" defaultValue={classFilter} className="admin-input">
              <option value="">All classes</option>
              {classOptions.map((name) => <option key={name} value={name}>{name}</option>)}
            </select>
          </Field>
          <Field label="Status" htmlFor="student-status-filter">
            <select id="student-status-filter" name="status" defaultValue={statusFilter} className="admin-input">
              <option value="">All statuses</option>
              {Object.entries(STUDENT_STATUS_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </Field>
          <div className="flex gap-2">
            <button type="submit" className="inline-flex items-center gap-2 rounded-xl bg-brand-blue px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-blueDark"><Search className="h-4 w-4" /> Filter</button>
            {q || classFilter || statusFilter ? <Link href="/portal/students" className="inline-flex items-center rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 hover:border-brand-blue hover:text-brand-blue">Clear</Link> : null}
          </div>
        </form>
      </Panel>

      {canEdit ? (
        <details className="mb-6 rounded-xl sm:rounded-2xl border border-slate-200 bg-white shadow-sm">
          <summary className="flex cursor-pointer list-none items-center gap-2 px-5 py-4 font-heading text-sm font-bold text-slate-900">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-blue text-white"><UserPlus className="h-4 w-4" /></span> Enrol a new student
          </summary>
          <div className="border-t border-slate-100 p-3 sm:p-5">
            <ActionForm action={createStudentAction} submitLabel="Enrol student" resetOnSuccess>
              <StudentFields classes={classes} settings={settings} />
            </ActionForm>
          </div>
        </details>
      ) : null}

      {canEdit ? (
        <details className="group/promo mb-6 rounded-xl sm:rounded-2xl border border-brand-blue/15 bg-gradient-to-br from-brand-blueSoft/50 via-white to-white shadow-sm">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3.5 sm:px-5 [&::-webkit-details-marker]:hidden">
            <span className="flex min-w-0 items-center gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-blue text-white">
                <GraduationCap className="h-4 w-4" />
              </span>
              <span className="min-w-0">
                <span className="block font-heading text-sm font-bold text-slate-900">Promote students to the next class</span>
                <span className="mt-0.5 block text-[11px] leading-5 text-slate-500">
                  End-of-session promotion. Primary 6 moves into JSS 1; SS 3 is marked Graduated. One promotion per student per session.
                </span>
              </span>
            </span>
            <span className="flex shrink-0 items-center gap-2">
              <Badge tone="blue">{promotable.length} eligible</Badge>
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-white text-slate-500 ring-1 ring-slate-200 transition group-open/promo:rotate-180 group-open/promo:text-brand-blue">
                <ArrowRight className="h-4 w-4" />
              </span>
            </span>
          </summary>
          <div className="border-t border-brand-blue/10 p-3 sm:p-5">
            {promotable.length === 0 ? (
              <Notice tone="amber">
                No active student is in a class on the promotion progression for this section. Add classes such as Nursery 1, Primary 1, JSS 1 or SS 1 to their records first.
              </Notice>
            ) : (
              <ActionForm
                action={promoteStudentsAction}
                submitLabel="Promote selected students"
                confirmText="Promote the selected students into the target session? Each selected student moves one class up and their promotion history is recorded. This cannot be undone from this form."
              >
                <div className="grid gap-3 sm:grid-cols-[220px_1fr] sm:items-end">
                  <Field
                    label="Promote into session *"
                    htmlFor="promotion-target-session"
                    hint={settings.current_session ? `Current session is ${settings.current_session}.` : 'One promotion per student per session is enforced.'}
                  >
                    <input
                      inputMode="text"
                      id="promotion-target-session"
                      name="target_session"
                      required
                      maxLength={80}
                      defaultValue={suggestedSession || ''}
                      placeholder="e.g. 2027/2028"
                      pattern="\d{4}/\d{4}"
                      className="admin-input font-semibold"
                    />
                  </Field>
                  <div className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-[11px] leading-5 text-slate-500">
                    <span className="font-semibold text-slate-700">Progression:</span> Nursery 1 → Nursery 2 → Primary 1 → … → Primary 6 → JSS 1 → JSS 2 → JSS 3 → SS 1 → SS 2 → SS 3 → Graduated.
                    {notPromotable > 0 ? <> {notPromotable} active student{notPromotable === 1 ? ' is' : 's are'} not on the progression and will be skipped.</> : null}
                  </div>
                </div>

                <div className="mt-4 overflow-x-auto rounded-xl border border-slate-200 bg-white">
                  <table className="w-full min-w-[640px] text-left text-xs">
                    <thead className="bg-slate-50 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                      <tr>
                        <th className="w-10 px-3 py-2.5">
                          <span className="sr-only">Select</span>
                        </th>
                        <th className="px-3 py-2.5">Student</th>
                        <th className="px-3 py-2.5">Current class</th>
                        <th className="px-3 py-2.5">Promotes to</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {promotable.map(({ student, target }) => (
                        <tr key={student.id} className="transition hover:bg-brand-blueSoft/30">
                          <td className="px-3 py-2.5">
                            <input
                              type="checkbox"
                              name="student_ids"
                              value={student.id}
                              aria-label={`Select ${fullName(student)}`}
                              className="h-4 w-4 accent-brand-blue"
                            />
                          </td>
                          <td className="px-3 py-2.5">
                            <span className="block font-semibold text-slate-800">{fullName(student)}</span>
                            <span className="block font-mono text-[10px] text-slate-400">{student.admission_no}</span>
                          </td>
                          <td className="px-3 py-2.5 text-slate-600">{student.class_name}</td>
                          <td className="px-3 py-2.5">
                            {target!.outcome === 'Graduated' ? (
                              <Badge tone="gold">Graduated</Badge>
                            ) : (
                              <span className="inline-flex items-center gap-1.5 font-semibold text-slate-800">
                                {target!.toClass}
                                {target!.toDivision !== target!.fromDivision ? <Badge tone="blue">High School</Badge> : null}
                              </span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <p className="mt-2 text-[11px] leading-5 text-slate-500">
                  Nothing changes until you submit. Students already promoted for the target session, or who are not active, are skipped safely.
                </p>
              </ActionForm>
            )}
          </div>
        </details>
      ) : null}

      {students.length === 0 ? (
        <Panel>
          <EmptyState icon={<GraduationCap className="h-5 w-5" />} title="No students found" description={q || classFilter || statusFilter ? 'Try clearing the filters or searching for a different name.' : canEdit ? 'Enrol your first student using the form above.' : 'No student records are available yet.'} />
        </Panel>
      ) : (
        <div className="space-y-4">
          {students.map((student) => {
            const studentLinks = links.filter((l) => l.student_id === student.id);
            const history = Array.isArray(student.promotion_history) ? student.promotion_history : [];
            const lastHistory = history.length > 0 ? history[history.length - 1] : null;
            return (
              <article key={student.id} className="rounded-xl sm:rounded-2xl border border-slate-200 bg-white p-3 sm:p-5 shadow-sm">
                <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-heading text-base font-bold text-slate-900">{fullName(student)}</h2>
                      <Badge tone={statusTone(student.status) as 'green' | 'red' | 'blue' | 'slate'}>{STUDENT_STATUS_LABELS[student.status] ?? student.status}</Badge>
                      <Badge tone="blue">{student.class_name}</Badge>
                    </div>
                    <p className="mt-1 text-xs text-slate-500">Admission no: <span className="font-semibold text-slate-700">{student.admission_no}</span>{student.gender ? ` · ${student.gender}` : ''}{student.date_of_birth ? ` · Born ${formatPortalDate(student.date_of_birth)}` : ''}</p>
                    <p className="mt-1 text-xs text-slate-500">
                      Guardian: {student.guardian_name || '—'}{student.guardian_phone ? ` · ${student.guardian_phone}` : ''}{student.guardian_email ? ` · ${student.guardian_email}` : ''}
                    </p>
                    {lastHistory ? (
                      <p className="mt-1.5 inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                        <GraduationCap className="h-3.5 w-3.5" />
                        {lastHistory.outcome === 'Graduated'
                          ? `Graduated (${lastHistory.session})`
                          : `Promoted ${lastHistory.fromClass} → ${lastHistory.toClass} (${lastHistory.session})`}
                      </p>
                    ) : null}
                    {studentLinks.length > 0 || student.profile_id ? (
                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">Portal accounts:</span>
                        {student.profile_id ? (
                          <Badge tone="blue">
                            Student: {studentAccountById.get(student.profile_id)?.full_name || studentAccountById.get(student.profile_id)?.email || 'Linked student login'}
                          </Badge>
                        ) : null}
                        {studentLinks.map((link) => {
                          const parent = parents.find((p) => p.id === link.profile_id);
                          return <Badge key={link.profile_id} tone="purple">{parent?.full_name || parent?.email || 'Parent account'}{link.relationship ? ` (${link.relationship})` : ''}</Badge>;
                        })}
                      </div>
                    ) : null}
                  </div>
                </div>

                {canEdit ? (
                  <details className="mt-4 border-t border-slate-100 pt-3">
                    <summary className="cursor-pointer text-xs font-semibold text-brand-blue">Edit student record, guardian links or delete</summary>
                    <div className="mt-4 space-y-5">
                      <ActionForm action={updateStudentAction} submitLabel="Save student record">
                        <input type="hidden" name="id" value={student.id} />
                        <StudentFields student={student} classes={classes} settings={settings} />
                      </ActionForm>

                      <div className="rounded-xl sm:rounded-2xl border border-slate-200 bg-slate-50/60 p-3 sm:p-4">
                        <p className="font-heading text-sm font-bold text-slate-900">Linked parent accounts</p>
                        <p className="mt-0.5 text-xs text-slate-500">Link a parent portal account so the family can see this student’s fees, results, attendance and assignments.</p>
                        {studentLinks.length === 0 ? <p className="mt-3 text-xs text-slate-500">No parent account is linked yet.</p> : (
                          <div className="mt-3 space-y-2">
                            {studentLinks.map((link) => {
                              const parent = parents.find((p) => p.id === link.profile_id);
                              return (
                                <div key={link.profile_id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2">
                                  <span className="text-xs text-slate-700"><strong>{parent?.full_name || 'Parent account'}</strong> · {parent?.email || link.profile_id}{link.relationship ? ` · ${link.relationship}` : ''}</span>
                                  <ActionForm action={unlinkGuardianAction} submitLabel="Unlink" compact confirmText="Remove this parent link? The parent will no longer see this student." submitClassName="rounded-lg border border-red-200 px-2.5 py-1 text-[11px] font-semibold text-red-600 hover:bg-red-50">
                                    <input type="hidden" name="student_id" value={student.id} />
                                    <input type="hidden" name="profile_id" value={link.profile_id} />
                                  </ActionForm>
                                </div>
                              );
                            })}
                          </div>
                        )}
                        {parents.length === 0 ? (
                          <p className="mt-3 rounded-xl bg-amber-50 px-3 py-2 text-xs text-amber-800">No parent accounts exist yet. Create one in <Link href="/portal/team" className="font-semibold underline">Team &amp; accounts</Link> with the Parent / Guardian role, then link them here.</p>
                        ) : (
                          <div className="mt-4 border-t border-slate-200 pt-4">
                            <ActionForm action={linkGuardianAction} submitLabel="Link parent account" compact>
                              <input type="hidden" name="student_id" value={student.id} />
                              <div className="grid gap-3 sm:grid-cols-[1fr_180px]">
                                <Field label="Parent account" htmlFor={`link-parent-${student.id}`}>
                                  <select id={`link-parent-${student.id}`} name="profile_id" required className="admin-input" defaultValue="">
                                    <option value="">Select a parent account…</option>
                                    {parents.map((p) => <option key={p.id} value={p.id}>{p.full_name || p.email || 'Parent account'} ({p.email})</option>)}
                                  </select>
                                </Field>
                                <Field label="Relationship" htmlFor={`link-rel-${student.id}`}>
                                  <input inputMode="text" id={`link-rel-${student.id}`} name="relationship" maxLength={40} className="admin-input" placeholder="e.g. Mother, Father, Guardian" />
                                </Field>
                              </div>
                            </ActionForm>
                          </div>
                        )}
                      </div>

                      <div className="rounded-xl sm:rounded-2xl border border-slate-200 bg-slate-50/60 p-3 sm:p-4">
                        <p className="font-heading text-sm font-bold text-slate-900">Linked student login</p>
                        <p className="mt-0.5 text-xs text-slate-500">Link a portal account with the Student role so the student can sign in and submit assignments, quizzes, CBT tests, reading responses and Character Builders reflections.</p>
                        {student.profile_id ? (
                          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2">
                            <span className="text-xs text-slate-700">
                              <strong>{studentAccountById.get(student.profile_id)?.full_name || 'Student account'}</strong>
                              {studentAccountById.get(student.profile_id)?.email ? ` · ${studentAccountById.get(student.profile_id)!.email}` : ''}
                            </span>
                            <ActionForm action={unlinkStudentLoginAction} submitLabel="Unlink" compact confirmText="Remove this student login link? The student will no longer see their portal pages." submitClassName="rounded-lg border border-red-200 px-2.5 py-1 text-[11px] font-semibold text-red-600 hover:bg-red-50">
                              <input type="hidden" name="student_id" value={student.id} />
                              <input type="hidden" name="profile_id" value={student.profile_id} />
                            </ActionForm>
                          </div>
                        ) : studentAccounts.length === 0 ? (
                          <p className="mt-3 rounded-xl bg-amber-50 px-3 py-2 text-xs text-amber-800">No student accounts exist yet. Create one in <Link href="/portal/team" className="font-semibold underline">Team &amp; accounts</Link> with the Student role, then link them here.</p>
                        ) : (
                          <div className="mt-3">
                            <ActionForm action={linkStudentLoginAction} submitLabel="Link student login" compact>
                              <input type="hidden" name="student_id" value={student.id} />
                              <Field label="Student account" htmlFor={`link-student-login-${student.id}`}>
                                <select id={`link-student-login-${student.id}`} name="profile_id" required className="admin-input" defaultValue="">
                                  <option value="">Select a student account…</option>
                                  {studentAccounts.map((p) => <option key={p.id} value={p.id}>{p.full_name || 'Student account'} ({p.email})</option>)}
                                </select>
                              </Field>
                            </ActionForm>
                          </div>
                        )}
                      </div>

                      <div className="border-t border-slate-100 pt-4">
                        <ActionForm action={deleteStudentAction} submitLabel="Delete student record" confirmText={`Delete ${fullName(student)}? This also removes their fees, results, attendance, submissions and achievements. This cannot be undone.`} submitClassName={deleteButton}>
                          <input type="hidden" name="id" value={student.id} />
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
