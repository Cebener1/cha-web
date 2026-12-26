import Link from 'next/link';
import { Banknote, Building2, CalendarDays, CreditCard, Globe, ReceiptText, Search, Trash2, Wallet } from 'lucide-react';
import { PortalPageHeader, Panel, Field, Badge, EmptyState, StatCard, Notice } from '@/components/portal/ui';
import { ActionForm } from '@/components/admin/ActionForm';
import { PayNowButton } from '@/components/portal/PayNowButton';
import { requirePortal } from '@/lib/portal/auth';
import { canManage, isFamilyRole } from '@/lib/portal/access';
import { getPortalClient } from '@/lib/portal/scoped-client';
import { getPortalSettings } from '@/lib/portal/data';
import { summariseStudentFees } from '@/lib/portal/fees';
import { resolvePaymentConfig } from '@/lib/portal/payments';
import { formatNaira, formatPortalDate, fullName, PAYMENT_METHOD_LABELS, FEE_TYPE_LABELS } from '@/lib/portal/utils';
import {
  DAILY_COLLECTION_METHODS,
  SCHOOL_TIME_ZONE,
  formatSchoolDay,
  formatSchoolTime,
  normaliseDayKey,
  summariseDailyCollection,
  type DailyCollectionMethod,
} from '@/lib/portal/daily-collection';
import { deletePaymentAction, recordPaymentAction } from '@/actions/portal/fees';
import type { FeeCategory, Payment, PortalStudent } from '@/lib/portal/types';

export const dynamic = 'force-dynamic';
const deleteButton = 'inline-flex items-center gap-2 rounded-xl border border-red-200 bg-white px-3.5 py-2 text-xs font-semibold text-red-600 transition hover:bg-red-50';
const TERMS = ['First Term', 'Second Term', 'Third Term'];
const METHOD_ICONS: Record<DailyCollectionMethod, typeof Banknote> = {
  cash: Banknote,
  pos: CreditCard,
  bank_transfer: Building2,
  paystack: Globe,
  other: ReceiptText,
};

function PaymentStatusBadge({ status }: { status: string }) {
  return <Badge tone={status === 'completed' ? 'green' : status === 'pending' ? 'gold' : 'red'}>{status === 'completed' ? 'Completed' : status === 'pending' ? 'Pending' : 'Failed'}</Badge>;
}

