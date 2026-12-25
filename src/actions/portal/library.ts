'use server';

import { revalidatePath } from 'next/cache';
import { requirePortalFeatureAction, requirePortalManageAction } from '@/lib/portal/auth';
import { isFamilyRole } from '@/lib/portal/access';
import { createAdminClient } from '@/lib/supabase/admin';
import { getPortalClient } from '@/lib/portal/scoped-client';
import { checked, int, optionalStr, str } from '@/lib/portal/form';
import { autoGrade, parseQuestions } from '@/lib/portal/grading';
import type { ActionState } from '@/lib/types';
import type { ReadingResource } from '@/lib/portal/types';

const ITEM_TYPES = ['book', 'ebook', 'journal', 'past_questions', 'video'];
const READING_CATEGORIES = [
  'folktale',
  'educational_story',
  'moral_instruction',
  'science_discovery',
  'general_knowledge',
  'literature',
  'comprehension',
];
const FORMATS = ['text', 'pdf', 'audio', 'video'];

function friendly(error: { code?: string; message?: string } | null, fallback: string) {
  if (!error) return fallback;
  if (error.code === '23505' || /duplicate/i.test(error.message ?? '')) return 'You have already submitted this item.';
  console.error(fallback, error.message);
  return fallback;
}

function safeLink(value: string | null) {
  if (!value) return null;
  return value.startsWith('/') || value.startsWith('https://') || value.startsWith('http://') ? value : null;
}

export async function saveLibraryItemAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const { error } = await requirePortalManageAction('library');
  if (error) return { ok: false, message: error };
  const id = optionalStr(fd, 'id');
  const title = str(fd, 'title');
  const item_type = str(fd, 'item_type');
  const copies = int(fd, 'copies', 1);
  const available = int(fd, 'available', copies);
  const link = optionalStr(fd, 'link');
  if (title.length < 2 || title.length > 200) return { ok: false, message: 'Enter a title (2–200 characters).' };
  if (!ITEM_TYPES.includes(item_type)) return { ok: false, message: 'Select a valid item type.' };
  if (copies < 0 || copies > 100000) return { ok: false, message: 'Copies must be 0 or more.' };
  if (available < 0 || available > copies) return { ok: false, message: 'Available copies cannot exceed total copies.' };
  if (link && !safeLink(link)) return { ok: false, message: 'Links must start with http://, https:// or /.' };

  const payload = {
    title,
    author: optionalStr(fd, 'author'),
    item_type,
    subject: optionalStr(fd, 'subject'),
    class_name: optionalStr(fd, 'class_name'),
    copies,
    available,
    description: optionalStr(fd, 'description'),
    link: safeLink(link),
  };
  const supabase = await getPortalClient();
  const result = id
    ? await supabase.from('library_items').update(payload).eq('id', id)
    : await supabase.from('library_items').insert(payload);
  if (result.error) return { ok: false, message: friendly(result.error, 'Could not save the library item.') };
  revalidatePath('/portal/library');
  return { ok: true, message: id ? 'Library item updated.' : 'Library item added to the catalogue.' };
}

export async function deleteLibraryItemAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const { error } = await requirePortalManageAction('library');
  if (error) return { ok: false, message: error };
  const id = str(fd, 'id');
  if (!id) return { ok: false, message: 'Missing library item.' };
  const supabase = await getPortalClient();
  const { error: dbError } = await supabase.from('library_items').delete().eq('id', id);
  if (dbError) return { ok: false, message: friendly(dbError, 'Could not delete the library item.') };
  revalidatePath('/portal/library');
  return { ok: true, message: 'Library item deleted.' };
}

export async function requestLoanAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const { session, error } = await requirePortalFeatureAction('library');
  if (error || !session) return { ok: false, message: error ?? 'Not allowed.' };
  if (!isFamilyRole(session.profile.role)) return { ok: false, message: 'Only parents and students can request library items.' };
  const item_id = str(fd, 'item_id');
  const student_id = str(fd, 'student_id');
  if (!item_id || !student_id) return { ok: false, message: 'Select a student before requesting this item.' };

  const supabase = await getPortalClient();
  const { data: student } = await supabase.from('students').select('id, class_name').eq('id', student_id).maybeSingle();
  if (!student) return { ok: false, message: 'This student is not linked to your account.' };
  const { data: item } = await supabase.from('library_items').select('id, title, available, class_name').eq('id', item_id).maybeSingle();
  if (!item) return { ok: false, message: 'Library item not found.' };
  if (item.class_name && item.class_name !== student.class_name) return { ok: false, message: 'This item is not assigned to the student’s class.' };
  if (item.available <= 0) return { ok: false, message: 'No copies are currently available. Please check back later.' };

  const { data: existing } = await supabase
    .from('library_loans')
    .select('id')
    .eq('item_id', item_id)
    .eq('student_id', student_id)
    .in('status', ['requested', 'borrowed'])
    .maybeSingle();
  if (existing) return { ok: false, message: 'There is already an active request or loan for this item.' };

  // Family writes go through the service-role client after the checks above;
  // there is no direct family insert policy on library_loans.
  const admin = createAdminClient();
  const { error: dbError } = await admin.from('library_loans').insert({
    item_id,
    student_id,
    requested_by: session.user.id,
    status: 'requested',
  });
  if (dbError) return { ok: false, message: friendly(dbError, 'Could not send the library request.') };
  revalidatePath('/portal/library');
  return { ok: true, message: `Request sent for "${item.title}". The librarian will confirm pickup.` };
}

