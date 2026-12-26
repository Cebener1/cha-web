import type { ReactNode } from 'react';
import Link from 'next/link';
import { ArrowUpRight, ChevronDown } from 'lucide-react';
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
    <div className="mb-4 flex flex-col gap-2.5 sm:mb-6 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <h1 className="font-heading text-xl font-bold leading-tight text-slate-900 sm:text-[28px]">{title}</h1>
        {description ? <p className="mt-0.5 max-w-3xl text-xs leading-5 text-slate-500 sm:mt-1 sm:text-sm sm:leading-6">{description}</p> : null}
      </div>
      {actions ? <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  );
}

export function Panel({
  title,
  description,
  actions,
  summaryBadge,
  children,
  className,
  bodyClassName,
  collapsible = false,
  defaultOpen = true,
  icon,
}: {
  title?: string;
  description?: string;
  actions?: ReactNode;
  summaryBadge?: ReactNode;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
  collapsible?: boolean;
  defaultOpen?: boolean;
  icon?: ReactNode;
}) {
  if (collapsible && title) {
    return (
      <details
        open={defaultOpen}
        className={cn(
          'group/panel rounded-xl border border-slate-200 bg-white shadow-sm transition-all duration-300 open:shadow-[0_18px_44px_-26px_rgba(10,30,92,0.28)] sm:rounded-2xl',
          className,
        )}
      >
        <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-3 py-2.5 sm:gap-3 sm:px-5 sm:py-3.5 [&::-webkit-details-marker]:hidden">
          <span className="flex min-w-0 items-center gap-3">
            {icon ? (
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-brand-blueSoft text-brand-blue">
                {icon}
              </span>
            ) : null}
            <span className="min-w-0">
              <span className="flex flex-wrap items-center gap-2">
                <span className="font-heading text-[13px] font-bold text-slate-900 sm:text-base">{title}</span>
                {summaryBadge}
              </span>
              {description ? <span className="mt-0.5 block text-[11px] leading-4 text-slate-500 sm:text-xs sm:leading-5">{description}</span> : null}
            </span>
          </span>
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-500 transition group-open/panel:rotate-180 group-open/panel:bg-brand-blueSoft group-open/panel:text-brand-blue">
            <ChevronDown className="h-4 w-4" />
          </span>
        </summary>
        <div className={cn('border-t border-slate-100', bodyClassName ?? 'p-3 sm:p-5')}>
          {actions ? <div className="mb-3 flex flex-wrap items-center gap-2">{actions}</div> : null}
          {children}
        </div>
      </details>
    );
  }

  return (
    <section className={cn('rounded-xl border border-slate-200 bg-white shadow-sm sm:rounded-2xl', className)}>
      {title || actions ? (
        <div className="flex flex-col gap-2 border-b border-slate-100 px-3 py-2.5 sm:flex-row sm:items-center sm:justify-between sm:gap-3 sm:px-5 sm:py-4">
          <div className="flex min-w-0 items-start gap-2.5 sm:gap-3">
            {icon ? (
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-brand-blueSoft text-brand-blue">
                {icon}
              </span>
            ) : null}
            <div className="min-w-0">
              {title ? <h2 className="font-heading text-[13px] font-bold text-slate-900 sm:text-base">{title}</h2> : null}
              {description ? <p className="mt-0.5 text-[11px] leading-4 text-slate-500 sm:text-xs sm:leading-5">{description}</p> : null}
            </div>
          </div>
          {actions ? <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div> : null}
        </div>
      ) : null}
      <div className={bodyClassName ?? 'p-3 sm:p-5'}>{children}</div>
    </section>
  );
}