export default async function FeesPage({ searchParams }: { searchParams: Promise<{ q?: string; day?: string }> }) {
  const session = await requirePortal('fees');
  const role = session.profile.role;
  const params = await searchParams;
  const q = (params.q ?? '').trim().toLowerCase();
  const dayParam = normaliseDayKey(params.day);
  const staffManager = canManage(role, 'fees');
  const family = isFamilyRole(role);
  const supabase = await getPortalClient();

  const [studentsRes, categoriesRes, paymentsRes, settings, config] = await Promise.all([
    supabase.from('students').select('*').order('surname', { ascending: true }).limit(600),
    supabase.from('fee_categories').select('*').order('created_at', { ascending: true }),
    supabase.from('payments').select('*').order('paid_at', { ascending: false }).limit(1500),
    getPortalSettings(supabase),
    family ? resolvePaymentConfig() : Promise.resolve(null),
  ]);
  const allStudents = (studentsRes.data ?? []) as PortalStudent[];
  const categories = (categoriesRes.data ?? []) as FeeCategory[];
  const payments = (paymentsRes.data ?? []) as Payment[];
  const completed = payments.filter((p) => p.status === 'completed');
  const studentMap = new Map(allStudents.map((s) => [s.id, s]));
  const categoryMap = new Map(categories.map((c) => [c.id, c]));

  // -----------------------------------------------------------------------
  // Family view: own linked students only (enforced by RLS)
  // -----------------------------------------------------------------------
  if (family) {
    const summaries = allStudents.map((student) => ({ student, summary: summariseStudentFees(student, categories, completed) }));
    const activeCategories = categories.filter((c) => c.is_active);
    return (
      <div>
        <PortalPageHeader
          title="Fees & payments"
          description="See what has been billed to your child, what has been paid and what is outstanding. Online payments are confirmed securely through Paystack."
        />

        {!config?.enabled ? (
          <div className="mb-5"><Notice tone="amber">Online payment is not enabled yet. You can view your balances here and pay at the school office. Ask the school for a receipt so your record is updated.</Notice></div>
        ) : config.mode === 'test' ? (
          <div className="mb-5"><Notice tone="blue">Payments are currently in test mode. Use only Paystack test cards; no real money will be charged.</Notice></div>
        ) : null}

        {allStudents.length === 0 ? (
          <Panel><EmptyState icon={<Wallet className="h-5 w-5" />} title="No student is linked to your account" description="Please contact the school office so your child’s record is linked to your portal account." /></Panel>
        ) : activeCategories.length === 0 ? (
          <Panel><EmptyState icon={<ReceiptText className="h-5 w-5" />} title="No fees have been set up yet" description="The school has not configured fee categories. Please check back later." /></Panel>
        ) : (
          <div className="space-y-6">
            {summaries.map(({ student, summary }) => {
              const studentPayments = payments.filter((p) => p.student_id === student.id).slice(0, 12);
              const payableCategories = summary.categories.filter((c) => c.balance > 0);
              return (
                <Panel
                  key={student.id}
                  title={`${fullName(student)} · ${student.class_name}`}
                  description={`Admission no: ${student.admission_no}`}
                  actions={<Badge tone={summary.balance > 0 ? 'orange' : 'green'}>{summary.balance > 0 ? `${formatNaira(summary.balance)} outstanding` : 'Fees up to date'}</Badge>}
                >
                  <div className="grid gap-4 sm:grid-cols-3">
                    <div className="rounded-2xl bg-brand-blueSoft/60 p-4">
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-brand-blue">Total billed</p>
                      <p className="mt-1 font-heading text-xl font-bold text-slate-900">{formatNaira(summary.total)}</p>
                    </div>
                    <div className="rounded-2xl bg-emerald-50 p-4">
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-emerald-700">Total paid</p>
                      <p className="mt-1 font-heading text-xl font-bold text-slate-900">{formatNaira(summary.paid)}</p>
                    </div>
                    <div className={`rounded-2xl p-4 ${summary.balance > 0 ? 'bg-brand-orangeSoft' : 'bg-slate-50'}`}>
                      <p className={`text-[11px] font-semibold uppercase tracking-wide ${summary.balance > 0 ? 'text-brand-orange' : 'text-slate-500'}`}>Balance</p>
                      <p className="mt-1 font-heading text-xl font-bold text-slate-900">{formatNaira(summary.balance)}</p>
                    </div>
                  </div>

                  <div className="mt-4">
                    <div className="flex items-center justify-between text-xs text-slate-500">
                      <span>Payment progress</span><span>{summary.percentPaid}%</span>
                    </div>
                    <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-slate-100">
                      <div className={`h-full rounded-full ${summary.percentPaid >= 100 ? 'bg-emerald-500' : 'bg-brand-blue'}`} style={{ width: `${summary.percentPaid}%` }} />
                    </div>
                  </div>

                  <div className="mt-5 overflow-x-auto rounded-2xl border border-slate-200">
                    <table className="w-full min-w-[640px] text-left text-xs">
                      <thead className="bg-slate-50 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                        <tr>
                          <th className="px-4 py-3">Fee</th>
                          <th className="px-4 py-3">Type</th>
                          <th className="px-4 py-3 text-right">Amount</th>
                          <th className="px-4 py-3 text-right">Paid</th>
                          <th className="px-4 py-3 text-right">Balance</th>
                          <th className="px-4 py-3 text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {summary.categories.map(({ category, amount, paid, balance }) => (
                          <tr key={category.id}>
                            <td className="px-4 py-3 font-semibold text-slate-800">{category.name}</td>
                            <td className="px-4 py-3 text-slate-500">{FEE_TYPE_LABELS[category.category_type] ?? category.category_type}</td>
                            <td className="px-4 py-3 text-right text-slate-700">{formatNaira(amount)}</td>
                            <td className="px-4 py-3 text-right text-emerald-700">{formatNaira(paid)}</td>
                            <td className="px-4 py-3 text-right font-semibold text-slate-900">{formatNaira(balance)}</td>
                            <td className="px-4 py-3 text-right">
                              {balance > 0 && config?.enabled ? (
                                <PayNowButton studentId={student.id} categoryId={category.id} amount={balance} label="Pay" />
                              ) : balance > 0 ? (
                                <span className="text-[11px] text-slate-400">Pay at school office</span>
                              ) : (
                                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-600">Paid</span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {summary.balance > 0 && config?.enabled && payableCategories.length > 1 ? (
                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-brand-blue/20 bg-brand-blueSoft/40 p-4">
                      <div>
                        <p className="text-sm font-semibold text-slate-800">Pay the full outstanding balance</p>
                        <p className="text-xs text-slate-500">One secure Paystack payment of {formatNaira(summary.balance)} covering all outstanding fees.</p>
                      </div>
                      <PayNowButton studentId={student.id} amount={summary.balance} label="Pay outstanding balance" />
                    </div>
                  ) : null}

                  {studentPayments.length > 0 ? (
                    <div className="mt-6">
                      <h3 className="font-heading text-sm font-bold text-slate-900">Payment history</h3>
                      <div className="mt-3 overflow-x-auto rounded-2xl border border-slate-200">
                        <table className="w-full min-w-[620px] text-left text-xs">
                          <thead className="bg-slate-50 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                            <tr>
                              <th className="px-4 py-3">Date</th>
                              <th className="px-4 py-3">Reference</th>
                              <th className="px-4 py-3">Fee</th>
                              <th className="px-4 py-3">Method</th>
                              <th className="px-4 py-3 text-right">Amount</th>
                              <th className="px-4 py-3">Status</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {studentPayments.map((p) => (
                              <tr key={p.id}>
                                <td className="px-4 py-3 text-slate-600">{formatPortalDate(p.paid_at)}</td>
                                <td className="px-4 py-3 font-mono text-[11px] text-slate-500">{p.reference}</td>
                                <td className="px-4 py-3 text-slate-600">{p.category_id ? categoryMap.get(p.category_id)?.name ?? 'General payment' : 'General payment'}</td>
                                <td className="px-4 py-3 text-slate-600">{PAYMENT_METHOD_LABELS[p.method] ?? p.method}</td>
                                <td className="px-4 py-3 text-right font-semibold text-slate-900">{formatNaira(p.amount)}</td>
                                <td className="px-4 py-3"><PaymentStatusBadge status={p.status} /></td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  ) : null}
                </Panel>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  // -----------------------------------------------------------------------
  // Staff view: accountant and school administrators
  // -----------------------------------------------------------------------
  if (!staffManager) {
    return (
      <Panel>
        <EmptyState icon={<Wallet className="h-5 w-5" />} title="Fees are managed by the accounts office" description="Your role does not include recording or viewing school-wide fee records." />
      </Panel>
    );
  }

  const activeStudents = allStudents.filter((s) => s.status === 'active');
  const summaries = activeStudents.map((student) => ({ student, summary: summariseStudentFees(student, categories, completed) }));
  const totals = summaries.reduce((acc, { summary }) => ({ billed: acc.billed + summary.total, paid: acc.paid + summary.paid, balance: acc.balance + summary.balance }), { billed: 0, paid: 0, balance: 0 });
  const debtors = summaries.filter((x) => x.summary.balance > 0);
  const filteredSummaries = q
    ? summaries.filter(({ student }) => `${fullName(student)} ${student.admission_no} ${student.class_name}`.toLowerCase().includes(q))
    : summaries;
  const activeCategories = categories.filter((c) => c.is_active);
  const recentPayments = payments.slice(0, 60);
  const daily = summariseDailyCollection(payments, dayParam);
  const dailyDayLabel = formatSchoolDay(daily.day, { weekday: 'long' });
  const dailyMethodTiles = DAILY_COLLECTION_METHODS.filter(
    (method) => method.key !== 'other' || daily.byMethod.other.count > 0,
  );
  const dailyShownPayments = daily.payments.slice(0, 25);

  return (
    <div>
      <PortalPageHeader title="Fees & payments" description="Record payments received at the school office, track outstanding balances and overview online Paystack payments." />

      <Panel
        title="Fees Daily Collection"
        description={`Completed fee payments received on ${dailyDayLabel} (${SCHOOL_TIME_ZONE.replace('_', ' ')} time).`}
        className="mb-6"
        actions={
          <form method="get" className="flex flex-wrap items-center gap-2">
            {q ? <input type="hidden" name="q" value={q} /> : null}
            <label htmlFor="collection-day" className="sr-only">Collection date</label>
            <input
              id="collection-day"
              type="date"
              name="day"
              defaultValue={daily.day}
              className="admin-input !w-auto !py-1.5 text-xs"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-xl bg-brand-blue px-3 py-2 text-xs font-semibold text-white transition hover:bg-brand-blueDark"
            >
              <CalendarDays className="h-3.5 w-3.5" /> View day
            </button>
            {!daily.isToday ? (
              <Link
                href={q ? `/portal/fees?q=${encodeURIComponent(q)}` : '/portal/fees'}
                className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 transition hover:border-brand-blue/40 hover:bg-brand-blueSoft/50 hover:text-brand-blue"
              >
                Today
              </Link>
            ) : null}
          </form>
        }
      >
        <div className="grid gap-4 lg:grid-cols-[1.1fr_1.9fr]">
          <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-brand-blue to-brand-blueDark p-5 text-white shadow-soft">
            <div className="pointer-events-none absolute -right-10 -top-10 h-36 w-36 rounded-full bg-brand-gold/25 blur-2xl" />
            <div className="relative flex items-start justify-between gap-3">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-blue-100">
                  {daily.isToday ? "Today's collection" : 'Collection total'}
                </p>
                <p className="mt-1.5 font-heading text-3xl font-extrabold leading-tight">{formatNaira(daily.total)}</p>
                <p className="mt-1 text-xs text-blue-100">
                  {daily.count} completed payment{daily.count === 1 ? '' : 's'} · {dailyDayLabel}
                </p>
                {daily.count > 0 ? (
                  <p className="mt-0.5 text-xs text-blue-100/90">Average {formatNaira(daily.average)} per payment</p>
                ) : null}
              </div>
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-white/15">
                <Banknote className="h-5 w-5" />
              </span>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {dailyMethodTiles.map((method) => {
              const Icon = METHOD_ICONS[method.key];
              const bucket = daily.byMethod[method.key];
              return (
                <div key={method.key} className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 transition hover:border-brand-blue/30 hover:bg-white hover:shadow-sm">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-[11px] font-bold uppercase tracking-wide text-slate-500">{method.label}</p>
                    <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-white text-brand-blue shadow-sm ring-1 ring-inset ring-slate-200">
                      <Icon className="h-4 w-4" />
                    </span>
                  </div>
                  <p className="mt-2 font-heading text-xl font-extrabold text-slate-900">{formatNaira(bucket.total)}</p>
                  <p className="mt-0.5 text-[11px] text-slate-500">
                    {bucket.count} payment{bucket.count === 1 ? '' : 's'}
                  </p>
                </div>
              );
            })}
          </div>
        </div>

        <div className="mt-4">
          <div className="mb-2 flex items-center justify-between gap-2">
            <h3 className="font-heading text-sm font-bold text-slate-900">Payments received {daily.isToday ? 'today' : `on ${dailyDayLabel}`}</h3>
            <span className="text-[11px] text-slate-500">{daily.count} recorded</span>
          </div>
          {dailyShownPayments.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 px-4 py-6 text-center">
              <p className="text-sm font-semibold text-slate-700">No payments recorded for this day</p>
              <p className="mt-1 text-xs text-slate-500">Record a payment below or choose another date to review the daily collection.</p>
            </div>
          ) : (
            <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
              {dailyShownPayments.map((p) => {
                const student = studentMap.get(p.student_id);
                const category = p.category_id ? categoryMap.get(p.category_id) : null;
                return (
                  <div key={p.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 p-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-800">
                        {student ? fullName(student) : 'Unknown student'}
                        <span className="font-normal text-slate-500"> · {student?.class_name ?? ''}</span>
                      </p>
                      <p className="mt-0.5 text-[11px] text-slate-500">
                        {category?.name ?? 'General payment'} · {PAYMENT_METHOD_LABELS[p.method] ?? p.method} · {formatSchoolTime(p.paid_at)}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <p className="font-heading text-sm font-bold text-slate-900">{formatNaira(p.amount)}</p>
                      <PaymentStatusBadge status={p.status} />
                    </div>
                  </div>
                );
              })}
              {daily.payments.length > dailyShownPayments.length ? (
                <p className="pt-1 text-center text-[11px] text-slate-500">
                  Showing the latest {dailyShownPayments.length} of {daily.payments.length} payments for this day. The total above includes all of them.
                </p>
              ) : null}
            </div>
          )}
        </div>
      </Panel>

      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total billed" value={formatNaira(totals.billed)} hint={`${activeStudents.length} active students`} icon={<ReceiptText className="h-4 w-4" />} />
        <StatCard label="Total collected" value={formatNaira(totals.paid)} hint="Confirmed payments" tone="green" icon={<Wallet className="h-4 w-4" />} />
        <StatCard label="Outstanding" value={formatNaira(totals.balance)} hint={`${debtors.length} student${debtors.length === 1 ? '' : 's'} owing`} tone="orange" icon={<CreditCard className="h-4 w-4" />} />
        <StatCard label="Active fee categories" value={activeCategories.length} hint="Used to calculate bills" tone="gold" icon={<ReceiptText className="h-4 w-4" />} />
      </div>

      {activeCategories.length === 0 ? <div className="mb-6"><Notice tone="amber">No active fee categories are configured, so every student currently has a zero bill. Add fee categories first.</Notice></div> : null}

      <details className="mb-6 rounded-2xl border border-slate-200 bg-white shadow-sm" open={payments.length === 0}>
        <summary className="flex cursor-pointer list-none items-center gap-2 px-5 py-4 font-heading text-sm font-bold text-slate-900">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-blue text-white"><Wallet className="h-4 w-4" /></span> Record a payment
        </summary>
        <div className="border-t border-slate-100 p-5">
          <ActionForm action={recordPaymentAction} submitLabel="Record payment" resetOnSuccess>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              <Field label="Student *" htmlFor="pay-student">
                <select id="pay-student" name="student_id" required defaultValue="" className="admin-input">
                  <option value="">Select a student…</option>
                  {allStudents.map((s) => <option key={s.id} value={s.id}>{fullName(s)} · {s.class_name} · {s.admission_no}</option>)}
                </select>
              </Field>
              <Field label="Fee category (optional)" htmlFor="pay-category" hint="Leave as general payment if not tied to one fee.">
                <select id="pay-category" name="category_id" defaultValue="" className="admin-input">
                  <option value="">General payment</option>
                  {activeCategories.map((c) => <option key={c.id} value={c.id}>{c.name} · {formatNaira(c.amount)}{c.class_name ? ` · ${c.class_name}` : ''}</option>)}
                </select>
              </Field>
              <Field label="Amount (₦) *" htmlFor="pay-amount">
                <input id="pay-amount" name="amount" type="number" min="0.01" step="0.01" required className="admin-input" placeholder="0.00" />
              </Field>
              <Field label="Payment method *" htmlFor="pay-method">
                <select id="pay-method" name="method" defaultValue="bank_transfer" className="admin-input">
                  <option value="bank_transfer">Bank transfer</option>
                  <option value="cash">Cash</option>
                  <option value="pos">POS</option>
                </select>
              </Field>
              <Field label="Payment reference" htmlFor="pay-reference" hint="Leave blank to generate one automatically. Must be unique.">
                <input id="pay-reference" name="reference" maxLength={80} className="admin-input font-mono" placeholder="Auto-generated" />
              </Field>
              <Field label="Date paid" htmlFor="pay-date" hint="Leave blank for today.">
                <input id="pay-date" name="paid_at" type="date" className="admin-input" />
              </Field>
              <Field label="Term" htmlFor="pay-term">
                <select id="pay-term" name="term" defaultValue={settings.current_term} className="admin-input">
                  {TERMS.map((t) => <option key={t} value={t}>{t}</option>)}
                </select>
              </Field>
              <Field label="Session" htmlFor="pay-session">
                <input id="pay-session" name="session" defaultValue={settings.current_session} className="admin-input" />
              </Field>
              <Field label="Notes" htmlFor="pay-notes">
                <input id="pay-notes" name="notes" maxLength={500} className="admin-input" placeholder="e.g. Part payment, teller number" />
              </Field>
            </div>
          </ActionForm>
          {activeStudents.length === 0 ? <p className="mt-4 text-xs text-amber-700">No active students exist yet. Add students first on the Students page.</p> : null}
        </div>
      </details>

      <div className="grid gap-6 xl:grid-cols-[1fr_1fr]">
        <Panel title="Student balances" description="Active students only. Filter by name, admission number or class.">
          <form method="get" className="mb-4 flex gap-2">
            <input name="q" defaultValue={q} className="admin-input" placeholder="Search students…" aria-label="Search students" />
            <button type="submit" className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-brand-blue px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-blueDark"><Search className="h-4 w-4" /> Search</button>
          </form>
          {filteredSummaries.length === 0 ? (
            <p className="rounded-xl border border-dashed border-slate-300 px-4 py-6 text-center text-sm text-slate-500">{q ? 'No students match your search.' : 'No active students yet.'}</p>
          ) : (
            <div className="max-h-[640px] space-y-2 overflow-y-auto pr-1">
              {filteredSummaries.map(({ student, summary }) => (
                <div key={student.id} className="rounded-xl border border-slate-200 p-3.5">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-semibold text-slate-800">{fullName(student)}</p>
                      <p className="text-[11px] text-slate-500">{student.class_name} · {student.admission_no}</p>
                    </div>
                    <div className="text-right">
                      <p className={`text-sm font-bold ${summary.balance > 0 ? 'text-brand-orange' : 'text-emerald-600'}`}>{summary.balance > 0 ? `${formatNaira(summary.balance)} owing` : 'Paid in full'}</p>
                      <p className="text-[11px] text-slate-500">{formatNaira(summary.paid)} of {formatNaira(summary.total)}</p>
                    </div>
                  </div>
                  <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-100">
                    <div className={`h-full rounded-full ${summary.percentPaid >= 100 ? 'bg-emerald-500' : 'bg-brand-blue'}`} style={{ width: `${summary.percentPaid}%` }} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </Panel>

        <Panel title="Recent payments" description={`${payments.length} payment record${payments.length === 1 ? '' : 's'} loaded.`}>
          {recentPayments.length === 0 ? (
            <EmptyState icon={<ReceiptText className="h-5 w-5" />} title="No payments recorded" description="Use “Record a payment” above when money is received at the school office. Online Paystack payments appear here automatically after verification." />
          ) : (
            <div className="max-h-[640px] space-y-2 overflow-y-auto pr-1">
              {recentPayments.map((p) => {
                const student = studentMap.get(p.student_id);
                const category = p.category_id ? categoryMap.get(p.category_id) : null;
                return (
                  <div key={p.id} className="rounded-xl border border-slate-200 p-3.5">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-slate-800">{student ? fullName(student) : 'Unknown student'} <span className="font-normal text-slate-500">· {student?.class_name ?? ''}</span></p>
                        <p className="mt-0.5 text-[11px] text-slate-500">{category?.name ?? 'General payment'} · {PAYMENT_METHOD_LABELS[p.method] ?? p.method} · {formatPortalDate(p.paid_at)}</p>
                        <p className="mt-0.5 truncate font-mono text-[10px] text-slate-400">{p.reference}{p.gateway_reference ? ` · gateway ${p.gateway_reference}` : ''}</p>
                        {p.notes ? <p className="mt-1 text-[11px] text-slate-500">{p.notes}</p> : null}
                      </div>
                      <div className="flex shrink-0 flex-col items-end gap-1.5">
                        <p className="font-heading text-sm font-bold text-slate-900">{formatNaira(p.amount)}</p>
                        <PaymentStatusBadge status={p.status} />
                        <ActionForm action={deletePaymentAction} submitLabel="Delete" compact confirmText={`Delete payment ${p.reference} of ${formatNaira(p.amount)}? This cannot be undone.`} submitClassName="rounded-lg border border-red-200 px-2.5 py-1 text-[11px] font-semibold text-red-600 hover:bg-red-50">
                          <input type="hidden" name="id" value={p.id} />
                        </ActionForm>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Panel>
      </div>
    </div>
  );
}
