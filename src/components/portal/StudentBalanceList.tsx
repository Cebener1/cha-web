'use client';

import { PayNowButton } from '@/components/portal/PayNowButton';
import { formatNaira } from '@/lib/portal/utils';
import { cn } from '@/lib/utils';

export type StudentBalanceItem = {
  id: string;
  name: string;
  className: string;
  admissionNo: string;
  balance: number;
  paid: number;
  total: number;
  percentPaid: number;
};

/**
 * Student balances list on `/portal/fees`.
 * Hovering (or keyboard-focusing) an owing student pops up a "Make payment"
 * button that starts a Paystack checkout for the full outstanding balance;
 * touch devices show the same action inline beneath the balance bar.
 */
export function StudentBalanceList({
  students,
  paymentsEnabled,
}: {
  students: StudentBalanceItem[];
  paymentsEnabled: boolean;
}) {
  return (
    <div className="space-y-2 pr-1 pb-2">
      {students.map((student) => {
        const owing = student.balance > 0;
        const action = paymentsEnabled ? (
          <PayNowButton studentId={student.id} amount={student.balance} label="Make payment" />
        ) : (
          <span className="inline-flex shrink-0 items-center rounded-full border border-amber-200 bg-amber-50 px-3 py-1.5 text-[11px] font-semibold text-amber-700">
            Online payment not enabled
          </span>
        );

        return (
          <div
            key={student.id}
            className={cn(
              'group relative rounded-xl border bg-white p-2.5 transition-all duration-300 sm:p-3.5',
              owing
                ? 'border-slate-200 hover:z-20 hover:border-brand-orange/40 hover:shadow-[0_22px_48px_-26px_rgba(180,83,9,0.55)] focus-within:z-20 focus-within:border-brand-orange/40 focus-within:shadow-[0_22px_48px_-26px_rgba(180,83,9,0.55)]'
                : 'border-slate-200',
            )}
          >
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <p className="text-xs font-semibold text-slate-800 sm:text-sm">{student.name}</p>
                <p className="text-[10px] text-slate-500 sm:text-[11px]">
                  {student.className} · {student.admissionNo}
                </p>
              </div>
              <div className="text-right">
                <p className={cn('text-xs font-bold sm:text-sm', owing ? 'text-brand-orange' : 'text-emerald-600')}>
                  {owing ? `${formatNaira(student.balance)} owing` : 'Paid in full'}
                </p>
                <p className="text-[10px] text-slate-500 sm:text-[11px]">
                  {formatNaira(student.paid)} of {formatNaira(student.total)}
                </p>
              </div>
            </div>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-100">
              <div
                className={cn('h-full rounded-full', student.percentPaid >= 100 ? 'bg-emerald-500' : 'bg-brand-blue')}
                style={{ width: `${student.percentPaid}%` }}
              />
            </div>

            {owing ? (
              <>
                {/* Hover / keyboard-focus pop-up (pointer + keyboard devices) */}
                <div className="pointer-events-none absolute inset-0 z-10 flex scale-[0.985] flex-wrap items-center justify-between gap-3 rounded-xl border border-brand-orange/30 bg-white/95 px-4 py-3 opacity-0 shadow-[0_26px_54px_-28px_rgba(10,30,92,0.6)] backdrop-blur-sm transition-all duration-300 ease-out group-hover:pointer-events-auto group-hover:scale-100 group-hover:opacity-100 group-focus-within:pointer-events-auto group-focus-within:scale-100 group-focus-within:opacity-100 [@media(hover:none)]:hidden">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-900">{student.name}</p>
                    <p className="mt-0.5 text-[11px] font-medium text-slate-500">
                      {paymentsEnabled
                        ? `${formatNaira(student.balance)} outstanding · pay securely via Paystack`
                        : 'Online payments are not enabled yet.'}
                    </p>
                  </div>
                  {action}
                </div>

                {/* Touch devices: action stays visible beneath the balance bar */}
                <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-brand-orange/20 bg-brand-orangeSoft/50 px-2.5 py-2 sm:mt-3 sm:px-3 sm:py-2.5 [@media(hover:hover)]:hidden">
                  <p className="text-[11px] font-medium text-slate-600">
                    {paymentsEnabled
                      ? `Clear ${formatNaira(student.balance)} via Paystack`
                      : 'Online payments are not enabled yet.'}
                  </p>
                  {action}
                </div>
              </>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}
