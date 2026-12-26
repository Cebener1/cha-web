'use client';

import { useActionState, useEffect, useRef, type ReactNode } from 'react';
import { AlertCircle, CheckCircle2, Loader2 } from 'lucide-react';
import type { ActionState } from '@/lib/types';
import { notifyPortalFeedback } from '@/components/portal/PortalFeedback';
import { cn } from '@/lib/utils';

type ServerAction = (prev: ActionState, formData: FormData) => Promise<ActionState>;

export function ActionForm({
  action,
  children,
  className,
  submitLabel,
  submitClassName,
  confirmText,
  resetOnSuccess = false,
  compact = false,
}: {
  action: ServerAction;
  children?: ReactNode;
  className?: string;
  submitLabel?: string;
  submitClassName?: string;
  confirmText?: string;
  resetOnSuccess?: boolean;
  compact?: boolean;
}) {
  const [state, formAction, pending] = useActionState(action, { ok: false, message: '' });
  const formRef = useRef<HTMLFormElement>(null);
  const lastOk = useRef(false);
  const lastFeedback = useRef<ActionState | null>(null);

  useEffect(() => {
    if (resetOnSuccess && state.ok && !lastOk.current) {
      formRef.current?.reset();
    }
    lastOk.current = state.ok;
  }, [state, resetOnSuccess]);

  // Every completed action (success or failure) triggers the portal's
  // full-screen confirmation overlay. Outside the portal (e.g. the website
  // CMS) no host is mounted, so the event is simply ignored.
  useEffect(() => {
    if (state.message && state !== lastFeedback.current) {
      notifyPortalFeedback({ ok: state.ok, message: state.message });
    }
    lastFeedback.current = state;
  }, [state]);

  return (
    <form ref={formRef} action={formAction} className={className}>
      {children}
      {state.message ? (
        <p
          role="status"
          className={cn(
            'flex items-start gap-2 rounded-xl px-3.5 py-2.5 text-xs font-medium',
            state.ok ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700',
            compact ? 'mt-2' : 'mt-4',
          )}
        >
          {state.ok ? (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          ) : (
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          )}
          <span>{state.message}</span>
        </p>
      ) : null}
      {submitLabel ? (
        <button
          type="submit"
          disabled={pending}
          onClick={(e) => {
            if (confirmText && !window.confirm(confirmText)) e.preventDefault();
          }}
          className={cn(
            submitClassName ??
              'mt-4 inline-flex items-center justify-center gap-2 rounded-xl bg-brand-blue px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-blueDark disabled:cursor-not-allowed disabled:opacity-60',
          )}
        >
          {pending ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" /> Please wait…
            </>
          ) : (
            submitLabel
          )}
        </button>
      ) : null}
    </form>
  );
}
