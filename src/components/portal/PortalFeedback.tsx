'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { AlertTriangle, ArrowRight, Sparkles, X } from 'lucide-react';
import { cn } from '@/lib/utils';

export const PORTAL_FEEDBACK_EVENT = 'cha:portal-feedback';

export type PortalFeedbackDetail = {
  ok: boolean;
  message: string;
  title?: string;
};

/**
 * Fire a full-screen success/failed confirmation for a portal action.
 * The `PortalFeedbackHost` mounted in PortalShell listens for this event.
 */
export function notifyPortalFeedback(detail: PortalFeedbackDetail) {
  if (typeof window === 'undefined' || !detail.message) return;
  window.dispatchEvent(new CustomEvent<PortalFeedbackDetail>(PORTAL_FEEDBACK_EVENT, { detail }));
}

type FeedbackItem = PortalFeedbackDetail & { id: number; title: string };

const SUCCESS_AUTO_MS = 3600;
const REDUCED_SUCCESS_MS = 1900;

const SPARKLES = Array.from({ length: 14 }, (_, index) => {
  const angle = (index / 14) * Math.PI * 2;
  const distance = 118 + (index % 3) * 30;
  return {
    x: Math.round(Math.cos(angle) * distance),
    y: Math.round(Math.sin(angle) * (distance - 14)),
    delay: 0.12 + (index % 5) * 0.035,
    size: index % 3 === 0 ? 10 : index % 2 === 0 ? 7 : 5,
    gold: index % 2 === 0,
    rounded: index % 4 === 0,
  };
});

