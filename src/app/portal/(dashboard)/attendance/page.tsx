import Link from 'next/link';
import { CalendarCheck, CheckCircle2, TrendingUp, UserX } from 'lucide-react';
import { PortalPageHeader, Panel, Field, Badge, EmptyState, StatCard, Notice } from '@/components/portal/ui';
import { ActionForm } from '@/components/admin/ActionForm';
import { requirePortal } from '@/lib/portal/auth';
import { canManage, isFamilyRole } from '@/lib/portal/access';
import { getPortalClient } from '@/lib/portal/scoped-client';
import { getAcademicOptions } from '@/lib/portal/data';
import { formatPortalDate, fullName, todayISO } from '@/lib/portal/utils';
import { markAttendanceAction } from '@/actions/portal/records';
import type { AttendanceRecord, PortalStudent } from '@/lib/portal/types';

export const dynamic = 'force-dynamic';
const STATUSES = ['present', 'absent'] as const;
const STATUS_LABELS: Record<string, string> = { present: 'Present', absent: 'Absent' };
const STATUS_TONE: Record<string, 'green' | 'red'> = { present: 'green', absent: 'red' };

function AttendanceBadge({ status }: { status: string }) {
  // Defensive fallback for any legacy rows: attendance is Present or Absent only.
  const normalised = status === 'present' ? 'present' : 'absent';
  return <Badge tone={STATUS_TONE[normalised]}>{STATUS_LABELS[normalised]}</Badge>;
}

