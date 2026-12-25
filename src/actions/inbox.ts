'use server';

import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import { requireManagerAction } from '@/lib/auth';
import type { ActionState } from '@/lib/types';

function str(fd: FormData, key: string) {
  return String(fd.get(key) ?? '').trim();
}

const ENQUIRY_STATUSES = ['new', 'contacted', 'under_review', 'assessment', 'offered', 'accepted', 'declined', 'closed'] as const;
const MESSAGE_STATUSES = ['new', 'read', 'replied', 'closed'] as const;

export async function updateEnquiryStatusAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { error } = await requireManagerAction();
  if (error) return { ok: false, message: error };
  const id = str(formData, 'id');
  const status = str(formData, 'status');
  if (!id || !ENQUIRY_STATUSES.includes(status as (typeof ENQUIRY_STATUSES)[number])) {
    return { ok: false, message: 'Invalid enquiry status.' };
  }
  const supabase = await createClient();
  const { error: dbError } = await supabase.from('admission_enquiries').update({ status }).eq('id', id);
  if (dbError) return { ok: false, message: 'Could not update the enquiry.' };
  revalidatePath('/admin/enquiries');
  revalidatePath('/admin');
  return { ok: true, message: 'Enquiry status updated.' };
}

export async function deleteEnquiryAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { error } = await requireManagerAction();
  if (error) return { ok: false, message: error };
  const id = str(formData, 'id');
  if (!id) return { ok: false, message: 'Missing enquiry.' };
  const supabase = await createClient();
  const { error: dbError } = await supabase.from('admission_enquiries').delete().eq('id', id);
  if (dbError) return { ok: false, message: 'Could not delete the enquiry.' };
  revalidatePath('/admin/enquiries');
  revalidatePath('/admin');
  return { ok: true, message: 'Enquiry deleted.' };
}

export async function updateMessageStatusAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { error } = await requireManagerAction();
  if (error) return { ok: false, message: error };
  const id = str(formData, 'id');
  const status = str(formData, 'status');
  if (!id || !MESSAGE_STATUSES.includes(status as (typeof MESSAGE_STATUSES)[number])) {
    return { ok: false, message: 'Invalid message status.' };
  }
  const supabase = await createClient();
  const { error: dbError } = await supabase.from('contact_messages').update({ status }).eq('id', id);
  if (dbError) return { ok: false, message: 'Could not update the message.' };
  revalidatePath('/admin/messages');
  revalidatePath('/admin');
  return { ok: true, message: 'Message status updated.' };
}

export async function deleteMessageAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { error } = await requireManagerAction();
  if (error) return { ok: false, message: error };
  const id = str(formData, 'id');
  if (!id) return { ok: false, message: 'Missing message.' };
  const supabase = await createClient();
  const { error: dbError } = await supabase.from('contact_messages').delete().eq('id', id);
  if (dbError) return { ok: false, message: 'Could not delete the message.' };
  revalidatePath('/admin/messages');
  revalidatePath('/admin');
  return { ok: true, message: 'Message deleted.' };
}
