'use server';

import { revalidatePath } from 'next/cache';
import { requirePortalManageAction } from '@/lib/portal/auth';
import { getPortalClient } from '@/lib/portal/scoped-client';
import { optionalStr, str } from '@/lib/portal/form';
import type { ActionState } from '@/lib/types';
import { divisionForClass, type DivisionKey } from '@/lib/portal/division-shared';
import { getDivisionContext } from '@/lib/portal/division';

const STUDENT_STATUSES = ['active', 'graduated', 'transferred', 'withdrawn', 'suspended'];
const ADMISSION_STATUSES = ['new', 'contacted', 'under_review', 'assessment', 'offered', 'accepted', 'declined', 'closed'];

function friendly(error: { code?: string; message?: string } | null, fallback: string) {
  if (!error) return fallback;
  if (error.code === '23505' || /duplicate/i.test(error.message ?? '')) {
    return 'That admission number is already in use. Use a different admission number.';
  }
  console.error(fallback, error.message);
  return fallback;
}

function validDate(value: string | null) {
  if (!value) return null;
  return /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : null;
}

function studentPayload(fd: FormData) {
  return {
    admission_no: str(fd, 'admission_no'),
    first_name: str(fd, 'first_name'),
    middle_name: optionalStr(fd, 'middle_name'),
    surname: str(fd, 'surname'),
    gender: optionalStr(fd, 'gender'),
    date_of_birth: validDate(optionalStr(fd, 'date_of_birth')),
    class_name: str(fd, 'class_name'),
    division: divisionForClass(str(fd, 'class_name')),
    session_of_admission: optionalStr(fd, 'session_of_admission'),
    date_of_admission: validDate(optionalStr(fd, 'date_of_admission')),
    address: optionalStr(fd, 'address'),
    previous_school: optionalStr(fd, 'previous_school'),
    guardian_name: optionalStr(fd, 'guardian_name'),
    guardian_phone: optionalStr(fd, 'guardian_phone'),
    guardian_email: optionalStr(fd, 'guardian_email')?.toLowerCase() ?? null,
    emergency_contact_name: optionalStr(fd, 'emergency_contact_name'),
    emergency_contact_phone: optionalStr(fd, 'emergency_contact_phone'),
    medical_notes: optionalStr(fd, 'medical_notes'),
    status: str(fd, 'status') || 'active',
    notes: optionalStr(fd, 'notes'),
  };
}

function sectionError(active: 'all' | DivisionKey, derived: DivisionKey): string | null {
  if (active !== 'all' && derived !== active) {
    return active === 'nursery_primary'
      ? 'Choose a Nursery or Primary class for this student.'
      : 'Choose a High School class (JSS or SS) for this student.';
  }
  return null;
}

function validateStudent(payload: ReturnType<typeof studentPayload>): string | null {
  if (payload.admission_no.length < 2 || payload.admission_no.length > 40) return 'Enter a valid admission number.';
  if (payload.first_name.length < 1 || payload.surname.length < 1) return 'First name and surname are required.';
  if (!payload.class_name) return 'Select or enter the student’s class.';
  if (!STUDENT_STATUSES.includes(payload.status)) return 'Select a valid student status.';
  if (payload.gender && !['male', 'female'].includes(payload.gender)) return 'Select a valid gender.';
  if (payload.guardian_email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payload.guardian_email)) {
    return 'Enter a valid guardian email address.';
  }
  return null;
}

export async function createStudentAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const { session, error } = await requirePortalManageAction('students');
  if (error || !session) return { ok: false, message: error ?? 'Not allowed.' };
  const payload = studentPayload(fd);
  const invalid = validateStudent(payload);
  if (invalid) return { ok: false, message: invalid };
  const division = await getDivisionContext(session.profile);
  const mismatch = sectionError(division.active, payload.division);
  if (mismatch) return { ok: false, message: mismatch };

  const supabase = await getPortalClient();
  const { error: dbError } = await supabase.from('students').insert(payload);
  if (dbError) return { ok: false, message: friendly(dbError, 'Could not enrol the student.') };
  revalidatePath('/portal/students');
  revalidatePath('/portal');
  return { ok: true, message: `${payload.first_name} ${payload.surname} enrolled successfully.` };
}

