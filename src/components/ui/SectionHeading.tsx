import { cn } from '@/lib/utils';

export function SectionHeading({
  eyebrow,
  title,
  subtitle,
  align = 'center',
  light = false,
  className,
}: {
  eyebrow?: string | null;
  title?: string | null;
  subtitle?: string | null;
  align?: 'center' | 'left';
  light?: boolean;
  className?: string;
}) {
  if (!title && !subtitle && !eyebrow) return null;
  return (
    <div
      className={cn(
        'mb-10 max-w-2xl sm:mb-12',
        align === 'center' ? 'mx-auto text-center' : 'text-left',
        className,
      )}
    >
      {eyebrow ? (
        <span
          className={cn(
            'eyebrow mb-4',
            light && 'bg-white/15 text-brand-gold',
          )}
        >
          {eyebrow}
        </span>
      ) : null}
      {title ? (
        <h2
          className={cn(
            'text-3xl font-bold leading-tight sm:text-4xl lg:text-[2.65rem]',
            light ? 'text-white' : 'text-brand-ink',
          )}
        >
          {title}
        </h2>
      ) : null}
      {subtitle ? (
        <p className={cn('mt-4 text-base leading-7 sm:text-lg', light ? 'text-blue-100' : 'text-brand-muted')}>
          {subtitle}
        </p>
      ) : null}
    </div>
  );
}
