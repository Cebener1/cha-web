import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

export function PortalPageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="font-heading text-2xl font-bold text-slate-900 sm:text-[28px]">{title}</h1>
        {description ? <p className="mt-1 max-w-3xl text-sm leading-6 text-slate-500">{description}</p> : null}
      </div>
      {actions ? <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  );
}

export function Panel({
  title,
  description,
  actions,
  children,
  className,
  bodyClassName,
}: {
  title?: string;
  description?: string;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
}) {
  return (
    <section className={cn('rounded-2xl border border-slate-200 bg-white shadow-sm', className)}>
      {title || actions ? (
        <div className="flex flex-col gap-3 border-b border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            {title ? <h2 className="font-heading text-base font-bold text-slate-900">{title}</h2> : null}
            {description ? <p className="mt-0.5 text-xs leading-5 text-slate-500">{description}</p> : null}
          </div>
          {actions ? <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div> : null}
        </div>
      ) : null}
      <div className={bodyClassName ?? 'p-5'}>{children}</div>
    </section>
  );
}

export function StatCard({
  label,
  value,
  hint,
  icon,
  tone = 'blue',
}: {
  label: string;
  value: ReactNode;
  hint?: string;
  icon?: ReactNode;
  tone?: 'blue' | 'gold' | 'green' | 'orange' | 'slate';
}) {
  const tones: Record<string, string> = {
    blue: 'bg-brand-blueSoft text-brand-blue',
    gold: 'bg-brand-goldSoft text-brand-blue',
    green: 'bg-emerald-50 text-emerald-700',
    orange: 'bg-brand-orangeSoft text-brand-orange',
    slate: 'bg-slate-100 text-slate-600',
  };
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">{label}</p>
          <p className="mt-1 font-heading text-2xl font-bold text-slate-900">{value}</p>
          {hint ? <p className="mt-1 text-xs text-slate-500">{hint}</p> : null}
        </div>
        {icon ? <span className={cn('flex h-9 w-9 shrink-0 items-center justify-center rounded-xl', tones[tone])}>{icon}</span> : null}
      </div>
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  children,
}: {
  icon?: ReactNode;
  title: string;
  description?: string;
  children?: ReactNode;
}) {
  return (
    <div className="py-10 text-center">
      {icon ? <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">{icon}</div> : null}
      <h3 className="mt-3 font-heading text-base font-bold text-slate-800">{title}</h3>
      {description ? <p className="mx-auto mt-1 max-w-md text-sm leading-6 text-slate-500">{description}</p> : null}
      {children ? <div className="mt-4 flex flex-wrap justify-center gap-2">{children}</div> : null}
    </div>
  );
}

export function Badge({
  children,
  tone = 'slate',
}: {
  children: ReactNode;
  tone?: 'blue' | 'gold' | 'green' | 'red' | 'slate' | 'orange' | 'purple';
}) {
  const tones: Record<string, string> = {
    blue: 'bg-brand-blueSoft text-brand-blue',
    gold: 'bg-brand-goldSoft text-brand-blue',
    green: 'bg-emerald-50 text-emerald-700',
    red: 'bg-red-50 text-red-700',
    slate: 'bg-slate-100 text-slate-600',
    orange: 'bg-brand-orangeSoft text-brand-orange',
    purple: 'bg-purple-50 text-purple-700',
  };
  return (
    <span className={cn('inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold', tones[tone])}>
      {children}
    </span>
  );
}

export function Field({
  label,
  htmlFor,
  hint,
  children,
  className,
}: {
  label: string;
  htmlFor?: string;
  hint?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      <label htmlFor={htmlFor} className="admin-label">
        {label}
      </label>
      {children}
      {hint ? <p className="mt-1 text-[11px] leading-5 text-slate-500">{hint}</p> : null}
    </div>
  );
}

export function Notice({
  tone = 'blue',
  children,
}: {
  tone?: 'blue' | 'green' | 'red' | 'amber';
  children: ReactNode;
}) {
  const tones: Record<string, string> = {
    blue: 'border-blue-200 bg-blue-50 text-blue-800',
    green: 'border-emerald-200 bg-emerald-50 text-emerald-700',
    red: 'border-red-200 bg-red-50 text-red-700',
    amber: 'border-amber-200 bg-amber-50 text-amber-800',
  };
  return <div className={cn('rounded-xl border px-4 py-3 text-xs font-medium leading-6', tones[tone])}>{children}</div>;
}

export function PageTabs({ tabs }: { tabs: { href: string; label: string; active: boolean; count?: number }[] }) {
  return (
    <div className="mb-5 flex flex-wrap gap-2">
      {tabs.map((tab) => (
        <a
          key={tab.label}
          href={tab.href}
          className={cn(
            'rounded-full px-3.5 py-1.5 text-xs font-semibold transition',
            tab.active
              ? 'bg-brand-blue text-white'
              : 'border border-slate-200 bg-white text-slate-600 hover:border-brand-blue hover:text-brand-blue',
          )}
        >
          {tab.label}
          {typeof tab.count === 'number' ? <span className="ml-1 opacity-70">({tab.count})</span> : null}
        </a>
      ))}
    </div>
  );
}

export const inputClass = 'admin-input';
export const labelClass = 'admin-label';
export const tableClass = 'w-full min-w-[720px] text-left text-xs';
export const thClass = 'px-4 py-3 text-[10px] font-bold uppercase tracking-wider text-slate-400';
export const tdClass = 'px-4 py-3 text-slate-600';
