'use client';

import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { Loader2 } from 'lucide-react';
import { DIVISION_KEYS, DIVISION_SHORT_LABELS, type Division } from '@/lib/portal/division-shared';
import { cn } from '@/lib/utils';

/**
 * Switches the section of the portal a whole-school staff member is viewing.
 * The choice is stored in the `cha_portal_division` cookie so server
 * components scope their queries on the next render. Section-scoped staff do
 * not get this control — they are pinned to their own section.
 */
export function DivisionSwitcher({
  active,
  tone = 'auto',
  className,
}: {
  active: Division;
  tone?: 'auto' | 'dark';
  className?: string;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [optimistic, setOptimistic] = useState<Division | null>(null);
  const shown = optimistic ?? active;

  function choose(next: Division) {
    if (next === shown) return;
    document.cookie = `cha_portal_division=${next}; path=/; max-age=31536000; samesite=lax`;
    setOptimistic(next);
    startTransition(() => {
      router.refresh();
      setOptimistic(null);
    });
  }

  return (
    <div
      role="group"
      aria-label="School section"
      className={cn(
        'flex flex-wrap items-center gap-1 rounded-2xl border p-1',
        tone === 'dark'
          ? 'border-white/15 bg-white/10'
          : 'border-brand-line bg-white dark:border-white/15 dark:bg-white/5',
        className,
      )}
    >
      {DIVISION_KEYS.map((division) => {
        const isActive = shown === division;
        return (
          <button
            key={division}
            type="button"
            onClick={() => choose(division)}
            aria-pressed={isActive}
            disabled={pending}
            className={cn(
              'inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-[11px] font-semibold transition-all duration-300 disabled:opacity-70',
              isActive
                ? 'bg-brand-gold text-brand-blueDark shadow-sm'
                : tone === 'dark'
                  ? 'text-blue-100 hover:bg-white/10 hover:text-white'
                  : 'text-brand-muted hover:bg-brand-blueSoft hover:text-brand-blue',
            )}
          >
            {pending && isActive ? <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" /> : null}
            {DIVISION_SHORT_LABELS[division]}
          </button>
        );
      })}
    </div>
  );
}
