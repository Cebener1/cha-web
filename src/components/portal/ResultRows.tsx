'use client';

import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import type { SubjectResult } from '@/lib/portal/types';

interface Row extends SubjectResult {
  _key: string;
}

function makeKey() {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : `r-${Date.now()}-${Math.random()}`;
}

function blankRow(): Row {
  return { _key: makeKey(), subject: '' };
}

function toNumberOrUndefined(value: string) {
  if (value === '') return undefined;
  const n = Number(value);
  return Number.isFinite(n) ? n : undefined;
}

export function ResultRows({ initial }: { initial?: SubjectResult[] }) {
  const [rows, setRows] = useState<Row[]>(() => {
    const start = initial && initial.length > 0 ? initial : [blankRow(), blankRow(), blankRow()];
    return start.map((r) => ({ ...r, _key: makeKey() }));
  });

  function update(index: number, key: keyof SubjectResult, value: string) {
    setRows((current) =>
      current.map((row, i) =>
        i === index
          ? {
              ...row,
              [key]: key === 'subject' ? value : toNumberOrUndefined(value),
            }
          : row,
      ),
    );
  }

  const clean = rows
    .filter((r) => r.subject.trim())
    .map(({ _key, ...r }) => ({
      subject: r.subject.trim(),
      ca1: r.ca1,
      ca2: r.ca2,
      ca3: r.ca3,
      exam: r.exam,
    }));

  return (
    <div>
      <input type="hidden" name="subjects" value={JSON.stringify(clean)} />
      <div className="overflow-x-auto rounded-xl sm:rounded-2xl border border-slate-200">
        <table className="w-full min-w-[680px] text-left text-xs">
          <thead className="bg-slate-50 text-[10px] font-bold uppercase tracking-wider text-slate-500">
            <tr>
              <th className="px-3 py-2.5">Subject</th>
              <th className="w-24 px-3 py-2.5">CA 1</th>
              <th className="w-24 px-3 py-2.5">CA 2</th>
              <th className="w-24 px-3 py-2.5">CA 3</th>
              <th className="w-24 px-3 py-2.5">Exam</th>
              <th className="w-20 px-3 py-2.5">Total</th>
              <th className="w-12 px-3 py-2.5" />
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((row, index) => {
              const total = [row.ca1, row.ca2, row.ca3, row.exam].reduce<number>((sum, v) => sum + (Number(v) || 0), 0);
              return (
                <tr key={row._key}>
                  <td className="px-3 py-2">
                    <input
                      inputMode="text"
                      value={row.subject}
                      onChange={(e) => update(index, 'subject', e.target.value)}
                      list="subjects-list"
                      className="admin-input !py-1.5"
                      placeholder="Subject"
                      required
                    />
                  </td>
                  {(['ca1', 'ca2', 'ca3', 'exam'] as const).map((field) => (
                    <td key={field} className="px-3 py-2">
                      <input
                        inputMode="decimal"
                        type="number"
                        min={0}
                        max={100}
                        step="0.01"
                        value={row[field] ?? ''}
                        onChange={(e) => update(index, field, e.target.value)}
                        className="admin-input !py-1.5"
                        aria-label={`${field} for ${row.subject || 'subject'}`}
                      />
                    </td>
                  ))}
                  <td className="px-3 py-2 font-heading text-sm font-bold text-brand-blue">{total || '—'}</td>
                  <td className="px-3 py-2">
                    <button
                      type="button"
                      onClick={() => setRows((current) => current.filter((_, i) => i !== index))}
                      className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-red-50 hover:text-red-500"
                      aria-label="Remove subject row"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <button
        type="button"
        onClick={() => setRows((current) => [...current, blankRow()])}
        className="mt-3 inline-flex items-center gap-2 rounded-xl border border-dashed border-brand-blue/40 bg-brand-blueSoft/50 px-4 py-2.5 text-xs font-semibold text-brand-blue transition hover:bg-brand-blueSoft"
      >
        <Plus className="h-4 w-4" /> Add subject row
      </button>
    </div>
  );
}