/** Inline collapsible block for long lists, tables and secondary detail. */
export function Collapsible({
  title,
  description,
  count,
  defaultOpen = false,
  children,
  className,
  tone = 'slate',
}: {
  title: string;
  description?: string;
  count?: ReactNode;
  defaultOpen?: boolean;
  children: ReactNode;
  className?: string;
  tone?: 'slate' | 'blue' | 'gold';
}) {
  const tones = {
    slate: 'border-slate-200 bg-white',
    blue: 'border-brand-blue/15 bg-brand-blueSoft/40',
    gold: 'border-brand-gold/30 bg-brand-goldSoft/50',
  };
  return (
    <details open={defaultOpen} className={cn('group/collapse rounded-xl border transition-all duration-300 sm:rounded-2xl', tones[tone], className)}>
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-3 py-2 sm:px-4 sm:py-3 [&::-webkit-details-marker]:hidden">
        <span className="min-w-0">
          <span className="flex flex-wrap items-center gap-2">
            <span className="font-heading text-xs font-bold text-slate-800 sm:text-sm">{title}</span>
            {count !== undefined ? (
              <span className="rounded-full bg-white/80 px-2 py-0.5 text-[10px] font-bold text-slate-500 ring-1 ring-slate-200/70">{count}</span>
            ) : null}
          </span>
          {description ? <span className="mt-0.5 block text-[11px] leading-5 text-slate-500">{description}</span> : null}
        </span>
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white text-slate-500 shadow-sm ring-1 ring-slate-200/70 transition group-open/collapse:rotate-180 group-open/collapse:text-brand-blue">
          <ChevronDown className="h-3.5 w-3.5" />
        </span>
      </summary>
      <div className="border-t border-slate-200/70 p-3 sm:p-4">{children}</div>
    </details>
  );
}

export function StatCard({
  label,
  value,
  hint,
  icon,
  tone = 'blue',
  href,
  className,
}: {
  label: string;
  value: ReactNode;
  hint?: string;
  icon?: ReactNode;
  tone?: 'blue' | 'gold' | 'green' | 'orange' | 'slate';
  href?: string;
  className?: string;
}) {
  const tones: Record<string, string> = {
    blue: 'bg-brand-blueSoft text-brand-blue',
    gold: 'bg-brand-goldSoft text-brand-blue',
    green: 'bg-emerald-50 text-emerald-700',
    orange: 'bg-brand-orangeSoft text-brand-orange',
    slate: 'bg-slate-100 text-slate-600',
  };
  const body = (
    <div className="flex items-start justify-between gap-1.5 sm:gap-2.5">
      <div className="min-w-0">
        <p className="truncate text-[9px] font-bold uppercase tracking-wide text-slate-500 sm:text-[11px]">{label}</p>
        <p className="mt-0.5 truncate font-heading text-base font-extrabold leading-tight text-slate-900 sm:text-2xl">{value}</p>
        {hint ? <p className="mt-0.5 hidden truncate text-[11px] text-slate-500 sm:block">{hint}</p> : null}
      </div>
      {icon ? (
        <span className={cn('hidden h-9 w-9 shrink-0 items-center justify-center rounded-xl sm:flex [&_svg]:h-4 [&_svg]:w-4', tones[tone])}>{icon}</span>
      ) : null}
    </div>
  );
  const classes = cn(
    'rounded-xl border border-slate-200 bg-white p-2.5 shadow-sm sm:rounded-2xl sm:p-4',
    href && 'group block transition-all duration-300 hover:-translate-y-0.5 hover:border-brand-blue/35 hover:shadow-soft active:scale-[0.99]',
    className,
  );
  return href ? (
    <Link href={href} className={classes}>
      {body}
    </Link>
  ) : (
    <div className={classes}>{body}</div>
  );
}

