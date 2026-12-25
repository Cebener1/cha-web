'use server';

import { revalidatePath } from 'next/cache';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { ActionState } from '@/lib/types';
import { requirePortalManageAction } from '@/lib/portal/auth';
import { createAdminClient } from '@/lib/supabase/admin';
import { getPortalClient } from '@/lib/portal/scoped-client';
import { checked, optionalStr, str } from '@/lib/portal/form';
import { parseQuestions, autoGrade, sanitiseQuestionsForStudent } from '@/lib/portal/grading';
import type { Assessment, Assignment, LearningQuestion } from '@/lib/portal/types';

const MATERIAL_TYPES = ['note', 'video', 'assignment', 'quiz', 'practice_test', 'cbt'];
const QUESTION_TYPES = ['multiple_choice', 'true_false', 'fill_gap', 'short_answer', 'calculation', 'essay'];

function friendly(error: { code?: string; message?: string } | null, fallback: string) {
  if (!error) return fallback;
  if (error.code === '23505') return 'This record already exists.';
  console.error(fallback, error.message);
  return fallback;
}

function safeLink(value: string | null) {
  if (!value) return null;
  if (value.startsWith('/') || value.startsWith('https://') || value.startsWith('http://')) return value;
  return null;
}

function toIsoOrNull(value: string | null) {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

function answersFromForm(fd: FormData, questions: LearningQuestion[]) {
  const answers: Record<string, string> = {};
  for (const q of questions) {
    answers[q.id] = str(fd, `q_${q.id}`);
  }
  return answers;
}

async function linkedStudent(supabase: SupabaseClient, studentId: string) {
  const { data } = await supabase.from('students').select('id, first_name, surname, class_name, profile_id').eq('id', studentId).maybeSingle();
  return data as { id: string; first_name: string; surname: string; class_name: string; profile_id: string | null } | null;
}

// ---------------------------------------------------------------------------
// Learning materials (LMS)
// ---------------------------------------------------------------------------
export async function saveLearningMaterialAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const { session, error } = await requirePortalManageAction('lms');
  if (error || !session) return { ok: false, message: error ?? 'Not allowed.' };
  const id = optionalStr(fd, 'id');
  const title = str(fd, 'title');
  const material_type = str(fd, 'material_type');
  const link = optionalStr(fd, 'link');
  if (title.length < 2 || title.length > 180) return { ok: false, message: 'Enter a title (2–180 characters).' };
  if (!MATERIAL_TYPES.includes(material_type)) return { ok: false, message: 'Select a valid material type.' };
  if (link && !safeLink(link)) return { ok: false, message: 'Links must start with http://, https:// or /.' };

  const payload = {
    title,
    description: optionalStr(fd, 'description'),
    material_type,
    subject: optionalStr(fd, 'subject'),
    class_name: optionalStr(fd, 'class_name'),
    due_date: optionalStr(fd, 'due_date') || null,
    link: safeLink(link),
    published: checked(fd, 'published'),
  };
  const supabase = await getPortalClient();
  const result = id
    ? await supabase.from('learning_materials').update(payload).eq('id', id)
    : await supabase.from('learning_materials').insert({ ...payload, created_by: session.user.id });
  if (result.error) return { ok: false, message: friendly(result.error, 'Could not save the learning material.') };
  revalidatePath('/portal/lms');
  return { ok: true, message: id ? 'Learning material updated.' : 'Learning material published.' };
}

export async function deleteLearningMaterialAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const { error } = await requirePortalManageAction('lms');
  if (error) return { ok: false, message: error };
  const id = str(fd, 'id');
  if (!id) return { ok: false, message: 'Missing material.' };
  const supabase = await getPortalClient();
  const { error: dbError } = await supabase.from('learning_materials').delete().eq('id', id);
  if (dbError) return { ok: false, message: friendly(dbError, 'Could not delete the material.') };
  revalidatePath('/portal/lms');
  return { ok: true, message: 'Learning material deleted.' };
}

