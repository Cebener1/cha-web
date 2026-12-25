export type Division = 'nursery_primary' | 'high_school' | 'all';
export type DivisionKey = Exclude<Division, 'all'>;

export const DIVISIONS: Division[] = ['all', 'nursery_primary', 'high_school'];
export const DIVISION_KEYS: DivisionKey[] = ['nursery_primary', 'high_school'];

export const DIVISION_LABELS: Record<Division, string> = {
  all: 'Whole School',
  nursery_primary: 'Nursery & Primary',
  high_school: 'High School',
};

export const DIVISION_SHORT_LABELS: Record<Division, string> = {
  all: 'All',
  nursery_primary: 'Nursery & Primary',
  high_school: 'High School',
};

export const DIVISION_DESCRIPTIONS: Record<Division, string> = {
  all: 'Both the Nursery/Primary and High School sections',
  nursery_primary: 'Nursery and Primary section (early years and basic classes)',
  high_school: 'High School / Secondary section (junior and senior secondary classes)',
};

export function isDivision(value: unknown): value is Division {
  return value === 'all' || value === 'nursery_primary' || value === 'high_school';
}

/** Only Nursery/Primary or High School — used for students and staff sections. */
export function isDivisionKey(value: unknown): value is DivisionKey {
  return value === 'nursery_primary' || value === 'high_school';
}

/** Classifies a class name into a school section. */
export function divisionForClass(className: string | null | undefined): DivisionKey {
  const name = (className ?? '').trim();
  return /^(jss|ss|high|senior)/i.test(name) ? 'high_school' : 'nursery_primary';
}

/** True when a record tagged `recordDivision` is visible in `active` section. */
export function divisionMatches(recordDivision: string | null | undefined, active: Division): boolean {
  if (active === 'all') return true;
  if (!recordDivision || recordDivision === 'all') return true;
  return recordDivision === active;
}

/** Record divisions visible while `active` is selected. */
export function allowedDivisions(active: Division): Division[] {
  return active === 'all' ? ['nursery_primary', 'high_school', 'all'] : [active, 'all'];
}

export function divisionLabel(value: string | null | undefined, fallback = 'Whole School'): string {
  return isDivision(value) ? DIVISION_LABELS[value] : fallback;
}