export async function processLoanAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const { session, error } = await requirePortalManageAction('library');
  if (error || !session) return { ok: false, message: error ?? 'Not allowed.' };
  const id = str(fd, 'id');
  const action = str(fd, 'action');
  if (!id || !['borrow', 'return', 'decline'].includes(action)) return { ok: false, message: 'Invalid loan action.' };

  const admin = createAdminClient();
  const { data: loan } = await admin.from('library_loans').select('*').eq('id', id).maybeSingle();
  if (!loan) return { ok: false, message: 'Loan record not found.' };
  const { data: item } = await admin.from('library_items').select('*').eq('id', loan.item_id).maybeSingle();
  if (!item) return { ok: false, message: 'Library item no longer exists.' };

  if (action === 'borrow') {
    if (loan.status !== 'requested') return { ok: false, message: 'Only requested items can be marked as borrowed.' };
    if (item.available <= 0) return { ok: false, message: 'No copies are available to lend.' };
    const due = new Date();
    due.setDate(due.getDate() + 14);
    const { error: itemError } = await admin.from('library_items').update({ available: item.available - 1 }).eq('id', item.id);
    if (itemError) return { ok: false, message: 'Could not update item availability.' };
    const { error: loanError } = await admin
      .from('library_loans')
      .update({ status: 'borrowed', due_date: due.toISOString().slice(0, 10), handled_by: session.user.id })
      .eq('id', id);
    if (loanError) {
      await admin.from('library_items').update({ available: item.available }).eq('id', item.id);
      return { ok: false, message: 'Could not update the loan.' };
    }
    revalidatePath('/portal/library');
    return { ok: true, message: `Marked as borrowed. Due back ${due.toISOString().slice(0, 10)}.` };
  }

  if (action === 'return') {
    if (loan.status !== 'borrowed') return { ok: false, message: 'Only borrowed items can be returned.' };
    const { error: loanError } = await admin
      .from('library_loans')
      .update({ status: 'returned', returned_at: new Date().toISOString(), handled_by: session.user.id })
      .eq('id', id);
    if (loanError) return { ok: false, message: 'Could not record the return.' };
    await admin
      .from('library_items')
      .update({ available: Math.min(item.copies, item.available + 1) })
      .eq('id', item.id);
    revalidatePath('/portal/library');
    return { ok: true, message: 'Return recorded and availability updated.' };
  }

  if (loan.status !== 'requested') return { ok: false, message: 'Only pending requests can be declined.' };
  const { error: declineError } = await admin
    .from('library_loans')
    .update({ status: 'declined', handled_by: session.user.id })
    .eq('id', id);
  if (declineError) return { ok: false, message: 'Could not decline the request.' };
  revalidatePath('/portal/library');
  return { ok: true, message: 'Request declined.' };
}