export async function updateStudentAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const { session, error } = await requirePortalManageAction('students');
  if (error || !session) return { ok: false, message: error ?? 'Not allowed.' };
  const id = str(fd, 'id');
  if (!id) return { ok: false, message: 'Missing student.' };
  const payload = studentPayload(fd);
  const invalid = validateStudent(payload);
  if (invalid) return { ok: false, message: invalid };
  const division = await getDivisionContext(session.profile);
  const mismatch = sectionError(division.active, payload.division);
  if (mismatch) return { ok: false, message: mismatch };

  const supabase = await getPortalClient();
  const { error: dbError } = await supabase.from('students').update(payload).eq('id', id);
  if (dbError) return { ok: false, message: friendly(dbError, 'Could not update the student.') };
  revalidatePath('/portal/students');
  revalidatePath(`/portal/students/${id}`);
  return { ok: true, message: 'Student record updated.' };
}

export async function deleteStudentAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const { error } = await requirePortalManageAction('students');
  if (error) return { ok: false, message: error };
  const id = str(fd, 'id');
  if (!id) return { ok: false, message: 'Missing student.' };
  const supabase = await getPortalClient();
  const { error: dbError } = await supabase.from('students').delete().eq('id', id);
  if (dbError) return { ok: false, message: friendly(dbError, 'Could not delete the student.') };
  revalidatePath('/portal/students');
  return { ok: true, message: 'Student record deleted.' };
}

export async function linkGuardianAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const { error } = await requirePortalManageAction('students');
  if (error) return { ok: false, message: error };
  const student_id = str(fd, 'student_id');
  const profile_id = str(fd, 'profile_id');
  if (!student_id || !profile_id) return { ok: false, message: 'Select a parent account to link.' };

  const supabase = await getPortalClient();
  const { data: profile } = await supabase.from('profiles').select('id, role').eq('id', profile_id).maybeSingle();
  if (!profile || profile.role !== 'parent') return { ok: false, message: 'Choose a portal account with the Parent / Guardian role.' };

  const { error: dbError } = await supabase.from('student_guardians').upsert({
    student_id,
    profile_id,
    relationship: optionalStr(fd, 'relationship'),
  });
  if (dbError) return { ok: false, message: friendly(dbError, 'Could not link the guardian account.') };
  revalidatePath('/portal/students');
  return { ok: true, message: 'Parent account linked to this student.' };
}

export async function linkStudentLoginAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const { error } = await requirePortalManageAction('students');
  if (error) return { ok: false, message: error };
  const student_id = str(fd, 'student_id');
  const profile_id = str(fd, 'profile_id');
  if (!student_id || !profile_id) return { ok: false, message: 'Select a student login account to link.' };

  const supabase = await getPortalClient();
  const { data: profile } = await supabase.from('profiles').select('id, role').eq('id', profile_id).maybeSingle();
  if (!profile || profile.role !== 'student') return { ok: false, message: 'Choose a portal account with the Student role.' };

  const { data: student } = await supabase.from('students').select('id, profile_id').eq('id', student_id).maybeSingle();
  if (!student) return { ok: false, message: 'Student record not found.' };
  if (student.profile_id && student.profile_id !== profile_id) {
    return { ok: false, message: 'This student already has a linked student login. Unlink it first.' };
  }

  const { error: dbError } = await supabase.from('students').update({ profile_id }).eq('id', student_id);
  if (dbError) {
    if (dbError.code === '23505') return { ok: false, message: 'That student account is already linked to another student record.' };
    console.error('linkStudentLoginAction failed', dbError.message);
    return { ok: false, message: 'Could not link the student login.' };
  }
  revalidatePath('/portal/students');
  return { ok: true, message: 'Student login linked. The student can now see their own portal pages.' };
}

export async function unlinkStudentLoginAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const { error } = await requirePortalManageAction('students');
  if (error) return { ok: false, message: error };
  const student_id = str(fd, 'student_id');
  const profile_id = str(fd, 'profile_id');
  if (!student_id) return { ok: false, message: 'Missing student.' };

  const supabase = await getPortalClient();
  let query = supabase.from('students').update({ profile_id: null }).eq('id', student_id);
  if (profile_id) query = query.eq('profile_id', profile_id);
  const { error: dbError } = await query;
  if (dbError) {
    console.error('unlinkStudentLoginAction failed', dbError.message);
    return { ok: false, message: 'Could not remove the student login link.' };
  }
  revalidatePath('/portal/students');
  return { ok: true, message: 'Student login unlinked.' };
}

