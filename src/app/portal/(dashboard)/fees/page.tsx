import Link from 'next/link';
import { Banknote, Building2, CalendarDays, CreditCard, Globe, ReceiptText, Search, ShieldCheck, Trash2, Wallet } from 'lucide-react';
import { PortalPageHeader, Panel, Field, Badge, EmptyState, StatCard, Notice } from '@/components/portal/ui';
import { ActionForm } from '@/components/admin/ActionForm';
import { PayNowButton } from '@/components/portal/PayNowButton';
import { PaymentRecordFields, type PaymentCategoryOption, type PaymentStudentOption } from '@/components/portal/PaymentRecordFields';
import { StudentBalanceList, type StudentBalanceItem } from '@/components/portal/StudentBalanceList';
import { requirePortal } from '@/lib/portal/auth';
import { canManage, isFamilyRole } from '@/lib/portal/access';
import { getPortalClient } from '@/lib/portal/scoped-client';
import { getPortalSettings } from '@/lib/portal/data';
import { summariseStudentFees } from '@/lib/portal/fees';
import { resolvePaymentConfig } from '@/lib/portal/payments';
import { formatNaira, formatPortalDate, fullName, todayISO, PAYMENT_METHOD_LABELS, FEE_TYPE_LABELS } from '@/lib/portal/utils';
import {
  DAILY_COLLECTION_METHODS,
  SCHOOL_TIME_ZONE,
  formatSchoolDay,
  formatSchoolTime,
  normaliseDayKey,
  summariseDailyCollection,
  type DailyCollectionMethod,
} from '@/lib/portal/daily-collection';
import { approvePaymentAction, deletePaymentAction, recordPaymentAction, rejectPaymentAction, submitManualPaymentAction } from '@/actions/portal/fees';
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

/** A bank-transfer/POS payment submitted by a parent or student for approval. */
function isManualSubmission(payment: Payment) {
  return Boolean(payment.submitted_by) && (payment.method === 'bank_transfer' || payment.method === 'pos');
}