/** Interactive quick-link tile used on dashboards and hub pages. */
export function LinkTile({
  href,
  label,
  hint,
  icon,
  tone = 'blue',
  className,
}: {
  href: string;
  label: string;
  hint?: string;
  icon?: ReactNode;
  tone?: 'blue' | 'gold' | 'green' | 'orange' | 'purple' | 'slate';
  className?: string;
}) {
  const tones: Record<string, string> = {
    blue: 'bg-brand-blueSoft text-brand-blue group-hover:bg-brand-blue group-hover:text-white',
    gold: 'bg-brand-goldSoft text-brand-blue group-hover:bg-brand-gold group-hover:text-brand-blueDark',
    green: 'bg-emerald-50 text-emerald-700 group-hover:bg-emerald-600 group-hover:text-white',
    orange: 'bg-brand-orangeSoft text-brand-orange group-hover:bg-brand-orange group-hover:text-white',
    purple: 'bg-purple-50 text-purple-700 group-hover:bg-purple-600 group-hover:text-white',
    slate: 'bg-slate-100 text-slate-600 group-hover:bg-brand-blue group-hover:text-white',
  };
  return (
    <Link
      href={href}
      className={cn(
        'group flex min-w-0 items-center gap-2.5 rounded-xl border border-slate-200 bg-white p-2.5 text-left shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-brand-blue/35 hover:shadow-soft active:scale-[0.98] sm:gap-3 sm:rounded-2xl sm:p-3.5',
        className,
      )}
    >
      <span className={cn('flex h-8 w-8 shrink-0 items-center justify-center rounded-xl transition-all duration-300 group-hover:scale-105 sm:h-9 sm:w-9', tones[tone])}>
        {icon ?? <ArrowUpRight className="h-4 w-4" />}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-xs font-semibold text-slate-800 group-hover:text-brand-blue sm:text-[13px]">{label}</span>
        {hint ? <span className="mt-0.5 hidden truncate text-[11px] text-slate-500 sm:block">{hint}</span> : null}
      </span>
      <ArrowUpRight className="h-4 w-4 shrink-0 text-slate-300 transition-all duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-brand-blue" />
    </Link>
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
    <div className="py-6 text-center sm:py-10">
      {icon ? (
        <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">{icon}</div>
      ) : null}
      <h3 className="mt-2.5 font-heading text-sm font-bold text-slate-800 sm:text-base">{title}</h3>
      {description ? <p className="mx-auto mt-1 max-w-md text-xs leading-5 text-slate-500 sm:text-sm sm:leading-6">{description}</p> : null}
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
    <span className={cn('inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold', tones[tone])}>{children}</span>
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
  return <div className={cn('rounded-xl border px-3 py-2.5 text-[11px] leading-5 sm:px-4 sm:py-3 sm:text-xs sm:leading-6', tones[tone])}>{children}</div>;
}

export function PageTabs({
  tabs,
  param,
  basePath,
  active,
  className,
}: {
  tabs: { href?: string; label: string; active?: boolean; count?: number; param?: string }[];
  param?: string;
  basePath?: string;
  active?: string;
  className?: string;
}) {
  return (
    <div className={cn('no-scrollbar mb-5 flex gap-2 overflow-x-auto pb-0.5', className)}>
      {tabs.map((tab) => {
        const href = tab.href ?? (param && basePath ? `${basePath}?${param}=${tab.param ?? ''}` : '#');
        const isActive = tab.active ?? (active !== undefined && tab.param !== undefined ? active === tab.param : false);
        return (
          <Link
            key={tab.label}
            href={href}
            aria-current={isActive ? 'page' : undefined}
            className={cn(
              'inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all duration-300',
              isActive
                ? 'bg-gradient-to-r from-brand-blue to-brand-blueMid text-white shadow-soft'
                : 'border border-slate-200 bg-white text-slate-600 hover:-translate-y-0.5 hover:border-brand-blue/40 hover:text-brand-blue hover:shadow-sm',
            )}
          >
            {tab.label}
            {typeof tab.count === 'number' ? (
              <span className={cn('rounded-full px-1.5 py-0.5 text-[10px] font-bold', isActive ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-500')}>
                {tab.count}
              </span>
            ) : null}
          </Link>
        );
      })}
    </div>
  );
}

export const inputClass = 'admin-input';
export const labelClass = 'admin-label';
export const tableClass = 'w-full min-w-[720px] text-left text-xs';
export const thClass = 'px-4 py-3 text-[10px] font-bold uppercase tracking-wider text-slate-400';
export const tdClass = 'px-4 py-3 text-slate-600';
