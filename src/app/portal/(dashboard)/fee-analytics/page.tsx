import { BarChart3, TrendingUp, Wallet } from 'lucide-react';
import { PortalPageHeader, Panel, StatCard, Badge, Notice } from '@/components/portal/ui';
import { requirePortal } from '@/lib/portal/auth';
import { getPortalClient } from '@/lib/portal/scoped-client';
import { summariseStudentFees, applicableFeeCategories } from '@/lib/portal/fees';
import { formatNaira, fullName, FEE_TYPE_LABELS, PAYMENT_METHOD_LABELS } from '@/lib/portal/utils';
import type { FeeCategory, Payment, PortalStudent } from '@/lib/portal/types';

export const dynamic = 'force-dynamic';

export default async function FeeAnalyticsPage() {
  await requirePortal('fee-analytics');
  const supabase = await getPortalClient();
  const [studentsRes, categoriesRes, paymentsRes] = await Promise.all([
    supabase.from('students').select('*').order('surname', { ascending: true }),
    supabase.from('fee_categories').select('*').order('name', { ascending: true }),
    supabase.from('payments').select('*').order('paid_at', { ascending: false }).limit(5000),
  ]);
  const students = (studentsRes.data ?? []) as PortalStudent[];
  const categories = (categoriesRes.data ?? []) as FeeCategory[];
  const payments = (paymentsRes.data ?? []) as Payment[];
  const completed = payments.filter((p) => p.status === 'completed');
  const activeStudents = students.filter((s) => s.status === 'active');

  const summaries = activeStudents.map((student) => ({ student, summary: summariseStudentFees(student, categories, completed) }));
  const totals = summaries.reduce((acc, { summary }) => ({ billed: acc.billed + summary.total, paid: acc.paid + summary.paid, balance: acc.balance + summary.balance }), { billed: 0, paid: 0, balance: 0 });
  const collectionRate = totals.billed > 0 ? Math.round((totals.paid / totals.billed) * 100) : 0;

  const classRows = Array.from(new Set(activeStudents.map((s) => s.class_name))).sort().map((className) => {
    const rows = summaries.filter(({ student }) => student.class_name === className);
    const sum = rows.reduce((acc, { summary }) => ({ billed: acc.billed + summary.total, paid: acc.paid + summary.paid, balance: acc.balance + summary.balance }), { billed: 0, paid: 0, balance: 0 });
    return { className, count: rows.length, ...sum, rate: sum.billed > 0 ? Math.round((sum.paid / sum.billed) * 100) : 0 };
  });

  const categoryRows = categories.map((category) => {
    const applicable = activeStudents.filter((s) => category.is_active && (!category.class_name || category.class_name === s.class_name));
    const billed = applicable.length * Number(category.amount);
    const paid = completed.filter((p) => p.category_id === category.id && activeStudents.some((s) => s.id === p.student_id)).reduce((sum, p) => sum + Number(p.amount), 0);
    return { category, students: applicable.length, billed, paid, balance: Math.max(0, billed - paid), rate: billed > 0 ? Math.round((paid / billed) * 100) : 0 };
  });
  const generalPayments = completed.filter((p) => !p.category_id).reduce((sum, p) => sum + Number(p.amount), 0);
  const methodRows = (['paystack', 'bank_transfer', 'cash', 'pos'] as const).map((method) => {
    const rows = completed.filter((p) => p.method === method);
    return { method, count: rows.length, total: rows.reduce((sum, p) => sum + Number(p.amount), 0) };
  });
  const topDebtors = summaries.filter((x) => x.summary.balance > 0).sort((a, b) => b.summary.balance - a.summary.balance).slice(0, 15);
  const pendingCount = payments.filter((p) => p.status === 'pending').length;
  const rejectedCount = payments.filter((p) => p.status === 'rejected').length;
  const failedCount = payments.filter((p) => p.status === 'failed').length;

  return (
    <div>
      <PortalPageHeader title="Fee analytics" description="A clear picture of billed fees, collections and outstanding balances across the school. Figures use active fee categories and active students." />

      <div className="mb-6 grid grid-cols-2 gap-2 sm:gap-4 xl:grid-cols-4">
        <StatCard label="Total billed" value={formatNaira(totals.billed)} hint={`${activeStudents.length} active students`} icon={<BarChart3 className="h-4 w-4" />} />
        <StatCard label="Total collected" value={formatNaira(totals.paid)} hint={`${collectionRate}% of billed fees`} tone="green" icon={<Wallet className="h-4 w-4" />} />
        <StatCard label="Outstanding" value={formatNaira(totals.balance)} hint={`${topDebtors.length}${topDebtors.length === 15 ? '+' : ''} student${topDebtors.length === 1 ? '' : 's'} shown as owing`} tone="orange" icon={<TrendingUp className="h-4 w-4" />} />
        <StatCard label="Collection rate" value={`${collectionRate}%`} hint="Collected ÷ billed" tone="gold" icon={<TrendingUp className="h-4 w-4" />} />
      </div>

      {categories.filter((c) => c.is_active).length === 0 ? <div className="mb-6"><Notice tone="amber">No active fee categories are configured, so billed totals are zero. Add fee categories to see meaningful analytics.</Notice></div> : null}

      <div className="grid gap-6 xl:grid-cols-2">
        <Panel title="Collection by class" description="Active students grouped by their current class." collapsible>
          {classRows.length === 0 ? <p className="text-sm text-slate-500">No active students yet.</p> : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px] text-left text-xs">
                <thead className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  <tr><th className="pb-2">Class</th><th className="pb-2 text-right">Students</th><th className="pb-2 text-right">Billed</th><th className="pb-2 text-right">Collected</th><th className="pb-2 text-right">Balance</th><th className="pb-2 text-right">Rate</th></tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {classRows.map((row) => (
                    <tr key={row.className}>
                      <td className="py-2.5 font-semibold text-slate-800">{row.className}</td>
                      <td className="py-2.5 text-right text-slate-600">{row.count}</td>
                      <td className="py-2.5 text-right text-slate-600">{formatNaira(row.billed)}</td>
                      <td className="py-2.5 text-right text-emerald-700">{formatNaira(row.paid)}</td>
                      <td className="py-2.5 text-right font-semibold text-slate-900">{formatNaira(row.balance)}</td>
                      <td className="py-2.5 text-right"><Badge tone={row.rate >= 80 ? 'green' : row.rate >= 50 ? 'gold' : 'orange'}>{row.rate}%</Badge></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Panel>

        <Panel collapsible title="Collection by fee category" description="Billed = applicable active students × fee amount. Paid shows payments tagged to each category.">
          {categoryRows.length === 0 ? <p className="text-sm text-slate-500">No fee categories yet.</p> : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[600px] text-left text-xs">
                <thead className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  <tr><th className="pb-2">Fee</th><th className="pb-2">Type</th><th className="pb-2 text-right">Billed</th><th className="pb-2 text-right">Paid</th><th className="pb-2 text-right">Balance</th><th className="pb-2 text-right">Rate</th></tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {categoryRows.map(({ category, billed, paid, balance, rate }) => (
                    <tr key={category.id} className={!category.is_active ? 'opacity-50' : ''}>
                      <td className="py-2.5"><p className="font-semibold text-slate-800">{category.name}</p><p className="text-[10px] text-slate-400">{category.class_name || 'All classes'}{!category.is_active ? ' · inactive' : ''}</p></td>
                      <td className="py-2.5 text-slate-500">{FEE_TYPE_LABELS[category.category_type] ?? category.category_type}</td>
                      <td className="py-2.5 text-right text-slate-600">{formatNaira(billed)}</td>
                      <td className="py-2.5 text-right text-emerald-700">{formatNaira(paid)}</td>
                      <td className="py-2.5 text-right font-semibold text-slate-900">{formatNaira(balance)}</td>
                      <td className="py-2.5 text-right">{rate}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {generalPayments > 0 ? <p className="mt-3 rounded-xl bg-slate-50 px-3 py-2 text-[11px] text-slate-500">General payments not tagged to a fee category: <strong>{formatNaira(generalPayments)}</strong>. These count towards total collected but are not allocated to a category row.</p> : null}
            </div>
          )}
        </Panel>

        <Panel title="Payments by method" description="Confirmed payments only. Pending items (including family bank-transfer/POS submissions awaiting approval), rejected submissions and failed online transactions are excluded from collected totals." collapsible>
          <div className="space-y-3">
            {methodRows.map((row) => {
              const totalCompleted = methodRows.reduce((sum, r) => sum + r.total, 0);
              const percent = totalCompleted > 0 ? Math.round((row.total / totalCompleted) * 100) : 0;
              return (
                <div key={row.method}>
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-700">{PAYMENT_METHOD_LABELS[row.method] ?? row.method} <span className="font-normal text-slate-400">({row.count} payment{row.count === 1 ? '' : 's'})</span></span>
                    <span className="font-semibold text-slate-900">{formatNaira(row.total)} · {percent}%</span>
                  </div>
                  <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-brand-blue" style={{ width: `${percent}%` }} /></div>
                </div>
              );
            })}
          </div>
          <p className="mt-4 text-[11px] text-slate-500">Pending payments: {pendingCount} · Rejected submissions: {rejectedCount} · Failed online payments: {failedCount}</p>
        </Panel>

        <Panel title="Largest outstanding balances" description="Active students with the highest unpaid balances." collapsible>
          {topDebtors.length === 0 ? <p className="text-sm text-slate-500">No outstanding balances among active students.</p> : (
            <div className="space-y-2">
              {topDebtors.map(({ student, summary }) => (
                <div key={student.id} className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 px-3.5 py-2.5">
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-slate-800">{fullName(student)}</p>
                    <p className="text-[11px] text-slate-500">{student.class_name} · {student.guardian_name || 'No guardian name'}{student.guardian_phone ? ` · ${student.guardian_phone}` : ''}</p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="text-xs font-bold text-brand-orange">{formatNaira(summary.balance)}</p>
                    <p className="text-[10px] text-slate-400">{summary.percentPaid}% paid</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Panel>
      </div>
    </div>
  );
}