function PaymentStatusBadge({ status, manual = false }: { status: string; manual?: boolean }) {
  if (status === 'completed') return <Badge tone="green">Completed</Badge>;
  if (status === 'pending') return <Badge tone="gold">{manual ? 'Awaiting approval' : 'Pending'}</Badge>;
  if (status === 'rejected') return <Badge tone="red">Rejected</Badge>;
  return <Badge tone="red">Failed</Badge>;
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
    resolvePaymentConfig(),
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
    const familyPaymentStudents: PaymentStudentOption[] = summaries.map(({ student, summary }) => ({
      id: student.id,
      name: fullName(student),
      className: student.class_name ?? null,
      division: student.division,
      admissionNo: student.admission_no,
      balance: summary.balance,
      owing: summary.categories
        .filter(({ balance }) => balance > 0)
        .map(({ category, balance }) => ({ id: category.id, name: category.name, balance })),
    }));
    const familyPaymentCategories: PaymentCategoryOption[] = activeCategories.map((category) => ({
      id: category.id,
      name: category.name,
      amount: Number(category.amount || 0),
      className: category.class_name ?? null,
      division: category.division ?? 'all',
    }));
    return (
      <div>
        <PortalPageHeader
          title="Fees & payments"
          description="See what has been billed to your child, what has been paid and what is outstanding. Pay online with Paystack, or submit a bank-transfer / POS payment for approval by the accounts office."
        />

        {!config?.enabled ? (
          <div className="mb-5"><Notice tone="amber">Online Paystack payment is not enabled yet. You can still submit a bank-transfer or POS payment below for approval, or pay at the school office. Ask the school for a receipt so your record is updated.</Notice></div>
        ) : config.mode === 'test' ? (
          <div className="mb-5"><Notice tone="blue">Payments are currently in test mode. Use only Paystack test cards; no real money will be charged.</Notice></div>
        ) : null}

        {allStudents.length === 0 ? (
          <Panel><EmptyState icon={<Wallet className="h-5 w-5" />} title="No student is linked to your account" description="Please contact the school office so your child’s record is linked to your portal account." /></Panel>
        ) : activeCategories.length === 0 ? (
          <Panel><EmptyState icon={<ReceiptText className="h-5 w-5" />} title="No fees have been set up yet" description="The school has not configured fee categories. Please check back later." /></Panel>
        ) : (
          <div className="space-y-6">
            <details className="rounded-xl border border-slate-200 bg-white shadow-sm sm:rounded-2xl" open>
              <summary className="flex cursor-pointer list-none items-center gap-3 px-3 py-3 sm:px-5 sm:py-4 [&::-webkit-details-marker]:hidden">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-brand-goldSoft text-brand-blue sm:h-9 sm:w-9"><Building2 className="h-4 w-4" /></span>
                <span className="min-w-0">
                  <span className="block font-heading text-[13px] font-bold text-slate-900 sm:text-base">Submit a bank transfer or POS payment</span>
                  <span className="mt-0.5 block text-[11px] leading-4 text-slate-500 sm:text-xs sm:leading-5">Paid at a bank or by POS? Send the payment details for the accounts office to confirm and add to your child’s record.</span>
                </span>
              </summary>
              <div className="border-t border-slate-100 p-3 sm:p-5">
                <ActionForm action={submitManualPaymentAction} submitLabel="Submit for approval" resetOnSuccess>
                  <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                    <PaymentRecordFields students={familyPaymentStudents} categories={familyPaymentCategories} />
                    <Field label="Payment method *" htmlFor="submit-method">
                      <select id="submit-method" name="method" defaultValue="bank_transfer" className="admin-input">
                        <option value="bank_transfer">Bank transfer</option>
                        <option value="pos">POS</option>
                      </select>
                    </Field>
                    <Field label="Bank/POS reference or teller no. *" htmlFor="submit-reference" hint="Shown to the accounts office to confirm your payment.">
                      <input inputMode="text" id="submit-reference" name="reference" required minLength={3} maxLength={80} className="admin-input font-mono" placeholder="e.g. TRF-123456789 or POS slip no." />
                    </Field>
                    <Field label="Date paid" htmlFor="submit-date" hint="Leave blank for today.">
                      <input id="submit-date" name="paid_at" type="date" defaultValue={todayISO()} className="admin-input" />
                    </Field>
                    <Field label="Notes" htmlFor="submit-notes" className="md:col-span-2 lg:col-span-2">
                      <input inputMode="text" id="submit-notes" name="notes" maxLength={500} className="admin-input" placeholder="e.g. Teller number, part payment, paying for both children" />
                    </Field>
                  </div>
                </ActionForm>
                <div className="mt-4 flex items-start gap-2 rounded-xl border border-brand-blue/20 bg-brand-blueSoft/40 p-3 text-[11px] leading-5 text-slate-600">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-brand-blue" />
                  <span>Submissions stay pending until the accounts office approves them. Pending amounts are not added to your balance or payment progress, and you can follow the status in the payment history below.</span>
                </div>
              </div>
            </details>

            {summaries.map(({ student, summary }) => {
              const studentPayments = payments.filter((p) => p.student_id === student.id).slice(0, 12);
              const payableCategories = summary.categories.filter((c) => c.balance > 0);
              const pendingSubmissions = payments.filter((p) => p.student_id === student.id && p.status === 'pending' && isManualSubmission(p));
              const pendingTotal = pendingSubmissions.reduce((sum, p) => sum + Number(p.amount || 0), 0);
              return (
                <Panel
                  key={student.id}
                  title={`${fullName(student)} · ${student.class_name}`}
                  description={`Admission no: ${student.admission_no}`}
                  actions={<Badge tone={summary.balance > 0 ? 'orange' : 'green'}>{summary.balance > 0 ? `${formatNaira(summary.balance)} outstanding` : 'Fees up to date'}</Badge>}
                >
                  {pendingSubmissions.length > 0 ? (
                    <div className="mb-4">
                      <Notice tone="amber">
                        {pendingSubmissions.length} payment submission{pendingSubmissions.length === 1 ? '' : 's'} totalling {formatNaira(pendingTotal)} {pendingSubmissions.length === 1 ? 'is' : 'are'} awaiting school approval. Your paid total and balance will update once the accounts office confirms.
                      </Notice>
                    </div>
                  ) : null}
                  <div className="grid gap-4 sm:grid-cols-3">
                    <div className="rounded-xl sm:rounded-2xl bg-brand-blueSoft/60 p-3 sm:p-4">
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-brand-blue">Total billed</p>
                      <p className="mt-1 font-heading text-xl font-bold text-slate-900">{formatNaira(summary.total)}</p>
                    </div>
                    <div className="rounded-xl sm:rounded-2xl bg-emerald-50 p-3 sm:p-4">
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-emerald-700">Total paid</p>
                      <p className="mt-1 font-heading text-xl font-bold text-slate-900">{formatNaira(summary.paid)}</p>
                    </div>
                    <div className={`rounded-xl sm:rounded-2xl p-3 sm:p-4 ${summary.balance > 0 ? 'bg-brand-orangeSoft' : 'bg-slate-50'}`}>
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

                  <div className="mt-5 overflow-x-auto rounded-xl sm:rounded-2xl border border-slate-200">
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
                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl sm:rounded-2xl border border-brand-blue/20 bg-brand-blueSoft/40 p-3 sm:p-4">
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
                      <div className="mt-3 overflow-x-auto rounded-xl sm:rounded-2xl border border-slate-200">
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
                                <td className="px-4 py-3 font-mono text-[11px] text-slate-500">
                                  <span className="block">{p.reference}</span>
                                  {p.external_reference ? <span className="block text-[10px] text-slate-400">Bank/POS ref: {p.external_reference}</span> : null}
                                </td>
                                <td className="px-4 py-3 text-slate-600">{p.category_id ? categoryMap.get(p.category_id)?.name ?? 'General payment' : 'General payment'}</td>
                                <td className="px-4 py-3 text-slate-600">{PAYMENT_METHOD_LABELS[p.method] ?? p.method}</td>
                                <td className="px-4 py-3 text-right font-semibold text-slate-900">{formatNaira(p.amount)}</td>
                                <td className="px-4 py-3">
                                  <PaymentStatusBadge status={p.status} manual={isManualSubmission(p)} />
                                  {p.status === 'rejected' && p.review_notes ? (
                                    <p className="mt-1 max-w-[200px] text-[10px] leading-4 text-red-600">Reason: {p.review_notes}</p>
                                  ) : null}
                                </td>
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
  const pendingSubmissions = payments
    .filter((p) => p.status === 'pending' && isManualSubmission(p) && studentMap.has(p.student_id))
    .sort((a, b) => new Date(b.created_at ?? b.paid_at).getTime() - new Date(a.created_at ?? a.paid_at).getTime());
  const daily = summariseDailyCollection(payments, dayParam);
  const dailyDayLabel = formatSchoolDay(daily.day, { weekday: 'long' });
  const dailyMethodTiles = DAILY_COLLECTION_METHODS.filter(
    (method) => method.key !== 'other' || daily.byMethod.other.count > 0,
  );
  const dailyShownPayments = daily.payments.slice(0, 25);
  const summaryByStudent = new Map(summaries.map(({ student, summary }) => [student.id, summary]));
  const paymentStudents: PaymentStudentOption[] = allStudents.map((student) => {
    const summary = summaryByStudent.get(student.id) ?? summariseStudentFees(student, categories, completed);
    return {
      id: student.id,
      name: fullName(student),
      className: student.class_name ?? null,
      division: student.division,
      admissionNo: student.admission_no,
      balance: summary.balance,
      owing: summary.categories
        .filter(({ balance }) => balance > 0)
        .map(({ category, balance }) => ({ id: category.id, name: category.name, balance })),
    };
  });
  const paymentCategories: PaymentCategoryOption[] = activeCategories.map((category) => ({
    id: category.id,
    name: category.name,
    amount: Number(category.amount || 0),
    className: category.class_name ?? null,
    division: category.division ?? 'all',
  }));
  const balanceRows: StudentBalanceItem[] = filteredSummaries.map(({ student, summary }) => ({
    id: student.id,
    name: fullName(student),
    className: student.class_name ?? '',
    admissionNo: student.admission_no,
    balance: summary.balance,
    paid: summary.paid,
    total: summary.total,
    percentPaid: summary.percentPaid,
  }));
  const paystackEnabled = Boolean(config?.enabled);

  return (
    <div>
      <PortalPageHeader title="Fees & payments" description="Approve bank-transfer/POS payment submissions from families, record payments received at the school office, track outstanding balances and overview online Paystack payments." />

      <Panel
        title="Payment approvals"
        description="Bank-transfer and POS payments submitted by students and parents. Approving adds the payment to confirmed fees and balances; rejecting keeps it out of balances."
        className="mb-6"
        actions={<Badge tone={pendingSubmissions.length > 0 ? 'gold' : 'green'}>{pendingSubmissions.length > 0 ? `${pendingSubmissions.length} awaiting approval` : 'All caught up'}</Badge>}
      >
        {pendingSubmissions.length === 0 ? (
          <p className="rounded-xl border border-dashed border-slate-300 px-4 py-5 text-center text-xs text-slate-500">
            No bank-transfer or POS payment submissions are waiting for approval. New submissions from students and parents appear here.
          </p>
        ) : (
          <div className="space-y-3">
            {pendingSubmissions.map((p) => {
              const student = studentMap.get(p.student_id);
              const category = p.category_id ? categoryMap.get(p.category_id) : null;
              return (
                <div key={p.id} className="rounded-xl border border-slate-200 p-3 sm:p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-800">
                        {student ? fullName(student) : 'Unknown student'}
                        <span className="font-normal text-slate-500"> · {student?.class_name ?? ''}</span>
                      </p>
                      <p className="mt-0.5 text-[11px] text-slate-500">
                        {category?.name ?? 'General payment'} · {PAYMENT_METHOD_LABELS[p.method] ?? p.method} · paid {formatPortalDate(p.paid_at)}
                      </p>
                      <p className="mt-0.5 font-mono text-[11px] text-slate-600">
                        Bank/POS ref: {p.external_reference || '—'}
                        <span className="text-slate-400"> · Request {p.reference}</span>
                      </p>
                      {p.notes ? <p className="mt-1 text-[11px] text-slate-500">Family note: {p.notes}</p> : null}
                      <p className="mt-0.5 text-[10px] text-slate-400">Submitted {formatPortalDate(p.created_at ?? p.paid_at)}</p>
                    </div>
                    <p className="font-heading text-lg font-extrabold text-slate-900">{formatNaira(p.amount)}</p>
                  </div>
                  <div className="mt-3 grid gap-3 sm:grid-cols-[auto_1fr] sm:items-start">
                    <ActionForm
                      action={approvePaymentAction}
                      submitLabel="Approve & confirm"
                      compact
                      confirmText={`Approve ${formatNaira(p.amount)} ${PAYMENT_METHOD_LABELS[p.method] ?? p.method} payment for ${student ? fullName(student) : 'this student'}? It will be added to confirmed payments and balances.`}
                      submitClassName="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
                    >
                      <input type="hidden" name="id" value={p.id} />
                    </ActionForm>
                    <ActionForm
                      action={rejectPaymentAction}
                      submitLabel="Reject submission"
                      compact
                      resetOnSuccess
                      confirmText="Reject this payment submission? It will stay out of confirmed balances and the family can submit a corrected entry."
                      submitClassName="mt-2 inline-flex items-center justify-center gap-2 rounded-xl border border-red-200 bg-white px-3.5 py-2 text-xs font-semibold text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      <input type="hidden" name="id" value={p.id} />
                      <input
                        inputMode="text"
                        name="review_notes"
                        maxLength={300}
                        placeholder="Reason for rejection (optional, shown to the family)"
                        aria-label={`Rejection reason for ${student ? fullName(student) : 'payment'}`}
                        className="admin-input !py-1.5 text-xs"
                      />
                    </ActionForm>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Panel>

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
          <div className="relative overflow-hidden rounded-xl bg-gradient-to-br from-brand-blue to-brand-blueDark p-3.5 text-white shadow-soft sm:rounded-2xl sm:p-5">
            <div className="pointer-events-none absolute -right-10 -top-10 h-36 w-36 rounded-full bg-brand-gold/25 blur-2xl" />
            <div className="relative flex items-start justify-between gap-3">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-blue-100 sm:text-[11px]">
                  {daily.isToday ? "Today's collection" : 'Collection total'}
                </p>
                <p className="mt-1 font-heading text-2xl font-extrabold leading-tight sm:mt-1.5 sm:text-3xl">{formatNaira(daily.total)}</p>
                <p className="mt-0.5 text-[11px] text-blue-100 sm:mt-1 sm:text-xs">
                  {daily.count} completed payment{daily.count === 1 ? '' : 's'} · {dailyDayLabel}
                </p>
                {daily.count > 0 ? (
                  <p className="mt-0.5 text-[11px] text-blue-100/90 sm:text-xs">Average {formatNaira(daily.average)} per payment</p>
                ) : null}
              </div>
              <span className="hidden h-10 w-10 shrink-0 items-center justify-center rounded-xl sm:rounded-2xl bg-white/15 sm:flex">
                <Banknote className="h-5 w-5" />
              </span>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 sm:gap-3">
            {dailyMethodTiles.map((method) => {
              const Icon = METHOD_ICONS[method.key];
              const bucket = daily.byMethod[method.key];
              return (
                <div key={method.key} className="rounded-xl border border-slate-200 bg-slate-50/70 p-2 transition hover:border-brand-blue/30 hover:bg-white hover:shadow-sm sm:rounded-2xl sm:p-3">
                  <div className="flex items-center justify-between gap-1 sm:gap-2">
                    <p className="truncate text-[9px] font-bold uppercase tracking-wide text-slate-500 sm:text-[11px]">{method.label}</p>
                    <span className="hidden h-8 w-8 items-center justify-center rounded-xl bg-white text-brand-blue shadow-sm ring-1 ring-inset ring-slate-200 sm:flex">
                      <Icon className="h-4 w-4" />
                    </span>
                  </div>
                  <p className="mt-1 truncate font-heading text-sm font-extrabold text-slate-900 sm:mt-2 sm:text-xl">{formatNaira(bucket.total)}</p>
                  <p className="mt-0.5 text-[10px] text-slate-500 sm:text-[11px]">
                    {bucket.count} payment{bucket.count === 1 ? '' : 's'}
                  </p>
                </div>
              );
            })}
          </div>
        </div>

        <div className="mt-3 sm:mt-4">
          <div className="mb-2 flex items-center justify-between gap-2">
            <h3 className="font-heading text-sm font-bold text-slate-900">Payments received {daily.isToday ? 'today' : `on ${dailyDayLabel}`}</h3>
            <span className="text-[11px] text-slate-500">{daily.count} recorded</span>
          </div>
          {dailyShownPayments.length === 0 ? (
            <div className="rounded-xl sm:rounded-2xl border border-dashed border-slate-300 px-4 py-6 text-center">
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
                      <PaymentStatusBadge status={p.status} manual={isManualSubmission(p)} />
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

      <div className="mb-6 grid grid-cols-2 gap-2 sm:gap-4 xl:grid-cols-4">
        <StatCard label="Total billed" value={formatNaira(totals.billed)} hint={`${activeStudents.length} active students`} icon={<ReceiptText className="h-4 w-4" />} />
        <StatCard label="Total collected" value={formatNaira(totals.paid)} hint="Confirmed payments" tone="green" icon={<Wallet className="h-4 w-4" />} />
        <StatCard label="Outstanding" value={formatNaira(totals.balance)} hint={`${debtors.length} student${debtors.length === 1 ? '' : 's'} owing`} tone="orange" icon={<CreditCard className="h-4 w-4" />} />
        <StatCard label="Active fee categories" value={activeCategories.length} hint="Used to calculate bills" tone="gold" icon={<ReceiptText className="h-4 w-4" />} />
      </div>

      {activeCategories.length === 0 ? <div className="mb-6"><Notice tone="amber">No active fee categories are configured, so every student currently has a zero bill. Add fee categories first.</Notice></div> : null}

      <details className="mb-4 rounded-xl border border-slate-200 bg-white shadow-sm sm:mb-6 sm:rounded-2xl" open={payments.length === 0}>
        <summary className="flex cursor-pointer list-none items-center gap-2 px-3 py-3 font-heading text-[13px] font-bold text-slate-900 sm:px-5 sm:py-4 sm:text-sm">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-brand-blue text-white sm:h-8 sm:w-8"><Wallet className="h-4 w-4" /></span> Record a payment
        </summary>
        <div className="border-t border-slate-100 p-3 sm:p-5">
          <ActionForm action={recordPaymentAction} submitLabel="Record payment" resetOnSuccess>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              <PaymentRecordFields students={paymentStudents} categories={paymentCategories} />
              <Field label="Payment method *" htmlFor="pay-method">
                <select id="pay-method" name="method" defaultValue="bank_transfer" className="admin-input">
                  <option value="bank_transfer">Bank transfer</option>
                  <option value="cash">Cash</option>
                  <option value="pos">POS</option>
                </select>
              </Field>
              <Field label="Payment reference" htmlFor="pay-reference" hint="Leave blank to generate one automatically. Must be unique.">
                <input inputMode="text" id="pay-reference" name="reference" maxLength={80} className="admin-input font-mono" placeholder="Auto-generated" />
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
                <input inputMode="text" id="pay-session" name="session" defaultValue={settings.current_session} className="admin-input" />
              </Field>
              <Field label="Notes" htmlFor="pay-notes">
                <input inputMode="text" id="pay-notes" name="notes" maxLength={500} className="admin-input" placeholder="e.g. Part payment, teller number" />
              </Field>
            </div>
          </ActionForm>
          {activeStudents.length === 0 ? <p className="mt-4 text-xs text-amber-700">No active students exist yet. Add students first on the Students page.</p> : null}
        </div>
      </details>

      <div className="grid gap-3 sm:gap-6 xl:grid-cols-[1fr_1fr]">
        <Panel
          title="Student balances"
          description={
            paystackEnabled
              ? 'Active students only. Filter by name, admission number or class. Hover an owing student to make a Paystack payment.'
              : 'Active students only. Filter by name, admission number or class.'
          }
        >
          <form method="get" className="mb-4 flex gap-2">
            <input inputMode="text" name="q" defaultValue={q} className="admin-input" placeholder="Search students…" aria-label="Search students" />
            <button type="submit" className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-brand-blue px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-blueDark"><Search className="h-4 w-4" /> Search</button>
          </form>
          {filteredSummaries.length === 0 ? (
            <p className="rounded-xl border border-dashed border-slate-300 px-4 py-6 text-center text-sm text-slate-500">{q ? 'No students match your search.' : 'No active students yet.'}</p>
          ) : (
            <div className="max-h-[640px] overflow-y-auto pr-1">
              <StudentBalanceList students={balanceRows} paymentsEnabled={paystackEnabled} />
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
                  <div key={p.id} className="rounded-xl border border-slate-200 p-2.5 sm:p-3.5">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-slate-800">{student ? fullName(student) : 'Unknown student'} <span className="font-normal text-slate-500">· {student?.class_name ?? ''}</span></p>
                        <p className="mt-0.5 text-[11px] text-slate-500">{category?.name ?? 'General payment'} · {PAYMENT_METHOD_LABELS[p.method] ?? p.method} · {formatPortalDate(p.paid_at)}</p>
                        <p className="mt-0.5 truncate font-mono text-[10px] text-slate-400">{p.reference}{p.external_reference ? ` · bank/POS ref ${p.external_reference}` : ''}{p.gateway_reference ? ` · gateway ${p.gateway_reference}` : ''}</p>
                        {p.notes ? <p className="mt-1 text-[11px] text-slate-500">{p.notes}</p> : null}
                        {p.review_notes ? <p className="mt-1 text-[11px] text-slate-500">Review note: {p.review_notes}</p> : null}
                      </div>
                      <div className="flex shrink-0 flex-col items-end gap-1.5">
                        <p className="font-heading text-sm font-bold text-slate-900">{formatNaira(p.amount)}</p>
                        <PaymentStatusBadge status={p.status} manual={isManualSubmission(p)} />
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
