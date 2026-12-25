'use server';

import { revalidatePath } from 'next/cache';
import { requirePortalManageAction } from '@/lib/portal/auth';
import { getPortalClient } from '@/lib/portal/scoped-client';
import { int, optionalStr, str } from '@/lib/portal/form';
import type { ActionState } from '@/lib/types';
import type { SubjectResult } from '@/lib/portal/types';

const ATTENDANCE_STATUSES = ['present', 'absent', 'late'];
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
const AUDIENCES = ['everyone', 'parents', 'students', 'staff'];
const MESSAGE_STATUSES = ['new', 'read', 'replied', 'closed'];

function friendly(error: { code?: string; message?: string } | null, fallback: string) {
  if (!error) return fallback;
  if (error.code === '23505' || /duplicate/i.test(error.message ?? '')) return 'This record already exists.';
  console.error(fallback, error.message);
  return fallback;
}

function toIsoOrNow(value: string | null) {
  if (!value) return new Date().toISOString();
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? new Date().toISOString() : date.toISOString();
}

function parseSubjectResults(raw: string): SubjectResult[] {
  let data: unknown;
  try {
    data = JSON.parse(raw || '[]');
  } catch {
    return [];
  }
  if (!Array.isArray(data)) return [];
  const parsed: SubjectResult[] = [];
  for (const item of data) {
    if (!item || typeof item !== 'object') continue;
    const record = item as Record<string, unknown>;
    const subject = String(record.subject ?? '').trim();
    if (!subject) continue;
    const cleanNumber = (value: unknown) => {
      if (value === null || value === undefined || value === '') return undefined;
      const n = Number(value);
      return Number.isFinite(n) ? Math.max(0, Math.min(100, Math.round(n * 100) / 100)) : undefined;
    };
    parsed.push({
      subject: subject.slice(0, 120),
      ca1: cleanNumber(record.ca1),
      ca2: cleanNumber(record.ca2),
      ca3: cleanNumber(record.ca3),
      exam: cleanNumber(record.exam),
    });
  }
  return parsed.slice(0, 40);
}

// ---------------------------------------------------------------------------
// Term results
// ---------------------------------------------------------------------------
export async function saveResultAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const { session, error } = await requirePortalManageAction('results');
  if (error || !session) return { ok: false, message: error ?? 'Not allowed.' };
  const id = optionalStr(fd, 'id');
  const student_id = str(fd, 'student_id');
  const session_name = str(fd, 'session');
  const term = str(fd, 'term');
  const published = fd.get('published') === 'on';
  const subjects = parseSubjectResults(str(fd, 'subjects'));
  if (!student_id) return { ok: false, message: 'Select a student.' };
  if (!/^\d{4}\s*\/\s*\d{4}$/.test(session_name)) return { ok: false, message: 'Enter the session as 2026/2027.' };
  if (!['First Term', 'Second Term', 'Third Term'].includes(term)) return { ok: false, message: 'Select a term.' };
  if (subjects.length === 0) return { ok: false, message: 'Add at least one subject result.' };

  const supabase = await getPortalClient();
  const { data: student } = await supabase.from('students').select('class_name').eq('id', student_id).maybeSingle();
  if (!student) return { ok: false, message: 'Student not found.' };

  if (id) {
    const { data: existing } = await supabase.from('term_results').select('published_at').eq('id', id).maybeSingle();
    const { error: dbError } = await supabase
      .from('term_results')
      .update({
        student_id,
        session: session_name.replace(/\s+/g, ''),
        term,
        class_name: student.class_name,
        subjects,
        published,
        published_at: published ? existing?.published_at ?? new Date().toISOString() : null,
        teacher_comment: optionalStr(fd, 'teacher_comment'),
      })
      .eq('id', id);
    if (dbError) return { ok: false, message: friendly(dbError, 'Could not update the result.') };
  } else {
    const { error: dbError } = await supabase.from('term_results').insert({
      student_id,
      session: session_name.replace(/\s+/g, ''),
      term,
      class_name: student.class_name,
      subjects,
      published,
      published_at: published ? new Date().toISOString() : null,
      teacher_comment: optionalStr(fd, 'teacher_comment'),
      created_by: session.user.id,
    });
    if (dbError) {
      if (dbError.code === '23505') {
        return { ok: false, message: 'A result already exists for this student, session and term. Edit the existing result instead.' };
      }
      return { ok: false, message: friendly(dbError, 'Could not save the result.') };
    }
  }
  revalidatePath('/portal/results');
  return { ok: true, message: published ? 'Result saved and published.' : 'Result saved as draft.' };
}

