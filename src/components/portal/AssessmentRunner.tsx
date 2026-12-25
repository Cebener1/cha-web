'use client';

import { useActionState, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AlertCircle, CheckCircle2, Clock, Loader2 } from 'lucide-react';
import type { ActionState } from '@/lib/types';
import type { LearningQuestion } from '@/lib/portal/types';

type SubmitAction = (prev: ActionState, formData: FormData) => Promise<ActionState>;

export function AssessmentRunner({
  action,
  assessmentId,
  title,
  instructions,
  durationMinutes,
  questions,
  studentId,
}: {
  action: SubmitAction;
  assessmentId: string;
  title: string;
  instructions: string | null;
  durationMinutes: number;
  questions: LearningQuestion[];
  studentId: string;
}) {
  const router = useRouter();
  const [state, formAction, pending] = useActionState(action, { ok: false, message: '' });
  const [secondsLeft, setSecondsLeft] = useState(Math.max(1, durationMinutes) * 60);
  const submittedRef = useRef(false);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.ok) router.refresh();
  }, [state.ok, router]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          if (!submittedRef.current) {
            submittedRef.current = true;
            formRef.current?.requestSubmit();
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const elapsed = Math.max(0, Math.min(Math.max(1, durationMinutes) * 60, Math.max(1, durationMinutes) * 60 - secondsLeft));
  const minutes = Math.floor(secondsLeft / 60);
  const seconds = secondsLeft % 60;

  if (state.ok) {
    return (
      <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5 text-sm text-emerald-800">
        <CheckCircle2 className="mb-2 h-5 w-5" />
        {state.message}
      </div>
    );
  }

  return (
    <form
      ref={formRef}
      action={(fd) => {
        submittedRef.current = true;
        return formAction(fd);
      }}
      className="space-y-5"
    >
      <input type="hidden" name="assessment_id" value={assessmentId} />
      <input type="hidden" name="student_id" value={studentId} />
      <input type="hidden" name="time_spent_seconds" value={elapsed} />

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3">
        <div>
          <p className="font-heading text-base font-bold text-slate-900">{title}</p>
          {instructions ? <p className="mt-0.5 text-xs leading-5 text-slate-500">{instructions}</p> : null}
        </div>
        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 font-mono text-sm font-bold ${
            secondsLeft < 60 ? 'bg-red-50 text-red-600' : 'bg-brand-blueSoft text-brand-blue'
          }`}
        >
          <Clock className="h-4 w-4" />
          {String(minutes).padStart(2, '0')}:{String(seconds).padStart(2, '0')}
        </span>
      </div>

      {state.message && !state.ok ? (
        <p role="alert" className="flex items-center gap-2 rounded-xl bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
          <AlertCircle className="h-4 w-4" /> {state.message}
        </p>
      ) : null}

      {questions.map((q, index) => (
        <fieldset key={q.id} className="rounded-2xl border border-slate-200 bg-white p-5">
          <legend className="sr-only">Question {index + 1}</legend>
          <div className="flex items-start justify-between gap-3">
            <p className="text-sm font-semibold leading-6 text-slate-900">
              <span className="mr-2 inline-flex h-6 w-6 items-center justify-center rounded-lg bg-brand-blueSoft text-[11px] font-bold text-brand-blue">
                {index + 1}
              </span>
              {q.prompt}
            </p>
            <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-500">
              {q.marks} {q.marks === 1 ? 'mark' : 'marks'}
            </span>
          </div>

          <div className="mt-4">
            {q.type === 'multiple_choice' || q.type === 'true_false' ? (
              <div className="space-y-2">
                {(q.options ?? []).map((option, oIndex) => (
                  <label
                    key={`${q.id}-${oIndex}`}
                    className="flex cursor-pointer items-center gap-3 rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-700 transition hover:border-brand-blue hover:bg-brand-blueSoft/40"
                  >
                    <input type="radio" name={`q_${q.id}`} value={option} className="h-4 w-4 accent-brand-blue" />
                    <span>
                      <span className="mr-2 font-semibold text-slate-400">{String.fromCharCode(65 + oIndex)}.</span>
                      {option}
                    </span>
                  </label>
                ))}
              </div>
            ) : q.type === 'essay' ? (
              <textarea name={`q_${q.id}`} rows={5} className="admin-input" placeholder="Write your answer here…" />
            ) : (
              <input
                name={`q_${q.id}`}
                className="admin-input"
                placeholder={q.type === 'calculation' ? 'Type your answer (numbers only)' : 'Type your answer'}
                autoComplete="off"
              />
            )}
          </div>
        </fieldset>
      ))}

      <button
        type="submit"
        disabled={pending}
        className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand-blue px-5 py-3 text-sm font-semibold text-white transition hover:bg-brand-blueDark disabled:cursor-not-allowed disabled:opacity-60"
      >
        {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
        {pending ? 'Submitting…' : 'Submit answers'}
      </button>
    </form>
  );
}
