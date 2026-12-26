import Link from 'next/link';
import { CalendarDays, Clock, MapPin, Plus, Trash2, UserRound } from 'lucide-react';
import { PortalPageHeader, Panel, Field, Badge, EmptyState } from '@/components/portal/ui';
import { ActionForm } from '@/components/admin/ActionForm';
import { requirePortal } from '@/lib/portal/auth';
import { canManage, isFamilyRole } from '@/lib/portal/access';
import { getPortalClient } from '@/lib/portal/scoped-client';
import { getAcademicOptions } from '@/lib/portal/data';
import { fullName } from '@/lib/portal/utils';
import { deleteTimetableSlotAction, saveTimetableSlotAction } from '@/actions/portal/records';
import type { PortalStudent, SchoolClass, Subject, TimetableSlot } from '@/lib/portal/types';

export const dynamic = 'force-dynamic';
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'] as const;
const deleteButton = 'inline-flex items-center gap-2 rounded-xl border border-red-200 bg-white px-3.5 py-2 text-xs font-semibold text-red-600 transition hover:bg-red-50';

function TimetableGrid({ slots }: { slots: TimetableSlot[] }) {
  return (
    <div className="grid gap-3 md:grid-cols-5">
      {DAYS.map((day) => {
        const entries = slots.filter((slot) => slot.day === day).sort((a, b) => a.start_time.localeCompare(b.start_time));
        return (
          <div key={day} className="rounded-xl sm:rounded-2xl border border-slate-200 bg-slate-50/50 p-3">
            <p className="mb-2 flex items-center gap-1.5 font-heading text-xs font-bold uppercase tracking-wide text-brand-blue">
              <CalendarDays className="h-3.5 w-3.5" /> {day}
            </p>
            {entries.length === 0 ? (
              <p className="rounded-xl border border-dashed border-slate-200 bg-white px-3 py-4 text-center text-[11px] text-slate-400">No lessons</p>
            ) : (
              <ul className="space-y-2">
                {entries.map((slot) => (
                  <li key={slot.id} className="rounded-xl border border-slate-200 bg-white px-3 py-2.5">
                    <p className="text-xs font-bold text-slate-800">{slot.subject}</p>
                    <p className="mt-0.5 flex items-center gap-1 text-[11px] text-slate-500">
                      <Clock className="h-3 w-3" /> {slot.start_time} – {slot.end_time}
                    </p>
                    {slot.teacher_name ? (
                      <p className="mt-0.5 flex items-center gap-1 text-[11px] text-slate-500">
                        <UserRound className="h-3 w-3" /> {slot.teacher_name}
                      </p>
                    ) : null}
                    {slot.room ? (
                      <p className="mt-0.5 flex items-center gap-1 text-[11px] text-slate-500">
                        <MapPin className="h-3 w-3" /> {slot.room}
                      </p>
                    ) : null}
                  </li>
                ))}
              </ul>
            )}
          </div>
        );
      })}
    </div>
  );
}

function SlotFields({
  item,
  classes,
  subjects,
}: {
  item?: TimetableSlot;
  classes: SchoolClass[];
  subjects: Subject[];
}) {
  const key = item?.id ?? 'new';
  return (
    <>
      <datalist id="classes-list">{classes.map((c) => <option key={c.id} value={c.name} />)}</datalist>
      <datalist id="subjects-list">{subjects.map((s) => <option key={s.id} value={s.name} />)}</datalist>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <Field label="Class *" htmlFor={`tt-class-${key}`}>
          <input inputMode="text" id={`tt-class-${key}`} name="class_name" list="classes-list" defaultValue={item?.class_name ?? ''} required maxLength={80} className="admin-input" placeholder="e.g. JSS 1" />
        </Field>
        <Field label="Day *" htmlFor={`tt-day-${key}`}>
          <select id={`tt-day-${key}`} name="day" defaultValue={item?.day ?? 'Monday'} className="admin-input">
            {DAYS.map((day) => <option key={day} value={day}>{day}</option>)}
          </select>
        </Field>
        <Field label="Subject or activity *" htmlFor={`tt-subject-${key}`}>
          <input inputMode="text" id={`tt-subject-${key}`} name="subject" list="subjects-list" defaultValue={item?.subject ?? ''} required maxLength={100} className="admin-input" placeholder="e.g. Mathematics" />
        </Field>
        <Field label="Start time *" htmlFor={`tt-start-${key}`}>
          <input id={`tt-start-${key}`} name="start_time" type="time" defaultValue={item?.start_time ?? '08:00'} required className="admin-input" />
        </Field>
        <Field label="End time *" htmlFor={`tt-end-${key}`}>
          <input id={`tt-end-${key}`} name="end_time" type="time" defaultValue={item?.end_time ?? '08:45'} required className="admin-input" />
        </Field>
        <Field label="Teacher (optional)" htmlFor={`tt-teacher-${key}`}>
          <input inputMode="text" id={`tt-teacher-${key}`} name="teacher_name" defaultValue={item?.teacher_name ?? ''} maxLength={100} className="admin-input" placeholder="Class teacher" />
        </Field>
        <Field label="Room (optional)" htmlFor={`tt-room-${key}`}>
          <input inputMode="text" id={`tt-room-${key}`} name="room" defaultValue={item?.room ?? ''} maxLength={60} className="admin-input" placeholder="e.g. Block A, Room 3" />
        </Field>
      </div>
    </>
  );
}

