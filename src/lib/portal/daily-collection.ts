import type { Payment } from './types';

/** Nigerian school time zone used for day boundaries on money received. */
export const SCHOOL_TIME_ZONE = 'Africa/Lagos';

export type DailyCollectionMethod = 'cash' | 'pos' | 'bank_transfer' | 'paystack' | 'other';

export const DAILY_COLLECTION_METHODS: { key: DailyCollectionMethod; label: string }[] = [
  { key: 'cash', label: 'Cash' },
  { key: 'pos', label: 'POS' },
  { key: 'bank_transfer', label: 'Bank Transfer' },
  { key: 'paystack', label: 'Online (Paystack)' },
];

export interface DailyCollection {
  day: string;
  today: string;
  isToday: boolean;
  payments: Payment[];
  total: number;
  count: number;
  average: number;
  byMethod: Record<DailyCollectionMethod, { total: number; count: number }>;
}

/** Returns a YYYY-MM-DD key for a timestamp as seen in the school's time zone. */
export function schoolDateKey(value: string | Date): string {
  const date = typeof value === 'string' ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return '';
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: SCHOOL_TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);
  const part = (type: string) => parts.find((p) => p.type === type)?.value ?? '';
  return `${part('year')}-${part('month')}-${part('day')}`;
}

/** Validates an optional `?day=YYYY-MM-DD` value; returns null when invalid. */
export function normaliseDayKey(value: string | null | undefined): string | null {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const parsed = new Date(`${value}T12:00:00+01:00`);
  if (Number.isNaN(parsed.getTime()) || schoolDateKey(parsed) !== value) return null;
  return value;
}

export function formatSchoolDay(dayKey: string, opts?: Intl.DateTimeFormatOptions): string {
  const parsed = new Date(`${dayKey}T12:00:00+01:00`);
  if (Number.isNaN(parsed.getTime())) return dayKey;
  return parsed.toLocaleDateString('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: SCHOOL_TIME_ZONE,
    ...opts,
  });
}

export function formatSchoolTime(value: string | Date): string {
  const date = typeof value === 'string' ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleTimeString('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: SCHOOL_TIME_ZONE,
  });
}

function methodKey(method: string): DailyCollectionMethod {
  if (method === 'cash' || method === 'pos' || method === 'bank_transfer' || method === 'paystack') return method;
  return 'other';
}

/** Summarises completed payments received on one calendar day (school time). */
export function summariseDailyCollection(
  payments: Payment[],
  day?: string | null,
  now: Date = new Date(),
): DailyCollection {
  const today = schoolDateKey(now);
  const target = normaliseDayKey(day) ?? today;
  const dayPayments = payments
    .filter((payment) => payment.status === 'completed' && schoolDateKey(payment.paid_at) === target)
    .sort((a, b) => new Date(b.paid_at).getTime() - new Date(a.paid_at).getTime());

  const byMethod: DailyCollection['byMethod'] = {
    cash: { total: 0, count: 0 },
    pos: { total: 0, count: 0 },
    bank_transfer: { total: 0, count: 0 },
    paystack: { total: 0, count: 0 },
    other: { total: 0, count: 0 },
  };

  let total = 0;
  for (const payment of dayPayments) {
    const amount = Number(payment.amount) || 0;
    total += amount;
    const bucket = byMethod[methodKey(payment.method)];
    bucket.total += amount;
    bucket.count += 1;
  }

  return {
    day: target,
    today,
    isToday: target === today,
    payments: dayPayments,
    total,
    count: dayPayments.length,
    average: dayPayments.length > 0 ? total / dayPayments.length : 0,
    byMethod,
  };
}