// ---------------------------------------------------------------------------
// Reading club
// ---------------------------------------------------------------------------
export async function saveReadingResourceAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const { session, error } = await requirePortalManageAction('reading');
  if (error || !session) return { ok: false, message: error ?? 'Not allowed.' };
  const id = optionalStr(fd, 'id');
  const title = str(fd, 'title');
  const category = str(fd, 'category');
  const format = str(fd, 'format');
  const link = optionalStr(fd, 'link');
  const points = int(fd, 'points', 10);
  if (title.length < 2 || title.length > 200) return { ok: false, message: 'Enter a title (2–200 characters).' };
  if (!READING_CATEGORIES.includes(category)) return { ok: false, message: 'Select a reading category.' };
  if (!FORMATS.includes(format)) return { ok: false, message: 'Select a valid format.' };
  if (points < 0 || points > 1000) return { ok: false, message: 'Points must be between 0 and 1000.' };
  if (link && !safeLink(link)) return { ok: false, message: 'Links must start with http://, https:// or /.' };

  let questions: unknown = [];
  try {
    questions = parseQuestions(JSON.parse(str(fd, 'questions') || '[]'));
  } catch {
    return { ok: false, message: 'Questions could not be read. Please rebuild them.' };
  }
  const content = optionalStr(fd, 'content');
  if (format === 'text' && !content && !link) return { ok: false, message: 'Add the reading text or a link to the resource.' };

  const payload = {
    title,
    author: optionalStr(fd, 'author'),
    category,
    format,
    summary: optionalStr(fd, 'summary'),
    content,
    link: safeLink(link),
    points,
    weekend: checked(fd, 'weekend'),
    class_name: optionalStr(fd, 'class_name'),
    questions,
    published: checked(fd, 'published'),
  };
  const supabase = await getPortalClient();
  const result = id
    ? await supabase.from('reading_resources').update(payload).eq('id', id)
    : await supabase.from('reading_resources').insert({ ...payload, created_by: session.user.id });
  if (result.error) return { ok: false, message: friendly(result.error, 'Could not save the reading resource.') };
  revalidatePath('/portal/reading');
  return { ok: true, message: id ? 'Reading resource updated.' : 'Reading resource added.' };
}

export async function deleteReadingResourceAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const { error } = await requirePortalManageAction('reading');
  if (error) return { ok: false, message: error };
  const id = str(fd, 'id');
  if (!id) return { ok: false, message: 'Missing reading resource.' };
  const supabase = await getPortalClient();
  const { error: dbError } = await supabase.from('reading_resources').delete().eq('id', id);
  if (dbError) return { ok: false, message: friendly(dbError, 'Could not delete the reading resource.') };
  revalidatePath('/portal/reading');
  return { ok: true, message: 'Reading resource deleted.' };
}

export async function submitReadingAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const { session, error } = await requirePortalFeatureAction('reading');
  if (error || !session) return { ok: false, message: error ?? 'Not allowed.' };
  if (session.profile.role !== 'student') return { ok: false, message: 'Only students can submit reading responses.' };
  const resource_id = str(fd, 'resource_id');
  const student_id = str(fd, 'student_id');
  if (!resource_id || !student_id) return { ok: false, message: 'Missing reading resource or student.' };

  const supabase = await getPortalClient();
  const { data: student } = await supabase.from('students').select('id, class_name').eq('id', student_id).maybeSingle();
  if (!student) return { ok: false, message: 'This student record is not linked to your account.' };
  const { data: resourceData } = await supabase.from('reading_resources').select('*').eq('id', resource_id).maybeSingle();
  const resource = resourceData as ReadingResource | null;
  if (!resource || !resource.published) return { ok: false, message: 'This reading resource is not available.' };
  if (resource.class_name && resource.class_name !== student.class_name) {
    return { ok: false, message: 'This reading resource is not for your class.' };
  }

  const questions = parseQuestions(resource.questions);
  const answers: Record<string, string> = {};
  for (const q of questions) answers[q.id] = str(fd, `q_${q.id}`).slice(0, 4000);
  const graded = autoGrade(questions, answers);
  const hasGradable = questions.some((q) => q.type !== 'essay' && String(q.answer ?? '').trim() !== '');
  const percent = graded.total > 0 ? (graded.score / graded.total) * 100 : 100;
  const earnedPoints = resource.points > 0 && hasGradable && percent >= 50 ? resource.points : 0;

  // Service-role insert after validating role, linked student, published
  // resource and class; the score is computed above and never taken from input.
  // No direct student insert policy exists on reading_submissions.
  const admin = createAdminClient();
  const { error: dbError } = await admin.from('reading_submissions').insert({
    resource_id,
    student_id,
    answers,
    score: hasGradable ? graded.score : null,
    total: hasGradable ? graded.total : null,
  });
  if (dbError) {
    if (dbError.code === '23505') return { ok: false, message: 'You have already submitted a response for this reading.' };
    return { ok: false, message: friendly(dbError, 'Could not submit your reading response.') };
  }

  if (earnedPoints > 0) {
    const { error: pointError } = await admin.from('point_entries').insert({
      student_id,
      points: earnedPoints,
      reason: `Reading club: ${resource.title}`,
      category: 'reading',
      awarded_by: session.user.id,
    });
    if (pointError) console.error('submitReadingAction points insert failed', pointError.message);
  }

  revalidatePath('/portal/reading');
  revalidatePath('/portal/achievements');
  revalidatePath('/portal/progress');
  const scoreText = hasGradable ? ` You scored ${graded.score}/${graded.total}.` : '';
  return {
    ok: true,
    message: `Reading response submitted.${scoreText}${earnedPoints > 0 ? ` +${earnedPoints} points awarded.` : ''}`,
  };
}
