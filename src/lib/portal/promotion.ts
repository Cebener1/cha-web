import type { DivisionKey } from './division-shared';

/**
 * Canonical class progression used by the promotion engine preview.
 * Keep this in step with `public.promote_students` in the database migration
 * (20261225010800_portal_promotion_engine.sql) which is the source of truth.
 *
 *   Nursery 1 -> Nursery 2 -> Primary 1 ... Primary 6 -> JSS 1 -> JSS 2 -> JSS 3
 *   -> SS 1 -> SS 2 -> SS 3 -> Graduated
 */
export const NURSERY_PRIMARY_CLASSES = [
  'Nursery 1',
  'Nursery 2',
  'Primary 1',
  'Primary 2',
  'Primary 3',
  'Primary 4',
  'Primary 5',
  'Primary 6',
];

export const HIGH_SCHOOL_CLASSES = ['JSS 1', 'JSS 2', 'JSS 3', 'SS 1', 'SS 2', 'SS 3'];

export const PROMOTION_SEQUENCE = [...NURSERY_PRIMARY_CLASSES, ...HIGH_SCHOOL_CLASSES];

export type PromotionOutcome = 'Promoted' | 'Graduated';

export interface PromotionTarget {
  fromClass: string;
  fromDivision: DivisionKey;
  toClass: string;
  toDivision: DivisionKey;
  outcome: PromotionOutcome;
}

/** Maps legacy or alternate spellings to the canonical class name. */
export function normaliseClassName(className: string | null | undefined): string {
  const compact = (className ?? '').trim().replace(/\s+/g, ' ');
  if (/^(kindergarten|kg\s*([12])?)$/i.test(compact)) return 'Kindergarten';
  const sss = /^sss\s*([123])$/i.exec(compact);
  if (sss) return `SS ${sss[1]}`;
  const ss = /^ss\s*([123])$/i.exec(compact);
  if (ss) return `SS ${ss[1]}`;
  const jss = /^jss\s*([123])$/i.exec(compact);
  if (jss) return `JSS ${jss[1]}`;
  const primary = /^primary\s*([1-6])$/i.exec(compact);
  if (primary) return `Primary ${primary[1]}`;
  const nursery = /^nursery\s*([12])$/i.exec(compact);
  if (nursery) return `Nursery ${nursery[1]}`;
  return compact;
}

function divisionOf(className: string): DivisionKey {
  return /^(jss|ss)\b/i.test(className) ? 'high_school' : 'nursery_primary';
}

/**
 * The next class for a pupil in the school's progression. Returns null for
 * unknown classes so they are never guessed into the wrong year group.
 */
export function promotionTarget(className: string | null | undefined): PromotionTarget | null {
  const current = normaliseClassName(className);
  if (!current) return null;

  if (current === 'Kindergarten') {
    return { fromClass: current, fromDivision: 'nursery_primary', toClass: 'Primary 1', toDivision: 'nursery_primary', outcome: 'Promoted' };
  }

  const index = PROMOTION_SEQUENCE.indexOf(current);
  if (index === -1) return null;

  const fromDivision = divisionOf(current);
  if (current === 'SS 3') {
    return { fromClass: current, fromDivision, toClass: 'Graduated', toDivision: 'high_school', outcome: 'Graduated' };
  }
  if (current === 'Primary 6') {
    return { fromClass: current, fromDivision, toClass: 'JSS 1', toDivision: 'high_school', outcome: 'Promoted' };
  }
  const next = PROMOTION_SEQUENCE[index + 1];
  return { fromClass: current, fromDivision, toClass: next, toDivision: divisionOf(next), outcome: 'Promoted' };
}

/** Suggest the next academic session label, e.g. 2026/2027 -> 2027/2028. */
export function nextSessionLabel(session: string | null | undefined): string {
  const match = /(\d{4})\s*\/\s*(\d{4})/.exec((session ?? '').trim());
  if (!match) return '';
  const end = Number(match[2]);
  if (!Number.isFinite(end)) return '';
  return `${end}/${end + 1}`;
}
