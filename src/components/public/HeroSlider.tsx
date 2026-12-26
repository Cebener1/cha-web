'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  CheckCircle2,
  HeartHandshake,
  Image as ImageIcon,
  Pause,
  Play,
  Sparkles,
} from 'lucide-react';
import { cn } from '@/lib/utils';

export interface HeroSlide {
  title: string;
  text: string;
  image_url: string;
  /** Typing speed in milliseconds per character. */
  type_ms: number;
  /** Pause after typing completes, in milliseconds, before the next slide. */
  hold_ms: number;
}

type TypingState = {
  index: number;
  titleLen: number;
  textLen: number;
  phase: 'title' | 'text' | 'hold' | 'idle';
};

const HERO_CHECKS = ['Caring learning community', 'Character-based learning', 'Boarding facilities'];

/**
 * Homepage hero slider: each slide pairs a headline + supporting text with its
 * own photograph. The headline and text type out on screen, pause for the
 * CMS-configured hold time, then the next slide types in while the picture
 * crossfades to that slide's image. Timing comes from the CMS hero block.
 */
export function HeroSlider({ slides }: { slides: HeroSlide[] }) {
  const count = slides.length;
  const canRotate = count > 1;
  const [mounted, setMounted] = useState(false);
  const [reduced, setReduced] = useState(false);
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [typing, setTyping] = useState<TypingState>(() => ({
    index: 0,
    titleLen: slides[0]?.title.length ?? 0,
    textLen: slides[0]?.text.length ?? 0,
    phase: 'idle',
  }));

  const activeSlide = slides[index] ?? slides[0];

  useEffect(() => {
    setMounted(true);
    if (!window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const apply = () => setReduced(mq.matches);
    apply();
    mq.addEventListener?.('change', apply);
    return () => mq.removeEventListener?.('change', apply);
  }, []);

  // Reset the typing state whenever the active slide or playback state changes.
  useEffect(() => {
    if (!mounted) return;
    const slide = slides[index] ?? slides[0];
    if (!slide) return;
    if (reduced || !playing || count === 0) {
      setTyping({ index, titleLen: slide.title.length, textLen: slide.text.length, phase: 'idle' });
      return;
    }
    setTyping({ index, titleLen: 0, textLen: 0, phase: 'title' });
  }, [index, mounted, reduced, playing, slides, count]);

  // Type out the headline, then the supporting text, then hold before switching.
  useEffect(() => {
    if (!mounted || reduced || !playing || typing.phase === 'idle') return;
    const slide = slides[index] ?? slides[0];
    if (!slide) return;

    if (typing.phase === 'title') {
      if (typing.titleLen < slide.title.length) {
        const timer = window.setTimeout(() => {
          setTyping((prev) =>
            prev.phase === 'title' ? { ...prev, titleLen: Math.min(slide.title.length, prev.titleLen + 1) } : prev,
          );
        }, Math.max(10, slide.type_ms));
        return () => window.clearTimeout(timer);
      }
      if (slide.text.length > 0) {
        setTyping((prev) => (prev.phase === 'title' ? { ...prev, phase: 'text' } : prev));
      } else if (canRotate) {
        setTyping((prev) => (prev.phase === 'title' ? { ...prev, phase: 'hold' } : prev));
      } else {
        setTyping((prev) => (prev.phase === 'title' ? { ...prev, phase: 'idle' } : prev));
      }
      return;
    }

    if (typing.phase === 'text') {
      if (typing.textLen < slide.text.length) {
        const timer = window.setTimeout(() => {
          setTyping((prev) =>
            prev.phase === 'text' ? { ...prev, textLen: Math.min(slide.text.length, prev.textLen + 1) } : prev,
          );
        }, Math.max(10, slide.type_ms));
        return () => window.clearTimeout(timer);
      }
      if (canRotate) {
        setTyping((prev) => (prev.phase === 'text' ? { ...prev, phase: 'hold' } : prev));
      } else {
        setTyping((prev) => (prev.phase === 'text' ? { ...prev, phase: 'idle' } : prev));
      }
      return;
    }

    if (typing.phase === 'hold' && canRotate) {
      const timer = window.setTimeout(() => {
        setIndex((current) => (current + 1) % count);
      }, Math.max(800, slide.hold_ms));
      return () => window.clearTimeout(timer);
    }
  }, [mounted, reduced, playing, typing, index, slides, count, canRotate]);

  if (!activeSlide) return null;

  const animating = mounted && !reduced && playing && typing.phase !== 'idle';
  const typingForCurrent = typing.index === index;
  const visibleTitle = animating
    ? activeSlide.title.slice(0, typingForCurrent ? Math.min(typing.titleLen, activeSlide.title.length) : 0)
    : activeSlide.title;
  const visibleText = animating
    ? activeSlide.text.slice(0, typingForCurrent ? Math.min(typing.textLen, activeSlide.text.length) : 0)
    : activeSlide.text;
  const showCaret = animating && (typing.phase === 'title' || typing.phase === 'text');
  const isPlaceholder = !activeSlide.image_url || activeSlide.image_url.includes('placeholder');

  function goToSlide(next: number) {
    if (next === index) {
      const slide = slides[index];
      if (mounted && !reduced && playing && slide) {
        setTyping({ index, titleLen: 0, textLen: 0, phase: 'title' });
      }
      return;
    }
    setIndex(next);
  }

  return (
    <div className="container-x relative grid items-center gap-12 pb-24 pt-14 sm:pt-16 lg:grid-cols-[1.05fr_0.95fr] lg:pb-32 lg:pt-20">
      <div>
        <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.2em] text-brand-gold backdrop-blur">
          <span className="h-1.5 w-1.5 rounded-full bg-brand-gold" /> Creative Hands Academy • Oye-Ekiti
        </span>

        <h1 className="mt-5 max-w-2xl text-4xl font-extrabold leading-[1.08] text-white sm:text-5xl lg:text-[3.6rem]">
          <span className="sr-only">{activeSlide.title}</span>
          <span aria-hidden="true">
            {visibleTitle}
            {showCaret ? (
              <span className="ml-1 inline-block h-[0.85em] w-[3px] translate-y-[0.08em] animate-pulse rounded-full bg-brand-gold align-middle" />
            ) : null}
          </span>
        </h1>

        <p className="mt-5 max-w-xl text-base leading-8 text-blue-100/90 sm:text-lg">
          <span className="sr-only">{activeSlide.text}</span>
          <span aria-hidden="true">{visibleText}</span>
        </p>

        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/about" className="btn-gold">
            Explore Our School <ArrowRight className="h-4 w-4" />
          </Link>
          <Link href="/admissions#enquiry" className="btn-ghost-light">
            Apply for Admission
          </Link>
        </div>

        <div className="mt-8 flex flex-wrap gap-x-6 gap-y-2.5 text-sm text-blue-100/85">
          {HERO_CHECKS.map((item) => (
            <span key={item} className="inline-flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-brand-gold" /> {item}
            </span>
          ))}
        </div>
      </div>

      <div className="relative">
        <div className="relative mx-auto max-w-xl">
          <div className="relative">
            <div className="absolute -inset-4 rounded-[2.8rem] bg-gradient-to-tr from-brand-gold/25 via-transparent to-brand-orange/25 blur-2xl" />
            <div className="relative overflow-hidden rounded-[2.2rem] border border-white/15 bg-white/10 p-2 shadow-2xl backdrop-blur transition-transform duration-500 hover:scale-[1.01]">
              <div className="relative aspect-[4/3] w-full overflow-hidden rounded-[1.7rem] bg-brand-blueDark/40">
                {slides.map((slide, i) => {
                  const isActive = i === index;
                  return (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      key={`${i}-${slide.image_url}`}
                      src={slide.image_url}
                      alt={isActive ? `Creative Hands Academy — ${slide.title}` : ''}
                      aria-hidden={isActive ? undefined : true}
                      loading="eager"
                      decoding="async"
                      draggable={false}
                      className={cn(
                        'absolute inset-0 h-full w-full object-cover transition-all duration-[1200ms] ease-out will-change-transform',
                        isActive ? 'scale-100 opacity-100' : 'scale-[1.05] opacity-0',
                      )}
                    />
                  );
                })}
              </div>
              {isPlaceholder ? (
                <span className="absolute left-6 top-6 inline-flex items-center gap-1.5 rounded-full bg-brand-gold px-3 py-1.5 text-[11px] font-bold text-brand-blueDark shadow">
                  <ImageIcon className="h-3.5 w-3.5" /> Illustrative artwork — official school photo pending
                </span>
              ) : null}
            </div>

            <div className="absolute -bottom-6 -left-2 hidden w-64 rounded-2xl border border-white/20 bg-white p-4 text-brand-ink shadow-card transition-transform duration-500 hover:-translate-y-1 sm:block lg:-left-10">
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-brand-goldSoft text-brand-blue">
                  <HeartHandshake className="h-5 w-5" />
                </span>
                <div>
                  <p className="text-sm font-bold">A caring community</p>
                  <p className="text-xs leading-5 text-brand-muted">Every child known, valued and encouraged.</p>
                </div>
              </div>
            </div>

            <div className="absolute -right-2 -top-5 hidden h-20 w-20 items-center justify-center rounded-full bg-brand-gold text-brand-blueDark shadow-gold sm:flex lg:-right-6">
              <div className="text-center">
                <Sparkles className="mx-auto h-5 w-5" />
                <p className="mt-0.5 text-[10px] font-bold uppercase tracking-wide">Creativity</p>
              </div>
            </div>
          </div>

          {count > 1 ? (
            <div className="mt-4 flex items-center justify-center gap-3 sm:mt-12">
              {!reduced ? (
                <button
                  type="button"
                  onClick={() => setPlaying((value) => !value)}
                  aria-label={playing ? 'Pause hero slideshow' : 'Play hero slideshow'}
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-white/25 bg-white/10 text-white backdrop-blur transition-all duration-300 hover:-translate-y-0.5 hover:border-brand-gold hover:bg-brand-gold hover:text-brand-blueDark"
                >
                  {playing ? <Pause className="h-4 w-4" /> : <Play className="ml-0.5 h-4 w-4" />}
                </button>
              ) : null}
              <div role="group" aria-label="Choose a hero slide" className="flex items-center gap-1.5">
                {slides.map((slide, i) => (
                  <button
                    key={`dot-${i}-${slide.title}`}
                    type="button"
                    onClick={() => goToSlide(i)}
                    aria-label={`Show slide ${i + 1}: ${slide.title}`}
                    aria-current={i === index ? 'true' : undefined}
                    className={cn(
                      'h-2.5 rounded-full transition-all duration-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-gold',
                      i === index ? 'w-7 bg-brand-gold' : 'w-2.5 bg-white/35 hover:bg-white/70',
                    )}
                  />
                ))}
              </div>
              <span className="text-[11px] font-semibold tabular-nums tracking-wider text-blue-100/75">
                {String(index + 1).padStart(2, '0')} / {String(count).padStart(2, '0')}
              </span>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