export function PortalFeedbackHost() {
  const [item, setItem] = useState<FeedbackItem | null>(null);
  const reduceMotion = Boolean(useReducedMotion());
  const buttonRef = useRef<HTMLButtonElement>(null);
  const seq = useRef(0);

  useEffect(() => {
    function onFeedback(event: Event) {
      const detail = (event as CustomEvent<PortalFeedbackDetail>).detail;
      if (!detail || !detail.message) return;
      seq.current += 1;
      setItem({
        id: seq.current,
        ok: Boolean(detail.ok),
        message: detail.message,
        title: detail.title || (detail.ok ? 'Action successful' : 'Action failed'),
      });
    }
    window.addEventListener(PORTAL_FEEDBACK_EVENT, onFeedback);
    return () => window.removeEventListener(PORTAL_FEEDBACK_EVENT, onFeedback);
  }, []);

  const dismiss = useCallback(() => setItem(null), []);

  useEffect(() => {
    if (!item) return;
    buttonRef.current?.focus();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') dismiss();
    }
    window.addEventListener('keydown', onKeyDown);

    let timer: number | undefined;
    if (item.ok) {
      timer = window.setTimeout(dismiss, reduceMotion ? REDUCED_SUCCESS_MS : SUCCESS_AUTO_MS);
    }

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKeyDown);
      if (timer) window.clearTimeout(timer);
    };
  }, [item, dismiss, reduceMotion]);

  const autoSeconds = reduceMotion ? REDUCED_SUCCESS_MS / 1000 : SUCCESS_AUTO_MS / 1000;

  return (
    <AnimatePresence>
      {item ? (
        <motion.div
          key={item.id}
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="portal-feedback-title"
          aria-describedby="portal-feedback-message"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: reduceMotion ? 0 : 0.25 }}
          className="fixed inset-0 z-[200] overflow-hidden"
          onClick={dismiss}
        >
          {/* Full-screen colour wash */}
          <div
            aria-hidden="true"
            className={cn(
              'absolute inset-0',
              item.ok
                ? 'bg-[radial-gradient(circle_at_50%_35%,#0f7a5a_0%,#0a3d4a_38%,#071b3d_70%,#050d22_100%)]'
                : 'bg-[radial-gradient(circle_at_50%_35%,#9f1239_0%,#58122f_38%,#2b0b24_70%,#12040d_100%)]',
            )}
          />

          {/* Ambient glow blobs */}
          <motion.div
            aria-hidden="true"
            className={cn(
              'pointer-events-none absolute -left-24 top-[-10%] h-[28rem] w-[28rem] rounded-full blur-3xl',
              item.ok ? 'bg-emerald-400/25' : 'bg-rose-500/25',
            )}
            animate={reduceMotion ? undefined : { x: [0, 40, 0], y: [0, 30, 0], scale: [1, 1.12, 1] }}
            transition={{ duration: 9, repeat: Infinity, ease: 'easeInOut' }}
          />
          <motion.div
            aria-hidden="true"
            className={cn(
              'pointer-events-none absolute -right-24 bottom-[-15%] h-[30rem] w-[30rem] rounded-full blur-3xl',
              item.ok ? 'bg-brand-gold/25' : 'bg-orange-500/20',
            )}
            animate={reduceMotion ? undefined : { x: [0, -36, 0], y: [0, -28, 0], scale: [1, 1.15, 1] }}
            transition={{ duration: 11, repeat: Infinity, ease: 'easeInOut' }}
          />

          {/* Fine dot grid overlay */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-[0.14] [background-image:radial-gradient(rgba(255,255,255,0.6)_1px,transparent_1px)] [background-size:26px_26px]"
          />

          {/* Dismiss button */}
          <button
            type="button"
            onClick={dismiss}
            aria-label="Close notification"
            className="absolute right-3 top-3 z-30 flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-white/10 text-white/90 backdrop-blur-md transition-all duration-300 hover:rotate-90 hover:border-white/40 hover:bg-white/20 sm:right-7 sm:top-7 sm:h-11 sm:w-11"
          >
            <X className="h-5 w-5" />
          </button>

          <div className="absolute inset-0 z-10 overflow-y-auto overscroll-contain">
            <div className="flex min-h-full items-center justify-center px-4 py-14 sm:px-6 sm:py-10">
              <motion.div
                initial={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.86, y: 26 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.94, y: 12 }}
                transition={reduceMotion ? { duration: 0.1 } : { type: 'spring', stiffness: 260, damping: 22, mass: 0.9 }}
                className="relative w-full max-w-2xl text-center text-white"
                onClick={(event) => event.stopPropagation()}
              >
                {/* Animated status emblem */}
                <div className="relative mx-auto mb-4 flex h-24 w-24 items-center justify-center sm:mb-8 sm:h-36 sm:w-36">
              {!reduceMotion ? (
                <>
                  <motion.span
                    aria-hidden="true"
                    className={cn(
                      'absolute inset-0 rounded-full border-2',
                      item.ok ? 'border-emerald-300/50' : 'border-rose-300/50',
                    )}
                    initial={{ scale: 0.7, opacity: 0.8 }}
                    animate={{ scale: 1.7, opacity: 0 }}
                    transition={{ duration: 1.9, repeat: Infinity, ease: 'easeOut' }}
                  />
                  <motion.span
                    aria-hidden="true"
                    className={cn(
                      'absolute inset-0 rounded-full border-2',
                      item.ok ? 'border-brand-gold/50' : 'border-orange-300/50',
                    )}
                    initial={{ scale: 0.7, opacity: 0.8 }}
                    animate={{ scale: 1.7, opacity: 0 }}
                    transition={{ duration: 1.9, repeat: Infinity, ease: 'easeOut', delay: 0.6 }}
                  />
                </>
              ) : null}

              {item.ok && !reduceMotion
                ? SPARKLES.map((sparkle, index) => (
                    <motion.span
                      key={index}
                      aria-hidden="true"
                      className={cn(
                        'absolute left-1/2 top-1/2',
                        sparkle.gold ? 'bg-brand-gold' : 'bg-emerald-200',
                        sparkle.rounded ? 'rounded-full' : 'rounded-[2px]',
                      )}
                      style={{ width: sparkle.size, height: sparkle.size, marginLeft: -sparkle.size / 2, marginTop: -sparkle.size / 2 }}
                      initial={{ x: 0, y: 0, opacity: 0, scale: 0.3, rotate: 0 }}
                      animate={{ x: sparkle.x, y: sparkle.y, opacity: [0, 1, 0], scale: [0.3, 1, 0.5], rotate: 180 }}
                      transition={{ duration: 1.15, delay: sparkle.delay, ease: 'easeOut' }}
                    />
                  ))
                : null}

              <motion.div
                initial={reduceMotion ? { opacity: 0 } : { scale: 0.4, rotate: item.ok ? -18 : 8, opacity: 0 }}
                animate={
                  reduceMotion
                    ? { opacity: 1 }
                    : item.ok
                      ? { scale: [0.4, 1.12, 1], rotate: [-18, 6, 0], opacity: 1 }
                      : { scale: [0.4, 1.08, 1], rotate: [8, -4, 0], x: [0, -10, 10, -7, 7, -3, 0], opacity: 1 }
                }
                transition={reduceMotion ? { duration: 0.15 } : { duration: item.ok ? 0.75 : 0.7, ease: 'easeOut' }}
                className={cn(
                  'relative flex h-20 w-20 items-center justify-center rounded-full shadow-[0_30px_80px_-20px_rgba(0,0,0,0.65)] sm:h-28 sm:w-28',
                  item.ok
                    ? 'bg-gradient-to-br from-emerald-300 via-emerald-400 to-emerald-600 ring-8 ring-emerald-300/15'
                    : 'bg-gradient-to-br from-rose-400 via-rose-500 to-red-700 ring-8 ring-rose-300/15',
                )}
              >
                {item.ok ? (
                  <svg viewBox="0 0 64 64" fill="none" className="h-12 w-12 sm:h-16 sm:w-16" aria-hidden="true">
                    <motion.path
                      d="M15 33.5 27 45.5 50 21.5"
                      stroke="white"
                      strokeWidth="6.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      initial={{ pathLength: reduceMotion ? 1 : 0 }}
                      animate={{ pathLength: 1 }}
                      transition={{ duration: reduceMotion ? 0 : 0.5, delay: reduceMotion ? 0 : 0.28, ease: 'easeOut' }}
                    />
                  </svg>
                ) : (
                  <svg viewBox="0 0 64 64" fill="none" className="h-12 w-12 sm:h-16 sm:w-16" aria-hidden="true">
                    <motion.path
                      d="M21 21 43 43"
                      stroke="white"
                      strokeWidth="6.5"
                      strokeLinecap="round"
                      initial={{ pathLength: reduceMotion ? 1 : 0 }}
                      animate={{ pathLength: 1 }}
                      transition={{ duration: reduceMotion ? 0 : 0.35, delay: reduceMotion ? 0 : 0.2, ease: 'easeOut' }}
                    />
                    <motion.path
                      d="M43 21 21 43"
                      stroke="white"
                      strokeWidth="6.5"
                      strokeLinecap="round"
                      initial={{ pathLength: reduceMotion ? 1 : 0 }}
                      animate={{ pathLength: 1 }}
                      transition={{ duration: reduceMotion ? 0 : 0.35, delay: reduceMotion ? 0 : 0.38, ease: 'easeOut' }}
                    />
                  </svg>
                )}
              </motion.div>
            </div>

            {/* Status pill */}
            <motion.span
              initial={{ opacity: 0, y: reduceMotion ? 0 : 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: reduceMotion ? 0 : 0.22, duration: 0.35 }}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[10px] font-bold uppercase tracking-[0.16em] backdrop-blur-md sm:gap-2 sm:px-4 sm:py-1.5 sm:text-[11px] sm:tracking-[0.2em]',
                item.ok
                  ? 'border-emerald-200/30 bg-emerald-300/15 text-emerald-100'
                  : 'border-rose-200/30 bg-rose-300/15 text-rose-100',
              )}
            >
              {item.ok ? <Sparkles className="h-3.5 w-3.5 text-brand-gold" /> : <AlertTriangle className="h-3.5 w-3.5" />}
              {item.ok ? 'Completed' : 'Not completed'}
            </motion.span>

            <motion.h2
              id="portal-feedback-title"
              initial={{ opacity: 0, y: reduceMotion ? 0 : 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: reduceMotion ? 0 : 0.12, duration: 0.45 }}
              className="mt-3 break-words font-heading text-2xl font-extrabold tracking-tight text-white sm:mt-5 sm:text-4xl lg:text-5xl xl:text-6xl"
            >
              {item.title}
            </motion.h2>

            <motion.p
              id="portal-feedback-message"
              initial={{ opacity: 0, y: reduceMotion ? 0 : 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: reduceMotion ? 0 : 0.2, duration: 0.45 }}
              className="mx-auto mt-3 max-w-xl break-words text-sm font-medium leading-6 text-white/90 sm:mt-4 sm:text-lg sm:leading-8"
            >
              {item.message}
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: reduceMotion ? 0 : 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: reduceMotion ? 0 : 0.3, duration: 0.4 }}
              className="mt-5 flex flex-col items-center gap-3 sm:mt-8 sm:gap-4"
            >
              <button
                ref={buttonRef}
                type="button"
                onClick={dismiss}
                className={cn(
                  'group inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-bold shadow-[0_18px_40px_-18px_rgba(0,0,0,0.7)] outline-none transition-all duration-300 hover:-translate-y-0.5 focus-visible:ring-4 focus-visible:ring-white/30 active:scale-[0.97] sm:px-7 sm:py-3.5',
                  item.ok
                    ? 'bg-white text-emerald-900 hover:bg-emerald-50'
                    : 'bg-white text-rose-800 hover:bg-rose-50',
                )}
              >
                {item.ok ? 'Continue' : 'Back to form'}
                <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
              </button>

              {item.ok ? (
                <div className="w-56 overflow-hidden rounded-full bg-white/15">
                  <motion.span
                    className="block h-1 origin-left rounded-full bg-gradient-to-r from-brand-gold to-emerald-300"
                    initial={{ scaleX: 1 }}
                    animate={{ scaleX: 0 }}
                    transition={{ duration: reduceMotion ? 0 : autoSeconds, ease: 'linear' }}
                  />
                </div>
              ) : (
                <p className="text-xs font-medium text-white/65">
                  Nothing was changed. Review the message above and try again.
                </p>
              )}
            </motion.div>
          </motion.div>
            </div>
          </div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