// ---------------------------------------------------------------------------
// Assignments
// ---------------------------------------------------------------------------
export async function saveAssignmentAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const { session, error } = await requirePortalManageAction('assignments');
  if (error || !session) return { ok: false, message: error ?? 'Not allowed.' };
  const id = optionalStr(fd, 'id');
  const title = str(fd, 'title');
  const class_name = str(fd, 'class_name');
  const points = Math.trunc(Number(str(fd, 'points') || '0'));
  const questions = parseQuestions(JSON.parse(str(fd, 'questions') || '[]'));
  if (title.length < 2 || title.length > 180) return { ok: false, message: 'Enter an assignment title.' };
  if (!class_name) return { ok: false, message: 'Select the class that should receive this assignment.' };
  if (!Number.isFinite(points) || points < 0 || points > 10000) return { ok: false, message: 'Enter valid total points (0 or more).' };
  const due_date = toIsoOrNull(optionalStr(fd, 'due_date'));

  const payload = {
    title,
    instructions: optionalStr(fd, 'instructions'),
    subject: optionalStr(fd, 'subject'),
    class_name,
    teacher_name: optionalStr(fd, 'teacher_name') ?? session.profile.full_name ?? null,
    due_date,
    points,
    allow_file_upload: checked(fd, 'allow_file_upload'),
    published: checked(fd, 'published'),
    questions,
  };
  const supabase = await getPortalClient();
  const result = id
    ? await supabase.from('assignments').update(payload).eq('id', id)
    : await supabase.from('assignments').insert({ ...payload, created_by: session.user.id });
  if (result.error) return { ok: false, message: friendly(result.error, 'Could not save the assignment.') };
  revalidatePath('/portal/assignments');
  return { ok: true, message: id ? 'Assignment updated.' : 'Assignment created.' };
}

export async function deleteAssignmentAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const { error } = await requirePortalManageAction('assignments');
  if (error) return { ok: false, message: error };
  const id = str(fd, 'id');
  if (!id) return { ok: false, message: 'Missing assignment.' };
  const supabase = await getPortalClient();
  const { error: dbError } = await supabase.from('assignments').delete().eq('id', id);
  if (dbError) return { ok: false, message: friendly(dbError, 'Could not delete the assignment.') };
  revalidatePath('/portal/assignments');
  return { ok: true, message: 'Assignment deleted.' };
}

export async function gradeSubmissionAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const { session, error } = await requirePortalManageAction('assignments');
  if (error || !session) return { ok: false, message: error ?? 'Not allowed.' };
  const id = str(fd, 'id');
  const scoreRaw = str(fd, 'score');
  const score = scoreRaw === '' ? null : Number(scoreRaw);
  if (!id) return { ok: false, message: 'Missing submission.' };
  if (score !== null && (!Number.isFinite(score) || score < 0 || score > 10000)) {
    return { ok: false, message: 'Enter a valid score (0 or more).' };
  }
  const admin = createAdminClient();
  const { error: dbError } = await admin
    .from('assignment_submissions')
    .update({
      score,
      feedback: optionalStr(fd, 'feedback'),
      graded_at: new Date().toISOString(),
      graded_by: session.user.id,
    })
    .eq('id', id);
  if (dbError) return { ok: false, message: friendly(dbError, 'Could not grade the submission.') };
  revalidatePath('/portal/assignments');
  return { ok: true, message: 'Submission grade saved.' };
}

export async function submitAssignmentStudentAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const supabase = await getPortalClient();
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) return { ok: false, message: 'You must be signed in.' };
  const { data: profile } = await supabase.from('profiles').select('role').eq('id', userData.user.id).maybeSingle();
  if (profile?.role !== 'student') return { ok: false, message: 'Only students can submit assignments.' };

  const assignment_id = str(fd, 'assignment_id');
  const student_id = str(fd, 'student_id');
  if (!assignment_id || !student_id) return { ok: false, message: 'Missing assignment or student.' };
  const student = await linkedStudent(supabase, student_id);
  if (!student) return { ok: false, message: 'This student record is not linked to your account.' };

  const { data: assignmentData } = await supabase.from('assignments').select('*').eq('id', assignment_id).maybeSingle();
  const assignment = assignmentData as Assignment | null;
  if (!assignment || !assignment.published) return { ok: false, message: 'This assignment is not available.' };
  if (assignment.class_name !== student.class_name) return { ok: false, message: 'This assignment is not for your class.' };
  if (assignment.due_date && new Date(assignment.due_date).getTime() < Date.now()) {
    return { ok: false, message: 'The deadline for this assignment has passed. Contact your teacher.' };
  }
  const file_url = optionalStr(fd, 'file_url');
  if (file_url && !safeLink(file_url)) return { ok: false, message: 'File links must start with http:// or https://.' };
  if (file_url && !assignment.allow_file_upload) return { ok: false, message: 'This assignment does not accept file links.' };

  const questions = parseQuestions(assignment.questions);
  const answers = answersFromForm(fd, questions);
  const hasAutoMarked = questions.some((q) => q.type !== 'essay' && String(q.answer ?? '').trim() !== '');
  const graded = autoGrade(questions, answers);

  // Writes go through the service-role client after the checks above; the RLS
  // policies deliberately block direct student writes from the browser.
  const admin = createAdminClient();
  const supabaseResult = await admin.from('assignment_submissions').upsert(
    {
      assignment_id,
      student_id,
      answers,
      file_url,
      score: hasAutoMarked ? graded.score : null,
      submitted_at: new Date().toISOString(),
    },
    { onConflict: 'assignment_id,student_id' },
  );
  if (supabaseResult.error) return { ok: false, message: friendly(supabaseResult.error, 'Could not submit the assignment.') };

  revalidatePath(`/portal/assignments/${assignment_id}`);
  revalidatePath('/portal/assignments');
  revalidatePath('/portal/progress');
  return {
    ok: true,
    message: hasAutoMarked
      ? `Assignment submitted. Auto-marked score: ${graded.score} of ${graded.total || assignment.points || 0}. Your teacher may review it.`
      : 'Assignment submitted. Your teacher will grade it.',
  };
}

