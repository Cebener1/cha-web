'use client';

import { useActionState, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AlertCircle, CheckCircle2, ChevronLeft, ChevronRight, Clock, Loader2 } from 'lucide-react';
import type { ActionState } from '@/lib/types';
import type { LearningQuestion } from '@/lib/portal/types';
import { notifyPortalFeedback } from '@/components/portal/PortalFeedback';
import { cn } from '@/lib/utils';

type SubmitAction = (prev: ActionState, formData: FormData) => Promise<ActionState>;

export function AssessmentRunner({
  action,
  assessmentId,
  title,
  instructions,
  durationMinutes,
  questions,
  studentId,
  paged = false,
}: {
  action: SubmitAction;
  assessmentId: string;
  title: string;
  instructions: string | null;
  durationMinutes: number;
  questions: LearningQuestion[];
  studentId: string;
  /** Show one question per page with Previous/Next controls (used for CBT tests). */
  paged?: boolean;
}) {
  const router = useRouter();
  const [state, formAction, pending] = useActionState(action, { ok: false, message: '' });
  const totalSeconds = Math.max(1, durationMinutes) * 60;
  const [secondsLeft, setSecondsLeft] = useState(totalSeconds);
  const [answered, setAnswered] = useState<Record<string, boolean>>({});
  const [currentIndex, setCurrentIndex] = useState(0);
  const submittedRef = useRef(false);
  const formRef = useRef<HTMLFormElement>(null);
  const topRef = useRef<HTMLDivElement>(null);
  const lastFeedback = useRef<ActionState | null>(null);

  const total = questions.length;
  const oneAtATime = paged && total > 1;
  const safeIndex = Math.min(Math.max(currentIndex, 0), Math.max(total - 1, 0));
  const isLastQuestion = safeIndex >= total - 1;

  const answeredCount = useMemo(() => Object.values(answered).filter(Boolean).length, [answered]);

  function goTo(index: number) {
    if (total === 0) return;
    setCurrentIndex(Math.min(Math.max(index, 0), total - 1));
    window.requestAnimationFrame(() => {
      topRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }

  useEffect(() => {
    if (state.ok) router.refresh();
  }, [state.ok, router]);

  useEffect(() => {
    if (state.message && state !== lastFeedback.current) {
      notifyPortalFeedback({
        ok: state.ok,
        message: state.message,
        title: state.ok ? 'Assessment submitted' : 'Submission failed',
      });
    }
    lastFeedback.current = state;
  }, [state]);

  // Warn before closing or reloading while an attempt is in progress.
  useEffect(() => {
    if (state.ok) return;
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      if (submittedRef.current) return;
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [state.ok]);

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

  const elapsed = Math.max(0, Math.min(totalSeconds - secondsLeft, totalSeconds));
  const minutes = Math.floor(secondsLeft / 60);
  const seconds = secondsLeft % 60;
  const lowTime = secondsLeft <= 60;

  function syncAnswered(form: HTMLFormElement) {
    const data = new FormData(form);
    const next: Record<string, boolean> = {};
    for (const q of questions) {
      const value = String(data.get(`q_${q.id}`) ?? '').trim();
      next[q.id] = value.length > 0;
    }
    setAnswered(next);
  }

  if (state.ok) {
    return (
      <div className="rounded-xl sm:rounded-2xl border border-emerald-200 bg-emerald-50 p-3 sm:p-5 text-sm text-emerald-800">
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
      onChange={(event) => syncAnswered(event.currentTarget)}
      className="space-y-4 sm:space-y-5"
    >
      <div ref={topRef} aria-hidden="true" className="scroll-mt-24" />
      <input type="hidden" name="assessment_id" value={assessmentId} />
      <input type="hidden" name="student_id" value={studentId} />
      <input type="hidden" name="time_spent_seconds" value={elapsed} />

      <div className="sticky top-16 z-20 flex flex-wrap items-center justify-between gap-3 rounded-xl sm:rounded-2xl border border-slate-200 bg-white/95 px-4 py-3 shadow-sm backdrop-blur-md">
        <div className="min-w-0">
          <p className="truncate font-heading text-base font-bold text-slate-900">{title}</p>
          {instructions ? <p className="mt-0.5 line-clamp-2 text-xs leading-5 text-slate-500">{instructions}</p> : null}
          <p className="mt-1 text-[11px] font-semibold text-slate-500">
            {oneAtATime ? `Question ${safeIndex + 1} of ${total} · ` : ''}
            {answeredCount} of {questions.length} answered
          </p>
        </div>
        <span
          className={cn(
            'inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 font-mono text-sm font-bold transition-colors',
            lowTime ? 'animate-pulse bg-red-50 text-red-600' : 'bg-brand-blueSoft text-brand-blue',
          )}
          aria-live="polite"
        >
          <Clock className="h-4 w-4" />
          {String(minutes).padStart(2, '0')}:{String(seconds).padStart(2, '0')}
        </span>
      </div>

      {questions.length > 1 ? (
        <nav aria-label="Question navigator" className="flex flex-wrap gap-1.5 rounded-xl border border-slate-200 bg-white p-2.5 sm:rounded-2xl sm:p-3">
          {questions.map((q, index) => {
            const chipClass = cn(
              'flex h-8 w-8 items-center justify-center rounded-lg text-[11px] font-bold transition-all duration-200 hover:-translate-y-0.5',
              answered[q.id] ? 'bg-brand-blue text-white shadow-sm' : 'bg-slate-100 text-slate-500 hover:bg-brand-blueSoft hover:text-brand-blue',
              oneAtATime && index === safeIndex && 'ring-2 ring-brand-gold ring-offset-1',
            );
            return oneAtATime ? (
              <button
                key={q.id}
                type="button"
                onClick={() => goTo(index)}
                aria-label={`Go to question ${index + 1}`}
                aria-current={index === safeIndex ? 'step' : undefined}
                className={chipClass}
              >
                {index + 1}
              </button>
            ) : (
              <a
                key={q.id}
                href={`#question-${index + 1}`}
                aria-label={`Go to question ${index + 1}`}
                className={chipClass}
              >
                {index + 1}
              </a>
            );
          })}
        </nav>
      ) : null}

      {state.message && !state.ok ? (
        <p role="alert" className="flex items-center gap-2 rounded-xl bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
          <AlertCircle className="h-4 w-4" /> {state.message}
        </p>
      ) : null}

      {questions.map((q, index) => (
        <fieldset
          key={q.id}
          id={`question-${index + 1}`}
          hidden={oneAtATime && index !== safeIndex}
          className="scroll-mt-36 rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm transition-all duration-300 focus-within:border-brand-blue/40 focus-within:shadow-soft sm:rounded-2xl sm:p-5"
        >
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
                    className="flex cursor-pointer items-center gap-3 rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-700 transition hover:border-brand-blue hover:bg-brand-blueSoft/40 has-[:checked]:border-brand-blue has-[:checked]:bg-brand-blueSoft/60"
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
              <textarea name={`q_${q.id}`} rows={5} inputMode="text" className="admin-input" placeholder="Write your answer here…" />
            ) : (
              <input
                name={`q_${q.id}`}
                inputMode={q.type === 'calculation' ? 'decimal' : 'text'}
                className="admin-input"
                placeholder={q.type === 'calculation' ? 'Type your answer (numbers only)' : 'Type your answer'}
                autoComplete="off"
                autoCapitalize={q.type === 'calculation' ? 'off' : 'sentences'}
              />
            )}
          </div>
        </fieldset>
      ))}

      {oneAtATime ? (
        <div className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white p-2 sm:rounded-2xl sm:p-3">
          <button
            type="button"
            onClick={() => goTo(safeIndex - 1)}
            disabled={safeIndex === 0 || pending}
            className="inline-flex items-center justify-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-semibold text-slate-700 transition hover:border-brand-blue hover:text-brand-blue active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40 sm:px-4 sm:text-sm"
          >
            <ChevronLeft className="h-4 w-4" /> Previous
          </button>
          <span className="hidden text-xs font-semibold text-slate-500 sm:inline" aria-live="polite">
            Question {safeIndex + 1} of {total}
          </span>
          {isLastQuestion ? (
            <button
              type="submit"
              disabled={pending}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-brand-blue px-4 py-2.5 text-xs font-semibold text-white transition-all duration-300 hover:bg-brand-blueDark hover:shadow-soft active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60 sm:px-5 sm:text-sm"
            >
              {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              {pending ? 'Submitting…' : 'Submit answers'}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => goTo(safeIndex + 1)}
              disabled={pending}
              className="inline-flex items-center justify-center gap-1 rounded-xl bg-brand-blue px-4 py-2.5 text-xs font-semibold text-white transition-all duration-300 hover:bg-brand-blueDark hover:shadow-soft active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60 sm:px-5 sm:text-sm"
            >
              Next <ChevronRight className="h-4 w-4" />
            </button>
          )}
        </div>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-3 py-2.5 sm:rounded-2xl sm:px-4 sm:py-3">
        <p className="text-[11px] leading-5 text-slate-500">
          {lowTime ? 'Less than a minute left — your answers submit automatically when the timer ends.' : 'The timer keeps running if you leave this page. Answers submit automatically at 00:00.'}
        </p>
        {!oneAtATime ? (
          <button
            type="submit"
            disabled={pending}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand-blue px-5 py-3 text-sm font-semibold text-white transition-all duration-300 hover:-translate-y-0.5 hover:bg-brand-blueDark hover:shadow-soft active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            {pending ? 'Submitting…' : 'Submit answers'}
          </button>
        ) : null}
      </div>
    </form>
  );
}