export default async function AttendancePage({
  searchParams,
}: {
  searchParams: Promise<{ class?: string; date?: string }>;
}) {
  const session = await requirePortal('attendance');
  const role = session.profile.role;
  const family = isFamilyRole(role);
  const canEdit = canManage(role, 'attendance');
  const params = await searchParams;
  const supabase = await getPortalClient();

  // --------------------------------------------------------------
  // Family view: own children's attendance history (RLS scoped)
  // --------------------------------------------------------------
  if (family) {
    const [studentsRes, recordsRes] = await Promise.all([
      supabase.from('students').select('*').order('first_name', { ascending: true }),
      supabase.from('attendance_records').select('*').order('date', { ascending: false }).limit(400),
    ]);
    const students = (studentsRes.data ?? []) as PortalStudent[];
    const records = (recordsRes.data ?? []) as AttendanceRecord[];
    const presentCount = records.filter((r) => r.status === 'present').length;
    const absentCount = records.length - presentCount;
    const rate = records.length > 0 ? Math.round((presentCount / records.length) * 100) : 0;

    return (
      <div>
        <PortalPageHeader title="Attendance" description="Attendance records marked by teachers for your children. Only your linked children's records are shown." />

        {students.length === 0 ? (
          <Panel><EmptyState icon={<CalendarCheck className="h-5 w-5" />} title="No student is linked to your account" description="Please contact the school office so your child's record is linked to your portal account." /></Panel>
        ) : (
          <>
            <div className="mb-6 grid grid-cols-2 gap-2 sm:gap-4 xl:grid-cols-4">
              <StatCard label="Days recorded" value={records.length} hint="Across all linked children" icon={<CalendarCheck className="h-4 w-4" />} />
              <StatCard label="Present" value={presentCount} hint="Days marked present" tone="green" icon={<CheckCircle2 className="h-4 w-4" />} />
              <StatCard label="Absent" value={absentCount} hint="Days marked absent" tone="orange" icon={<UserX className="h-4 w-4" />} />
              <StatCard label="Attendance rate" value={`${rate}%`} hint="Present ÷ days recorded" tone="gold" icon={<TrendingUp className="h-4 w-4" />} />
            </div>

            <div className="space-y-6">
              {students.map((student) => {
                const own = records.filter((r) => r.student_id === student.id);
                const ownPresent = own.filter((r) => r.status === 'present').length;
                const ownRate = own.length > 0 ? Math.round((ownPresent / own.length) * 100) : 0;
                return (
                  <Panel
                    key={student.id}
                    title={`${fullName(student)} · ${student.class_name}`}
                    description={`Admission no: ${student.admission_no}`}
                    actions={<Badge tone={ownRate >= 90 ? 'green' : ownRate >= 75 ? 'gold' : 'orange'}>{own.length > 0 ? `${ownRate}% present` : 'No records yet'}</Badge>}
                  >
                    {own.length === 0 ? (
                      <p className="text-sm text-slate-500">No attendance has been recorded for this student yet.</p>
                    ) : (
                      <div className="overflow-x-auto rounded-xl sm:rounded-2xl border border-slate-200">
                        <table className="w-full min-w-[420px] text-left text-xs">
                          <thead className="bg-slate-50 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                            <tr>
                              <th className="px-4 py-3">Date</th>
                              <th className="px-4 py-3">Class</th>
                              <th className="px-4 py-3">Status</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {own.slice(0, 60).map((record) => (
                              <tr key={record.id}>
                                <td className="px-4 py-3 font-semibold text-slate-800">{formatPortalDate(record.date)}</td>
                                <td className="px-4 py-3 text-slate-500">{record.class_name ?? student.class_name}</td>
                                <td className="px-4 py-3"><AttendanceBadge status={record.status} /></td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </Panel>
                );
              })}
            </div>
          </>
        )}
      </div>
    );
  }

  // --------------------------------------------------------------
  // Staff view (attendance managers only)
  // --------------------------------------------------------------
  if (!canEdit) {
    return (
      <Panel>
        <EmptyState icon={<CalendarCheck className="h-5 w-5" />} title="Attendance register" description="Attendance is marked by teachers and school administrators." />
      </Panel>
    );
  }

  const { classes } = await getAcademicOptions(supabase);
  const { data: allStudentsData } = await supabase.from('students').select('*').eq('status', 'active').order('surname', { ascending: true }).order('first_name', { ascending: true });
  const activeStudents = (allStudentsData ?? []) as PortalStudent[];
  const classOptions = Array.from(new Set([...classes.filter((c) => c.active).map((c) => c.name), ...activeStudents.map((s) => s.class_name)])).sort();
  const selectedClass = params.class && classOptions.includes(params.class) ? params.class : classOptions[0] ?? '';
  const selectedDate = /^\d{4}-\d{2}-\d{2}$/.test(params.date ?? '') ? (params.date as string) : todayISO();

  const classStudents = activeStudents.filter((s) => s.class_name === selectedClass);
  const classIds = classStudents.map((s) => s.id);

  const [existingRes, recentRes] = await Promise.all([
    classIds.length > 0
      ? supabase.from('attendance_records').select('*').eq('date', selectedDate).in('student_id', classIds)
      : Promise.resolve({ data: [] }),
    supabase.from('attendance_records').select('*').order('date', { ascending: false }).limit(40),
  ]);
  const existing = (existingRes.data ?? []) as AttendanceRecord[];
  const recent = (recentRes.data ?? []) as AttendanceRecord[];
  const statusByStudent = new Map(existing.map((r) => [r.student_id, r.status]));
  const studentMap = new Map(activeStudents.map((s) => [s.id, s]));
  const alreadyMarked = existing.length > 0;

  return (
    <div>
      <PortalPageHeader
        title="Attendance register"
        description="Choose a class and date to mark attendance. Saving again updates the existing record for that day."
      />

      <Panel className="mb-6">
        <form method="get" className="grid gap-3 sm:grid-cols-[1fr_200px_auto] sm:items-end">
          <Field label="Class" htmlFor="att-class">
            <select id="att-class" name="class" defaultValue={selectedClass} className="admin-input">
              {classOptions.length === 0 ? <option value="">No classes configured</option> : null}
              {classOptions.map((name) => <option key={name} value={name}>{name}</option>)}
            </select>
          </Field>
          <Field label="Date" htmlFor="att-date">
            <input id="att-date" name="date" type="date" defaultValue={selectedDate} className="admin-input" />
          </Field>
          <button type="submit" className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand-blue px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-blueDark">
            <CalendarCheck className="h-4 w-4" /> Load register
          </button>
        </form>
      </Panel>

      {classOptions.length === 0 ? (
        <Panel>
          <EmptyState icon={<CalendarCheck className="h-5 w-5" />} title="No classes or active students yet" description="Configure classes in Academic settings and enrol students first.">
            <Link href="/portal/academics" className="rounded-xl bg-brand-blue px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-blueDark">Academic settings</Link>
            <Link href="/portal/students" className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 hover:border-brand-blue hover:text-brand-blue">Students</Link>
          </EmptyState>
        </Panel>
      ) : classStudents.length === 0 ? (
        <Panel>
          <EmptyState icon={<CalendarCheck className="h-5 w-5" />} title={`No active students in ${selectedClass || 'this class'}`} description="Choose another class or enrol students into this class." />
        </Panel>
      ) : (
        <Panel
          title={`${selectedClass} · ${formatPortalDate(selectedDate, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}`}
          description={alreadyMarked ? 'Attendance has already been marked for this date. Adjust as needed and save to update.' : 'No attendance has been marked yet for this date.'}
        >
          {alreadyMarked ? <div className="mb-4"><Notice tone="blue">This register was already saved. Changes will replace the earlier record for each student.</Notice></div> : null}
          <ActionForm action={markAttendanceAction} submitLabel="Save attendance">
            <input type="hidden" name="class_name" value={selectedClass} />
            <input type="hidden" name="date" value={selectedDate} />
            <div className="overflow-x-auto rounded-xl sm:rounded-2xl border border-slate-200">
              <table className="w-full min-w-[560px] text-left text-xs">
                <thead className="bg-slate-50 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-4 py-3">#</th>
                    <th className="px-4 py-3">Student</th>
                    <th className="px-4 py-3">Admission no</th>
                    <th className="px-4 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {classStudents.map((student, index) => (
                    <tr key={student.id}>
                      <td className="px-4 py-2.5 text-slate-400">{index + 1}</td>
                      <td className="px-4 py-2.5 font-semibold text-slate-800">{fullName(student)}</td>
                      <td className="px-4 py-2.5 font-mono text-[11px] text-slate-500">{student.admission_no}</td>
                      <td className="px-4 py-2">
                        <select
                          name={`status_${student.id}`}
                          defaultValue={statusByStudent.get(student.id) ?? 'present'}
                          className="admin-input !w-auto !py-1.5 text-xs"
                          aria-label={`Attendance status for ${fullName(student)}`}
                        >
                          {STATUSES.map((status) => <option key={status} value={status}>{STATUS_LABELS[status]}</option>)}
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </ActionForm>
        </Panel>
      )}

      <Panel title="Recent attendance records" description="Latest 40 entries recorded across the school." className="mt-6" collapsible>
        {recent.length === 0 ? (
          <p className="text-sm text-slate-500">No attendance has been recorded yet. Mark your first register above.</p>
        ) : (
          <div className="overflow-x-auto rounded-xl sm:rounded-2xl border border-slate-200">
            <table className="w-full min-w-[640px] text-left text-xs">
              <thead className="bg-slate-50 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Student</th>
                  <th className="px-4 py-3">Class</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recent.map((record) => {
                  const student = studentMap.get(record.student_id);
                  return (
                    <tr key={record.id}>
                      <td className="px-4 py-3 font-semibold text-slate-800">{formatPortalDate(record.date)}</td>
                      <td className="px-4 py-3 text-slate-600">{student ? fullName(student) : 'Student'}</td>
                      <td className="px-4 py-3 text-slate-500">{record.class_name ?? student?.class_name ?? '—'}</td>
                      <td className="px-4 py-3"><AttendanceBadge status={record.status} /></td>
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
