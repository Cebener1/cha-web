'use server';

import { revalidatePath } from 'next/cache';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { ActionState } from '@/lib/types';
import type { PortalSettings, SchoolClass, Subject } from '@/lib/portal/types';

export async function getPortalSettings(supabase: SupabaseClient): Promise<PortalSettings> {
  const { data } = await supabase.from('portal_settings').select('*').eq('id', 1).maybeSingle();
  return (
    (data as PortalSettings | null) ?? {
      id: 1,
      current_session: '2026/2027',
      current_term: 'First Term',
      result_gate_percent: 0,
    }
  );
}

export async function getAcademicOptions(supabase: SupabaseClient) {
  const [classesRes, subjectsRes, settings] = await Promise.all([
    supabase.from('classes').select('*').order('sort_order', { ascending: true }).order('name', { ascending: true }),
    supabase.from('subjects').select('*').order('sort_order', { ascending: true }).order('name', { ascending: true }),
    getPortalSettings(supabase),
  ]);
  return {
    classes: (classesRes.data ?? []) as SchoolClass[],
    subjects: (subjectsRes.data ?? []) as Subject[],
    settings,
  };
}