export async function setResultPublishedAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const { error } = await requirePortalManageAction('results');
  if (error) return { ok: false, message: error };
  const id = str(fd, 'id');
  const published = str(fd, 'published') === 'true';
  if (!id) return { ok: false, message: 'Missing result.' };
  const supabase = await getPortalClient();
  const { error: dbError } = await supabase
    .from('term_results')
    .update({ published, published_at: published ? new Date().toISOString() : null })
    .eq('id', id);
  if (dbError) return { ok: false, message: friendly(dbError, 'Could not update the result.') };
  revalidatePath('/portal/results');
  return { ok: true, message: published ? 'Result published to the family.' : 'Result unpublished.' };
}

export async function deleteResultAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const { error } = await requirePortalManageAction('results');
  if (error) return { ok: false, message: error };
  const id = str(fd, 'id');
  if (!id) return { ok: false, message: 'Missing result.' };
  const supabase = await getPortalClient();
  const { error: dbError } = await supabase.from('term_results').delete().eq('id', id);
  if (dbError) return { ok: false, message: friendly(dbError, 'Could not delete the result.') };
  revalidatePath('/portal/results');
  return { ok: true, message: 'Result deleted.' };
}

// ---------------------------------------------------------------------------
// Attendance
// ---------------------------------------------------------------------------
export async function markAttendanceAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const { session, error } = await requirePortalManageAction('attendance');
  if (error || !session) return { ok: false, message: error ?? 'Not allowed.' };
  const class_name = str(fd, 'class_name');
  const date = str(fd, 'date');
  if (!class_name) return { ok: false, message: 'Select a class.' };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return { ok: false, message: 'Select a valid date.' };

  const rows: { student_id: string; date: string; status: string; class_name: string; marked_by: string }[] = [];
  for (const [key, value] of fd.entries()) {
    if (!key.startsWith('status_')) continue;
    const student_id = key.slice('status_'.length);
    const status = String(value);
    if (student_id && ATTENDANCE_STATUSES.includes(status)) {
      rows.push({ student_id, date, status, class_name, marked_by: session.user.id });
    }
  }
  if (rows.length === 0) return { ok: false, message: 'No attendance entries were submitted.' };

  const supabase = await getPortalClient();
  const { error: dbError } = await supabase.from('attendance_records').upsert(rows, { onConflict: 'student_id,date' });
  if (dbError) return { ok: false, message: friendly(dbError, 'Could not save attendance.') };
  revalidatePath('/portal/attendance');
  return { ok: true, message: `Attendance saved for ${rows.length} student${rows.length === 1 ? '' : 's'} on ${date}.` };
}

// ---------------------------------------------------------------------------
// Timetable
// ---------------------------------------------------------------------------
export async function saveTimetableSlotAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const { session, error } = await requirePortalManageAction('timetable');
  if (error || !session) return { ok: false, message: error ?? 'Not allowed.' };
  const id = optionalStr(fd, 'id');
  const class_name = str(fd, 'class_name');
  const day = str(fd, 'day');
  const start_time = str(fd, 'start_time');
  const end_time = str(fd, 'end_time');
  const subject = str(fd, 'subject');
  if (!class_name) return { ok: false, message: 'Select a class.' };
  if (!DAYS.includes(day)) return { ok: false, message: 'Select a weekday (Monday–Friday).' };
  if (!/^\d{2}:\d{2}$/.test(start_time) || !/^\d{2}:\d{2}$/.test(end_time)) return { ok: false, message: 'Enter start and end times.' };
  if (start_time >= end_time) return { ok: false, message: 'The end time must be after the start time.' };
  if (!subject) return { ok: false, message: 'Enter the subject or activity.' };

  const payload = {
    class_name,
    day,
    start_time,
    end_time,
    subject,
    teacher_name: optionalStr(fd, 'teacher_name'),
    room: optionalStr(fd, 'room'),
  };
  const supabase = await getPortalClient();
  const result = id
    ? await supabase.from('timetable_slots').update(payload).eq('id', id)
    : await supabase.from('timetable_slots').insert({ ...payload, created_by: session.user.id });
  if (result.error) return { ok: false, message: friendly(result.error, 'Could not save the timetable entry.') };
  revalidatePath('/portal/timetable');
  return { ok: true, message: id ? 'Timetable entry updated.' : 'Timetable entry added.' };
}

