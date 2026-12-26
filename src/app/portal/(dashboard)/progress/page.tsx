import Link from 'next/link';
import { Award, BarChart3, BookMarked, CalendarCheck, ClipboardCheck, FileQuestion, HeartHandshake, TrendingUp, UserRound } from 'lucide-react';
import { PortalPageHeader, Panel, Field, Badge, EmptyState, StatCard } from '@/components/portal/ui';
import { requirePortal } from '@/lib/portal/auth';
import { isFamilyRole } from '@/lib/portal/access';
import { getPortalClient } from '@/lib/portal/scoped-client';
import { formatPortalDateTime, fullName, gradeLetter } from '@/lib/portal/utils';
import type {
  AssessmentAttempt,
  AssignmentSubmission,
  AttendanceRecord,
  CharacterEntry,
  PointEntry,
  PortalStudent,
  ReadingSubmission,
  TermResult,
} from '@/lib/portal/types';

export const dynamic = 'force-dynamic';

function subjectTotal(row: { ca1?: number; ca2?: number; ca3?: number; exam?: number }) {
  return [row.ca1, row.ca2, row.ca3, row.exam].reduce<number>((sum, v) => sum + (Number(v) || 0), 0);
}

function resultsAverage(results: TermResult[]) {
  const graded = results.filter((r) => r.published).flatMap((r) => (r.subjects ?? []).filter((s) => subjectTotal(s) > 0));
  if (graded.length === 0) return null;
  return Math.round((graded.reduce((sum, s) => sum + subjectTotal(s), 0) / graded.length) * 10) / 10;
}

function attendanceRate(records: AttendanceRecord[]) {
  if (records.length === 0) return null;
  const present = records.filter((r) => r.status === 'present').length;
  return Math.round((present / records.length) * 100);
}

interface StudentProgress {
  student: PortalStudent;
  points: number;
  pointsEarned: number;
  pointsDeducted: number;
  attendanceRate: number | null;
  attendanceDays: number;
  resultsAvg: number | null;
  publishedResults: TermResult[];
  assignmentsSubmitted: number;
  gradedAssignments: AssignmentSubmission[];
  quizAttempts: AssessmentAttempt[];
  readingSubmissions: ReadingSubmission[];
  characterEntries: CharacterEntry[];
}