export default async function TimetablePage({ searchParams }: { searchParams: Promise<{ class?: string }> }) {
  const session = await requirePortal('timetable');
  const role = session.profile.role;
  const family = isFamilyRole(role);
  const canEdit = canManage(role, 'timetable');
  const params = await searchParams;
  const supabase = await getPortalClient();
  const { classes, subjects } = await getAcademicOptions(supabase);

  const [slotsRes, studentsRes] = await Promise.all([
    supabase.from('timetable_slots').select('*').order('class_name', { ascending: true }).order('start_time', { ascending: true }).limit(2000),
    family
      ? supabase.from('students').select('*').order('first_name', { ascending: true })
      : supabase.from('students').select('id, first_name, middle_name, surname, class_name, status').limit(800),
  ]);
  const slots = (slotsRes.data ?? []) as TimetableSlot[];
  const students = (studentsRes.data ?? []) as PortalStudent[];

  const familyClasses = Array.from(new Set(students.map((s) => s.class_name))).sort();
  const availableClasses = family
    ? familyClasses
    : Array.from(new Set([...classes.map((c) => c.name), ...slots.map((s) => s.class_name)])).sort();
  const selectedClass = params.class && availableClasses.includes(params.class) ? params.class : '';
  const visibleSlots = selectedClass ? slots.filter((s) => s.class_name === selectedClass) : slots;
  const groupedClasses = Array.from(new Set(visibleSlots.map((s) => s.class_name))).sort();

  return (
    <div>
      <PortalPageHeader
        title="Timetable"
        description={canEdit ? 'Build the weekly timetable for each class. Families see the timetable for their children\'s classes automatically.' : 'The weekly lesson timetable for each class.'}
        actions={
          family ? (
            <div className="flex flex-wrap gap-2">
              {familyClasses.map((name) => (
                <Badge key={name} tone="blue">{name}{students.filter((s) => s.class_name === name).length === 1 ? ` · ${fullName(students.find((s) => s.class_name === name)!)}` : ''}</Badge>
              ))}
            </div>
          ) : undefined
        }
      />

      <Panel className="mb-6">
        <form method="get" className="flex flex-wrap items-end gap-3">
          <Field label="Class" htmlFor="tt-filter-class" className="min-w-[220px] flex-1">
            <select id="tt-filter-class" name="class" defaultValue={selectedClass} className="admin-input">
              <option value="">All classes</option>
              {availableClasses.map((name) => <option key={name} value={name}>{name}</option>)}
            </select>
          </Field>
          <button type="submit" className="inline-flex items-center gap-2 rounded-xl bg-brand-blue px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-blueDark">Filter</button>
          {selectedClass ? <Link href="/portal/timetable" className="inline-flex items-center rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 hover:border-brand-blue hover:text-brand-blue">Clear</Link> : null}
        </form>
      </Panel>

      {canEdit ? (
        <details className="mb-6 rounded-xl sm:rounded-2xl border border-slate-200 bg-white shadow-sm" open={slots.length === 0}>
          <summary className="flex cursor-pointer list-none items-center gap-2 px-5 py-4 font-heading text-sm font-bold text-slate-900">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-blue text-white"><Plus className="h-4 w-4" /></span> Add a timetable period
          </summary>
          <div className="border-t border-slate-100 p-3 sm:p-5">
            <ActionForm action={saveTimetableSlotAction} submitLabel="Add to timetable" resetOnSuccess>
              <SlotFields classes={classes} subjects={subjects} />
            </ActionForm>
          </div>
        </details>
      ) : null}

      {visibleSlots.length === 0 ? (
        <Panel>
          <EmptyState
            icon={<CalendarDays className="h-5 w-5" />}
            title={selectedClass ? `No timetable for ${selectedClass} yet` : 'No timetable has been published yet'}
            description={canEdit ? 'Use the form above to add the first period. Lessons appear here grouped by class and day.' : 'The school has not published a timetable for this class yet. Please check back later.'}
          />
        </Panel>
      ) : (
        <div className="space-y-6">
          {groupedClasses.map((className) => (
            <Panel key={className} title={className} description={`${visibleSlots.filter((s) => s.class_name === className).length} periods per week`}>
              <TimetableGrid slots={visibleSlots.filter((s) => s.class_name === className)} />
            </Panel>
          ))}
        </div>
      )}

      {canEdit && slots.length > 0 ? (
        <Panel title="Manage timetable entries" description="Open an entry to edit its details or remove it from the timetable." className="mt-6">
          <div className="space-y-2">
            {slots.map((slot) => (
              <details key={slot.id} className="rounded-xl border border-slate-200">
                <summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-2 px-4 py-3 text-xs">
                  <span className="font-semibold text-slate-800">{slot.class_name} · {slot.day} · {slot.start_time}–{slot.end_time} · {slot.subject}</span>
                  <span className="text-slate-400">{slot.teacher_name || 'No teacher'}{slot.room ? ` · ${slot.room}` : ''}</span>
                </summary>
                <div className="border-t border-slate-100 p-3 sm:p-4">
                  <ActionForm action={saveTimetableSlotAction} submitLabel="Save changes">
                    <input type="hidden" name="id" value={slot.id} />
                    <SlotFields item={slot} classes={classes} subjects={subjects} />
                  </ActionForm>
                  <div className="mt-4 border-t border-slate-100 pt-4">
                    <ActionForm action={deleteTimetableSlotAction} submitLabel="Delete period" confirmText={`Delete ${slot.subject} on ${slot.day} at ${slot.start_time} for ${slot.class_name}?`} submitClassName={deleteButton}>
                      <input type="hidden" name="id" value={slot.id} />
                      <Trash2 className="h-3.5 w-3.5" />
                    </ActionForm>
                  </div>
                </div>
              </details>
            ))}
          </div>
        </Panel>
      ) : null}
    </div>
  );
}
