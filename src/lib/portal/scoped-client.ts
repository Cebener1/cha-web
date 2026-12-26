import { cache } from 'react';
import type { SupabaseClient } from '@supabase/supabase-js';
import { createClient } from '@/lib/supabase/server';
import { getSession } from '@/lib/auth';
import { getDivisionContext, type DivisionContext } from './division';

/**
 * Tables whose rows are organised by school section. Reads made through the
 * portal client are limited to the active section (plus whole-school 'all'
 * rows); writes are stamped with the writer's section.
 */
export const SECTION_TABLES = new Set([
  'profiles',
  'students',
  'classes',
  'subjects',
  'fee_categories',
  'learning_materials',
  'assignments',
  'assessments',
  'portal_announcements',
  'timetable_slots',
  'library_items',
  'reading_resources',
  'character_challenges',
  'competitions',
  'term_results',
  'attendance_records',
  'competition_scores',
]);

type Mode = 'read' | 'write';

function applyReadFilter(builder: any, table: string, ctx: DivisionContext) {
  if (ctx.active === 'all') return builder;
  if (table === 'students') return builder.eq('division', ctx.active);
  return builder.in('division', [ctx.active, 'all']);
}

/**
 * Returns a copy of a row payload with a safe division value:
 * - section-scoped staff always write to their own section;
 * - whole-school staff viewing a section get that section when the form left
 *   division blank or 'all'; an explicit choice (e.g. high_school) is kept.
 */
function stampRow(row: any, table: string, ctx: DivisionContext) {
  if (!row || typeof row !== 'object' || Array.isArray(row)) return row;
  const copy = { ...row };
  if (table === 'students') {
    const target = ctx.forcedDivision ?? (ctx.active !== 'all' ? ctx.active : undefined);
    if (target) copy.division = target;
    return copy;
  }
  if (ctx.forcedDivision) {
    copy.division = ctx.forcedDivision;
  } else if ((!copy.division || copy.division === 'all') && ctx.active !== 'all') {
    copy.division = ctx.active;
  }
  return copy;
}

function stampUpdate(row: any, table: string, ctx: DivisionContext) {
  if (!row || typeof row !== 'object' || Array.isArray(row)) return row;
  if (!ctx.forcedDivision) return row;
  const copy = { ...row };
  copy.division = ctx.forcedDivision;
  if (table === 'students') copy.division = ctx.forcedDivision;
  return copy;
}

function wrapBuilder(builder: any, table: string, ctx: DivisionContext, mode: Mode): any {
  return new Proxy(builder, {
    get(target, prop) {
      if (prop === 'then') {
        return (resolve: (v: any) => unknown, reject: (e: any) => unknown) =>
          Promise.resolve(target).then(resolve, reject);
      }

      if (prop === 'insert' || prop === 'upsert') {
        return (values: any, ...rest: any[]) => {
          const payload = Array.isArray(values)
            ? values.map((row) => stampRow(row, table, ctx))
            : stampRow(values, table, ctx);
          return wrapBuilder(target[prop](payload, ...rest), table, ctx, 'write');
        };
      }

      if (prop === 'update') {
        return (values: any, ...rest: any[]) =>
          wrapBuilder(target.update(stampUpdate(values, table, ctx), ...rest), table, ctx, 'write');
      }

      if (prop === 'delete') {
        return (...args: any[]) => wrapBuilder(target.delete(...args), table, ctx, 'write');
      }

      if (prop === 'select') {
        return (...args: any[]) => {
          const next = target.select(...args);
          if (mode === 'read') {
            return wrapBuilder(applyReadFilter(next, table, ctx), table, ctx, 'read');
          }
          return wrapBuilder(next, table, ctx, 'read');
        };
      }

      const value = Reflect.get(target, prop, target);
      if (typeof value === 'function') {
        return (...args: any[]) => {
          const result = value.apply(target, args);
          if (result && typeof result.then === 'function') {
            return wrapBuilder(result, table, ctx, mode);
          }
          return result;
        };
      }
      return value;
    },
  });
}

/** Wraps a Supabase client with section-aware reads/writes for portal tables. */
export function wrapPortalSupabase(supabase: SupabaseClient, ctx: DivisionContext): SupabaseClient {
  if (ctx.active === 'all' && !ctx.forcedDivision) return supabase;
  return new Proxy(supabase, {
    get(target, prop) {
      if (prop === 'from') {
        return (table: string) => {
          const builder = target.from(table);
          if (!SECTION_TABLES.has(table)) return builder;
          return wrapBuilder(builder, table, ctx, 'read');
        };
      }
      const value = Reflect.get(target, prop, target);
      return typeof value === 'function' ? value.bind(target) : value;
    },
  }) as SupabaseClient;
}

/**
 * Server-side Supabase client for the portal. Behaves exactly like the normal
 * server client, but automatically scopes section-aware tables to the signed-in
 * member's school section (or the section they selected in the switcher).
 * Cached per request and reuses the request's session lookup instead of
 * calling Supabase Auth and profiles again on every page.
 */
export const getPortalClient = cache(async (): Promise<SupabaseClient> => {
  const supabase = await createClient();
  const session = await getSession();
  if (!session) return supabase;
  const ctx = await getDivisionContext(session.profile as { role?: string | null; division?: string | null });
  return wrapPortalSupabase(supabase, ctx);
});