// ---------------------------------------------------------------------------
// Assessments: weekly quizzes and CBT tests
// ---------------------------------------------------------------------------
export async function saveAssessmentAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const { session, error } = await requirePortalManageAction('quizzes');
  if (error || !session) return { ok: false, message: error ?? 'Not allowed.' };
  const kind = str(fd, 'kind');
  if (!['quiz', 'cbt'].includes(kind)) return { ok: false, message: 'Invalid assessment type.' };
  const id = optionalStr(fd, 'id');
  const title = str(fd, 'title');
  const class_name = str(fd, 'class_name');
  if (title.length < 2 || title.length > 180) return { ok: false, message: 'Enter a title.' };
  if (!class_name) return { ok: false, message: 'Select a class.' };

  let rawQuestions: unknown = [];
  try {
    rawQuestions = JSON.parse(str(fd, 'questions') || '[]');
  } catch {
    return { ok: false, message: 'Questions could not be read. Please rebuild them.' };
  }
  const questions = parseQuestions(rawQuestions);
  if (questions.length === 0) return { ok: false, message: 'Add at least one question.' };
  if (questions.length > 100) return { ok: false, message: 'A maximum of 100 questions is allowed.' };

  const duration = Math.trunc(Number(str(fd, 'duration_minutes') || '30'));
  const pass = Math.trunc(Number(str(fd, 'pass_mark') || '50'));
  const attempts = Math.trunc(Number(str(fd, 'attempts_allowed') || '1'));
  if (!Number.isFinite(duration) || duration < 1 || duration > 300) return { ok: false, message: 'Duration must be between 1 and 300 minutes.' };
  if (!Number.isFinite(pass) || pass < 0 || pass > 100) return { ok: false, message: 'Pass mark must be between 0 and 100.' };
  if (!Number.isFinite(attempts) || attempts < 1 || attempts > 20) return { ok: false, message: 'Attempts allowed must be between 1 and 20.' };

  const opens_at = toIsoOrNull(optionalStr(fd, 'opens_at'));
  const closes_at = toIsoOrNull(optionalStr(fd, 'closes_at'));
  if (opens_at && closes_at && new Date(closes_at).getTime() <= new Date(opens_at).getTime()) {
    return { ok: false, message: 'Closing time must be after the opening time.' };
  }

  const payload = {
    kind,
    title,
    instructions: optionalStr(fd, 'instructions'),
    subject: optionalStr(fd, 'subject'),
    class_name,
    session: optionalStr(fd, 'session'),
    term: optionalStr(fd, 'term'),
    opens_at,
    closes_at,
    duration_minutes: duration,
    pass_mark: pass,
    attempts_allowed: attempts,
    shuffle_questions: checked(fd, 'shuffle_questions'),
    shuffle_options: checked(fd, 'shuffle_options'),
    show_score_immediately: checked(fd, 'show_score_immediately'),
    published: checked(fd, 'published'),
    questions,
  };
  const supabase = await getPortalClient();
  const result = id
    ? await supabase.from('assessments').update(payload).eq('id', id)
    : await supabase.from('assessments').insert({ ...payload, created_by: session.user.id });
  if (result.error) return { ok: false, message: friendly(result.error, 'Could not save the assessment.') };
  revalidatePath('/portal/quizzes');
  revalidatePath('/portal/cbt');
  return { ok: true, message: id ? 'Assessment updated.' : `${kind === 'cbt' ? 'CBT test' : 'Quiz'} created.` };
}

