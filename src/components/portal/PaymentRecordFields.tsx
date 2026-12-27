'use client';

import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { Field } from '@/components/portal/ui';
import { formatNaira } from '@/lib/portal/utils';
import type { Division } from '@/lib/portal/division-shared';

export type PaymentStudentOption = {
  id: string;
  name: string;
  className: string | null;
  division?: Division;
  admissionNo: string;
  /** Total outstanding balance across all fee categories. */
  balance: number;
  /** Fee categories this student still owes money on. */
  owing: { id: string; name: string; balance: number }[];
};

export type PaymentCategoryOption = {
  id: string;
  name: string;
  amount: number;
  className: string | null;
  division?: Division;
};

const TOTAL_VALUE = '__total__';

/**
 * Student / fee category / amount fields for "Record a payment".
 * Selecting a student reveals a dropdown in the Amount column listing what
 * that student owes; choosing an entry fills the amount (and fee category).
 */
export function PaymentRecordFields({
  students,
  categories,
}: {
  students: PaymentStudentOption[];
  categories: PaymentCategoryOption[];
}) {
  const [studentId, setStudentId] = useState('');
  const [outstandingChoice, setOutstandingChoice] = useState('');
  const rootRef = useRef<HTMLDivElement>(null);
  const amountRef = useRef<HTMLInputElement>(null);
  const categoryRef = useRef<HTMLSelectElement>(null);

  // ActionForm resets the native form after a successful submission; keep the
  // outstanding-fee dropdown in sync with that reset.
  useEffect(() => {
    const form = rootRef.current?.closest('form');
    if (!form) return;
    const onReset = () => {
      setStudentId('');
      setOutstandingChoice('');
    };
    form.addEventListener('reset', onReset);
    return () => form.removeEventListener('reset', onReset);
  }, []);

  const student = students.find((item) => item.id === studentId) ?? null;
  const owing = student?.owing ?? [];
  const totalOwed = Math.max(0, student?.balance ?? 0);
  const singleCategoryCoversTotal =
    owing.length === 1 && Math.abs(owing[0].balance - totalOwed) < 0.005;
  const showTotalOption = totalOwed > 0 && !singleCategoryCoversTotal;
  const hasOutstandingOptions = owing.length > 0 || showTotalOption;
  // Only fees for the student's class and school section are selectable.
  const visibleCategories = !student
    ? categories
    : categories.filter((item) => {
        if (student.className && item.className && item.className !== student.className) return false;
        const categoryDivision = item.division || 'all';
        if (categoryDivision === 'all') return true;
        return Boolean(student.division) && categoryDivision === student.division;
      });

  function handleStudentChange(event: ChangeEvent<HTMLSelectElement>) {
    setStudentId(event.target.value);
    setOutstandingChoice('');
    if (amountRef.current) amountRef.current.value = '';
    if (categoryRef.current) categoryRef.current.value = '';
  }

  function handleChoiceChange(event: ChangeEvent<HTMLSelectElement>) {
    const value = event.target.value;
    setOutstandingChoice(value);
    if (!value) return;

    if (value === TOTAL_VALUE) {
      if (amountRef.current) amountRef.current.value = String(totalOwed);
      if (categoryRef.current) categoryRef.current.value = '';
      return;
    }

    const item = owing.find((entry) => entry.id === value);
    if (item) {
      if (amountRef.current) amountRef.current.value = String(item.balance);
      if (categoryRef.current) categoryRef.current.value = item.id;
    }
  }

  return (
    <div ref={rootRef} className="contents">
      <Field label="Student *" htmlFor="pay-student">
        <select
          id="pay-student"
          name="student_id"
          required
          defaultValue=""
          onChange={handleStudentChange}
          className="admin-input"
        >
          <option value="">Select a student…</option>
          {students.map((item) => (
            <option key={item.id} value={item.id}>
              {item.name} · {item.className} · {item.admissionNo}
            </option>
          ))}
        </select>
      </Field>

      <Field
        label="Fee category (optional)"
        htmlFor="pay-category"
        hint={
          student && hasOutstandingOptions
            ? 'Leave as general payment, or pick an outstanding fee in the Amount column to fill this automatically.'
            : 'Leave as general payment if not tied to one fee.'
        }
      >
        <select
          ref={categoryRef}
          id="pay-category"
          name="category_id"
          defaultValue=""
          onChange={() => setOutstandingChoice('')}
          className="admin-input"
        >
          <option value="">General payment</option>
          {visibleCategories.map((item) => (
            <option key={item.id} value={item.id}>
              {item.name} · {formatNaira(item.amount)}
              {item.className ? ` · ${item.className}` : ''}
            </option>
          ))}
        </select>
      </Field>

      <Field
        label="Amount (₦) *"
        htmlFor="pay-amount"
        hint={
          !student
            ? 'Select a student to see what they owe.'
            : hasOutstandingOptions
              ? 'Choose an amount owed to fill the amount automatically, or type a different amount for a part payment.'
              : 'No outstanding fees for this student. Enter any amount received.'
        }
      >
        {student && hasOutstandingOptions ? (
          <div className="mb-2">
            <label htmlFor="pay-outstanding" className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wide text-brand-blue">
              Money owed by {student.name.split(' ')[0] || 'student'}
            </label>
            <select
              id="pay-outstanding"
              aria-label="Outstanding amount owed by the selected student"
              value={outstandingChoice}
              onChange={handleChoiceChange}
              className="admin-input border-brand-blue/30 bg-brand-blueSoft/40 font-medium text-brand-blue"
            >
              <option value="">Select an amount owed…</option>
              {showTotalOption ? (
                <option value={TOTAL_VALUE}>Total outstanding · {formatNaira(totalOwed)}</option>
              ) : null}
              {owing.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name} · {formatNaira(item.balance)} owing
                </option>
              ))}
            </select>
          </div>
        ) : student ? (
          <p className="mb-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-[11px] font-medium text-emerald-700">
            {student.name} has no outstanding fees.
          </p>
        ) : null}
        <input
          inputMode="decimal"
          ref={amountRef}
          id="pay-amount"
          name="amount"
          type="number"
          min="0.01"
          step="0.01"
          required
          defaultValue=""
          onChange={() => setOutstandingChoice('')}
          className="admin-input"
          placeholder="0.00"
        />
      </Field>
    </div>
  );
}