function ProgressDetail({ data }: { data: StudentProgress }) {
  const { student } = data;
  const gradedAvg = data.gradedAssignments.length > 0
    ? Math.round(data.gradedAssignments.reduce((sum, s) => sum + Number(s.score || 0), 0) / data.gradedAssignments.length * 10) / 10
    : null;
  const attemptsAvg = data.quizAttempts.length > 0
    ? Math.round(
        (data.quizAttempts.reduce((sum, a) => sum + (a.total > 0 ? (a.score / a.total) * 100 : 0), 0) / data.quizAttempts.length) * 10,
      ) / 10
    : null;
  const readingAvg = (() => {
    const graded = data.readingSubmissions.filter((s) => s.score !== null && s.total && s.total > 0);
    if (graded.length === 0) return null;
    return Math.round((graded.reduce((sum, s) => sum + (Number(s.score) / Number(s.total)) * 100, 0) / graded.length) * 10) / 10;
  })();

  const trend = [...data.publishedResults]
    .sort((a, b) => String(b.published_at ?? '').localeCompare(String(a.published_at ?? '')))
    .slice(0, 4);

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-2 sm:gap-4 xl:grid-cols-4">
        <StatCard label="Behaviour points" value={data.points} hint={`+${data.pointsEarned} earned · −${data.pointsDeducted} spent/deducted`} tone="gold" icon={<Award className="h-4 w-4" />} />
        <StatCard label="Attendance" value={data.attendanceRate === null ? '—' : `${data.attendanceRate}%`} hint={`${data.attendanceDays} day${data.attendanceDays === 1 ? '' : 's'} recorded · present rate`} tone={data.attendanceRate !== null && data.attendanceRate >= 90 ? 'green' : 'blue'} icon={<CalendarCheck className="h-4 w-4" />} />
        <StatCard label="Results average" value={data.resultsAvg === null ? '—' : data.resultsAvg} hint={data.publishedResults.length > 0 ? `${data.publishedResults.length} published term result${data.publishedResults.length === 1 ? '' : 's'}` : 'No published results yet'} tone="blue" icon={<TrendingUp className="h-4 w-4" />} />
        <StatCard label="Assignments handed in" value={data.assignmentsSubmitted} hint={gradedAvg !== null ? `Average graded score ${gradedAvg}` : 'No graded assignments yet'} tone="green" icon={<ClipboardCheck className="h-4 w-4" />} />
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl sm:rounded-2xl border border-slate-200 bg-white p-3 sm:p-4 shadow-sm">
          <p className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wide text-slate-500"><FileQuestion className="h-3.5 w-3.5 text-brand-blue" /> Quizzes &amp; CBT</p>
          <p className="mt-1 font-heading text-xl font-bold text-slate-900">{data.quizAttempts.length} attempt{data.quizAttempts.length === 1 ? '' : 's'}</p>
          <p className="mt-1 text-xs text-slate-500">{attemptsAvg === null ? 'No attempts recorded yet' : `Average score ${attemptsAvg}%`}</p>
        </div>
        <div className="rounded-xl sm:rounded-2xl border border-slate-200 bg-white p-3 sm:p-4 shadow-sm">
          <p className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wide text-slate-500"><BookMarked className="h-3.5 w-3.5 text-brand-blue" /> Reading club</p>
          <p className="mt-1 font-heading text-xl font-bold text-slate-900">{data.readingSubmissions.length} response{data.readingSubmissions.length === 1 ? '' : 's'}</p>
          <p className="mt-1 text-xs text-slate-500">{readingAvg === null ? 'No quizzed reading yet' : `Average comprehension score ${readingAvg}%`}</p>
        </div>
        <div className="rounded-xl sm:rounded-2xl border border-slate-200 bg-white p-3 sm:p-4 shadow-sm">
          <p className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wide text-slate-500"><HeartHandshake className="h-3.5 w-3.5 text-brand-blue" /> Character Builders</p>
          <p className="mt-1 font-heading text-xl font-bold text-slate-900">{data.characterEntries.length} reflection{data.characterEntries.length === 1 ? '' : 's'}</p>
          <p className="mt-1 text-xs text-slate-500">Character challenges submitted</p>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Panel title="Published results" description="Subject averages from the most recent published term results." collapsible>
          {trend.length === 0 ? (
            <p className="text-sm text-slate-500">No term results have been published yet.</p>
          ) : (
            <div className="space-y-3">
              {trend.map((result) => {
                const graded = (result.subjects ?? []).filter((s) => subjectTotal(s) > 0);
                const avg = graded.length > 0 ? Math.round((graded.reduce((sum, s) => sum + subjectTotal(s), 0) / graded.length) * 10) / 10 : 0;
                return (
                  <div key={result.id} className="rounded-xl border border-slate-200 px-4 py-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-xs font-semibold text-slate-800">{result.session} · {result.term}</p>
                      <Badge tone={avg >= 70 ? 'green' : avg >= 50 ? 'blue' : 'orange'}>{avg > 0 ? `${avg} average · ${gradeLetter(avg)}` : 'Not graded'}</Badge>
                    </div>
                    <p className="mt-1 text-[11px] text-slate-500">
                      {graded.length} graded subject{graded.length === 1 ? '' : 's'}{result.published_at ? ` · Published ${formatPortalDateTime(result.published_at)}` : ''}
                    </p>
                  </div>
                );
              })}
              <Link href="/portal/results" className="inline-flex text-xs font-semibold text-brand-blue hover:underline">Open full results →</Link>
            </div>
          )}
        </Panel>

        <Panel title="Recent activity" description="Latest points entries and assignments for this student." collapsible>
          <ul className="space-y-2">
            {data.gradedAssignments.slice(0, 4).map((submission) => (
              <li key={submission.id} className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs">
                <span className="flex items-center gap-2 text-slate-700"><ClipboardCheck className="h-3.5 w-3.5 text-brand-blue" /> Assignment submitted</span>
                <span className="text-slate-500">{formatPortalDateTime(submission.submitted_at)}</span>
              </li>
            ))}
            {data.quizAttempts.slice(0, 4).map((attempt) => (
              <li key={attempt.id} className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs">
                <span className="flex items-center gap-2 text-slate-700"><FileQuestion className="h-3.5 w-3.5 text-brand-blue" /> Assessment attempt #{attempt.attempt_number}</span>
                <Badge tone="blue">{attempt.total > 0 ? `${Math.round((attempt.score / attempt.total) * 100)}%` : `${attempt.score}/${attempt.total}`}</Badge>
              </li>
            ))}
            {data.gradedAssignments.length === 0 && data.quizAttempts.length === 0 ? (
              <li className="text-sm text-slate-500">No assignment or assessment activity yet.</li>
            ) : null}
          </ul>
        </Panel>
      </div>
    </div>
  );
}