export async function deleteAssessmentAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const { error } = await requirePortalManageAction('quizzes');
  if (error) return { ok: false, message: error };
  const id = str(fd, 'id');
  if (!id) return { ok: false, message: 'Missing assessment.' };
  const supabase = await getPortalClient();
  const { error: dbError } = await supabase.from('assessments').delete().eq('id', id);
  if (dbError) return { ok: false, message: friendly(dbError, 'Could not delete the assessment.') };
  revalidatePath('/portal/quizzes');
  revalidatePath('/portal/cbt');
  return { ok: true, message: 'Assessment deleted.' };
}

export async function deleteAttemptAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const { error } = await requirePortalManageAction('quizzes');
  if (error) return { ok: false, message: error };
  const id = str(fd, 'id');
  if (!id) return { ok: false, message: 'Missing attempt.' };
  const supabase = await getPortalClient();
  const { error: dbError } = await supabase.from('assessment_attempts').delete().eq('id', id);
  if (dbError) return { ok: false, message: friendly(dbError, 'Could not delete the attempt.') };
  revalidatePath('/portal/quizzes');
  revalidatePath('/portal/cbt');
  return { ok: true, message: 'Attempt deleted. The student may retake the assessment if attempts remain.' };
}

export async function submitAttemptAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const supabase = await getPortalClient();
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) return { ok: false, message: 'You must be signed in.' };
  const { data: profile } = await supabase.from('profiles').select('role').eq('id', userData.user.id).maybeSingle();
  if (profile?.role !== 'student') return { ok: false, message: 'Only students can take quizzes and CBT tests.' };

  const assessment_id = str(fd, 'assessment_id');
  const student_id = str(fd, 'student_id');
  if (!assessment_id || !student_id) return { ok: false, message: 'Missing assessment or student.' };
  const student = await linkedStudent(supabase, student_id);
  if (!student) return { ok: false, message: 'This student record is not linked to your account.' };

  const { data: assessmentData } = await supabase.from('assessments').select('*').eq('id', assessment_id).maybeSingle();
  const assessment = assessmentData as Assessment | null;
  if (!assessment || !assessment.published) return { ok: false, message: 'This assessment is not available.' };
  if (assessment.class_name !== student.class_name) return { ok: false, message: 'This assessment is not for your class.' };
  const now = Date.now();
  if (assessment.opens_at && new Date(assessment.opens_at).getTime() > now) return { ok: false, message: 'This assessment has not opened yet.' };
  if (assessment.closes_at && new Date(assessment.closes_at).getTime() < now) return { ok: false, message: 'This assessment has closed.' };

  const { count } = await supabase
    .from('assessment_attempts')
    .select('id', { count: 'exact', head: true })
    .eq('assessment_id', assessment_id)
    .eq('student_id', student_id);
  const previous = count ?? 0;
  if (previous >= assessment.attempts_allowed) return { ok: false, message: 'You have used all allowed attempts for this assessment.' };

  const questions = parseQuestions(assessment.questions);
  const answers = answersFromForm(fd, questions);
  const graded = autoGrade(questions, answers);
  const timeSpent = Math.max(0, Math.min(assessment.duration_minutes * 60 + 30, Math.trunc(Number(str(fd, 'time_spent_seconds') || '0')) || 0));

  // Service-role insert after validating role, linked student, availability,
  // attempt count and auto-marked score server-side. Students have no direct
  // insert policy on assessment_attempts.
  const admin = createAdminClient();
  const { error: dbError } = await admin.from('assessment_attempts').insert({
    assessment_id,
    student_id,
    attempt_number: previous + 1,
    started_at: new Date(now - Math.min(timeSpent, assessment.duration_minutes * 60) * 1000).toISOString(),
    submitted_at: new Date().toISOString(),
    time_spent_seconds: timeSpent,
    answers,
    score: graded.score,
    total: graded.total,
  });
  if (dbError) {
    if (dbError.code === '23505') return { ok: false, message: 'This attempt was already submitted. Refresh the page to see your attempts.' };
    return { ok: false, message: friendly(dbError, 'Could not submit your answers. Please try again.') };
  }

  revalidatePath(`/portal/quizzes/${assessment_id}`);
  revalidatePath(`/portal/cbt/${assessment_id}`);
  revalidatePath('/portal/progress');
  const percent = graded.total > 0 ? Math.round((graded.score / graded.total) * 100) : 0;
  const passed = percent >= assessment.pass_mark;
  return {
    ok: true,
    message: assessment.show_score_immediately
      ? `Submitted. You scored ${graded.score} / ${graded.total} (${percent}%) — ${passed ? 'passed' : 'below pass mark'}.`
      : 'Submitted. Your teacher will release the score.',
  };
}

/** Used by the assessment page to avoid shipping answer keys to the browser. */
export async function loadSanitisedQuestions(raw: unknown) {
  return sanitiseQuestionsForStudent(parseQuestions(raw));
}
