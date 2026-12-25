'use client';

import { useEffect, useState } from 'react';
import { Moon, Sun } from 'lucide-react';
import { cn } from '@/lib/utils';

/**
 * Persisted Day/Night toggle shared by the public website, admin CMS and
 * school portal. The icon state is driven purely by the `dark` class on
 * <html> (set by ThemeScript / this button), so SSR and the client always
 * agree. The choice is stored in localStorage (`cha-theme`) and falls back
 * to the operating system's `prefers-color-scheme`.
 */
export function ThemeToggle({
  className,
  tone = 'auto',
  label,
}: {
  className?: string;
  tone?: 'auto' | 'dark';
  label?: string;
}) {
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    setIsDark(document.documentElement.classList.contains('dark'));
  }, []);

  function toggle() {
    const next = !document.documentElement.classList.contains('dark');
    const root = document.documentElement;
    root.classList.toggle('dark', next);
    root.style.colorScheme = next ? 'dark' : 'light';
    try {
      localStorage.setItem('cha-theme', next ? 'dark' : 'light');
    } catch {
      /* storage can be unavailable in private mode; the toggle still works for this page */
    }
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', next ? '#081226' : '#12308F');
    setIsDark(next);
    window.dispatchEvent(new CustomEvent('cha-theme-change', { detail: next }));
  }

  const text = label ?? (isDark ? 'Switch to day mode' : 'Switch to night mode');

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={text}
      aria-pressed={isDark}
      title={text}
      className={cn(
        'inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border transition-all duration-300 hover:-translate-y-0.5 hover:shadow-soft active:scale-95',
        tone === 'dark'
          ? 'border-white/15 bg-white/10 text-white hover:bg-white/20'
          : 'border-brand-line bg-white text-brand-blue hover:border-brand-blue/40 hover:bg-brand-blueSoft dark:border-white/15 dark:bg-white/10 dark:text-brand-gold dark:hover:bg-white/20',
        className,
      )}
    >
      <Sun className="hidden h-[18px] w-[18px] dark:block" aria-hidden="true" />
      <Moon className="h-[18px] w-[18px] dark:hidden" aria-hidden="true" />
    </button>
  );
}