export default async function ProgressPage({ searchParams }: { searchParams: Promise<{ student?: string }> }) {
  const session = await requirePortal('progress');
  const role = session.profile.role;
  const family = isFamilyRole(role);
  const params = await searchParams;
  const supabase = await getPortalClient();

  const [studentsRes, pointsRes, attendanceRes, resultsRes, submissionsRes, attemptsRes, readingRes, characterRes] = await Promise.all([
    supabase.from('students').select('*').order('surname', { ascending: true }).order('first_name', { ascending: true }).limit(800),
    supabase.from('point_entries').select('*').limit(5000),
    supabase.from('attendance_records').select('*').limit(8000),
    supabase.from('term_results').select('*').order('published_at', { ascending: false }).limit(800),
    supabase.from('assignment_submissions').select('*').limit(3000),
    supabase.from('assessment_attempts').select('*').limit(3000),
    supabase.from('reading_submissions').select('*').limit(3000),
    supabase.from('character_entries').select('*').order('submitted_at', { ascending: false }).limit(1000),
  ]);

  const students = (studentsRes.data ?? []) as PortalStudent[];
  const points = (pointsRes.data ?? []) as PointEntry[];
  const attendance = (attendanceRes.data ?? []) as AttendanceRecord[];
  const results = (resultsRes.data ?? []) as TermResult[];
  const submissions = (submissionsRes.data ?? []) as AssignmentSubmission[];
  const attempts = (attemptsRes.data ?? []) as AssessmentAttempt[];
  const reading = (readingRes.data ?? []) as ReadingSubmission[];
  const character = (characterRes.data ?? []) as CharacterEntry[];

  if (students.length === 0) {
    return (
      <div>
        <PortalPageHeader title="Progress" description="A whole-child view of academic progress, attendance, behaviour points and learning activity." />
        <Panel>
          <EmptyState
            icon={<BarChart3 className="h-5 w-5" />}
            title={family ? 'No student is linked to your account' : 'No students enrolled yet'}
            description={family ? 'Please contact the school office so your child\'s record is linked to your portal account.' : 'Add students on the Students page to start tracking progress.'}
          >
            {!family ? <Link href="/portal/students" className="rounded-xl bg-brand-blue px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-blueDark">Students</Link> : null}
          </EmptyState>
        </Panel>
      </div>
    );
  }

  function build(student: PortalStudent): StudentProgress {
    const ownPoints = points.filter((p) => p.student_id === student.id);
    const ownAttendance = attendance.filter((a) => a.student_id === student.id);
    const ownResults = results.filter((r) => r.student_id === student.id);
    return {
      student,
      points: ownPoints.reduce((sum, p) => sum + Number(p.points || 0), 0),
      pointsEarned: ownPoints.filter((p) => p.points > 0).reduce((sum, p) => sum + Number(p.points), 0),
      pointsDeducted: Math.abs(ownPoints.filter((p) => p.points < 0).reduce((sum, p) => sum + Number(p.points), 0)),
      attendanceRate: attendanceRate(ownAttendance),
      attendanceDays: ownAttendance.length,
      resultsAvg: resultsAverage(ownResults),
      publishedResults: ownResults.filter((r) => r.published),
      assignmentsSubmitted: submissions.filter((s) => s.student_id === student.id).length,
      gradedAssignments: submissions.filter((s) => s.student_id === student.id && s.score !== null).sort((a, b) => b.submitted_at.localeCompare(a.submitted_at)),
      quizAttempts: attempts.filter((a) => a.student_id === student.id),
      readingSubmissions: reading.filter((r) => r.student_id === student.id),
      characterEntries: character.filter((c) => c.student_id === student.id),
    };
  }

  // ------------------------------------------------------------------
  // Family view
  // ------------------------------------------------------------------
  if (family) {
    const selected = params.student && students.some((s) => s.id === params.student) ? students.find((s) => s.id === params.student)! : students[0];
    const data = build(selected);
    return (
      <div>
        <PortalPageHeader
          title="Progress"
          description="A whole-child view of your child's published results, attendance, behaviour points and learning activity. Only records for children linked to your account are shown."
        />
        {students.length > 1 ? (
          <Panel className="mb-5">
            <form method="get" className="flex flex-wrap items-end gap-3">
              <Field label="Child" htmlFor="progress-student" className="min-w-[240px] flex-1">
                <select id="progress-student" name="student" defaultValue={selected.id} className="admin-input">
                  {students.map((s) => <option key={s.id} value={s.id}>{fullName(s)} · {s.class_name} · {s.admission_no}</option>)}
                </select>
              </Field>
              <button type="submit" className="inline-flex items-center gap-2 rounded-xl bg-brand-blue px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-blueDark">View progress</button>
            </form>
          </Panel>
        ) : null}

        <div className="mb-5 flex flex-wrap items-center gap-2">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-blueSoft text-brand-blue"><UserRound className="h-5 w-5" /></span>
          <div>
            <h2 className="font-heading text-lg font-bold text-slate-900">{fullName(selected)}</h2>
            <p className="text-xs text-slate-500">{selected.class_name} · Admission no {selected.admission_no}</p>
          </div>
        </div>

        <ProgressDetail data={data} />
        <p className="mt-5 text-[11px] leading-5 text-slate-400">
          Results only include those published by the school. Learning activity is updated as teachers mark work. {role === 'student' ? 'Keep going — every effort counts!' : 'Speak to your child\'s class teacher if you have questions about progress.'}
        </p>
      </div>
    );
  }

  // ------------------------------------------------------------------
  // Staff view
  // ------------------------------------------------------------------
  const selected = params.student && students.some((s) => s.id === params.student) ? students.find((s) => s.id === params.student)! : null;
  const rows = students.map(build);
  const schoolAvgPoints = Math.round(rows.reduce((sum, r) => sum + r.points, 0) / rows.length);
  const rates = rows.map((r) => r.attendanceRate).filter((v): v is number => v !== null);
  const schoolAttendance = rates.length > 0 ? Math.round(rates.reduce((a, b) => a + b, 0) / rates.length) : null;

  return (
    <div>
      <PortalPageHeader
        title="Progress"
        description="A whole-child overview across the school: points, attendance, results and learning activity. Select a student to see their full progress profile."
      />

      <div className="mb-6 grid grid-cols-2 gap-2 sm:gap-4 xl:grid-cols-4">
        <StatCard label="Students tracked" value={students.length} hint={`${students.filter((s) => s.status === 'active').length} active`} icon={<UserRound className="h-4 w-4" />} />
        <StatCard label="Average points" value={schoolAvgPoints} hint="Across all students" tone="gold" icon={<Award className="h-4 w-4" />} />
        <StatCard label="School attendance" value={schoolAttendance === null ? '—' : `${schoolAttendance}%`} hint="Present rate across recorded days" tone="green" icon={<CalendarCheck className="h-4 w-4" />} />
        <StatCard label="Graded learning evidence" value={submissions.length + attempts.length + reading.length} hint="Assignments, assessment attempts & reading responses" tone="blue" icon={<BarChart3 className="h-4 w-4" />} />
      </div>

      {selected ? (
        <div className="mb-8">
          <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="font-heading text-lg font-bold text-slate-900">{fullName(selected)} · {selected.class_name}</h2>
              <p className="text-xs text-slate-500">Admission no {selected.admission_no} · {selected.status}</p>
            </div>
            <Link href="/portal/progress" className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-600 transition hover:border-brand-blue hover:text-brand-blue">Close profile</Link>
          </div>
          <ProgressDetail data={build(selected)} />
        </div>
      ) : null}

      <Panel title="All students" description="Select View to open a student's detailed progress profile." collapsible>
        {rows.length === 0 ? (
          <EmptyState icon={<BarChart3 className="h-5 w-5" />} title="No students yet" description="Enrol students to start tracking progress." />
        ) : (
          <div className="overflow-x-auto rounded-xl sm:rounded-2xl border border-slate-200">
            <table className="w-full min-w-[900px] text-left text-xs">
              <thead className="bg-slate-50 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3">Student</th>
                  <th className="px-4 py-3">Class</th>
                  <th className="px-4 py-3 text-right">Points</th>
                  <th className="px-4 py-3 text-right">Attendance</th>
                  <th className="px-4 py-3 text-right">Results avg</th>
                  <th className="px-4 py-3 text-right">Assignments</th>
                  <th className="px-4 py-3 text-right">Assessments</th>
                  <th className="px-4 py-3 text-right">Reading</th>
                  <th className="px-4 py-3 text-right">Profile</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map((row) => (
                  <tr key={row.student.id} className={selected?.id === row.student.id ? 'bg-brand-blueSoft/30' : undefined}>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-800">{fullName(row.student)}</p>
                      <p className="text-[10px] text-slate-400">{row.student.admission_no}</p>
                    </td>
                    <td className="px-4 py-3 text-slate-600">{row.student.class_name}</td>
                    <td className="px-4 py-3 text-right font-semibold text-slate-800">{row.points}</td>
                    <td className="px-4 py-3 text-right text-slate-600">{row.attendanceRate === null ? '—' : `${row.attendanceRate}%`}</td>
                    <td className="px-4 py-3 text-right text-slate-600">{row.resultsAvg === null ? '—' : row.resultsAvg}</td>
                    <td className="px-4 py-3 text-right text-slate-600">{row.assignmentsSubmitted}</td>
                    <td className="px-4 py-3 text-right text-slate-600">{row.quizAttempts.length}</td>
                    <td className="px-4 py-3 text-right text-slate-600">{row.readingSubmissions.length}</td>
                    <td className="px-4 py-3 text-right">
                      <Link href={`/portal/progress?student=${row.student.id}`} className="inline-flex rounded-lg bg-brand-blue px-3 py-1.5 text-[11px] font-semibold text-white transition hover:bg-brand-blueDark">View</Link>
                    </td>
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