export async function unlinkGuardianAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const { error } = await requirePortalManageAction('students');
  if (error) return { ok: false, message: error };
  const student_id = str(fd, 'student_id');
  const profile_id = str(fd, 'profile_id');
  if (!student_id || !profile_id) return { ok: false, message: 'Missing link.' };
  const supabase = await getPortalClient();
  const { error: dbError } = await supabase
    .from('student_guardians')
    .delete()
    .eq('student_id', student_id)
    .eq('profile_id', profile_id);
  if (dbError) return { ok: false, message: friendly(dbError, 'Could not remove the guardian link.') };
  revalidatePath('/portal/students');
  return { ok: true, message: 'Guardian link removed.' };
}

export async function updateAdmissionAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const { error } = await requirePortalManageAction('admissions');
  if (error) return { ok: false, message: error };
  const id = str(fd, 'id');
  const status = str(fd, 'status');
  if (!id || !ADMISSION_STATUSES.includes(status)) return { ok: false, message: 'Select a valid pipeline stage.' };

  const supabase = await getPortalClient();
  const { error: dbError } = await supabase
    .from('admission_enquiries')
    .update({ status, admin_notes: optionalStr(fd, 'admin_notes') })
    .eq('id', id);
  if (dbError) return { ok: false, message: friendly(dbError, 'Could not update the application.') };
  revalidatePath('/portal/admissions');
  return { ok: true, message: 'Application updated.' };
}

export async function deleteAdmissionAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const { error } = await requirePortalManageAction('admissions');
  if (error) return { ok: false, message: error };
  const id = str(fd, 'id');
  if (!id) return { ok: false, message: 'Missing application.' };
  const supabase = await getPortalClient();
  const { error: dbError } = await supabase.from('admission_enquiries').delete().eq('id', id);
  if (dbError) return { ok: false, message: friendly(dbError, 'Could not delete the application.') };
  revalidatePath('/portal/admissions');
  return { ok: true, message: 'Application deleted.' };
}

export async function convertAdmissionAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const { error } = await requirePortalManageAction('admissions');
  if (error) return { ok: false, message: error };
  const enquiry_id = str(fd, 'enquiry_id');
  const admission_no = str(fd, 'admission_no');
  const first_name = str(fd, 'first_name');
  const surname = str(fd, 'surname');
  const class_name = str(fd, 'class_name');
  if (!enquiry_id) return { ok: false, message: 'Missing application.' };
  if (admission_no.length < 2) return { ok: false, message: 'Enter the admission number to assign.' };
  if (!first_name || !surname) return { ok: false, message: 'Enter the student’s first name and surname.' };
  if (!class_name) return { ok: false, message: 'Enter the class the student is being admitted into.' };

  const supabase = await getPortalClient();
  const { data: enquiry } = await supabase
    .from('admission_enquiries')
    .select('*')
    .eq('id', enquiry_id)
    .maybeSingle();
  if (!enquiry) return { ok: false, message: 'Application not found.' };

  const { data: settings } = await supabase.from('portal_settings').select('current_session').eq('id', 1).maybeSingle();
  const today = new Date().toISOString().slice(0, 10);
  const { error: insertError } = await supabase.from('students').insert({
    admission_no,
    first_name,
    surname,
    class_name,
    gender: optionalStr(fd, 'gender'),
    date_of_birth: validDate(optionalStr(fd, 'date_of_birth')),
    session_of_admission: optionalStr(fd, 'session_of_admission') ?? settings?.current_session ?? null,
    date_of_admission: today,
    guardian_name: optionalStr(fd, 'guardian_name') ?? enquiry.parent_name,
    guardian_phone: optionalStr(fd, 'guardian_phone') ?? enquiry.phone,
    guardian_email: optionalStr(fd, 'guardian_email')?.toLowerCase() ?? (enquiry.email ? String(enquiry.email).toLowerCase() : null),
    address: optionalStr(fd, 'address'),
    status: 'active',
    notes: `Admitted from website enquiry on ${today}.`,
  });
  if (insertError) return { ok: false, message: friendly(insertError, 'Could not create the student record.') };

  const note = [enquiry.admin_notes, `Admitted as ${admission_no} (${class_name}) on ${today}.`].filter(Boolean).join('\n');
  await supabase.from('admission_enquiries').update({ status: 'accepted', admin_notes: note }).eq('id', enquiry_id);

  revalidatePath('/portal/admissions');
  revalidatePath('/portal/students');
  return { ok: true, message: `${first_name} ${surname} admitted with admission number ${admission_no}.` };
}
