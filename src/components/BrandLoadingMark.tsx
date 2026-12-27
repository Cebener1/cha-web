import { CHA_IMAGES } from '@/lib/images';
import { cn } from '@/lib/utils';

type BrandLoadingSize = 'sm' | 'md' | 'lg';

/**
 * Branded page-loading mark: the real school emblem fills up from left to
 * right while a gold progress ring traces around it. Pure CSS animations, so
 * it can render in server `loading.tsx` fallbacks and in client components.
 */
export function BrandLoadingMark({
  label = 'Loading',
  caption,
  size = 'md',
  tone = 'default',
  showText = true,
  showCaption = true,
  logoSrc,
  className,
}: {
  /** Accessible status text and visible title (unless `showText` is false). */
  label?: string;
  caption?: string;
  size?: BrandLoadingSize;
  tone?: 'default' | 'on-dark';
  showText?: boolean;
  showCaption?: boolean;
  /** Optional CMS-configured logo; falls back to the school emblem. */
  logoSrc?: string | null;
  className?: string;
}) {
  const resolvedLogo = logoSrc || CHA_IMAGES.logo;
  const textVisible = showText || (showCaption && Boolean(caption));

  return (
    <div
      className={cn(
        'cha-logo-loader',
        `cha-logo-loader--${size}`,
        tone === 'on-dark' && 'cha-logo-loader--on-dark',
        className,
      )}
      role="status"
      aria-live="polite"
      aria-label={label}
    >
      <div className="cha-logo-loader__stage" aria-hidden="true">
        <span className="cha-logo-loader__halo" />
        <svg className="cha-logo-loader__ring" viewBox="0 0 120 120" fill="none" aria-hidden="true" focusable="false">
          <circle cx="60" cy="60" r="54" className="cha-logo-loader__ring-track" />
          <circle cx="60" cy="60" r="54" className="cha-logo-loader__ring-progress" />
        </svg>
        <span className="cha-logo-loader__logo">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={resolvedLogo} alt="" className="cha-logo-loader__base" draggable={false} />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={resolvedLogo} alt="" className="cha-logo-loader__fill" draggable={false} />
          <span className="cha-logo-loader__shine" />
        </span>
      </div>
      {textVisible ? (
        <div className="cha-logo-loader__text" aria-hidden="true">
          {showText ? <p className="cha-logo-loader__title">{label}</p> : null}
          {showCaption && caption ? <p className="cha-logo-loader__caption">{caption}</p> : null}
        </div>
      ) : null}
    </div>
  );
}

/** Full-screen branded loading overlay for route transitions. */
export function BrandPageLoadingOverlay({ label = 'Loading page' }: { label?: string }) {
  return (
    <div className="cha-page-loading-overlay" aria-busy="true">
      <BrandLoadingMark label={label} caption="Creative Hands Academy" size="lg" />
    </div>
  );
}