export async function deleteTimetableSlotAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const { error } = await requirePortalManageAction('timetable');
  if (error) return { ok: false, message: error };
  const id = str(fd, 'id');
  if (!id) return { ok: false, message: 'Missing timetable entry.' };
  const supabase = await getPortalClient();
  const { error: dbError } = await supabase.from('timetable_slots').delete().eq('id', id);
  if (dbError) return { ok: false, message: friendly(dbError, 'Could not delete the timetable entry.') };
  revalidatePath('/portal/timetable');
  return { ok: true, message: 'Timetable entry deleted.' };
}

// ---------------------------------------------------------------------------
// Portal announcements
// ---------------------------------------------------------------------------
export async function saveAnnouncementAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const { session, error } = await requirePortalManageAction('announcements');
  if (error || !session) return { ok: false, message: error ?? 'Not allowed.' };
  const id = optionalStr(fd, 'id');
  const title = str(fd, 'title');
  const body = str(fd, 'body');
  const audience = str(fd, 'audience') || 'everyone';
  if (title.length < 2 || title.length > 180) return { ok: false, message: 'Enter a title (2–180 characters).' };
  if (body.length < 2 || body.length > 8000) return { ok: false, message: 'Enter the announcement message.' };
  if (!AUDIENCES.includes(audience)) return { ok: false, message: 'Select an audience.' };

  const payload = {
    title,
    body,
    audience,
    class_name: optionalStr(fd, 'class_name'),
    category: optionalStr(fd, 'category'),
    author_name: optionalStr(fd, 'author_name') ?? session.profile.full_name ?? null,
    published_at: toIsoOrNow(optionalStr(fd, 'published_at')),
  };
  const supabase = await getPortalClient();
  const result = id
    ? await supabase.from('portal_announcements').update(payload).eq('id', id)
    : await supabase.from('portal_announcements').insert({ ...payload, created_by: session.user.id });
  if (result.error) return { ok: false, message: friendly(result.error, 'Could not save the announcement.') };
  revalidatePath('/portal/announcements');
  revalidatePath('/portal');
  return { ok: true, message: id ? 'Announcement updated.' : 'Announcement published.' };
}

export async function deleteAnnouncementAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const { error } = await requirePortalManageAction('announcements');
  if (error) return { ok: false, message: error };
  const id = str(fd, 'id');
  if (!id) return { ok: false, message: 'Missing announcement.' };
  const supabase = await getPortalClient();
  const { error: dbError } = await supabase.from('portal_announcements').delete().eq('id', id);
  if (dbError) return { ok: false, message: friendly(dbError, 'Could not delete the announcement.') };
  revalidatePath('/portal/announcements');
  return { ok: true, message: 'Announcement deleted.' };
}

// ---------------------------------------------------------------------------
// Contact messages (portal inbox)
// ---------------------------------------------------------------------------
export async function updateContactMessageAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const { error } = await requirePortalManageAction('messages');
  if (error) return { ok: false, message: error };
  const id = str(fd, 'id');
  const status = str(fd, 'status');
  if (!id || !MESSAGE_STATUSES.includes(status)) return { ok: false, message: 'Select a valid message status.' };
  const supabase = await getPortalClient();
  const { error: dbError } = await supabase.from('contact_messages').update({ status }).eq('id', id);
  if (dbError) return { ok: false, message: friendly(dbError, 'Could not update the message.') };
  revalidatePath('/portal/messages');
  return { ok: true, message: 'Message status updated.' };
}

export async function deleteContactMessageAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const { error } = await requirePortalManageAction('messages');
  if (error) return { ok: false, message: error };
  const id = str(fd, 'id');
  if (!id) return { ok: false, message: 'Missing message.' };
  const supabase = await getPortalClient();
  const { error: dbError } = await supabase.from('contact_messages').delete().eq('id', id);
  if (dbError) return { ok: false, message: friendly(dbError, 'Could not delete the message.') };
  revalidatePath('/portal/messages');
  return { ok: true, message: 'Message deleted.' };
}
